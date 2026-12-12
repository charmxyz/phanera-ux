import "server-only";
import { chromium, type Browser } from "playwright-core";
import { Daytona } from "@daytonaio/sdk";
import { env } from "@/lib/env";
import { egressProxyServer } from "@/lib/validation/egress-proxy";

// Must match the installed playwright-core version: client and server versions are paired.
const PLAYWRIGHT_VERSION = process.env.PLAYWRIGHT_VERSION ?? "1.64.1";
const PORT = 3000;

export type BrowserHandle = {
  browser: Browser;
  kind: "daytona" | "local";
  release: () => Promise<void>;
};

export class BrowserUnavailableError extends Error {}

/**
 * Acquires an isolated browser for one test run. Resolution order:
 * - BROWSER_PROVIDER=daytona|local forces a backend.
 * - DAYTONA_API_KEY set → ephemeral Daytona sandbox running a Playwright server.
 * - BROWSER_PROVIDER=local is set in Dockerfile.worker, so the Railway worker launches
 *   headless Chromium from the Playwright base image.
 * - Development with ALLOW_LOCAL_BROWSER=true → local headless Chromium.
 * Each persona then gets its own BrowserContext (separate cookies/storage/navigation).
 */
export async function acquireBrowser(): Promise<BrowserHandle> {
  const forced = process.env.BROWSER_PROVIDER;
  const apiKey = env.daytonaApiKey();
  if (forced === "daytona" || (!forced && apiKey)) {
    if (!apiKey) throw new BrowserUnavailableError("BROWSER_PROVIDER=daytona but DAYTONA_API_KEY is not set.");
    return acquireDaytonaBrowser(apiKey);
  }
  if (forced === "local" || env.allowLocalBrowser()) {
    const browser = await launchLocalChromium();
    return { browser, kind: "local", release: () => browser.close() };
  }
  throw new BrowserUnavailableError(
    "No browser is available. Run tests on the Railway worker (BROWSER_PROVIDER=local), set DAYTONA_API_KEY, or set ALLOW_LOCAL_BROWSER=true in development.",
  );
}

/**
 * The only environment variables the test browser gets. By default Playwright hands Chromium
 * the worker's whole environment, service-role key and API keys included, and a page that
 * broke out of the renderer could read them from /proc/self/environ. Chromium needs none of them.
 */
const BROWSER_ENV_KEYS = ["PATH", "HOME", "LANG", "LC_ALL", "TZ", "TMPDIR", "XDG_RUNTIME_DIR", "XDG_CONFIG_HOME", "XDG_CACHE_HOME", "FONTCONFIG_PATH", "FONTCONFIG_FILE"];
function browserEnv(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of BROWSER_ENV_KEYS) if (process.env[k]) out[k] = process.env[k]!;
  return out;
}

/**
 * Whether Chromium's own sandbox works here. Playwright turns it off by default (`--no-sandbox`),
 * which means a browser bug triggered by a hostile page under test runs with the worker's
 * rights. Some containers don't allow the sandbox, so the first launch tries it and, if that
 * fails, every launch in this process runs without it and says so in the logs.
 */
let sandboxWorks: boolean | null = null;

async function launchLocalChromium(): Promise<Browser> {
  const options = {
    headless: true,
    env: browserEnv(),
    // Every request goes through a local proxy that refuses private and internal addresses,
    // so a page under test can't reach the worker's own network (see egress-proxy.ts).
    proxy: { server: await egressProxyServer() },
    args: [
      // Containers have a tiny /dev/shm; without this Chromium tabs crash under load.
      "--disable-dev-shm-usage",
      // WebRTC sends UDP straight past the proxy; allow only proxied traffic.
      "--force-webrtc-ip-handling-policy=disable_non_proxied_udp",
      "--webrtc-ip-handling-policy=disable_non_proxied_udp",
    ],
  };
  if (sandboxWorks !== false) {
    try {
      const browser = await chromium.launch({ ...options, chromiumSandbox: true });
      if (sandboxWorks === null) console.log("[browser] Chromium sandbox: on");
      sandboxWorks = true;
      return browser;
    } catch (e) {
      if (sandboxWorks === true) throw e; // it worked before, so this is some other failure
      sandboxWorks = false;
      console.warn("[browser] Chromium sandbox: OFF (this container doesn't allow it):", e instanceof Error ? e.message.split("\n")[0] : e);
    }
  }
  return chromium.launch({ ...options, chromiumSandbox: false });
}

async function acquireDaytonaBrowser(apiKey: string): Promise<BrowserHandle> {
  const daytona = new Daytona({ apiKey, apiUrl: env.daytonaApiUrl() });
  const sandbox = await daytona.create(
    {
      image: `mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-noble`,
      ephemeral: true, // deleted as soon as it stops
      autoStopInterval: 20, // hard stop if we crash before releasing
      labels: { app: "phanera", role: "browser" },
      resources: { cpu: 2, memory: 4 },
    },
    { timeout: 240 },
  );

  const release = async () => {
    try {
      await sandbox.delete();
    } catch (e) {
      console.error("[daytona] failed to delete sandbox", sandbox.id, e);
    }
  };

  try {
    await sandbox.process.createSession("pw");
    await sandbox.process.executeSessionCommand("pw", {
      command: `npx -y playwright@${PLAYWRIGHT_VERSION} run-server --port ${PORT} --host 0.0.0.0`,
      runAsync: true,
    });
    const preview = await sandbox.getPreviewLink(PORT);
    const wsEndpoint = preview.url.replace(/^http/, "ws");

    let lastErr: unknown;
    for (let attempt = 0; attempt < 30; attempt++) {
      try {
        const browser = await chromium.connect(wsEndpoint, {
          headers: { "X-Daytona-Preview-Token": preview.token },
          timeout: 15_000,
        });
        return { browser, kind: "daytona", release: async () => { await browser.close().catch(() => {}); await release(); } };
      } catch (e) {
        lastErr = e;
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
    throw new BrowserUnavailableError(`Browser server in sandbox did not become ready: ${String(lastErr)}`);
  } catch (e) {
    await release();
    throw e;
  }
}

const SANDBOX_BLOCK_PATTERNS = [/internet is restricted/i, /network access (is )?(restricted|blocked)/i];
const PROBE_URL = "https://example.com/";

async function probe(browser: Browser, url: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    try {
      const res = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20_000 });
      if (page.url().startsWith("chrome-error:")) return { ok: false, reason: "browser error page" };
      const text = (await page.textContent("body").catch(() => "")) ?? "";
      if (SANDBOX_BLOCK_PATTERNS.some((p) => p.test(text))) return { ok: false, reason: "sandbox network restriction page" };
      if (res && res.status() >= 500) return { ok: false, reason: `HTTP ${res.status()}` };
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: e instanceof Error ? e.message.split("\n")[0] : "navigation failed" };
    }
  } finally {
    await context.close().catch(() => {});
  }
}

/**
 * Checks, before any persona runs, that the browser can actually reach the target.
 * Distinguishes "our sandbox has no internet" from "the site refuses the sandbox",
 * so environment failures are refunded instead of producing bogus findings.
 */
export async function assertBrowserCanReach(browser: Browser, startUrl: string): Promise<void> {
  const target = await probe(browser, startUrl);
  if (target.ok) return;
  const control = await probe(browser, PROBE_URL);
  if (!control.ok) {
    throw new BrowserUnavailableError(
      `The test browser has no outbound internet access (${control.reason}). If you're on Daytona Tier 1 or 2, outbound traffic is restricted; upgrade your Daytona tier or use ALLOW_LOCAL_BROWSER=true in development.`,
    );
  }
  throw new BrowserUnavailableError(
    `The website could not be loaded from the test browser (${target.reason}). It may be blocking cloud or automated traffic.`,
  );
}
