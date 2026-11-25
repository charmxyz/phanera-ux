---
title: "How to Write a Usability Testing Report (Template and Example)"
description: "How to write a usability testing report: what to include, summative vs formative reports, the Common Industry Format, a copyable template and a filled-in example."
date: 2026-11-10
updated: 2026-11-25
keyword: "usability testing report"
readingTime: 12
---

A usability testing report is a short document that turns what happened in your test sessions into decisions your team can act on. A good one answers three questions fast: what did we test, what went wrong, and what should we fix first. A bad one is a 40-page transcript dump that nobody opens after the meeting.

This guide covers what to put in a usability testing report, the difference between formative and summative reports, how to write findings people trust, how to rate severity, a template you can copy and a filled-in usability test report example. It works whether your sessions were with real participants or with AI personas.

## What a usability testing report is for

The report is not a record of everything that happened. It exists to change what the team builds next. That means its real readers are a product manager deciding priorities, a designer deciding what to rework and an engineer estimating fixes. Each of them wants different detail, so the report should be layered: a one-page summary on top, evidence underneath for anyone who wants to check it.

Keep that purpose in mind and most decisions become easy. If a section does not help someone decide what to fix, cut it or move it to an appendix.

## Summative vs formative usability test reports

A **formative** usability test report helps you improve a design while it is still changing: it finds problems and says what to fix. A **summative** usability test report measures how usable a finished or near-finished design is, usually against a target or a previous version: it reports numbers and says whether the design passed. Most rounds of testing are formative, so most of this guide is about formative reports, but the difference changes what goes in the report.

| | Formative report | Summative report |
|---|---|---|
| Question it answers | What is wrong, and what should we fix? | How usable is it, and did it meet the target? |
| When | During design and development | Before launch, after a redesign, or to benchmark |
| Participants | Usually 5 to 8 per round | Usually 20 or more, so the numbers are stable |
| Leads with | Findings ranked by severity | Metrics: completion rate, time on task, errors, satisfaction |
| Evidence | Observations, quotes, screenshots | Measurements, with sample sizes and success criteria |
| Format | Whatever your team will read | Often the Common Industry Format (ISO/IEC 25062) |

In practice the two overlap. A summative report still needs to explain *why* a task missed its target, and a formative report is stronger with a completion rate next to each task.

### How to write a summative usability test report

1. **Set success criteria before testing.** For each task, define what counts as success and the target, for example "80% complete the task unaided in under two minutes". Deciding afterwards makes every result look fine.
2. **Lead with the verdict.** The summary should say which tasks met their targets, the overall satisfaction score (often a [SUS score](/blog/usability-testing-template#5-sus-questionnaire-template-and-scoring-guide)) and the recommendation: ship, fix something first, or retest.
3. **Report every number with its sample size.** Write "17 of 20 (85%)", not "85%". With 20 or more participants, add a confidence interval for completion rates so readers can see how precise the result is.
4. **Compare against something.** A target, the previous version or a competitor. A number on its own does not tell anyone whether to worry.
5. **Explain the misses.** For each task below target, describe what people did, with the same evidence you would use in a formative finding.

Our [usability testing metrics](/blog/usability-testing-metrics) guide covers how to calculate each measure, and the [usability testing template](/blog/usability-testing-template#summative-usability-test-report-template) kit has a copyable summative report template.

### The Common Industry Format (CIF) for usability test reports

The Common Industry Format is a standard structure for summative usability test reports. It was first published in the US as ANSI/INCITS 354-2001 and adopted internationally as **ISO/IEC 25062:2006**. It was designed so that someone comparing products, such as a procurement team, could read usability results from different suppliers in the same shape and trust that they were measured in a similar way.

A CIF report measures usability in the three parts defined by ISO 9241-11, **effectiveness** (did people complete the task?), **efficiency** (how much time or effort did it take?) and **satisfaction** (how did they rate it?), and includes enough method detail for someone else to repeat the test. Its main sections are:

1. **Title page** with the product, version, dates and who ran the test.
2. **Executive summary** of the results.
3. **Introduction:** a full description of the product and the objectives of the test.
4. **Method:** the participants, the tasks, the test environment and equipment, the procedure and instructions given, and the metrics used.
5. **Results:** how the data was analysed, then the performance and satisfaction results.
6. **Appendices:** questionnaires, participant instructions and other supporting material.

You do not need the full CIF for everyday testing. It is worth following when a report will be compared with others, used in a buying decision or reviewed by people outside the team. For a formative round, borrowing its discipline about describing the method is enough.

## What to include

| Section | What goes in it | Length |
|---|---|---|
| Summary | The 3 to 5 most important findings and the recommended next step | Half a page |
| What we tested | Product, version or URL, date, tasks, participants or personas | A short list |
| Results by task | Completion rate, time or steps, and where people got stuck | A table |
| Findings | Each problem, its evidence, severity and a recommendation | The bulk of the report |
| What worked | Things people did easily, so nobody "fixes" them | A few bullets |
| Next steps | Owners, and what to retest | A short list |
| Appendix | Full task wording, raw notes, recordings | As long as needed |

### Summary first

Write the summary last, but put it first. Many readers will read only this part. Lead with the single biggest problem in plain language, for example: "4 of 5 participants could not find pricing from the home page because the link is hidden in the footer." Then list the other top findings in order of severity, and end with one clear recommendation.

### What you tested

Readers need context to judge the findings. Note the exact URL or build, the date, the tasks as you worded them, and who took part. If you tested with AI personas, say so and describe them. If you need help writing the tasks themselves, see our guide to [usability testing scenarios](/blog/usability-testing-scenarios).

### Results by task

A simple table makes patterns obvious at a glance:

| Task | Completed | Average steps | Main sticking point |
|---|---|---|---|
| Find the price of the Startup plan | 1 of 5 | 11 | Pricing link only in footer |
| Sign up for a free account | 5 of 5 | 4 | None |
| Invite a teammate | 2 of 5 | 9 | "Members" label not recognised |

Completion rate is the most useful number in the report. Time on task and number of steps help too, but only next to what caused the delay. Our guide to [usability testing metrics](/blog/usability-testing-metrics) covers how to calculate each one and how many participants you need.

## How to write a finding

Each finding should stand on its own, so someone can copy it into a ticket. Use the same structure every time:

1. **What happened.** Describe the behaviour, not your interpretation. "Participants scrolled the home page twice, then opened the menu looking for pricing."
2. **Evidence.** How many people hit it, plus a screenshot, a quote or a timestamp in the recording.
3. **Why it matters.** The impact on the task or the business. "Visitors who cannot see the price are unlikely to start a trial."
4. **Severity.** See the scale below.
5. **Recommendation.** A concrete suggestion, not a full redesign. "Add Pricing to the main navigation."

Separate what you saw from what you think it means. "Three participants hesitated on the plan selector" is a fact. "The plan selector is confusing" is an interpretation. Both belong in the report, but readers should be able to tell which is which.

## Rating severity

A severity scale stops every finding looking equally urgent. Keep it to four levels and define them in the report so everyone uses them the same way:

| Severity | Meaning | Example |
|---|---|---|
| Critical | Stops people completing a key task | Checkout button does nothing on mobile |
| High | Many people struggle or need several attempts | Pricing hard to find from the home page |
| Medium | Causes delay or doubt, but people recover | Unclear label on a settings tab |
| Low | Cosmetic or rare | Inconsistent capitalisation in buttons |

Base severity on two things: how many people hit the problem, and how badly it blocked them. A problem one person hit that completely stopped them can still be critical if the task is core to your product.

## Common mistakes

- **Too long.** If your summary is longer than a page, it is not a summary.
- **No evidence.** Findings without a screenshot, quote or count are easy to dismiss in a prioritisation meeting.
- **Solutions disguised as findings.** "We need a new navigation" is a recommendation. Lead with the problem it solves.
- **Only bad news.** Listing what worked protects good design from being changed for no reason.
- **No owner.** A report with no next steps becomes a document people agree with and forget.

## A usability testing report template

Copy this structure and fill it in:

```text
USABILITY TESTING REPORT: [Product / page], [date]

SUMMARY
- Biggest problem: [one sentence, with how many people it affected]
- Other top findings: [2 to 4 bullets, highest severity first]
- Recommendation: [the one thing to do next]

WHAT WE TESTED
- URL / build:
- Tasks: [exact wording]
- Participants / personas: [number and short description]

RESULTS BY TASK
| Task | Completed | Avg steps or time | Main sticking point |

FINDINGS
[Finding title] - Severity: [Critical / High / Medium / Low]
- What happened:
- Evidence: [count, screenshot, quote, timestamp]
- Why it matters:
- Recommendation:

WHAT WORKED
- 

NEXT STEPS
- [Fix] - owner - retest by [date]

APPENDIX
- Task scripts, raw notes, recordings
```

If you are still planning the sessions, pair this template with our list of [usability testing questions](/blog/usability-testing-questions) so the report has the evidence it needs. For the test plan, session script, note sheet and a summative report version, see our [usability testing template](/blog/usability-testing-template) kit.

## Usability test report example

Here is the template filled in for a hypothetical project management tool, Trackwell, after a formative round with five participants. It is short on purpose: the summary fits on half a page, every finding has a count and evidence, and every next step has an owner and a date.

```text
USABILITY TESTING REPORT: Trackwell website, 18 November

SUMMARY
- Biggest problem: 4 of 5 participants could not find pricing from the
  home page. The only link is in the footer.
- Other top findings:
  - High: 3 of 5 did not recognise "Members" as the place to invite a
    colleague.
  - Medium: 2 of 5 thought the free trial needed a card, because the
    sign-up button says "Start subscription".
  - Low: plan names (Seed, Grove, Forest) do not say who each plan is for.
- Recommendation: add Pricing to the main navigation before the campaign
  launches on 2 December, then retest the pricing task.

WHAT WE TESTED
- URL / build: trackwell.example, production, 18 November
- Tasks:
  1. "Find out how much Trackwell would cost for a team of 12."
  2. "Sign up for a free account."
  3. "Invite a colleague to your workspace."
- Participants: 5 team leads at companies of 10 to 50 people, none of
  whom had used Trackwell. Moderated, remote, desktop, 30 minutes each.

RESULTS BY TASK
| Task             | Completed | Avg steps | Main sticking point            |
| Find pricing     | 1 of 5    | 11        | Pricing link only in footer    |
| Sign up          | 5 of 5    | 4         | Hesitation over "subscription" |
| Invite colleague | 2 of 5    | 9         | "Members" label not recognised |

FINDINGS
1. Pricing is hard to find from the home page - Severity: Critical
- What happened: participants scrolled the home page twice, opened the
  menu, then searched the help centre. The one success found the footer
  link after 3 minutes.
- Evidence: 4 of 5 failed. P2: "If they hide the price, I assume it's
  expensive." Recording: P1 04:10, P2 02:45, P4 06:20.
- Why it matters: the campaign sends budget owners to the home page, and
  price is the first thing they look for.
- Recommendation: add Pricing to the main navigation and a "See pricing"
  link in the hero.

2. "Members" is not recognised as the place to invite people - Severity: High
- What happened: participants looked under Settings and Profile first.
  Two gave up.
- Evidence: 3 of 5 failed or needed a hint. P5: "Members of what?"
- Why it matters: teams that never invite anyone rarely convert to paid.
- Recommendation: rename the tab "Invite people", or add an Invite button
  to the workspace header.

WHAT WORKED
- Sign-up form: all 5 finished it in under a minute.
- Product screenshots on the home page: everyone could explain what
  Trackwell does after 30 seconds.

NEXT STEPS
- Pricing in main navigation - Priya (design) - retest by 29 November
- Rename "Members" - Tom (engineering) - retest by 6 December
- Sign-up button to "Start free trial" - Priya - ship this week
```

The pricing finding is rated Critical rather than High even though one person succeeded, because the task is core to the campaign and the other four could not recover on their own.

## Reporting on AI usability tests

The same structure works for tests run with AI personas, with two extra points. First, say clearly that the sessions were simulated, and describe each persona's goal and context so readers can judge how realistic the behaviour was. Second, check every high-severity finding against the screenshots or replay before it goes in the report. Mechanical problems, such as a broken link or a hidden button, are easy to confirm. Claims about how people would feel are not, and they should be marked as questions for research with real users. Our guide to [AI usability testing](/blog/ai-usability-testing) covers where simulation is reliable and where it is not.

[Phanera](/) produces this kind of report automatically: personas attempt your tasks in a real browser, an independent AI reviewer checks the sessions, and you get findings ranked by severity with screenshots and step-by-step replays. Your first five tests are free, and you can share the report with your team using a single link.

## FAQ

### How long should a usability testing report be?

Most readers only need one page: the summary and the top findings. Put detailed findings after that and raw notes in an appendix. Five to ten pages in total is plenty for most rounds of testing.

### What is the difference between a usability testing report and a research report?

A usability testing report evaluates whether people can use a specific interface to complete specific tasks. A broader research report might cover needs, motivations or market questions, using methods like interviews or surveys. See our overview of [user research methods](/blog/user-research-methods) for how they fit together.

### Should I include video clips?

Yes, when you can. A 20-second clip of someone failing to find a button convinces people faster than any paragraph. Link clips or timestamps from each finding rather than embedding everything in the document.

### How many findings should a report have?

As many as you found, but the summary should highlight no more than five. If everything is a priority, nothing is.

### What is a summative usability test report?

A summative usability test report measures how usable a product is, usually against targets or a previous version. It leads with metrics such as task completion rate, time on task, errors and a satisfaction score like SUS, gives each number with its sample size, and then explains the tasks that missed their targets. Formal summative reports often follow the Common Industry Format (ISO/IEC 25062).

### What is the difference between a formative and a summative usability report?

A formative report finds problems to fix while a design is still changing, and leads with findings ranked by severity. A summative report measures whether a finished design meets its usability targets, and leads with metrics from a larger group of participants.

### What is the Common Industry Format for usability test reports?

The Common Industry Format (CIF) is a standard structure for summative usability test reports, first published as ANSI/INCITS 354-2001 and then as ISO/IEC 25062:2006. It describes the product, test objectives, participants, tasks, test environment and procedure, then reports effectiveness, efficiency and satisfaction results, so that reports from different teams or suppliers can be compared.

### Who should write the usability testing report?

Whoever ran or watched the sessions, ideally soon afterwards while details are fresh. Reviewing the draft with a designer and an engineer before sharing it widely helps make the recommendations realistic.
