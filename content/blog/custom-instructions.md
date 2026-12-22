---
title: "Custom Instructions: Test What's Behind the Login"
description: "Give AI personas a test account, form details or exact steps in your own words. How to run usability tests on logged-in pages, sign-up forms and onboarding with Phanera."
date: 2026-12-22
keyword: "usability testing behind login"
---

Until now, Phanera's personas stopped at your login page. For a lot of products that's where the interesting part starts: onboarding, settings, the dashboard people pay for.

With **custom instructions**, you can give personas a test account, details for a form or exact steps to follow. They're available on the [Startup plan](/pricing).

## How it works

When you create a test, turn on **Custom instructions** and write what you want in plain language:

> Log in with username demo@acme.com and password Test1234. Then create a project called Spring launch and invite a teammate.

You don't need to know what the fields are called. "Username", "user", "login" or "email" all work, because each persona looks at the page and matches your details to the boxes it finds.

Everything else is the same. Each persona still has its own motivation and patience, so you see how different people cope with the same screens, with a replay and findings for each one.

## What to use it for

**Onboarding.** Log in to a new, empty account and ask personas to reach the first useful moment. Empty screens are where new users give up.

**Sign-up forms.** Give personas a name, a company and a test email, and see which field makes them hesitate.

**A key task in your product.** "Export last month's report as a CSV." If personas can't find the button, some of your customers can't either.

**Contact and demo forms.** Check that the form sends and that the message afterwards says what happens next.

## Writing good instructions

- **Say where to stop.** "Stop when you see the confirmation page."
- **Keep it to one flow.** A persona has up to 30 actions, and logging in uses three or four of them.
- **Give every detail the form needs.** If something is missing, personas fill in obviously fake data.
- **Leave out how to do it.** "Invite a teammate" tells you whether people can find it. "Click Settings, then Team, then Invite" doesn't.

## What happens to your password

We built this expecting people to paste passwords into it, so:

- The password is separated from your instructions before the test runs. **Personas only see a placeholder**, and the browser types the real value.
- It's only typed into a password box, and only on the website you're testing. If a page asks for it anywhere else, it isn't entered.
- It's encrypted while the test waits to start, then deleted from our database when it does.
- It's hidden in screenshots, steps and reports.

Other details, such as a username or company name, can appear in screenshots and in any report you share. **Always use a test account**, not your own.

## What personas still refuse

- Pay for anything or type card details.
- Click a button that clearly deletes something or closes an account.
- Leave the website you're testing, which includes "Sign in with Google".
- Get past a CAPTCHA or a two-step code. For a test account, turn these off or use a staging site.
- Send more than five forms each.

Your details are shared by every persona in the test. If the task is signing up, run it with one persona, or the others will be told the email is already registered.

Custom instructions are deleted when a test starts, so the automatic re-test in [Jira](/jira) and the API can't repeat these tests. Start a new one from the dashboard instead.

## FAQ

### Can I test pages behind a login?

Yes, on the Startup plan. Add a test account in custom instructions and personas log in with it.

### Is it safe to give Phanera a password?

Use a test account made for this. The password is encrypted, hidden from the personas and reports, and deleted when the test starts.

### Will personas submit my forms?

Only when you turn on custom instructions. Otherwise they hold back from sending forms with personal details.

### Do custom instructions cost extra credits?

No. A test uses the same credits with or without them.
