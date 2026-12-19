---
title: "Website Launch Checklist: How to Test a Website Before It Goes Live"
description: "A website launch checklist for founders and small teams: how to test forms, emails, logins, payments, links, search settings, speed, mobile and security before launch, plus the checks to run on launch day and the week after."
date: 2026-12-19
keyword: "website launch checklist"
readingTime: 11
---

Before a website goes live, test it the way a stranger will use it, not the way you built it. Submit every form and check that the email arrives. Sign up, reset a password and pay with real accounts and real money. Tap every phone number and email link. Make sure search engines are allowed in, the site works on a phone, and no secret keys or open databases are exposed. Then walk through your main journeys as a first-time visitor. Most launch-day problems come from steps nobody ran on the live site.

This checklist covers each area, in the order that saves the most embarrassment. It is written for sites built quickly, with AI builders, templates or a small team. Those sites often look finished before they are.

## Why sites break at launch

Most launch bugs are not in the code you wrote. They come from the gap between where you tested and where the site now runs:

- **Settings that differ between staging and live.** Test-mode payment keys, a "hide from search engines" switch, login redirects that still point at a preview URL.
- **Journeys nobody finished.** You submitted the contact form once during the build, but never checked whether the email reached the inbox.
- **Content that changed late.** A phone number retyped in the footer, a price edited on one page but not another, a sold-out product that still has a buy button.
- **Things you can't see from your own account.** You are logged in, on fast Wi-Fi and a new laptop, and you already know where everything is.

So the rule for the whole checklist: test on the live domain, from a fresh browser profile and a phone that has never visited the site.

## 1. Forms and emails

Forms are the most common thing to fail quietly. The page says "Thanks!" and the message goes nowhere.

- Submit every form on the live domain: contact, quote, newsletter, booking, waitlist.
- Check that each submission lands where it should: inbox, CRM, spreadsheet or database. Look in spam folders too.
- Check the confirmation email the visitor gets. Does it come from your domain, with your name, and with no template text?
- Try to submit with required fields empty and with an invalid email. Each error should say what to fix.
- If replying to the visitor matters, make sure the email field is required.
- Set up your domain's email authentication records (SPF, DKIM and DMARC), or your emails may land in spam.

## 2. Links, phone numbers and buttons

A link checker finds 404s. It won't tell you that a phone link dials the wrong number.

- Crawl the site with a link checker to catch broken internal and external links.
- Tap every `tel:` link on a phone and check the number is complete and correct. A missing digit is easy to miss when you type it into code.
- Click every `mailto:` link and check it opens a full address, not a fragment like `mailto:info`.
- Check that social icons point to your own profiles, not the template's.
- Check that every button does something. Look out for buttons left over from a template that link to `#`.
- Visit a page that doesn't exist and check the 404 page links back somewhere useful.

## 3. Sign-up, login and password reset

If your site has accounts, run the whole lifecycle from a brand-new email address:

1. Sign up and check that the verification email arrives and its link works.
2. Log out and log in again.
3. Reset the password and check that the reset link opens the live site, not `localhost` or a preview URL.
4. Try a magic link or social login if you offer one, on desktop and on a phone.
5. Delete the account if you offer that, and check what happens to its data.

Redirect URLs are the classic launch bug here. Auth providers keep a list of allowed URLs and a "site URL". If those still point at your development address, every email link breaks the moment real users arrive.

## 4. Payments

Don't launch on a payment flow you have only run in test mode.

- Switch to live keys, then make a real purchase with your own card at the lowest price you sell. Refund it afterwards.
- Check the receipt email, the order record and what the customer sees after paying.
- Check that the product or plan they paid for is actually delivered: access unlocked, download sent, order shown in your dashboard.
- Try a declined card (your provider's docs list test numbers for this) and check the error makes sense.
- Check taxes, currency and shipping costs on the final screen match what earlier pages promised.
- Check that sold-out products and finished offers can't still be bought.

Our guide to [checkout usability testing](/blog/checkout-usability-testing) covers the payment journey in more depth.

## 5. Security basics

Sites built with AI tools often ship with a database or API keys open to anyone. Check:

- **Database access rules.** If your app uses Supabase, Firebase or similar, make sure every table has access rules (row-level security in Supabase) so one user can't read another user's data. Test it: log in as one user and try to fetch another user's records.
- **Secret keys.** Only public keys belong in browser code. In Next.js anything prefixed `NEXT_PUBLIC_`, and in Vite anything prefixed `VITE_`, is sent to every visitor. A payment secret key or a database service key there is public.
- **Admin pages.** Log out and visit `/admin`, `/dashboard` and any internal tools directly. They should send you to a login page.
- **HTTPS everywhere.** Check that `http://` redirects to `https://` and that no page loads mixed content.
- **Rate limits on forms and logins**, so one script can't send thousands of signups or password guesses.

## 6. Search engines and link previews

Many sites launch invisible to Google because a staging setting carried over.

- Check that there is no `noindex` tag on live pages (view the page source and search for `noindex`).
- Check that `robots.txt` doesn't block the whole site (`Disallow: /`).
- Publish a sitemap that lists your real pages and submit it in Google Search Console.
- Pick one main address and redirect the others to it: `www` or not, `http` to `https`.
- Give every page its own title and meta description.
- If you are relaunching, redirect old URLs to their new pages so existing links and rankings carry over.
- Paste your homepage link into a messaging app or social post and check the preview image, title and description.
- Check that the favicon shows in the browser tab.

## 7. AI assistants and crawlers

More people now ask an AI assistant to research products, and the assistant only knows what it can read. Fetch your page without a browser and see what comes back:

```bash
curl -s https://www.example.com | grep -o "<h1[^>]*>.*</h1>"
```

If the HTML is an empty shell with a loading message, crawlers and many AI agents see almost nothing. Rendering on the server, or pre-rendering key pages, fixes it. Make sure prices, product facts and contact details are in the HTML as text, not only inside images. Our article on [AI personas versus human testers](/blog/ai-personas-vs-human-testers-agent-seo) explains why this matters.

## 8. Mobile, browsers and speed

- Open every key page on a real phone, not just in your browser's device mode. Check that nothing is wider than the screen, buttons are easy to tap and popups can be closed.
- Check Safari as well as Chrome. iPhones only run Safari's engine, whichever browser app the visitor uses.
- Run [PageSpeed Insights](https://pagespeed.web.dev/) on the homepage and your main landing page. Large images are the usual cause of a slow mobile score.
- Load the site on a throttled mobile connection and check it is usable before everything finishes loading.

[How to test a website on mobile](/blog/how-to-test-a-website-on-mobile) walks through each of these with free tools.

## 9. Accessibility basics

You don't need a full audit to catch the worst problems before launch:

- Tab through each page with the keyboard. You should always see where you are, and reach every link and button.
- Check that text has enough contrast with its background, especially light text on images.
- Give meaningful images alt text, and give every form field a visible label.
- Zoom the browser to 200% and check nothing overlaps or disappears.

## 10. Content and trust

A site can pass every check above and still lose visitors because it doesn't feel finished or trustworthy:

- Search the page source for `Lorem`, `TODO`, `TBD`, `localhost` and template names.
- Check that prices, delivery times and policies say the same thing on every page.
- Make sure the company name, a way to contact a person, the privacy policy and the terms are easy to find.
- Replace placeholder images and remove demo data.

The [website credibility checklist](/blog/website-credibility-checklist) goes through these in detail.

## 11. Analytics and error monitoring

You can't fix what you can't see after launch.

- Check that your analytics records a visit from the live domain, and that the key actions (signup, purchase, form submission) show up as events.
- Set up error monitoring so you hear about crashes before users email you.
- If you need a cookie banner, check that analytics respects the choice, and that the banner doesn't cover the buttons people need to press.
- Set up an uptime check on the homepage and on any page that takes payment.

## 12. Walk the journeys as a stranger

The last check is the one most often skipped: use the site the way a new visitor would, with a goal and no inside knowledge.

Write down the three to five things a visitor must be able to do, such as "find the price of the Pro plan", "book a table for Friday" or "order a birthday cake and see when it arrives". Then try each one from the homepage, as someone who has never seen the site. Better still, ask people who haven't seen it and watch where they hesitate. The usual finds are a price that only shows after configuring a product, delivery costs you can only see at checkout, and a "contact us" page with no direct contact details.

Different visitors stall in different places. A cautious first-time buyer reads the returns policy. A busy professional wants the price in two clicks. An AI assistant browsing for someone needs facts in plain text. [Persona-based testing](/blog/persona-based-testing) is a structured way to cover each of them.

## On launch day

- Run the forms, signup and payment checks once more on the live domain, now that DNS and settings are final.
- Watch error monitoring and analytics for the first few hours.
- Search for your brand name and check what comes up, including the link preview.
- Keep a short list of who to call if something breaks: hosting, domain, payment provider.

## The week after

- Read every form submission and support email for signs of confusion.
- Check Google Search Console for crawl errors and pages excluded from the index.
- Look at where visitors leave in your analytics, especially on pricing and checkout pages.
- Re-test any journey you changed after launch. A fix in one place often breaks another.

## The checklist

Copy this list and work through it on the live domain:

- [ ] Every form submits, and the submission arrives where it should
- [ ] Confirmation emails arrive, come from your domain and aren't in spam
- [ ] No broken links, and every `tel:` and `mailto:` link is complete
- [ ] The 404 page links back to the site
- [ ] Sign-up, verification, login and password reset work from a new email address
- [ ] Auth redirect URLs point at the live domain
- [ ] A real payment in live mode works, delivers what was bought and has been refunded
- [ ] Sold-out items and expired offers can't be bought
- [ ] Database access rules are on, and no secret keys are in browser code
- [ ] Admin pages need a login
- [ ] HTTPS everywhere, with one main domain
- [ ] No `noindex` tags, `robots.txt` allows crawling, and the sitemap is submitted
- [ ] Every page has its own title and description, and link previews look right
- [ ] Key content is in the HTML without JavaScript
- [ ] Key pages work on a real phone and in Safari
- [ ] PageSpeed Insights shows no major problems on the main pages
- [ ] Keyboard navigation, contrast, alt text and form labels checked
- [ ] No placeholder text, demo data or contradicting facts
- [ ] Company details, contact, privacy policy and terms are easy to find
- [ ] Analytics, error monitoring and uptime checks are running
- [ ] Each key journey has been completed by someone who hasn't seen the site

## Testing your launch with Phanera

[Phanera](/) sends AI personas through your website in a real browser before your visitors get there. Each persona has a role, a motivation and a way of browsing: a cautious first-time buyer, a busy professional, an AI assistant shopping for someone. Run an explore test to find anything broken, confusing or unconvincing across the site, or a goal test to check one journey, such as "Can a visitor book a table for Friday?"

Each finding comes with the pages and personas it affected, step-by-step evidence with screenshots, and a suggested fix. After you fix something, run the same test again to confirm it worked. Your first five tests are free, with up to three AI personas each.

## FAQ

### What should I test before launching a website?

Forms and the emails they send, sign-up and password reset, payments in live mode, every link including phone and email links, search engine settings, mobile layout and speed, basic security such as database access rules and secret keys, and the main journeys a new visitor needs to complete. Test on the live domain, not only on staging.

### How long does it take to test a website before launch?

For a small marketing site, a careful pass through this checklist takes two to four hours. A site with accounts and payments takes longer, mostly for the sign-up, payment and security checks. Walking the main journeys as a stranger, or running personas through them, adds the most value for the time.

### What is the most common website launch mistake?

Settings that were right for staging but wrong for the live site: a `noindex` tag that hides the site from Google, payment keys still in test mode, and login or password-reset links that point at a development address. They don't show up until a real visitor hits them.

### How do I check if Google can index my new website?

View the page source and make sure there is no `noindex` robots meta tag, and check that `robots.txt` doesn't block the site. Then add the site to Google Search Console, submit your sitemap and use URL inspection on the homepage to see whether Google can crawl and index it.

### Do I need to test a website built with an AI builder?

Yes, and in some ways more carefully. AI builders produce a site that looks finished quickly, which makes it easy to skip the checks that matter: whether forms deliver, whether the database is protected, whether payments run in live mode and whether the content is accurate. The look of the site says nothing about those.
