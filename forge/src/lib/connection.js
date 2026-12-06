/**
 * Connecting a Jira site to a Phanera account. Used by the settings page and by the Phanera
 * page's first-run screen, so both follow the same rules: only Jira admins can connect, and a
 * key is saved only after Phanera confirms it works.
 */
import { asUser, route } from '@forge/api';
import { isValidKeyFormat, phaneraRequest, saveApiKey } from './phanera';

/** True when the signed-in user is a Jira admin ("Administer Jira" permission). */
export async function isJiraAdmin() {
  const response = await asUser().requestJira(route`/rest/api/3/mypermissions?permissions=ADMINISTER`);
  if (!response.ok) return false;
  const body = await response.json();
  return body?.permissions?.ADMINISTER?.havePermission === true;
}

export const notAdmin = { ok: false, code: 'forbidden', message: 'Only Jira admins can change the Phanera connection.' };

/**
 * Checks the key with Phanera and saves it, so a typo never leaves the app half-connected.
 * Returns `{ ok: true, account }` or `{ ok: false, code, message }`.
 */
export async function connectWithKey(rawKey) {
  if (!(await isJiraAdmin())) return notAdmin;
  const apiKey = typeof rawKey === 'string' ? rawKey.trim() : '';
  if (!isValidKeyFormat(apiKey)) {
    return { ok: false, code: 'invalid_format', message: 'That does not look like a Phanera API key. Keys start with "phn_".' };
  }
  const me = await phaneraRequest('/api/v1/me', { apiKey });
  if (!me.ok) return me;
  await saveApiKey(apiKey);
  return { ok: true, account: me.data };
}
