---
title: "Mobile Usability Testing: How to Test Your Site as Real Phone Users"
description: "Mobile usability testing checks whether people can use your site on a phone, one-handed and on the move. What to test, five mobile personas to copy, a worked example and the mistakes to avoid."
date: 2026-12-01
keyword: "mobile usability testing"
readingTime: 10
---

Mobile usability testing is watching people attempt real tasks on your website or app *on a phone*, to find what stops them. It is not the same as checking that the layout fits a small screen. A page can be perfectly responsive and still fail the person holding the phone, because a cookie banner covers the buy button, a size selector gives no feedback when tapped, or the shipping cost only appears after typing a postcode on a tiny keyboard.

This guide covers why mobile needs a test of its own, how to write personas for it, what to check, a worked example, the ways to run the sessions and the mistakes that make mobile tests quietly test desktop instead.

## Why mobile needs its own usability test

Most teams design and review on a laptop. They check the mobile layout by narrowing a browser window, see that nothing overlaps, and call it done. That catches layout bugs. It misses most usability problems, because those come from how and where people use phones, not from screen width:

- **Less is visible at once.** On a 390-pixel-wide screen, a sticky header, a cookie banner and a chat button can take up a third of the screen. Whatever they cover, people never see.
- **Fingers are less precise than a cursor.** Small links placed close together get mis-tapped, and anything that only works on hover does not work at all.
- **Typing is slow and error-prone.** Every extra form field costs more on a phone, and the wrong keyboard (letters for a phone number) makes it worse.
- **The context is different.** People use phones one-handed, on the move, with interruptions and patchy signal. They give up sooner.
- **The journey is often different.** Mobile visitors are more likely to arrive from a social post, an ad or a search, land deep in the site, and never see your homepage.

If a large share of your traffic is mobile (check your analytics), a desktop-only test leaves most of your visitors untested.

## Start with mobile personas, not just a mobile screen

The fastest way to make a mobile test realistic is to test *as* specific mobile users. A persona tells the tester, or an AI agent, how this person behaves on a phone: what they are doing at the same time, how much patience they have, and what makes them leave. This is [persona-based testing](/blog/persona-based-testing) with the device and context made explicit.

A mobile persona needs everything a normal test persona does, plus four fields that change behaviour on a phone:

```text
MOBILE PERSONA TEST PROFILE
Name and one-line description: [e.g. Marco, a student shopping on the bus]
Motivation: [why they care, e.g. staying inside a tight monthly budget]
Device: [phone, and iPhone or Android if it matters]
How they hold and use it: [one-handed, thumb only, taps quickly, rarely zooms]
Where they are: [commuting, on the sofa, in a shop, at work between tasks]
Connection: [good Wi-Fi / patchy 4G / data saver on]
Patience: [low / medium / high, and what makes them leave]
How they arrived: [Instagram ad, Google search, link from a friend]
Feels confident when: [the observable end state that counts as done]
Task: [the exact wording given to the tester or AI persona]
```

"How they arrived" matters more on mobile than on desktop. A persona arriving from an Instagram ad lands on a product page, not your homepage, so test from that page.

## Five mobile personas to copy

Pick two or three that match your audience. Each one is built to put pressure on a different part of the mobile experience.

| Persona | Context | Patience | What they stress-test |
|---|---|---|---|
| **The commuter** | One hand on a rail, thumb only, interrupted every few minutes | Low | Tap targets, sticky elements, whether progress is kept after an interruption |
| **The social-ad arrival** | Tapped an ad in an in-app browser, lands on a product page | Low | Whether a deep page explains itself, prices, trust signals, getting to checkout without the homepage |
| **The careful phone buyer** | On the sofa, reads everything, compares tabs | High | Policies, delivery dates, payment options, whether key information is readable without zooming |
| **The patchy-connection user** | Slow 4G, data saver on | Medium | Load time, images, what shows while the page loads, forms that lose input on reload |
| **The low-confidence user** | Older or less used to shopping on a phone, large text setting on | Medium | Text size, contrast, clear labels, error messages, layouts that break with larger fonts |

Use the same core task for every persona, so you can compare them. "Find a product you would buy, check the delivery cost and date, and get as far as the payment step without paying" works for most shops.

## What to test on mobile

Work through the journey and check each of these. Most of them are invisible on a laptop.

### Layout and what gets covered

- **Cookie banners, chat widgets and sticky bars.** Do they cover buttons, form fields or the price? Can they be dismissed with one tap, and do they stay dismissed on the next page?
- **Horizontal scrolling.** Nothing should be wider than the screen. Wide tables and long words are the usual cause.
- **Content order.** When the desktop columns stack, is the most important thing (price, main action) still near the top?

### Tapping

- **Target size.** Apple recommends targets of at least 44×44 points and Google 48×48 dp. WCAG 2.2 sets 24×24 CSS pixels as the minimum. Check icons, close buttons, links in body text and size or colour swatches.
- **Feedback.** When someone taps a size, a filter or "Add to cart", does something visibly change? On a phone, a tap with no feedback gets repeated, or the person assumes the site is broken.
- **Hover-only interactions.** Menus, tooltips and image zoom that rely on hover do not work on touch.

### Forms and typing

- **The right keyboard.** Email fields should bring up the email keyboard, phone fields the number pad (`type="email"`, `type="tel"`, `inputmode="numeric"`).
- **Autofill.** Name, address and card fields should have `autocomplete` attributes so the phone can fill them.
- **Labels that stay visible.** Placeholder text that disappears on typing leaves people guessing what a field was for.
- **Fewer fields.** Every optional field is more typing. Guest checkout matters more on mobile than anywhere else.
- **Errors.** Are they shown next to the field, and can the person see them without scrolling back up?

### Navigation

- **The menu.** Can people find what they need from the hamburger menu, and do they think to open it?
- **Search.** Is it visible without opening the menu? On mobile, many people search instead of browsing.
- **Back button.** Does it go where people expect, and does it keep their filters and scroll position?

### Speed and payment

- **Load time on a mobile connection.** Test with throttling, not office Wi-Fi.
- **Payment options.** Apple Pay and Google Pay save a lot of typing. If they are offered, check they work. If they are not, the card form is your biggest risk.
- **Leaving the site.** Links that open new tabs, payment redirects and in-app browsers can lose the cart. Check that people come back to where they were.

Our [checkout usability testing](/blog/checkout-usability-testing) guide has a stage-by-stage checklist that applies on any device.

## Example: the same task on desktop and mobile

Here is a hypothetical example: a small swimwear shop, tested with the task *"Find a bikini in your size, check how much delivery costs and when it would arrive, and go as far as the payment step without paying."*

| Persona | Device | Completed? | What happened |
|---|---|---|---|
| Ana, careful buyer | Desktop | Yes | Found a bikini, chose a size and reached payment. Noted that delivery cost only appeared after entering a postcode. |
| Bia, commuter (low patience) | Mobile | No | Tapped size M and saw no change, so tapped again. The cookie banner covered the bottom of the checkout form and she could not see the "Continue" button. She gave up. |
| Carla, social-ad arrival | Mobile | With doubt | Landed on a product page from an ad. Could not find delivery times without leaving the page. Reached payment but said she would not trust the shop without seeing delivery dates. |

The desktop run passed. Both mobile runs found problems it could not show:

1. **The cookie banner covers checkout fields on mobile** (High). Make it compact, dismissible with one tap, and never shown over a form.
2. **Size selection gives no visible feedback** (Medium). Highlight the chosen size clearly, and grey out sizes that are out of stock.
3. **Delivery cost and dates are hidden until checkout** (Medium). Show a delivery estimate on the product page, before any personal details are asked for.

The third problem affected every persona. The first two only appeared on a phone.

## Beyond mobile: other specific users worth a persona

The idea behind mobile personas works for any condition that changes how someone uses your site. If you keep hearing "but what about people who…", that is a persona to test with:

- **Visitors in another language.** Someone who switches your site to English and then lands on a booking or checkout step in the original language. Language often resets when people cross from a marketing site to an app.
- **Screen reader and keyboard users.** Tasks that rely on unlabelled buttons, icon-only controls or focus traps fail completely. Persona testing is not a substitute for an accessibility audit, but it shows where a journey breaks.
- **Returning customers.** People who already have an account and want to reorder, change a booking or cancel. Most testing only covers first-time visitors.
- **Buyers on behalf of someone else.** A parent booking for a child, an assistant booking for a manager. They often need to enter two sets of details, and many forms assume one.
- **AI assistants.** ChatGPT and similar tools increasingly read websites for people. An AI assistant persona checks whether your prices, policies and key facts are readable as text. Our guide to [AI personas vs human testers](/blog/ai-personas-vs-human-testers-agent-seo) covers this.

Keep each persona specific about the one condition you are testing, and keep the task the same, so you can tell which differences come from that condition.

## How to run mobile usability tests

| Approach | How it works | Strengths | Weaknesses |
|---|---|---|---|
| Real devices, in person | Participants use their own phone while you watch or record | Most realistic: real touch, real network, real habits | Slow to arrange, and recording a phone screen is awkward |
| Remote unmoderated testing | A testing platform recruits people who record themselves on their phones | Real people, real devices, no scheduling | Costs per participant, and you cannot ask follow-up questions |
| Browser emulation | You or a tester use device mode in Chrome or Safari developer tools | Free and instant, good for layout and tap checks | It is not a real phone. Performance, keyboards and Safari quirks differ |
| AI personas on a mobile viewport | An AI agent acts as each persona in a phone-sized, touch-enabled browser | Minutes per run, easy to repeat after each fix, compares mobile and desktop on the same task | Simulated. It cannot tell you how real people feel, and emulation is not a real device |

A practical mix: use AI personas or emulation to catch the obvious problems on every change, then check on at least one real iPhone and one real Android phone before a launch, and put real participants in front of the journeys that matter most. For how to plan and structure the sessions themselves, see our guide to [website usability testing](/blog/website-usability-testing). For the setup (device mode, opening a local site on your phone, remote debugging and speed checks), see [how to test a website on mobile](/blog/how-to-test-a-website-on-mobile).

## Common mistakes in mobile usability testing

- **Asking for mobile but testing on desktop.** It is easy to write "act as a shopper on a phone" in the task while the session still runs on a laptop-sized screen. The device is a setting, not just words in the task. Check that each session actually ran on a phone screen.
- **Treating responsive as usable.** A layout that fits the screen can still hide the main button behind a banner.
- **Testing on office Wi-Fi.** Throttle the connection, or test on mobile data.
- **Only testing from the homepage.** Mobile visitors often arrive on a product or article page. Start some tests there.
- **Testing only on your own phone.** Your new iPhone with a clean browser is not your customers' three-year-old Android with a large text setting.
- **Ignoring in-app browsers.** Links from Instagram, TikTok and Facebook open in their own browsers, which can break logins, payments and new tabs.

## Mobile usability testing with Phanera

[Phanera](/) runs AI personas through your website in a real browser and reports where each one got stuck. Every persona has a **Device** setting: set it to **Mobile** and that persona browses in a phone-sized, touch-enabled viewport with a mobile user agent, while the others stay on desktop. You can mix both in one test to compare the same task side by side.

When you create a test, Phanera suggests personas for your site. Open each one to set its device, patience and behaviour, or describe your own, such as a commuter with low patience or a shopper arriving from an Instagram ad. Each persona's session is recorded step by step, with screenshots and its reasoning, and each finding in the report lists the personas it affected, so you can see which problems only appeared on mobile. Your first five tests are free, with up to three AI personas each.

## FAQ

### What is mobile usability testing?

Mobile usability testing is watching people attempt real tasks on a website or app on a phone, to find what makes those tasks hard. It looks at touch, small screens, typing, mobile connections and the way people use phones on the move, not just whether the layout fits.

### How is mobile usability testing different from responsive testing?

Responsive testing checks that the layout adapts to different screen sizes. Mobile usability testing checks whether people can actually complete tasks on a phone. A responsive page can still fail a mobile usability test, for example when a sticky banner covers the main button.

### How many users do I need for mobile usability testing?

Five participants per distinct group of users usually find most of the major problems in a journey. If mobile users behave differently from desktop users, treat them as a separate group, and test both rather than splitting five participants between them.

### Can I do mobile usability testing without a real phone?

You can catch many problems with browser device emulation or AI personas running in a mobile viewport. They do not reproduce real touch, real performance or every browser quirk, so test on at least one real iPhone and one real Android phone before launch.

### What should I test first on mobile?

Start with the journey that earns money or leads, such as checkout, booking or sign-up, and start from the page where mobile visitors actually land. Check what covers the screen, whether taps give feedback, and how much typing the forms need.
