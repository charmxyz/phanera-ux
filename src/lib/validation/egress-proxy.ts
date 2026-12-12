import "server-only";
import http from "node:http";
import net, { type AddressInfo } from "node:net";
import { isInternalHostname, isPrivateAddress, safeLookup } from "./network";

/**
 * A local HTTP proxy that every request from the test browser goes through, so pages under
 * test can't reach the worker or its private network (Railway's internal network, metadata
 * endpoints, ports on this machine).
 *
 * Why a proxy and not only Playwright's request routing: the browser does its own DNS lookup
 * after our route handler has checked a name, so a domain that switches between a public and a
 * private address (DNS rebinding) could pass the check and still connect inside. Behind a proxy
 * the browser never resolves names itself: the proxy resolves once, refuses private answers and
 * connects to exactly that address. It also covers what routing can't see, like WebSockets.
 *
 * Loopback (localhost, 127.0.0.1, [::1]) goes through the proxy too: Playwright adds
 * `<-loopback>` to Chrome's bypass list unless PLAYWRIGHT_DISABLE_FORCED_CHROMIUM_PROXIED_LOOPBACK
 * is set, so `refused` turns it away here. The route handler in persona-agent blocks it as well.
 */

function refused(host: string): boolean {
  const h = host.replace(/^\[|\]$/g, "");
  if (isInternalHostname(h)) return true;
  return net.isIP(h) !== 0 && isPrivateAddress(h);
}

function startProxy(): Promise<number> {
  const server = http.createServer((req, res) => {
    // Plain-http requests arrive with an absolute URL.
    let target: URL;
    try {
      target = new URL(req.url ?? "");
    } catch {
      res.writeHead(400).end();
      return;
    }
    if (target.protocol !== "http:" || refused(target.hostname)) {
      res.writeHead(403).end();
      return;
    }
    notePort(target.hostname, target.port || 80);
    const headers = { ...req.headers };
    delete headers["proxy-connection"];
    delete headers["proxy-authorization"];
    const upstream = http.request(
      { host: target.hostname.replace(/^\[|\]$/g, ""), port: target.port || 80, path: target.pathname + target.search, method: req.method, headers, lookup: safeLookup },
      (up) => {
        res.writeHead(up.statusCode ?? 502, up.headers);
        up.pipe(res);
      },
    );
    upstream.on("error", () => {
      if (!res.headersSent) res.writeHead(502);
      res.end();
    });
    req.pipe(upstream);
  });

  // https and WebSockets: a TCP tunnel to host:port.
  server.on("connect", (req, client: net.Socket, head) => {
    client.on("error", () => {});
    const m = /^(\[[^\]]+\]|[^:]+):(\d+)$/.exec(req.url ?? "");
    if (!m || refused(m[1])) {
      client.end("HTTP/1.1 403 Forbidden\r\n\r\n");
      return;
    }
    notePort(m[1], m[2]);
    const upstream = net.connect({ host: m[1].replace(/^\[|\]$/g, ""), port: Number(m[2]), lookup: safeLookup });
    let open = false;
    upstream.on("connect", () => {
      open = true;
      client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
      if (head.length) upstream.write(head);
      upstream.pipe(client);
      client.pipe(upstream);
    });
    upstream.on("error", () => {
      if (open) client.destroy();
      else if (client.writable) client.end("HTTP/1.1 502 Bad Gateway\r\n\r\n");
    });
    client.on("close", () => upstream.destroy());
  });

  server.on("clientError", (_e, socket) => socket.destroy());

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      server.unref();
      resolve((server.address() as AddressInfo).port);
    });
  });
}

/**
 * Pages may load from any port on a public host. Nothing is blocked (no customer site has been
 * seen needing one, but we don't record subresources), but a port other than 80/443 is logged
 * once per host and port, so port scanning from the worker would show up in the logs.
 */
const seenPorts = new Set<string>();
function notePort(host: string, port: string | number) {
  const p = String(port);
  if (p === "80" || p === "443") return;
  const key = `${host}:${p}`;
  if (seenPorts.has(key)) return;
  if (seenPorts.size > 5000) seenPorts.clear();
  seenPorts.add(key);
  console.warn(`[egress] uncommon port: ${key}`);
}

let port: Promise<number> | null = null;

/** The proxy's address (started on first use, one per process), for `chromium.launch({ proxy })`. */
export async function egressProxyServer(): Promise<string> {
  port ??= startProxy().catch((e) => {
    port = null;
    throw e;
  });
  return `http://127.0.0.1:${await port}`;
}
