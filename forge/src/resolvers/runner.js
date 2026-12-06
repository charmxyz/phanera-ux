/**
 * Backend for the full-page Phanera screen in Jira (Apps → Phanera), where people run tests.
 *
 * Each function forwards to Phanera's API with the site's stored key and passes the result
 * through as `{ ok: true, data }` or `{ ok: false, code, message }` (see lib/phanera.js).
 * Inputs from the browser are checked here before they are sent on, so a crafted request
 * can't reach other Phanera endpoints.
 */
import Resolver from '@forge/resolver';
import { phaneraRequest } from '../lib/phanera';

const resolver = new Resolver();

// Phanera ids are UUIDs. Checking the shape keeps ids from being used to build other paths.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const badId = { ok: false, code: 'invalid_request', message: 'That item could not be found.' };

/** Account summary, recent websites and recent tests: everything the start screen shows. */
resolver.define('getOverview', async () => {
  const [me, websites, tests] = await Promise.all([
    phaneraRequest('/api/v1/me'),
    phaneraRequest('/api/v1/websites'),
    phaneraRequest('/api/v1/tests?limit=8'),
  ]);
  if (!me.ok) return me;
  return {
    ok: true,
    data: {
      account: me.data,
      websites: websites.ok ? websites.data.websites : [],
      tests: tests.ok ? tests.data.tests : [],
    },
  };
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

/** Starts a test with a task (goal) and the chosen personas. */
resolver.define('startTest', async ({ payload }) => {
  if (!UUID.test(payload?.websiteId ?? '')) return badId;
  if (!Array.isArray(payload?.personas)) return { ok: false, code: 'invalid_request', message: 'Select at least one persona.' };
  return phaneraRequest('/api/v1/tests', {
    method: 'POST',
    body: { websiteId: payload.websiteId, goal: payload.goal, personas: payload.personas },
  });
});

/** A test's live state: each persona's progress and, when done, the findings summary. */
resolver.define('getTest', async ({ payload }) => {
  if (!UUID.test(payload?.id ?? '')) return badId;
  return phaneraRequest(`/api/v1/tests/${payload.id}`);
});

export const handler = resolver.getDefinitions();
