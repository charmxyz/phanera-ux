/**
 * Everything the Forge app needs to talk to Phanera.
 *
 * Phanera's public API lives at PHANERA_URL/api/v1 and is authenticated with a per-account
 * API key (`phn_…`) that a Jira admin pastes once on the app's settings page. The key is kept
 * in Forge's encrypted secret storage, never in plain storage and never sent to the browser.
 *
 * Forge only lets an app call hosts listed in manifest.yml under permissions.external.fetch,
 * so PHANERA_URL must match that list.
 */
import api from '@forge/api';
import { kvs } from '@forge/kvs';

export const PHANERA_URL = 'https://www.phanera.com';

// Storage key for the API key, in the secret (encrypted) part of Forge storage.
const API_KEY_SECRET = 'phanera-api-key';

// The same format Phanera's server checks: "phn_" followed by at least 20 URL-safe characters.
const API_KEY_FORMAT = /^phn_[A-Za-z0-9_-]{20,}$/;

export const isValidKeyFormat = (key) => typeof key === 'string' && API_KEY_FORMAT.test(key.trim());

export const getApiKey = () => kvs.getSecret(API_KEY_SECRET);
export const saveApiKey = (key) => kvs.setSecret(API_KEY_SECRET, key.trim());
export const deleteApiKey = () => kvs.deleteSecret(API_KEY_SECRET);

/**
 * Calls a Phanera API path, such as '/api/v1/me', and returns a plain object the resolvers
 * can pass straight to the UI:
 *   { ok: true, data }                 on success
 *   { ok: false, code, message }       on any failure, with a message a person can act on
 *
 * Pass `apiKey` to test a key before saving it; otherwise the stored key is used.
 */
export async function phaneraRequest(path, { method = 'GET', body, apiKey } = {}) {
  const key = apiKey ?? (await getApiKey());
  if (!key) return { ok: false, code: 'not_connected', message: 'Phanera is not connected yet.' };

  let response;
  try {
    response = await api.fetch(`${PHANERA_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    // Network failures (DNS, timeouts) end up here. Log them for `forge logs`, but keep the
    // message for the UI simple.
    console.error('Phanera request failed', method, path, error);
    return { ok: false, code: 'unreachable', message: 'Could not reach Phanera. Try again in a moment.' };
  }

  // Phanera always answers JSON; fall back to an empty object if something in between did not.
  const data = await response.json().catch(() => ({}));
  if (response.ok) return { ok: true, data };

  if (response.status === 401) {
    return { ok: false, code: 'unauthorized', message: 'Phanera did not accept the API key. It may have been revoked: create a new one in Phanera under Settings → API keys.' };
  }
  return {
    ok: false,
    code: data?.error?.code ?? `http_${response.status}`,
    message: data?.error?.message ?? `Phanera returned an error (HTTP ${response.status}).`,
  };
}
