/**
 * Backend for the app's settings page (Jira → Settings → Apps → Phanera).
 *
 * Only Jira admins can open that page, but every function here checks it again with the
 * signed-in user's own Jira permissions, so a crafted request from a non-admin is refused.
 */
import Resolver from '@forge/resolver';
import { deleteApiKey, getApiKey, phaneraRequest, PHANERA_URL } from '../lib/phanera';
import { connectWithKey, isJiraAdmin, notAdmin } from '../lib/connection';

const resolver = new Resolver();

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
  const result = await connectWithKey(payload?.apiKey);
  if (!result.ok) return result;
  return { ok: true, connected: true, account: result.account, phaneraUrl: PHANERA_URL };
});

/** Forgets the stored key. The key itself stays valid in Phanera until revoked there. */
resolver.define('disconnect', async () => {
  if (!(await isJiraAdmin())) return notAdmin;
  await deleteApiKey();
  return { ok: true, connected: false, phaneraUrl: PHANERA_URL };
});

export const handler = resolver.getDefinitions();
