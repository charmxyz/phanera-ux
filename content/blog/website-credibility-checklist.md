---
title: "Your Website Works. Do Visitors Believe It?"
description: "A website credibility checklist for founders and small teams: the trust problems that make cautious visitors leave a site that has no broken links, from hidden pricing and missing company details to placeholder text, contradictions and pages AI assistants can't read."
date: 2026-12-05
keyword: "website credibility checklist"
readingTime: 10
---

You have clicked every link. The forms submit, nothing returns a 404, and the site looks good on your phone. By any technical measure it works. Visitors still arrive, look around and leave without signing up, booking or asking for a quote.

When a working site doesn't convert, the cause is often not a bug. The site is unconvincing. A visitor deciding whether to hand over money, personal data or an hour of their time is checking a different list from the one you tested against. They want to know what it costs, who is behind it, whether the claims hold up and whether the site is finished. If any answer is missing or doubtful, they leave quietly. Nothing breaks, so nothing shows up in your error logs.

This checklist covers the credibility problems that come up most often on new websites, and especially on sites built quickly with AI builders and templates. Each one is easy to miss when you built the site yourself.

## Broken versus unconvincing

The two kinds of problem need different checks:

| A broken site | An unconvincing site |
|---|---|
| A link goes to a 404 | The pricing page says "contact us" for every plan |
| A form doesn't submit | The form asks for a phone number with no privacy policy in sight |
| A button does nothing | The About page names no person, company or country |
| A page fails to load | The delivery time on the homepage differs from the one in the FAQ |
| Shows up in error logs and monitoring | Shows up only as visitors who leave |

Link checkers and end-to-end tests catch the left column. Nothing automated catches the right column unless someone, or something, reads the site the way a sceptical visitor would.

## 1. Show the price, or say exactly how pricing works

Missing or vague pricing is the most common credibility gap on new sites. Typical versions:

- Prices exist, but only inside the app after signup.
- A "from" price with the real figure behind a quote form.
- Plan limits (users, projects, credits) that are not stated, so the price can't be compared.
- A calculator or comparison that leaves out your own fees.
- An FAQ entry titled "How much does it cost?" that doesn't give a number.

Some products really do need a quote. Even then, you can say what the price depends on, give a typical range and say how quickly the quote arrives. Visitors who are comparing options will pick a competitor with a visible price over a form that might lead to a sales call.

## 2. Say who is behind the site

Visitors who are about to pay, share data or recommend you to a boss look for a real organisation. Check that the site has:

- A company or trading name, and the country it operates from.
- A way to contact a person: an email address at minimum, ideally more than a contact form.
- A privacy policy and terms that are linked from the footer and from every form that collects personal data.
- An About page that names at least one person, or explains why it doesn't.

This matters most for anything involving money, health, personal data or compliance. A finance or health product with no named company behind it reads as a risk, however good the design.

## 3. Remove what you left behind from the build

Quick builds leave traces. They are invisible to you because you stopped seeing them weeks ago. Search the live site for:

- `[TBD]`, `TODO`, `Lorem ipsum` and template text in legal pages.
- Links to `localhost`, staging domains or internal paths.
- Demo names and sample data, such as a dashboard that greets every visitor by the same made-up name.
- Test listings, numbered placeholder images and dummy phone numbers.
- Builder badges ("Edit with…") on the live site.
- Draft or staging disclaimers, and banners like "site updating, please wait" that never came down.
- Empty pages that are still linked from the navigation, such as an FAQ with no questions.

One leftover is enough to make a careful visitor wonder what else is unfinished. A quick search of your page source for these strings takes five minutes and catches most of them.

## 4. Make every page say the same thing

Contradictions are worse than missing information, because the visitor now has to decide which version to believe. Common ones:

- Delivery or turnaround times that differ between the homepage, product pages and FAQ.
- Return or exchange windows that differ between the policy page and the checkout.
- A plan described as "unlimited" in one place and limited in the small print.
- Headline figures (rates, savings, user counts) that differ from page to page.
- A "no paid placement" promise next to a paid feature that pins listings to the top.
- Product names or materials that change between the title and the description.

The fix is to keep each fact in one place. Put prices, limits, timelines and policies in a single source and reference it, rather than retyping them on every page where they come up.

## 5. Back up your claims

Big claims with nothing behind them make cautious buyers more suspicious, not less. Watch for:

- Testimonials with no name, company or photo.
- Certification or partner badges that don't link to anything.
- Statistics with no source, or with a source that turns out to be your own calculation.
- "Trusted by" sections without any customers listed.
- Case studies that describe a type of client but never a real one.

If you are early and don't have proof yet, say less. One real, named customer quote is worth more than five anonymous ones. A specific, modest claim you can back up beats a large one you can't.

## 6. Keep "live" content live

A section that promises to be current has to be current. Old content on a page that looks live tells visitors nobody is looking after the site:

- A news or "updated daily" feed whose newest item is months old.
- Past events still labelled "upcoming".
- Deadlines, regulations or seasons that have passed.
- A copyright year or changelog that stopped long ago.

If you can't keep a section fresh, remove it or label it with a date, so visitors can judge it for themselves.

## 7. Let AI assistants read your site

More visitors now ask an AI assistant to research a product for them, and the assistant only knows what it can read. Two problems are common:

- **Pages that render only with JavaScript.** Some crawlers and simpler agents receive an almost empty page with a generic title. To you the site looks complete. To them it says nothing.
- **Key facts inside images.** Specifications, sizes, ingredients and prices that exist only in product photos or infographics can't be quoted or checked by an assistant, and they can't be read by screen readers either.

A quick check is to fetch your page without a browser (for example with `curl`) and see whether the main headings, prices and product details are in the HTML. Our guide to [AI personas versus human testers](/blog/ai-personas-vs-human-testers-agent-seo) covers this in more depth.

## 8. Finish the translation

If your site offers more than one language, half-finished translations undo the trust you gained by offering them:

- A language switch that leaves large parts of the page in the original language.
- Legal pages, help articles or checkout available in only one language.
- A language choice that resets on the next page or on a subdomain.
- Text formatting that breaks for one language, such as uppercase headings that use the wrong letters.

If you can't translate everything yet, say which parts are only available in one language before the visitor reaches them.

## 9. Don't cover the content

Overlays are not a credibility problem by themselves, but they make every other problem worse, because the visitor is already irritated when they reach it:

- A signup popup that comes back after it has been closed.
- A chat widget that opens automatically and covers pricing or the FAQ.
- A cookie banner sitting on top of the form you want people to fill in.
- Full-screen ads that take over clicks.

Show one interruption at most, and when someone closes it, remember that choice.

## Who notices these problems

A motivated visitor who already wants your product will often get through all of this. They skip the gaps and fill them in with optimism. That is usually the person you test as, because it is you.

The visitors who stop are the cautious ones: a compliance officer who has to justify a supplier, a first-time buyer wary of an unfamiliar shop, a finance lead who needs the full cost before going further, an AI assistant told not to overstate what it can confirm. They read the small print, compare pages and look for the company behind the site. When something doesn't add up, they leave without saying why.

So when you check credibility, check as the sceptic. Our guide on [how to create a user persona](/blog/how-to-create-a-user-persona) explains how to write one, and [persona-based testing](/blog/persona-based-testing) shows how to test as several of them.

## A 15-minute credibility check

Before you launch, or before you spend money sending traffic to the site, go through this list as a stranger would:

1. Can you find the price, or a clear explanation of how pricing works, within two clicks of the homepage?
2. Does the site name the company, the country and a way to contact a person?
3. Are the privacy policy and terms linked from the footer and from every form, and are they finished?
4. Does a search of the page source find any `TBD`, `Lorem`, `localhost`, staging links or demo names?
5. Do delivery times, limits, policies and headline figures match across every page?
6. Can every testimonial, badge and statistic be traced to a real person or source?
7. Is everything labelled as current actually current?
8. Without JavaScript, does the HTML still contain your main headings, prices and product facts?
9. Does every language option translate the whole journey, including legal pages?
10. Can you read the key pages without closing more than one popup?

Every "no" is a reason for a careful visitor to leave.

## Checking credibility with Phanera

[Phanera](/) sends AI personas through your website in a real browser, each with a role, a motivation and a way of browsing. The personas it generates are chosen to want different things, so a test usually pairs a cautious visitor with a hurried one, and each set includes an AI assistant persona that browses on a user's behalf. You can also describe your own sceptic. Run an explore test to find anything broken, confusing or unconvincing, or a goal test to check a specific journey, such as "Can a visitor find what the Pro plan costs?"

Each finding comes with the pages and personas it affected, step-by-step evidence with screenshots, and a suggested fix. After a change, run the same test again to confirm the fix worked. Your first five tests are free, with up to three AI personas each.

## FAQ

### What makes a website look trustworthy?

Clear pricing, a named company with real contact details, finished legal pages, consistent information across pages, claims backed by named sources or customers, and no leftover placeholder content. Visitors use these as signals that a real organisation stands behind the site and is looking after it.

### Why do visitors leave a website that has no broken links?

Usually because a question they care about goes unanswered or gets a doubtful answer: what it costs, who runs the site, whether a claim is true or whether the site is finished. These gaps don't produce errors, so they don't show up in monitoring. They only show up as visitors who leave.

### How do I check my website for credibility problems?

Go through the site as a cautious stranger with a specific goal, such as finding the full cost or deciding whether to trust the company with personal data. Search the page source for placeholder text and staging links, compare key facts across pages, and fetch the page without JavaScript to see what AI assistants receive. AI personas can run this check for you with several cautious visitor types at once.

### Do AI assistants affect how people see my website?

Increasingly, yes. People ask AI assistants to research products and compare options. If your main content only appears after JavaScript runs, or key facts sit inside images, an assistant may describe your site as vague or unclear, or leave it out.

### Should I hide pricing if every customer gets a custom quote?

You don't have to publish a fixed price, but you should explain what the price depends on, give a typical range or starting point, and say how quickly a quote arrives. A pricing page with no information at all sends comparison shoppers to competitors.
