/**
 * Backend for the app's settings page (Jira → Settings → Apps → Phanera).
 *
 * Only Jira admins can open that page, but every function here checks it again with the
 * signed-in user's own Jira permissions, so a crafted request from a non-admin is refused.
 */
import Resolver from '@forge/resolver';
import { asUser, route } from '@forge/api';
import { deleteApiKey, getApiKey, isValidKeyFormat, phaneraRequest, PHANERA_URL, saveApiKey } from '../lib/phanera';

const resolver = new Resolver();

/** True when the user calling the resolver is a Jira admin ("Administer Jira" permission). */
async function isJiraAdmin() {
  const response = await asUser().requestJira(route`/rest/api/3/mypermissions?permissions=ADMINISTER`);
  if (!response.ok) return false;
  const body = await response.json();
  return body?.permissions?.ADMINISTER?.havePermission === true;
}

const notAdmin = { ok: false, code: 'forbidden', message: 'Only Jira admins can change the Phanera connection.' };

/**
 * What the settings page shows when it opens: whether a key is stored and, if so, which
 * Phanera account it belongs to (fetched live, so a revoked key shows up at once).
 */
resolver.define('getSettings', async () => {
  if (!(await isJiraAdmin())) return notAdmin;
  const base = { ok: true, phaneraUrl: PHANERA_URL };
  if (!(await getApiKey())) return { ...base, connected: false };

  const me = await phaneraRequest('/api/v1/me');
  if (!me.ok) return { ...base, connected: true, account: null, problem: me.message };
  return { ...base, connected: true, account: me.data };
});

/**
 * Saves a new API key, but only after checking with Phanera that it works, so a typo
 * never leaves the app half-connected.
 */
resolver.define('connect', async ({ payload }) => {
  if (!(await isJiraAdmin())) return notAdmin;
  const apiKey = typeof payload?.apiKey === 'string' ? payload.apiKey.trim() : '';
  if (!isValidKeyFormat(apiKey)) {
    return { ok: false, code: 'invalid_format', message: 'That does not look like a Phanera API key. Keys start with "phn_".' };
  }

  const me = await phaneraRequest('/api/v1/me', { apiKey });
  if (!me.ok) return me;

  await saveApiKey(apiKey);
  return { ok: true, connected: true, account: me.data, phaneraUrl: PHANERA_URL };
});

/** Forgets the stored key. The key itself stays valid in Phanera until revoked there. */
resolver.define('disconnect', async () => {
  if (!(await isJiraAdmin())) return notAdmin;
  await deleteApiKey();
  return { ok: true, connected: false, phaneraUrl: PHANERA_URL };
});

export const handler = resolver.getDefinitions();
