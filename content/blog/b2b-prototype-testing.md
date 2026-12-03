---
title: "Testing a B2B Prototype When You Can't Get Time With Your Users"
description: "How domain-expert founders building specialist B2B software can test a prototype with AI personas when site managers, compliance officers and other busy users are hard to recruit. Persona template, realistic tasks, a re-test loop and a worked example."
date: 2026-12-03
keyword: "b2b prototype testing"
readingTime: 11
---

You spent years in the industry before you started building software for it. Maybe you ran sites, managed safety, or signed off audits. You know exactly what is broken about the way the work gets done today, and you have a prototype that fixes it.

The problem is testing it. The people you are building for are site managers, compliance officers, inspectors and plant supervisors. They are on site from seven, in meetings all afternoon and not interested in a 45-minute Zoom with a founder. The few who will give you time are doing you a favour, and you can only ask so many times.

This guide is for that situation: a specialist B2B product, still at the prototype stage, with users who are hard to reach. It shows how to use AI personas as stand-ins for those users, so you can check the design before you build it out and re-test after every change, and how to keep your real users for the questions only they can answer.

## Why specialist B2B users are so hard to test with

Consumer apps can recruit testers from a panel in an afternoon. Specialist B2B products usually cannot, for a few reasons:

- **There are not many of them.** There might be a few thousand compliance officers in your market, and testing panels rarely have them.
- **Their time is expensive and unpredictable.** A site manager's day is shaped by deliveries, weather and incidents. Sessions get cancelled at short notice.
- **You often know them personally.** Former colleagues are the easiest to recruit and the least likely to tell you a screen is confusing.
- **Every session spends goodwill.** If someone's first look at your product is a broken flow or a label that makes no sense, you have used up a session on a problem you could have found yourself.
- **The product changes faster than you can book sessions.** At the prototype stage, the design might change three times between one interview and the next.

The result is that many domain-expert founders either test with nobody or test with the same two friendly contacts, and then build out a design that has never been used by anyone who did not already know what it was supposed to do.

## What AI personas can and cannot check

An AI persona is an AI agent that uses your prototype in a real browser while acting as a specific person, with a goal, a context and a level of patience. It tries to complete a task and reports what it did, where it hesitated and where it got stuck. Our guide to [what an AI persona is](/blog/what-is-an-ai-persona) covers the basics.

For a specialist B2B prototype, it helps to be clear about the split:

| AI personas can check | Only real users can tell you |
|---|---|
| Whether someone new can find the main action without being shown | Whether the workflow matches how the job is actually done |
| Whether labels, buttons and menu names make sense in context | Whether they would trust the output in front of an auditor or client |
| Where a flow dead-ends, loops or loses what was entered | Whether this is a problem they would pay to fix |
| Whether the important information is visible without hunting | What they do today instead, and why it is hard to give up |
| Whether a fix actually fixed the problem, on every persona | The edge cases that only happen on a real site |
| How the same task goes on a phone and on a laptop | How the purchase decision gets made inside their company |

AI personas are good at the left-hand column: usability problems that come from the screen, not from deep domain judgement. That column is also where most prototype problems are, and where real users' time is most often wasted.

## Your advantage: you can write the persona

AI personas are only as good as their description. A persona called "busy professional" will behave like a generic web user and find generic problems. This is where being a domain expert matters. You have been the site manager or the compliance officer, or worked next to them for years. You know details that no persona generator will guess:

- what they are holding when they open the app
- which words they use for things, and which words annoy them
- what they are personally accountable for, and what they are afraid of getting wrong
- what they use today instead, such as a paper form, a spreadsheet or a WhatsApp group
- how long they will give a new tool before going back to the old way

Put that knowledge into the persona. The persona then carries your domain knowledge into every test, and runs it against the design without you being in the room explaining what things mean. That is the part you cannot do for yourself: you know too much about your own prototype to see it as a newcomer.

## A persona template for specialist B2B users

This is a version of the [persona-based testing](/blog/persona-based-testing) profile, with the fields that change behaviour in specialist B2B work:

```text
B2B PERSONA TEST PROFILE
Name and role: [e.g. Dave, site manager on a mid-size housing development]
What they are accountable for: [e.g. nobody gets hurt on his site, and the paperwork proves it]
What they are afraid of: [e.g. an HSE visit finding a gap in the records]
Where and how they work: [on site, walking between plots, phone in one hand]
Device: [phone / tablet / laptop at a desk]
What they use today: [paper inspection sheets photographed into WhatsApp]
Words they use: [near miss, toolbox talk, permit, RAMS; not "observation" or "ticket"]
Experience with software: [uses WhatsApp and email all day, avoids anything that needs training]
Patience: [low: five minutes, then back to paper]
Feels confident when: [he can show the record to his contracts manager without explaining it]
Task: [the exact wording given to the persona]
```

Two fields matter more than the rest:

- **Words they use.** Specialist software often fails on vocabulary. If your app says "Observation" and every site manager says "near miss", the persona should search for "near miss". Write the persona's words, not your product's words.
- **What they use today.** This sets the bar. The new flow has to be faster or safer than photographing a paper sheet into a group chat, or it will not be used. A persona that knows the alternative will judge you against it.

Most specialist products have two or three very different users. For a site safety product, that might be:

| Persona | Context | Patience | What they stress-test |
|---|---|---|---|
| **Site manager** | On site, on a phone, between other jobs | Low | Speed of logging something, tap targets, vocabulary, whether it works one-handed |
| **Compliance or H&S officer** | At a desk, reviewing records from several sites | High | Finding records, filtering, whether the evidence is complete enough to show an auditor |
| **Subcontractor supervisor** | First time using your app, invited by the main contractor | Low | Onboarding with no training, what they are being asked to do and why |

Set the site manager's device to mobile. A site tool that is only ever tested on a laptop is a tool that will be tested for the first time on site. Our guide to [mobile usability testing](/blog/mobile-usability-testing) covers what to look for.

## Write tasks from the real job

Tasks should be things the person actually has to do on a normal week, in their words, with a result you can check. Avoid tasks that describe your interface ("Use the Create Record button to add an Observation").

Good tasks for the site safety example:

- **Site manager:** "One of the lads nearly stepped off an unguarded edge on plot 14 this morning. Log it before you forget, with a photo."
- **Compliance officer:** "An auditor is coming on Thursday. Find every near miss from the Riverside site in the last month and check each one has been closed out."
- **Subcontractor supervisor:** "You've been sent a link to this app by the main contractor. Find out what they need from you before your team starts on Monday."

For more on wording tasks, see our guide to [usability testing scenarios](/blog/usability-testing-scenarios).

## Make the prototype testable

An AI persona needs something it can actually use. That changes what "prototype" has to mean:

- **A public link, not localhost.** Deploy a preview build somewhere reachable, such as a staging URL or a preview deployment.
- **No login wall.** Personas should not be typing real credentials. Add a demo mode that opens straight into a seeded account, or a link that signs into a demo user automatically.
- **Realistic data.** Seed the demo with data that looks like a real site: real-sounding plot numbers, subcontractor names, a few overdue items, one record with a missing photo. "Project 1" and "Lorem ipsum" make every screen look clear, because there is nothing to find.
- **Enough depth for the task.** The persona has to be able to finish the task. A form that saves nowhere is fine if it shows a realistic confirmation. A button that does nothing will be reported as a dead end, correctly.
- **Some mess.** Real accounts have duplicates, half-finished records and long names. Put a few in, so you see how the design copes.

Building a demo account is worth it for its own sake. You will reuse it for sales demos and for onboarding your first customers.

## The test, fix, re-test loop

At the prototype stage, testing is most useful as a loop you run after every meaningful change, not a one-off study.

1. **Fix the personas and tasks.** Write them once and keep them in a document. Use the same ones every round, so differences between rounds come from your changes, not from different testers.
2. **Run the test.** Every persona attempts its task on the current build.
3. **Read the sessions, not just the summary.** Look at where each persona hesitated and what it clicked first. The first click tells you what the screen suggests.
4. **Fix the top two or three problems.** Not ten. Small rounds make it obvious which change fixed what.
5. **Re-test with the same personas and tasks.** Check the problems are gone, and that the fix did not break something else.
6. **Keep a log.** One row per round makes progress visible and gives you something concrete to show investors and early customers.

```text
ROUND LOG
Round | Build / date | Changes since last round | Site manager | Compliance officer | Subcontractor | Top problems found
```

## Example: three rounds on a site safety prototype

Here is a hypothetical example. A former H&S manager is building a near-miss and inspection app for housebuilders. The prototype is a clickable web app with a seeded demo account, tested with the three personas and tasks above.

**Round 1**

| Persona | Result | What happened |
|---|---|---|
| Dave, site manager (mobile) | Failed | Looked for "near miss" in the menu. The app called it "New observation", hidden under a "+" icon in the corner. Gave up after opening three wrong screens. |
| Priya, compliance officer | Partial | Found the records list, but could not filter by site and date at the same time. Had to scroll and count. |
| Sam, subcontractor | Failed | Landed on a dashboard of charts with no explanation of what was expected of him. |

**Changes:** renamed "Observation" to "Near miss" everywhere, added a large "Log a near miss" button on the mobile home screen, and added a combined site and date filter.

**Round 2**

| Persona | Result | What happened |
|---|---|---|
| Dave | Success | Logged the near miss in under a minute. Unsure whether the photo had uploaded, because there was no thumbnail. |
| Priya | Success | Filtered correctly. Noticed one record with no close-out, but could not tell who it was assigned to. |
| Sam | Failed | Still landed on the dashboard. No change made for this persona yet. |

**Changes:** added a photo thumbnail after upload, showed the assignee on each record, and gave invited subcontractors a "What you need to do" page instead of the dashboard.

**Round 3**

| Persona | Result | What happened |
|---|---|---|
| Dave | Success | No hesitation. |
| Priya | Success | Found the open item and its assignee. Asked (in its reasoning) whether the record could be exported for the auditor. |
| Sam | Success | Saw two documents to upload and one induction to complete. |

Three rounds took an afternoon. None of these problems needed a site manager to find them, and if the founder had shown round 1 to a real one, the session would have been spent on the hidden "+" button.

Round 3 also produced the right question for a real user: *what does an auditor actually expect to see, and in what format?* That is a domain question, not a usability one, and it is exactly what the founder should take to the next real conversation.

## When to bring in real users

AI personas do not replace your real users. They change what you use them for. Use real sessions for:

- **The workflow itself.** Before you build out a flow, check that it matches how the job is done on real sites, with real exceptions.
- **Trust.** Would a compliance officer put their name to a record your app produced? Would a client accept it?
- **Value and price.** Whether this problem is worth paying to fix, and who in the company signs off the spend.
- **The open questions from your AI rounds.** Keep a list. Bring it to each real session.

A good rhythm is several AI rounds between each real session. By the time a real site manager sees the product, the obvious problems are gone, and their 20 minutes go on things only they know. Our guide to [synthetic users](/blog/synthetic-users) goes further into where simulated testing helps and where it fails, and [AI personas vs human testers](/blog/ai-personas-vs-human-testers-agent-seo) compares the two directly.

## Common mistakes

- **Generic personas.** "A busy construction professional" finds generic problems. Name the role, the device, the vocabulary and the alternative they use today.
- **Your words in the task.** If the task says "create an observation", you have told the persona where to look. Use the words your users use.
- **A perfect demo account.** Three tidy records hide every problem with lists, filters and long names. Seed realistic, messy data.
- **Changing personas between rounds.** If the personas or tasks change, you cannot tell whether the design got better. Keep them fixed and add new ones alongside.
- **Treating a pass as validation.** A persona completing a task means the screen is usable. It does not mean anyone wants the product.
- **Only testing on a laptop.** If your users work on site, test on a phone.

## Testing a B2B prototype with Phanera

[Phanera](/) runs AI personas through your website or prototype in a real browser and reports where each one got stuck. Point it at a public link to your prototype, such as a preview deployment with a demo mode, and describe your own personas with the role, context, vocabulary and patience you know from the industry. Set each persona's device to desktop or mobile, so the site manager tests on a phone while the compliance officer tests at a desk.

Each persona's session is recorded step by step, with screenshots and its reasoning, and every finding lists the personas it affected. After a change, run a new test with the same personas and task to check the fix. Personas never enter real credentials, so use a demo account that opens without a login. Your first five tests are free, with up to three AI personas each.

## FAQ

### How do I test a B2B prototype without access to users?

Write personas based on what you know about your users' roles, devices, vocabulary and current tools, give each one a realistic task from their job, and have AI personas attempt those tasks on a public link to your prototype. Fix the main problems and re-test with the same personas. Save your limited time with real users for questions about the workflow, trust and value.

### Can AI personas replace interviews with specialist users?

No. AI personas are good at finding usability problems: unclear labels, hidden actions, dead ends and confusing flows. They cannot tell you whether your workflow matches the real job, whether people would trust the output or whether they would pay for it. Use them so that real sessions are spent on those questions.

### How realistic are AI personas for niche industries?

They are as realistic as the description you give them. A persona with a specific role, device, vocabulary, accountability and current alternative behaves much more like the real user than a generic one. This is why domain-expert founders are well placed to use them: they can write that description from experience.

### What does my prototype need for AI persona testing?

A public URL, no login wall (use a demo mode with a seeded account), realistic data and enough working depth for each task to be completed. A clickable prototype built as a real web app works better than static images.

### How often should I re-test a prototype?

After every change that affects a task you are testing. Keep the personas and tasks the same between rounds, fix two or three problems at a time, and keep a short log of each round, so you can see what each change fixed.
