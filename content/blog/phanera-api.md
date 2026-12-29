---
title: "The Phanera API Is Here"
description: "Run AI usability tests from your own code. The Phanera REST API adds websites, starts tests with AI personas, returns findings and re-tests fixes, from CI, scripts or internal tools."
date: 2026-12-11
keyword: "usability testing API"
---

Phanera now has a public REST API. Anything you can do in the dashboard (add a website, pick personas, run a usability test, read the findings, re-test a fix) you can now do from a script, a CI job or your own tools.

We built it for our [Jira app](/jira), which runs entirely on the API. Once it worked there, there was no reason to keep it to Jira.

## What you can do with it

- **Add a website.** Send a URL. Phanera reads the site and suggests tasks and AI personas, the same suggestions the dashboard shows.
- **Run a test.** Give the personas a task, such as "find out how much the Pro plan costs", or let them explore the site looking for problems.
- **Follow progress.** See each persona's status and what it's doing right now.
- **Read findings.** Get every problem the personas hit, most severe first, with the page, who hit it and the evidence.
- **See the evidence.** For any finding, get each persona's steps, their reasoning and the screenshots.
- **Re-test a fix.** Run the same task again with the personas who hit a problem, and get a verdict: fixed, still present or inconclusive.

The [API reference](/docs/api) covers every endpoint with request and response examples.

## What you can build with it

**A check on every deploy.** After staging deploys, run a test of your most important flow (sign-up, checkout, finding pricing) and fail the build if it turns up a critical or high-severity problem. A broken button or a confusing form gets caught before release, not after a week of lower conversions.

**Findings in your own tracker.** The Jira app files findings as work items. With the API you can do the same for Linear, GitHub Issues, Asana or a spreadsheet: post the findings wherever your team already decides what to fix.

**A Slack summary.** When a test finishes, post the conclusion, the number of findings by severity and a link to the report into a channel.

**Re-testing a backlog.** When someone closes a ticket that came from a finding, start a re-test and reopen the ticket if the problem is still there. That's what the Jira app does, and you can now do it anywhere.

## How it looks

API access is on request: email [support@phanera.com](mailto:support@phanera.com?subject=Phanera%20API%20access) with what you'll use it for. Once it's on, create a key in Phanera under **Settings → API keys**, then:

```bash
curl -X POST https://www.phanera.com/api/v1/websites \
  -H "Authorization: Bearer $PHANERA_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "url": "https://example.com" }'
```

That returns a `websiteId`. Once the site has been read (about a minute), start a test with the suggested personas:

```bash
curl -X POST https://www.phanera.com/api/v1/tests \
  -H "Authorization: Bearer $PHANERA_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "websiteId": "…", "goal": "Sign up for a free trial", "personas": [ … ] }'
```

Then check `GET /tests/{id}` until it finishes and read `GET /tests/{id}/findings`. The [reference](/docs/api#example) has a complete Node.js script that does all of this in CI.

## Credits and keys

The API uses the same credits as the dashboard: 1 per test with a task, 3 per exploration, and re-tests count as tests. There's no separate API plan, and it's available on Free and Startup. See [pricing](/pricing).

An API key acts as your account, so keep it on a server or in a CI secret, never in front-end code. Use a separate key for each integration so you can revoke one without touching the others. Each key starts at 30 requests a minute, and you can raise it up to 300 in Settings.

## Tell us what you need

If there's an endpoint you're missing, email us at [support@phanera.com](mailto:support@phanera.com).

AI personas don't replace research with real users. They do make it cheap to check a flow every time it changes, and the API lets that check run without anyone having to remember it.
