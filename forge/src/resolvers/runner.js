/**
 * Backend for the full-page Phanera screen in Jira (Apps → Phanera), where people run tests.
 *
 * Each function forwards to Phanera's API with the site's stored key and passes the result
 * through as `{ ok: true, data }` or `{ ok: false, code, message }` (see lib/phanera.js).
 * Inputs from the browser are checked here before they are sent on, so a crafted request
 * can't reach other Phanera endpoints.
 */
import Resolver from '@forge/resolver';
import { kvs } from '@forge/kvs';
import { phaneraRequest, PHANERA_URL } from '../lib/phanera';
import { connectWithKey, isJiraAdmin } from '../lib/connection';
import { fileFindings, filedIssues, listProjects } from '../lib/jira';

const resolver = new Resolver();

// Storage key for the project findings were last filed into (pre-selected next time).
const LAST_PROJECT = 'last-project-id';

// Storage key for the website each person is working on, so the page opens on it next time.
const currentWebsiteKey = (accountId) => `current-website-${accountId}`;

// Phanera ids are UUIDs. Checking the shape keeps ids from being used to build other paths.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const badId = { ok: false, code: 'invalid_request', message: 'That item could not be found.' };

/**
 * Account summary, websites, recent tests, and the website this person last worked on:
 * everything the start screen shows.
 */
resolver.define('getOverview', async ({ context }) => {
  const [me, websites, tests, currentWebsiteId] = await Promise.all([
    phaneraRequest('/api/v1/me'),
    phaneraRequest('/api/v1/websites'),
    phaneraRequest('/api/v1/tests?limit=30'),
    context.accountId ? kvs.get(currentWebsiteKey(context.accountId)) : null,
  ]);
  if (!me.ok) return me;
  return {
    ok: true,
    data: {
      account: me.data,
      websites: websites.ok ? websites.data.websites : [],
      tests: tests.ok ? tests.data.tests : [],
      currentWebsiteId: currentWebsiteId ?? null,
    },
  };
});

/** Remembers which website this person is working on (the page opens on it next time). */
resolver.define('setCurrentWebsite', async ({ payload, context }) => {
  if (!UUID.test(payload?.id ?? '') || !context.accountId) return badId;
  await kvs.set(currentWebsiteKey(context.accountId), payload.id);
  return { ok: true, data: null };
});

/**
 * For the first-run screen when the site isn't connected (or its key stopped working):
 * whether this person can connect it themselves, and where to get a key.
 */
resolver.define('getConnectState', async () => ({ ok: true, data: { isAdmin: await isJiraAdmin(), phaneraUrl: PHANERA_URL } }));

/** Connects the site from the first-run screen (Jira admins only; same rules as the settings page). */
resolver.define('connect', async ({ payload }) => {
  const result = await connectWithKey(payload?.apiKey);
  return result.ok ? { ok: true, data: result.account } : result;
});

/** Adds a website by URL (or reuses an analysed one) and starts its analysis if needed. */
resolver.define('scanWebsite', async ({ payload }) => {
  const url = typeof payload?.url === 'string' ? payload.url.trim() : '';
  if (!url) return { ok: false, code: 'invalid_request', message: 'Enter a website URL.' };
  return phaneraRequest('/api/v1/websites', { method: 'POST', body: { url, rescan: payload?.rescan === true } });
});

/** A website's analysis status, suggested tasks and personas. Polled while it scans. */
resolver.define('getWebsite', async ({ payload }) => {
  if (!UUID.test(payload?.id ?? '')) return badId;
  return phaneraRequest(`/api/v1/websites/${payload.id}`);
});

/**
 * Starts a test with the chosen personas: either with a task (`goal`, 1 credit) or, with
 * `mode: 'explore'`, letting them roam the site looking for problems (3 credits).
 */
resolver.define('startTest', async ({ payload }) => {
  if (!UUID.test(payload?.websiteId ?? '')) return badId;
  if (!Array.isArray(payload?.personas)) return { ok: false, code: 'invalid_request', message: 'Select at least one persona.' };
  const body =
    payload.mode === 'explore'
      ? { websiteId: payload.websiteId, mode: 'explore', personas: payload.personas }
      : { websiteId: payload.websiteId, goal: payload.goal, personas: payload.personas };
  return phaneraRequest('/api/v1/tests', { method: 'POST', body });
});

/** A test's live state: each persona's progress and, when done, the findings summary. */
resolver.define('getTest', async ({ payload }) => {
  if (!UUID.test(payload?.id ?? '')) return badId;
  return phaneraRequest(`/api/v1/tests/${payload.id}`);
});

/**
 * A finished test's findings, which of them are already work items, the projects the user
 * can file into, and the project used last time (so it's pre-selected).
 */
resolver.define('getFindings', async ({ payload }) => {
  if (!UUID.test(payload?.testId ?? '')) return badId;
  const result = await phaneraRequest(`/api/v1/tests/${payload.testId}/findings`);
  if (!result.ok) return result;
  try {
    const [filed, projects, lastProjectId] = await Promise.all([
      filedIssues(result.data.findings.map((f) => f.id)),
      listProjects(),
      kvs.get(LAST_PROJECT),
    ]);
    return { ok: true, data: { ...result.data, filed, projects, lastProjectId: lastProjectId ?? null } };
  } catch (error) {
    return { ok: false, code: 'jira_error', message: error.message };
  }
});

/**
 * Files the selected findings as work items in a project. The findings are re-read from
 * Phanera here, so what gets filed is what Phanera recorded, not what the browser sent.
 */
resolver.define('fileFindings', async ({ payload }) => {
  if (!UUID.test(payload?.testId ?? '')) return badId;
  const projectId = String(payload?.projectId ?? '');
  if (!/^\d+$/.test(projectId)) return { ok: false, code: 'invalid_request', message: 'Choose a Jira project.' };
  const wanted = new Set(Array.isArray(payload?.findingIds) ? payload.findingIds : []);
  if (!wanted.size) return { ok: false, code: 'invalid_request', message: 'Select at least one finding.' };

  const result = await phaneraRequest(`/api/v1/tests/${payload.testId}/findings`);
  if (!result.ok) return result;
  try {
    const { test, website, findings } = result.data;
    const outcome = await fileFindings({ findings: findings.filter((f) => wanted.has(f.id)), test, website, projectId });
    await kvs.set(LAST_PROJECT, projectId);
    return { ok: true, data: outcome };
  } catch (error) {
    return { ok: false, code: 'jira_error', message: error.message };
  }
});

export const handler = resolver.getDefinitions();
