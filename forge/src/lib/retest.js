/**
 * Milestone 4: when a work item filed from a Phanera finding moves to Done, Phanera re-tests it.
 *
 *   1. `onIssueUpdated` (a product event trigger) sees the work item move into a Done status,
 *      reads the `phanera` property to find which finding it came from, and asks Phanera to
 *      re-run that test's task with the personas who hit the problem. It comments that the
 *      re-test has started and queues a check for a minute later.
 *   2. `checkRetest` (a queue consumer) asks Phanera whether the re-test has finished. If not,
 *      it queues itself again a minute later. When it has, Phanera says whether the problem is
 *      still there: "fixed" leaves the work item in Done with a comment, "still present" comments
 *      and moves it back to To Do, "inconclusive" comments and leaves it alone.
 *
 * Forge storage keeps one record per work item being re-tested (`retest-<issueId>`), so a
 * work item that bounces in and out of Done doesn't start a second re-test while one runs.
 */
import { Queue } from '@forge/events';
import { kvs } from '@forge/kvs';
import { phaneraRequest } from './phanera';
import { addPanelComment, bold, getTrackedIssue, link, paragraph, reopen, text, updateIssueProperty } from './jira';

// The queue name must match `consumer.queue` in manifest.yml.
const queue = new Queue({ key: 'retest-checks' });

const CHECK_EVERY_SECONDS = 60;
// Tests normally finish in 5 to 15 minutes. Give up waiting (and say so) after this long.
const GIVE_UP_AFTER_MS = 90 * 60 * 1000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const recordKey = (issueId) => `retest-${issueId}`;

/** "Atlas", "Atlas and Marcus", "Atlas, Marcus and Priya". */
const listNames = (names) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

const queueCheck = (issueId, testId) => queue.push({ body: { issueId, testId }, delayInSeconds: CHECK_EVERY_SECONDS });

/** Product event handler for `avi:jira:updated:issue`. */
export async function onIssueUpdated(event) {
  // Most updates aren't status changes; skip them before making any calls.
  const statusChanged = (event.changelog?.items ?? []).some((item) => item.fieldId === 'status' || item.field === 'status');
  if (!statusChanged || !event.issue?.id) return;

  const issue = await getTrackedIssue(event.issue.id);
  if (issue.statusCategory !== 'done' || !UUID.test(issue.phanera?.findingId ?? '')) return;

  // Already re-testing this work item (it left Done and came back while the re-test runs).
  // A record older than the give-up time is left over from a check that never ran; start afresh.
  const running = await kvs.get(recordKey(issue.id));
  if (running && Date.now() - running.startedAt < GIVE_UP_AFTER_MS) return;

  const started = await phaneraRequest(`/api/v1/findings/${issue.phanera.findingId}/retest`, { method: 'POST', body: {} });
  if (!started.ok) {
    await addPanelComment(issue.id, 'warning', [paragraph(bold('Phanera could not re-test this. '), text(started.message))]);
    return;
  }

  const { testId, personas, reportUrl } = started.data;
  await kvs.set(recordKey(issue.id), { testId, findingId: issue.phanera.findingId, reportUrl, startedAt: Date.now() });
  await updateIssueProperty(issue.id, issue.phanera, { retest: { testId, state: 'running', startedAt: new Date().toISOString() } });
  await addPanelComment(issue.id, 'info', [
    paragraph(
      bold('Phanera is re-testing this. '),
      text(`${listNames(personas)} ${personas.length === 1 ? 'is' : 'are'} trying the same task again to check the problem is gone. This usually takes 5 to 15 minutes. `),
      link('Watch the re-test', reportUrl),
    ),
  ]);
  await queueCheck(issue.id, testId);
}

/** Queue consumer: checks one re-test and reports the result on the work item when it's done. */
export async function checkRetest(event) {
  const { issueId, testId } = event.body ?? {};
  const record = await kvs.get(recordKey(issueId));
  // The record is gone (already reported) or belongs to a newer re-test: nothing to do.
  if (!record || record.testId !== testId) return;

  const result = await phaneraRequest(`/api/v1/findings/${record.findingId}/retest/${testId}`);
  const finished = result.ok && result.data.state !== 'running';

  if (!finished) {
    if (Date.now() - record.startedAt < GIVE_UP_AFTER_MS) {
      // Still running, or Phanera was briefly unreachable: look again in a minute.
      if (!result.ok) console.warn('Re-test check failed, will retry', issueId, result.code, result.message);
      await queueCheck(issueId, testId);
      return;
    }
    await finish(issueId, record, 'warning', 'timed_out', [
      paragraph(bold('Phanera re-test did not finish in time. '), text('The work item stays as it is. '), link('Open the re-test', record.reportUrl)),
    ]);
    return;
  }

  const { state, verdict, explanation, message } = result.data;
  if (state === 'failed') {
    await finish(issueId, record, 'warning', 'failed', [
      paragraph(bold('Phanera re-test failed. '), text(`${message} The work item stays as it is. `), link('Open the re-test', record.reportUrl)),
    ]);
    return;
  }

  if (verdict === 'fixed') {
    await finish(issueId, record, 'success', 'fixed', [
      paragraph(bold('Phanera re-test: fixed. '), text(`${explanation} `), link('See the re-test', record.reportUrl)),
    ]);
  } else if (verdict === 'still_present') {
    const movedTo = await reopen(issueId);
    await finish(issueId, record, 'error', 'still_present', [
      paragraph(
        bold('Phanera re-test: still happening. '),
        text(`${explanation} `),
        text(movedTo ? `Moved back to ${movedTo}. ` : 'It could not be moved out of Done automatically. '),
        link('See the re-test', record.reportUrl),
      ),
    ]);
  } else {
    await finish(issueId, record, 'warning', 'inconclusive', [
      paragraph(bold("Phanera re-test couldn't confirm the fix. "), text(`${explanation} The work item stays in Done. `), link('See the re-test', record.reportUrl)),
    ]);
  }
}

/** Comments the outcome, records it on the work item, and clears the in-progress record. */
async function finish(issueId, record, panelType, outcome, content) {
  await addPanelComment(issueId, panelType, content);
  const issue = await getTrackedIssue(issueId).catch(() => null);
  if (issue?.phanera) {
    await updateIssueProperty(issueId, issue.phanera, {
      retest: { testId: record.testId, state: outcome, finishedAt: new Date().toISOString(), reportUrl: record.reportUrl },
    });
  }
  await kvs.delete(recordKey(issueId));
}
