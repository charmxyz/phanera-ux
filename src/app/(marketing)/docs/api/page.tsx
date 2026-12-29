import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/contact";
import { SITE_URL } from "@/lib/blog";
import { CopyCodeButtons } from "../../blog/[slug]/copy-code";

export const metadata: Metadata = {
  title: "API reference",
  description:
    "The Phanera REST API: add a website, run AI usability tests with personas, and read the findings from your own scripts, CI or tools.",
  alternates: { canonical: "/docs/api" },
};

const BASE = `${SITE_URL}/api/v1`;

function Code({ children }: { children: string }) {
  return (
    <pre>
      <code>{children.trim()}</code>
    </pre>
  );
}

function Endpoint({ id, method, path }: { id: string; method: "GET" | "POST"; path: string }) {
  return (
    <h3 id={id}>
      <code>{method}</code> <code>{path}</code>
    </h3>
  );
}

const PERSONA_EXAMPLE = `{
  "name": "Maya",
  "role": "First-time buyer",
  "kind": "human",
  "context": "Comparing three tools on her phone during a commute.",
  "goal": "Wants to avoid paying for something she won't use.",
  "device": "mobile",
  "behaviour": "Skims headings, gives up on long forms.",
  "patience": "low",
  "success_criteria": "Knows what it costs and what she gets."
}`;

export default function Page() {
  return (
    <article className="py-16 sm:py-24">
      <header className="container-reading">
        <p className="mb-4 font-mono text-[11px] tracking-[0.22em] text-muted-foreground uppercase">Docs</p>
        <h1 className="text-3xl leading-[1.08] font-medium tracking-[-0.03em] sm:text-[2.75rem]">API reference</h1>
        <p className="mt-6 text-lg text-muted-foreground">
          Add a website, run usability tests with AI personas, and read the findings from your own code.
        </p>
      </header>

      <div id="api-docs" className="container-reading blog-prose mt-10">
        <h2 id="overview">Overview</h2>
        <p>
          The API is plain JSON over HTTPS. Anything that can send an HTTP request can use it: a script, a CI job, a
          Slack bot or an internal tool. The <Link href="/jira">Jira app</Link> is built on it.
        </p>
        <p>Base URL:</p>
        <Code>{BASE}</Code>
        <p>A test goes through four steps:</p>
        <ol>
          <li>
            <a href="#add-website">Add a website</a>. Phanera reads it and suggests tasks and personas.
          </li>
          <li>
            <a href="#start-test">Start a test</a> with a task (or let the personas explore) and some personas.
          </li>
          <li>
            <a href="#get-test">Check the test</a> until it finishes, usually in 5 to 15 minutes.
          </li>
          <li>
            <a href="#test-findings">Read the findings</a>.
          </li>
        </ol>

        <h2 id="authentication">Authentication</h2>
        <p>
          API access is on request: <a href="mailto:support@phanera.com?subject=Phanera%20API%20access">email support@phanera.com</a> with what you&apos;ll use it
          for, or use <strong>Request API access</strong> in <strong>Settings</strong>. Once it&apos;s on, create a key
          under <strong>Settings → API keys</strong>. It starts with <code>phn_</code> and is shown once. Send it as a
          bearer token:
        </p>
        <Code>{`curl ${BASE}/me \\
  -H "Authorization: Bearer $PHANERA_API_KEY"`}</Code>
        <p>A key acts as your account: it can see your websites and tests and spend your credits. So:</p>
        <ul>
          <li>
            Keep it on a server or in a CI secret. Never put it in front-end code or a public repo. The API doesn&apos;t
            accept requests from browsers.
          </li>
          <li>Use a separate key for each integration, so you can revoke one without breaking the others.</li>
          <li>
            Revoke a key in <strong>Settings → API keys</strong>. It stops working straight away.
          </li>
        </ul>

        <h2 id="credits">Credits and limits</h2>
        <ul>
          <li>A test with a task uses 1 credit. Letting the personas explore uses 3. A re-test is a test and uses credits the same way.</li>
          <li>Adding or re-scanning a website is free, but counts toward your plan&apos;s daily analysis limit.</li>
          <li>Your plan sets the number of personas per test. <a href="#website">Get a website</a> returns it.</li>
        </ul>
        <p>
          See <Link href="/pricing">pricing</Link> for each plan&apos;s credits. <a href="#me">GET /me</a> shows what you have
          left.
        </p>

        <h2 id="rate-limits">Rate limits</h2>
        <p>
          Each key can make 30 requests a minute. To allow more, choose 60, 120 or 300 next to the key in{" "}
          <strong>Settings → API keys</strong>. Keeping the limit low means a leaked or runaway key can&apos;t do much.
        </p>
        <p>Every response says where you stand:</p>
        <ul>
          <li><code>X-RateLimit-Limit</code>: requests allowed a minute</li>
          <li><code>X-RateLimit-Remaining</code>: requests left this minute</li>
          <li><code>X-RateLimit-Reset</code>: when the minute resets, in Unix seconds</li>
        </ul>
        <p>
          Over the limit, you get <code>429</code> with a <code>Retry-After</code> header in seconds. Wait that long and
          carry on. Checking a test every 10 to 30 seconds stays well within the default.
        </p>

        <h2 id="errors">Errors</h2>
        <p>Errors use standard HTTP status codes and one JSON shape:</p>
        <Code>{`{ "error": { "code": "rejected", "message": "You've used all 5 usability tests included in the Free plan." } }`}</Code>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Status</th>
                <th>Code</th>
                <th>Meaning</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>400</td>
                <td><code>invalid_request</code></td>
                <td>The body is missing or isn&apos;t a JSON object.</td>
              </tr>
              <tr>
                <td>400</td>
                <td><code>invalid_url</code></td>
                <td>The URL isn&apos;t a public http(s) address.</td>
              </tr>
              <tr>
                <td>400</td>
                <td><code>rejected</code></td>
                <td>The request is valid but can&apos;t go ahead, for example when you&apos;re out of credits. The message says why and is safe to show to people.</td>
              </tr>
              <tr>
                <td>401</td>
                <td><code>unauthorized</code></td>
                <td>The key is missing, wrong or revoked.</td>
              </tr>
              <tr>
                <td>404</td>
                <td><code>not_found</code></td>
                <td>The item doesn&apos;t exist or belongs to another account.</td>
              </tr>
              <tr>
                <td>429</td>
                <td><code>rate_limited</code></td>
                <td>The key is over its requests a minute. See <a href="#rate-limits">rate limits</a>.</td>
              </tr>
              <tr>
                <td>500</td>
                <td><code>internal</code></td>
                <td>Something failed on our side. Try again.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <h2 id="account">Account</h2>

        <Endpoint id="me" method="GET" path="/me" />
        <p>Who the key belongs to, the plan, and the credits left. Use it to check that a key works.</p>
        <Code>{`{
  "email": "you@example.com",
  "plan": "Startup",
  "websites": 3,
  "tests": { "used": 4, "allowance": 10, "remaining": 6, "period": "month" }
}`}</Code>
        <p>
          <code>period</code> is <code>month</code> on paid plans (starting from the day you subscribed) and <code>lifetime</code> on Free.
        </p>

        <h2 id="websites">Websites</h2>

        <Endpoint id="add-website" method="POST" path="/websites" />
        <p>Adds a website by URL and starts reading it. If you&apos;ve already added that domain and it has been analysed, you get the existing website back.</p>
        <Code>{`curl -X POST ${BASE}/websites \\
  -H "Authorization: Bearer $PHANERA_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{ "url": "https://example.com" }'`}</Code>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Field</th>
                <th>Type</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>url</code></td>
                <td>string</td>
                <td>Required. A public website. Localhost and private networks aren&apos;t supported. Pages behind a login need custom instructions, which are only in the dashboard.</td>
              </tr>
              <tr>
                <td><code>rescan</code></td>
                <td>boolean</td>
                <td>Read the site again even if it has been analysed. Counts toward the daily limit.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Returns <code>201</code> with <code>{`{ "websiteId": "…", "reused": false }`}</code>, or <code>200</code> with{" "}
          <code>{`"reused": true`}</code>.
        </p>

        <Endpoint id="list-websites" method="GET" path="/websites" />
        <p>Your websites, most recently updated first (up to 50).</p>
        <Code>{`{
  "websites": [
    { "id": "…", "url": "https://example.com", "domain": "example.com", "title": "Example", "status": "complete", "lastScannedAt": "2026-12-10T09:12:00Z" }
  ]
}`}</Code>

        <Endpoint id="website" method="GET" path="/websites/{id}" />
        <p>
          A website&apos;s analysis. While <code>status</code> is <code>queued</code>, <code>fetching</code>,{" "}
          <code>discovering</code>, <code>extracting</code> or <code>analysing</code>, check again every few seconds. It
          usually takes about a minute. You can start tests once it&apos;s <code>complete</code> or <code>partial</code>.
          If it&apos;s <code>failed</code>, <code>error</code> says why.
        </p>
        <Code>{`{
  "id": "…",
  "url": "https://example.com",
  "domain": "example.com",
  "title": "Example",
  "description": "Invoicing for freelancers.",
  "type": "SaaS",
  "status": "complete",
  "error": null,
  "lastScannedAt": "2026-12-10T09:12:00Z",
  "suggestedGoals": ["Find out how much the Pro plan costs", "Sign up for a free trial"],
  "suggestedPersonas": [ { "name": "Maya", "role": "First-time buyer", … } ],
  "limits": { "personasPerTest": 10, "plan": "Startup" },
  "tests": { "remaining": 6 }
}`}</Code>

        <h2 id="tests">Tests</h2>

        <Endpoint id="start-test" method="POST" path="/tests" />
        <p>Starts a test. Give the personas a task:</p>
        <Code>{`curl -X POST ${BASE}/tests \\
  -H "Authorization: Bearer $PHANERA_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "websiteId": "…",
    "goal": "Find out how much the Pro plan costs",
    "personas": [ …personas from suggestedPersonas… ]
  }'`}</Code>
        <p>Or let them explore the site and look for problems (3 credits):</p>
        <Code>{`{ "websiteId": "…", "mode": "explore", "personas": [ … ] }`}</Code>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Field</th>
                <th>Type</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>websiteId</code></td>
                <td>string</td>
                <td>Required. An analysed website.</td>
              </tr>
              <tr>
                <td><code>goal</code></td>
                <td>string</td>
                <td>The task, 5 to 500 characters. Required unless <code>mode</code> is <code>explore</code>.</td>
              </tr>
              <tr>
                <td><code>mode</code></td>
                <td>string</td>
                <td><code>explore</code> to roam freely. Leave it out to attempt the task.</td>
              </tr>
              <tr>
                <td><code>personas</code></td>
                <td>array</td>
                <td>Required. At least one, up to your plan&apos;s limit.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          The easiest way to get personas is to pass ones from <code>suggestedPersonas</code>. You can also edit them or
          write your own. Every field is required:
        </p>
        <Code>{PERSONA_EXAMPLE}</Code>
        <ul>
          <li><code>kind</code>: <code>human</code> or <code>ai_agent</code> (an AI assistant browsing for someone)</li>
          <li><code>device</code>: <code>desktop</code> or <code>mobile</code></li>
          <li><code>patience</code>: <code>low</code>, <code>medium</code> or <code>high</code></li>
          <li><code>goal</code> is why they care, not the task. Every persona attempts the test&apos;s task.</li>
        </ul>
        <p>
          Returns <code>201</code> with <code>{`{ "testId": "…", "reportUrl": "…" }`}</code>. The report URL opens the test
          in Phanera for anyone signed in to your account.
        </p>

        <Endpoint id="list-tests" method="GET" path="/tests" />
        <p>
          Your most recent tests. <code>?limit=</code> sets how many: 10 by default, up to 50.
        </p>
        <Code>{`{
  "tests": [
    { "id": "…", "title": "Find out how much the Pro plan costs", "goal": "…", "status": "complete", "websiteId": "…", "domain": "example.com", "createdAt": "…", "completedAt": "…" }
  ]
}`}</Code>

        <Endpoint id="get-test" method="GET" path="/tests/{id}" />
        <p>
          A test&apos;s progress and, once it finishes, the conclusion and a count of findings. Check every 10 to 30 seconds
          while <code>status</code> is <code>queued</code>, <code>running</code> or <code>evaluating</code>. It ends as{" "}
          <code>complete</code>, <code>partial</code> (some personas couldn&apos;t run, or the report couldn&apos;t be written;{" "}
          <code>error</code> says which) or <code>failed</code>.
        </p>
        <Code>{`{
  "id": "…",
  "title": "Find out how much the Pro plan costs",
  "status": "complete",
  "stopping": false,
  "error": null,
  "website": { "id": "…", "url": "https://example.com", "domain": "example.com" },
  "createdAt": "…", "startedAt": "…", "completedAt": "…",
  "sessions": [
    { "id": "…", "persona": { "name": "Maya", "role": "First-time buyer" }, "status": "completed", "outcome": "partial_success", "actions": 14, "currentActivity": null, "durationMs": 182000 }
  ],
  "conclusion": "Most personas found pricing, but the annual toggle hid the monthly price.",
  "topFixes": ["…"],
  "findings": { "total": 4, "bySeverity": { "critical": 0, "high": 1, "medium": 2, "low": 1 } },
  "reportUrl": "…"
}`}</Code>
        <p>
          A session&apos;s <code>outcome</code> is <code>success</code>, <code>partial_success</code>, <code>failed</code>,{" "}
          <code>abandoned</code>, <code>blocked</code> or <code>inconclusive</code>.
        </p>

        <h2 id="findings">Findings</h2>

        <Endpoint id="test-findings" method="GET" path="/tests/{id}/findings" />
        <p>A finished test&apos;s findings, most severe first. Each describes the problem, who hit it and where.</p>
        <Code>{`{
  "test": { "id": "…", "title": "…", "goal": "…", "reportUrl": "…" },
  "website": { "url": "https://example.com", "domain": "example.com" },
  "findings": [
    {
      "id": "…",
      "title": "Monthly price is hidden behind the annual toggle",
      "description": "…",
      "category": "Pricing",
      "severity": "high",
      "confidence": "confirmed",
      "impactedPersonas": ["Maya", "Tom"],
      "pageUrl": "https://example.com/pricing",
      "evidence": [ { "persona": "Maya", "step": 6, "note": "…", "sessionUrl": "…" } ]
    }
  ]
}`}</Code>
        <p>
          <code>severity</code> is <code>critical</code>, <code>high</code>, <code>medium</code> or <code>low</code>.{" "}
          <code>confidence</code> is <code>confirmed</code>, <code>likely</code> or <code>hypothesis</code>.
        </p>

        <Endpoint id="finding" method="GET" path="/findings/{id}" />
        <p>
          One finding with all of its evidence: each persona who hit it, every step they took, and screenshots. Screenshot
          links expire after an hour, so fetch the finding again rather than storing them.
        </p>
        <Code>{`{
  "finding": { "id": "…", "title": "…", "description": "…", "category": "…", "severity": "high", "confidence": "confirmed", "pageUrl": "…" },
  "test": { "id": "…", "title": "…", "goal": "…", "reportUrl": "…" },
  "website": { "domain": "example.com" },
  "personas": [
    {
      "name": "Maya", "role": "First-time buyer", "device": "mobile",
      "outcome": "partial_success", "summary": "…", "sessionUrl": "…",
      "evidence": [ { "step": 6, "note": "…", "screenshotUrl": "…" } ],
      "steps": [ { "step": 1, "action": "click", "target": "Pricing", "url": "…", "result": "…", "thought": "…", "error": null, "screenshotUrl": "…" } ]
    }
  ]
}`}</Code>

        <h2 id="retests">Re-tests</h2>
        <p>Once you&apos;ve fixed a finding, re-test it to check the problem is gone.</p>

        <Endpoint id="start-retest" method="POST" path="/findings/{id}/retest" />
        <p>
          Runs the original test&apos;s task again with the personas who hit the problem. It uses credits like any test.
          Returns <code>201</code> with <code>{`{ "testId": "…", "personas": ["Maya", "Tom"], "reportUrl": "…" }`}</code>.
          Keep the <code>testId</code>.
        </p>

        <Endpoint id="retest-verdict" method="GET" path="/findings/{id}/retest/{testId}" />
        <p>Whether the re-test has finished and, if so, whether the problem is still there:</p>
        <Code>{`{ "state": "running", "testStatus": "running", "reportUrl": "…" }
{ "state": "failed", "message": "…", "reportUrl": "…" }
{ "state": "done", "verdict": "fixed", "explanation": "…", "reportUrl": "…" }`}</Code>
        <p>
          <code>verdict</code> is <code>fixed</code>, <code>still_present</code> or <code>inconclusive</code>.{" "}
          <code>inconclusive</code> means the personas didn&apos;t reach that part of the site.
        </p>

        <h2 id="example">Example: test after every deploy</h2>
        <p>
          A Node.js script for CI that runs a test on your staging site and fails the build if it finds anything critical
          or high. Set <code>PHANERA_API_KEY</code> as a CI secret.
        </p>
        <Code>{`const API = "${BASE}";
const headers = { Authorization: \`Bearer \${process.env.PHANERA_API_KEY}\`, "Content-Type": "application/json" };
const call = async (path, body) => {
  const res = await fetch(API + path, body ? { method: "POST", headers, body: JSON.stringify(body) } : { headers });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error.message);
  return json;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const { websiteId } = await call("/websites", { url: "https://staging.example.com" });
let site = await call(\`/websites/\${websiteId}\`);
while (!["complete", "partial", "failed"].includes(site.status)) {
  await wait(5000);
  site = await call(\`/websites/\${websiteId}\`);
}
if (site.status === "failed") throw new Error(site.error);

const { testId } = await call("/tests", {
  websiteId,
  goal: "Sign up for a free trial",
  personas: site.suggestedPersonas.slice(0, site.limits.personasPerTest),
});
let test = await call(\`/tests/\${testId}\`);
while (["queued", "running", "evaluating"].includes(test.status)) {
  await wait(20000);
  test = await call(\`/tests/\${testId}\`);
}

const { critical, high } = test.findings.bySeverity;
console.log(test.conclusion, test.reportUrl);
if (critical + high > 0) process.exit(1);`}</Code>

        <h2 id="help">Help</h2>
        <p>
          Questions or something missing? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </div>
      <CopyCodeButtons containerId="api-docs" />
    </article>
  );
}
