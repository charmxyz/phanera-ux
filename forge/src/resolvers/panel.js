/**
 * Backend for the Phanera panel on Jira work items.
 *
 * For now it reports whether Phanera is connected and to which account. Later milestones
 * add the persona replay and the re-test button here.
 */
import Resolver from '@forge/resolver';
import { phaneraRequest, PHANERA_URL } from '../lib/phanera';

const resolver = new Resolver();

resolver.define('getConnection', async () => {
  const me = await phaneraRequest('/api/v1/me');
  if (me.ok) return { connected: true, account: me.data, phaneraUrl: PHANERA_URL };
  // "not_connected" means no key was ever saved; anything else means a saved key stopped working.
  return { connected: false, reason: me.code, message: me.message, phaneraUrl: PHANERA_URL };
});

export const handler = resolver.getDefinitions();
