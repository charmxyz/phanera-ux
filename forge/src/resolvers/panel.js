/**
 * Backend for the Phanera panel on Jira work items (the Apps button under the title).
 *
 * On a work item filed from a Phanera finding, the panel shows the evidence behind it: each
 * persona who hit the problem, their steps and screenshots, and the latest re-test. On any
 * other work item it shows whether the site is connected to Phanera.
 */
import Resolver from '@forge/resolver';
import { asUser, route } from '@forge/api';
import { phaneraRequest, PHANERA_URL } from '../lib/phanera';

const resolver = new Resolver();

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Which Phanera finding this work item came from (its `phanera` property), or null. */
async function phaneraProperty(issueId) {
  // As the user, so people only see this for work items they're allowed to view.
  const response = await asUser().requestJira(route`/rest/api/3/issue/${issueId}/properties/phanera`);
  if (!response.ok) return null; // 404: not filed from Phanera.
  const body = await response.json();
  return body.value ?? null;
}

async function connection() {
  const me = await phaneraRequest('/api/v1/me');
  if (me.ok) return { connected: true, account: me.data, phaneraUrl: PHANERA_URL };
  // "not_connected" means no key was ever saved; anything else means a saved key stopped working.
  return { connected: false, reason: me.code, message: me.message, phaneraUrl: PHANERA_URL };
}

/**
 * Everything the panel shows:
 *   { kind: 'finding', finding, test, website, personas, retest }  for a work item from a finding
 *   { kind: 'connection', ...connection }                           for any other work item
 *   { kind: 'error', message }                                      if the finding can't be loaded
 */
resolver.define('getPanel', async ({ context }) => {
  const issueId = context.extension?.issue?.id;
  const property = issueId ? await phaneraProperty(issueId) : null;
  if (!UUID.test(property?.findingId ?? '')) return { kind: 'connection', ...(await connection()) };

  const result = await phaneraRequest(`/api/v1/findings/${property.findingId}`);
  if (!result.ok) return { kind: 'error', message: result.message };
  return { kind: 'finding', ...result.data, retest: property.retest ?? null };
});

export const handler = resolver.getDefinitions();
