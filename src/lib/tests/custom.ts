/** Custom instructions (Startup): limits shared by the test form and the server. Client-safe. */
export const CUSTOM_MAX_CHARS = 1000;

/** What a test's configuration says about its instructions. `data` is encrypted and removed once the test starts. */
export type StoredCustom = { used: true; data?: string };

export function usedCustomInstructions(configuration: unknown): boolean {
  return Boolean((configuration as { custom?: StoredCustom } | null)?.custom?.used);
}
