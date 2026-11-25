// /model/* URLs belonged to an earlier site on this domain. 410 Gone tells search engines
// to drop them from the index rather than keep retrying them as 404s.
export function GET() {
  return new Response("Gone", { status: 410, headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" } });
}
