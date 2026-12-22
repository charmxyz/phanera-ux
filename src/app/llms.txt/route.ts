import { getAllPosts, SITE_URL } from "@/lib/blog";

// A plain-text guide to the site for AI assistants (https://llmstxt.org). Built from the blog posts on disk.
export function GET() {
  const posts = getAllPosts()
    .map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.description}`)
    .join("\n");
  const body = `# Phanera

> Phanera is an AI usability testing platform. AI personas (synthetic users with a goal, context, behaviour and patience) attempt real tasks on a public website in a real browser. Phanera then reports task outcomes, session replays with each persona's reasoning, and prioritised usability findings, plus an AI accessibility check of whether AI assistants can find, read and use the site.

- Free plan: 5 usability tests, up to 3 AI personas per test. Startup plan: £25/month for 10 tests a month, up to 10 AI personas per test.
- Works on any public website. Localhost and private networks are not supported. On the Startup plan, custom instructions let personas log in with a test account, fill in forms and follow exact steps. Personas never make payments.
- AI personas complement research with real users; they do not replace it.
- Phanera is open source and can be self-hosted.

## Product

- [Home](${SITE_URL}/): what Phanera does, how a test works, example findings and FAQ
- [Pricing](${SITE_URL}/pricing): plans and limits
- [Self-host Phanera](${SITE_URL}/self-host): run the open-source app on your own infrastructure
- [API reference](${SITE_URL}/docs/api): REST API to add websites, run usability tests with AI personas, read findings and re-test fixes
- [Phanera for Jira](${SITE_URL}/jira): run tests from Jira and file findings as work items

## Guides

${posts}
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
