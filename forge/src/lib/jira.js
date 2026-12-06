/**
 * Turns Phanera findings into Jira work items.
 *
 * Everything here calls Jira with `asUser()`, so Jira's own permissions apply: people can
 * only see projects they can create work in, and only create where they're allowed to.
 *
 * Which finding became which work item is remembered in Forge storage (`finding-<id>`), so the
 * same finding is never filed twice, and on the work item itself as an issue property
 * (`phanera`), so the work item panel and later re-tests know which finding it came from.
 */
import { asApp, asUser, route } from '@forge/api';
import { kvs } from '@forge/kvs';

// Phanera severity → Jira's default priority names.
const PRIORITY = { critical: 'Highest', high: 'High', medium: 'Medium', low: 'Low' };
const SEVERITY_LABEL = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' };
const CONFIDENCE_LABEL = { confirmed: 'Confirmed (seen in a recording)', likely: 'Likely', hypothesis: 'Hypothesis' };

const findingKey = (findingId) => `finding-${findingId}`;

/** The work item each finding was filed as, if any: `{ [findingId]: { key, id } }`. */
export async function filedIssues(findingIds) {
  const entries = await Promise.all(findingIds.map(async (id) => [id, await kvs.get(findingKey(id))]));
  return Object.fromEntries(entries.filter(([, value]) => value));
}

/**
 * Projects ("spaces" in Jira's UI) the current user can create work items in. Software spaces
 * come first, since usability problems on a website usually belong with the team that builds
 * it; within each group, alphabetical.
 */
export async function listProjects() {
  const response = await asUser().requestJira(route`/rest/api/3/project/search?action=create&maxResults=100&orderBy=name`);
  if (!response.ok) throw new Error(`Could not load your Jira projects (HTTP ${response.status}).`);
  const body = await response.json();
  const projects = (body.values ?? []).map((p) => ({ id: p.id, key: p.key, name: p.name, software: p.projectTypeKey === 'software' }));
  return projects.sort((a, b) => Number(b.software) - Number(a.software) || a.name.localeCompare(b.name));
}

/** The work type to file findings as: Bug if the project has it, otherwise Task, otherwise the first standard type. */
async function pickIssueType(projectId) {
  const response = await asUser().requestJira(route`/rest/api/3/issue/createmeta/${projectId}/issuetypes?maxResults=100`);
  if (!response.ok) throw new Error(`Could not read the project's work types (HTTP ${response.status}).`);
  const body = await response.json();
  const types = (body.issueTypes ?? body.values ?? []).filter((t) => !t.subtask);
  const byName = (name) => types.find((t) => t.name.toLowerCase() === name);
  const type = byName('bug') ?? byName('task') ?? types[0];
  if (!type) throw new Error('This project has no work type that findings can be filed as.');
  return type.id;
}

// ---- Atlassian Document Format (ADF) helpers for the description ----------------------
export const text = (value, marks) => ({ type: 'text', text: String(value), ...(marks ? { marks } : {}) });
export const bold = (value) => text(value, [{ type: 'strong' }]);
export const link = (value, href) => text(value, [{ type: 'link', attrs: { href } }]);
export const paragraph = (...content) => ({ type: 'paragraph', content: content.filter(Boolean) });
const heading = (value) => ({ type: 'heading', attrs: { level: 3 }, content: [text(value)] });
const bullets = (items) => ({ type: 'bulletList', content: items.map((content) => ({ type: 'listItem', content: [paragraph(...content)] })) });

/**
 * The work item description: the problem and its evidence. No suggested fix on purpose; the
 * team decides how to solve it.
 */
function describe(finding, test, website) {
  const content = [
    paragraph(text(finding.description)),
    paragraph(
      bold('Severity: '),
      text(SEVERITY_LABEL[finding.severity] ?? finding.severity),
      text('   ·   '),
      bold('Confidence: '),
      text(CONFIDENCE_LABEL[finding.confidence] ?? finding.confidence),
      text('   ·   '),
      bold('Area: '),
      text(finding.category.replace(/_/g, ' ')),
    ),
  ];
  if (finding.impactedPersonas.length) content.push(paragraph(bold('Experienced by: '), text(finding.impactedPersonas.join(', '))));
  if (finding.pageUrl) content.push(paragraph(bold('Page: '), link(finding.pageUrl, finding.pageUrl)));
  if (finding.evidence.length) {
    content.push(heading('What the personas ran into'));
    content.push(
      bullets(
        finding.evidence.map((e) => [
          bold(`${e.persona}${e.step != null ? `, step ${e.step}` : ''}: `),
          text(e.note),
          e.sessionUrl ? text(' ') : null,
          e.sessionUrl ? link('(watch the session)', e.sessionUrl) : null,
        ]),
      ),
    );
  }
  content.push(
    paragraph(
      text('Found by '),
      link('Phanera', 'https://www.phanera.com'),
      text(` AI personas while testing "${test.goal}"${website ? ` on ${website.domain}` : ''}. `),
      link('Open the full report', test.reportUrl),
    ),
  );
  return { type: 'doc', version: 1, content };
}

function fieldsFor(finding, test, website, projectId, issueTypeId, withPriority) {
  return {
    project: { id: projectId },
    issuetype: { id: issueTypeId },
    summary: finding.title.slice(0, 250),
    description: describe(finding, test, website),
    labels: ['phanera', `ux-${finding.category}`.replace(/\s+/g, '-')],
    ...(withPriority ? { priority: { name: PRIORITY[finding.severity] ?? 'Medium' } } : {}),
  };
}

/** Creates one batch with Jira's bulk API. Returns `{ created: [{ finding, id, key }], failed: [{ finding, errors }] }`. */
async function bulkCreate(findings, build) {
  const response = await asUser().requestJira(route`/rest/api/3/issue/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ issueUpdates: findings.map((f) => ({ fields: build(f) })) }),
  });
  const body = await response.json().catch(() => ({}));
  // Jira lists created items in request order, skipping failed ones, so walk both lists together.
  const failedIndexes = new Map((body.errors ?? []).map((e) => [e.failedElementNumber, e.elementErrors?.errors ?? {}]));
  const createdQueue = [...(body.issues ?? [])];
  const created = [];
  const failed = [];
  findings.forEach((finding, index) => {
    if (failedIndexes.has(index)) failed.push({ finding, errors: failedIndexes.get(index) });
    else if (createdQueue.length) created.push({ finding, ...createdQueue.shift() });
    else failed.push({ finding, errors: { request: `HTTP ${response.status}` } });
  });
  return { created, failed };
}

/**
 * Files findings as work items in a project and records the link both ways.
 * Findings already filed are skipped. Returns `{ created: [{ findingId, key }], failed: [{ findingId, message }] }`.
 */
export async function fileFindings({ findings, test, website, projectId }) {
  const already = await filedIssues(findings.map((f) => f.id));
  const todo = findings.filter((f) => !already[f.id]);
  if (!todo.length) return { created: [], failed: [] };

  const issueTypeId = await pickIssueType(projectId);
  let { created, failed } = await bulkCreate(todo, (f) => fieldsFor(f, test, website, projectId, issueTypeId, true));

  // Some projects don't show Priority on the create screen. Retry those without it.
  const priorityProblems = failed.filter((x) => 'priority' in x.errors);
  if (priorityProblems.length) {
    const retry = await bulkCreate(
      priorityProblems.map((x) => x.finding),
      (f) => fieldsFor(f, test, website, projectId, issueTypeId, false),
    );
    created = [...created, ...retry.created];
    failed = [...failed.filter((x) => !('priority' in x.errors)), ...retry.failed];
  }

  await Promise.all(
    created.map(async ({ finding, id, key }) => {
      await kvs.set(findingKey(finding.id), { id, key });
      await asUser().requestJira(route`/rest/api/3/issue/${id}/properties/phanera`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ findingId: finding.id, testId: test.id, severity: finding.severity }),
      });
    }),
  );

  return {
    created: created.map(({ finding, key }) => ({ findingId: finding.id, key })),
    failed: failed.map(({ finding, errors }) => ({ findingId: finding.id, message: Object.values(errors).join(' ') || 'Jira refused this work item.' })),
  };
}

// ---- Re-tests (milestone 4) ---------------------------------------------------------------
// These run from a product event or a queue, where there is no signed-in person, so they act
// as the app (`asApp()`). They only touch work items that carry the `phanera` property, i.e.
// ones a Jira user filed from a Phanera finding.

/** A work item's status category ('new', 'indeterminate' or 'done') and its `phanera` property, if any. */
export async function getTrackedIssue(issueId) {
  const response = await asApp().requestJira(route`/rest/api/3/issue/${issueId}?fields=status&properties=phanera`);
  if (!response.ok) throw new Error(`Could not read work item ${issueId} (HTTP ${response.status}).`);
  const body = await response.json();
  return {
    id: body.id,
    key: body.key,
    statusCategory: body.fields?.status?.statusCategory?.key ?? null,
    phanera: body.properties?.phanera ?? null,
  };
}

/** Saves the `phanera` property (merging the new values into what's there). */
export async function updateIssueProperty(issueId, current, changes) {
  await asApp().requestJira(route`/rest/api/3/issue/${issueId}/properties/phanera`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...current, ...changes }),
  });
}

/**
 * Adds a comment shown in a coloured panel: panelType is 'info', 'success', 'warning' or 'error'.
 * `content` is a list of ADF paragraphs.
 */
export async function addPanelComment(issueId, panelType, content) {
  const response = await asApp().requestJira(route`/rest/api/3/issue/${issueId}/comment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ body: { type: 'doc', version: 1, content: [{ type: 'panel', attrs: { panelType }, content }] } }),
  });
  if (!response.ok) console.error('Could not comment on work item', issueId, response.status, await response.text());
}

/**
 * Moves a work item out of Done: to a "To Do" status if the workflow allows it, otherwise to an
 * "In Progress" one. Returns the new status name, or null if no such move is available.
 */
export async function reopen(issueId) {
  const response = await asApp().requestJira(route`/rest/api/3/issue/${issueId}/transitions`);
  if (!response.ok) return null;
  const { transitions = [] } = await response.json();
  const to = (category) => transitions.find((t) => t.to?.statusCategory?.key === category);
  const transition = to('new') ?? to('indeterminate');
  if (!transition) return null;
  const moved = await asApp().requestJira(route`/rest/api/3/issue/${issueId}/transitions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transition: { id: transition.id } }),
  });
  return moved.ok ? transition.to.name : null;
}
