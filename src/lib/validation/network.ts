import "server-only";
import { lookup as dnsLookup } from "node:dns";
import { lookup } from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { isIP, type LookupFunction } from "node:net";
import zlib from "node:zlib";
import { normalizeUrl } from "./url";

/** Blocks loopback, private, link-local, CGNAT, multicast and reserved ranges. */
export function isPrivateAddress(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  if (v === 6) {
    const s = ip.toLowerCase();
    if (s === "::" || s === "::1") return true;
    if (s.startsWith("::ffff:")) return isPrivateAddress(s.slice(7));
    // NAT64 (64:ff9b::/96) can reach IPv4 addresses, private ones included.
    if (s.startsWith("64:ff9b:")) return true;
    return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(s);
  }
  return true;
}

/** Names that never point at a public website, whatever DNS says. */
export function isInternalHostname(host: string): boolean {
  const h = host.toLowerCase().replace(/\.$/, "");
  return h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal");
}

export class UnsafeUrlError extends Error {}

const PRIVATE_DNS = "That domain resolves to a private or internal address.";

/**
 * A DNS lookup for sockets (`net.connect`, `http.request`) that refuses private addresses.
 * Because the socket connects to exactly the address checked here, a domain that answers
 * with a public address to one lookup and a private one to the next (DNS rebinding) can't
 * slip through between a check and the real connection.
 * Sockets skip `lookup` for IP literals, so callers must check those with `isPrivateAddress`.
 */
export const safeLookup: LookupFunction = (hostname, options, callback) => {
  if (isInternalHostname(hostname)) {
    callback(new UnsafeUrlError("Local and internal addresses can't be tested."), "", 4);
    return;
  }
  dnsLookup(hostname, { ...options, all: true, verbatim: true }, (err, addrs) => {
    if (err) return callback(err, "", 4);
    const list = addrs as { address: string; family: number }[];
    if (list.length === 0 || list.some((a) => isPrivateAddress(a.address))) {
      return callback(new UnsafeUrlError(PRIVATE_DNS), "", 4);
    }
    if (options.all) return (callback as unknown as (e: null, a: typeof list) => void)(null, list);
    callback(null, list[0].address, list[0].family);
  });
};

/**
 * Normalises a URL and refuses IP literals in private ranges, without touching DNS.
 * Returns the normalised URL and its bare hostname.
 */
function checkUrlShape(input: string): { url: string; host: string } {
  const n = normalizeUrl(input);
  if (!n.ok) throw new UnsafeUrlError(n.error);
  const host = new URL(n.url).hostname.replace(/^\[|\]$/g, "");
  if (isIP(host) && isPrivateAddress(host)) throw new UnsafeUrlError("That address isn't publicly reachable.");
  return { url: n.url, host };
}

/**
 * Validates scheme/host and resolves DNS, rejecting any non-public destination.
 * Use it for an early, friendly error. It does not protect a later connection by itself
 * (DNS can change in between): connect through `safeFetch` or `safeLookup` for that.
 */
export async function assertPublicUrl(input: string): Promise<string> {
  const { url, host } = checkUrlShape(input);
  if (isIP(host)) return url;
  let addrs: { address: string }[];
  try {
    addrs = await lookup(host, { all: true, verbatim: true });
  } catch {
    throw new UnsafeUrlError("We couldn't resolve that domain.");
  }
  if (addrs.length === 0 || addrs.some((a) => isPrivateAddress(a.address))) {
    throw new UnsafeUrlError(PRIVATE_DNS);
  }
  return url;
}

const UA =
  "Mozilla/5.0 (compatible; PhaneraBot/0.1; +https://www.phanera.com) AppleWebKit/537.36 (KHTML, like Gecko)";

type Hop = { status: number; location: string | null; contentType: string; body: string };

/** One request, no redirects, connecting only to the public address `safeLookup` approved. */
function requestOnce(url: string, timeoutMs: number, maxBytes: number): Promise<Hop> {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const lib = u.protocol === "https:" ? https : http;
    const signal = AbortSignal.timeout(timeoutMs);
    const req = lib.request(
      u,
      {
        method: "GET",
        lookup: safeLookup,
        signal,
        headers: {
          "user-agent": UA,
          accept: "text/html,application/xhtml+xml,text/plain,application/xml;q=0.9,*/*;q=0.5",
          "accept-encoding": "gzip, deflate, br",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const contentType = String(res.headers["content-type"] ?? "");
        if (status >= 300 && status < 400) {
          res.resume();
          return resolve({ status, location: res.headers.location ?? null, contentType, body: "" });
        }
        const enc = String(res.headers["content-encoding"] ?? "").toLowerCase();
        const stream =
          enc === "gzip" || enc === "x-gzip" ? res.pipe(zlib.createGunzip())
          : enc === "deflate" ? res.pipe(zlib.createInflate())
          : enc === "br" ? res.pipe(zlib.createBrotliDecompress())
          : res;
        const chunks: Buffer[] = [];
        let size = 0;
        let done = false;
        // The cap counts decoded bytes, so a small compressed bomb can't blow up memory.
        const finish = () => {
          if (done) return;
          done = true;
          resolve({ status, location: null, contentType, body: new TextDecoder().decode(Buffer.concat(chunks)) });
        };
        stream.on("data", (c: Buffer) => {
          if (done) return;
          const room = maxBytes - size;
          chunks.push(room < c.byteLength ? c.subarray(0, room) : c);
          size += c.byteLength;
          if (size >= maxBytes) {
            finish();
            req.destroy();
          }
        });
        stream.on("end", finish);
        stream.on("error", (e) => (done ? undefined : (done = true, reject(e))));
      },
    );
    req.on("error", (e) => reject(e));
    req.end();
  });
}

/**
 * GET that re-validates every redirect hop against the network policy, pins each connection
 * to the address it checked, enforces a timeout per hop and caps the body size.
 */
export async function safeFetch(
  url: string,
  { timeoutMs = 10_000, maxBytes = 3_000_000, maxRedirects = 5 } = {},
): Promise<{ url: string; status: number; contentType: string; body: string }> {
  let current = url;
  for (let hop = 0; hop <= maxRedirects; hop++) {
    current = checkUrlShape(current).url;
    const res = await requestOnce(current, timeoutMs, maxBytes);
    if (res.status >= 300 && res.status < 400) {
      if (!res.location) return { url: current, status: res.status, contentType: res.contentType, body: "" };
      current = new URL(res.location, current).toString();
      continue;
    }
    return { url: current, status: res.status, contentType: res.contentType, body: res.body };
  }
  throw new UnsafeUrlError("Too many redirects.");
}
