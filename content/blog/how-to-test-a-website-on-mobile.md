---
title: "How to Test a Website on Mobile: Free Tools and a Checklist"
description: "How to test your website on mobile, step by step: browser device mode, opening a local site on your phone, remote debugging, speed checks, emulators and device labs, plus a copyable mobile site test checklist."
date: 2026-12-12
keyword: "test website on mobile"
readingTime: 10
---

To test a website on mobile, start with your desktop browser's device mode to catch layout problems in seconds. Then open the site on a real phone, including your local development version. Check its speed on a throttled mobile connection, and cover the phones you don't own with emulators or a device lab. Finally, watch someone, or an AI persona, try a real task on a phone. Each step catches problems the one before it misses.

This guide walks through each step with the free tools that do the job, a checklist you can copy, a way to automate the basics, and what to use now that Google's Mobile-Friendly Test is gone.

## What a mobile site test should check

"Does it work on mobile?" is really three questions:

1. **Does it display properly?** Nothing wider than the screen, text readable without zooming, nothing important covered by a banner.
2. **Does it perform?** It loads quickly on a mobile connection and a mid-range phone, not just on office Wi-Fi and a new laptop.
3. **Can people use it?** Someone holding a phone can tap, type and find their way through the tasks that matter, such as signing up, booking or buying.

Most quick checks only answer the first question. A site can pass that one and still lose most of its mobile visitors on the other two.

## Step 1: Use device mode in your desktop browser

Every major desktop browser can pretend to be a phone. It is free, instant and good enough to catch most layout bugs.

| Browser | How to open it | Notes |
|---|---|---|
| Chrome or Edge | Open DevTools (`Cmd+Option+I` on Mac, `F12` on Windows), then **Toggle device toolbar** (`Cmd+Shift+M` on Mac, `Ctrl+Shift+M` on Windows) | Pick a preset phone, set network throttling, and emulate touch |
| Safari | Turn on **Show features for web developers** in Safari settings, then **Develop > Enter Responsive Design Mode** (`Option+Cmd+R`) | Closest to iPhone rendering you can get on a desktop, but still not a real iPhone |
| Firefox | **Tools > Browser Tools > Responsive Design Mode** (`Cmd+Option+M` on Mac, `Ctrl+Shift+M` on Windows) | Handy for checking odd widths and touch simulation |

What to look at in device mode:

- **Horizontal scrolling.** Drag the page sideways. If it moves, something is wider than the screen. Wide tables, long URLs and fixed-width images are the usual cause.
- **Narrow widths.** Check 360 pixels wide (many Android phones) and 320 (small phones and zoomed-in text) as well as the 390 to 430 of recent iPhones.
- **What is covered.** Cookie banners, chat buttons and sticky headers take up far more of a phone screen than a laptop one.
- **Text size.** Body text should be readable without zooming, roughly 16 pixels or more.
- **The viewport tag.** If the whole page looks like a shrunken desktop site, check that the page has `<meta name="viewport" content="width=device-width, initial-scale=1">`. Don't add `maximum-scale=1` or `user-scalable=no`, because they stop people zooming.

What device mode can't tell you: how fast the page really is on a phone, how the on-screen keyboard behaves, how touch actually feels, or how iPhone Safari handles things like the address bar and `100vh`. For that you need a real phone.

## Step 2: Open the site on a real phone

For a live site, this is just a case of typing the address into your phone. Test in the browser your visitors use. On iPhone that means Safari. On Android it means Chrome, and Samsung Internet if many of your visitors use Samsung phones.

### Testing a local site on your phone

To test a site that is still on your laptop, connect the phone to the same Wi-Fi network, start your dev server so it listens on your network rather than only on `localhost`, and open your laptop's IP address on the phone.

```text
1. Find your laptop's local IP address
   Mac: System Settings > Wi-Fi > Details    (or run: ipconfig getifaddr en0)
   Windows: run ipconfig and look for "IPv4 Address"

2. Start the dev server on all network interfaces
   Next.js:  next dev -H 0.0.0.0
   Vite:     vite --host

3. On the phone, open http://<your-laptop-ip>:<port>
   e.g. http://192.168.1.20:3000
```

If the phone can't connect, your firewall is probably blocking the port, or the Wi-Fi network keeps devices apart (common on office and guest networks). A tunnelling tool such as Cloudflare Tunnel or ngrok gives your local site a temporary public HTTPS address instead. That also helps with anything that only works over HTTPS, such as some sign-in flows, payments and the camera.

### Debugging on a real phone

When something looks wrong on the phone but fine in device mode, inspect the real phone from your desktop:

- **Android with Chrome.** On the phone, turn on Developer options and USB debugging. Connect it by USB, then open `chrome://inspect` in desktop Chrome. You get full DevTools for the page on the phone.
- **iPhone with Safari.** On the iPhone, turn on **Web Inspector** in Safari's Advanced settings (under **Settings > Apps > Safari** on recent versions of iOS). Connect it to a Mac, then choose the iPhone from Safari's **Develop** menu on the Mac.

### What to check on the phone

Use the phone the way your visitors do: one hand, thumb only, no zooming in to hit things.

- Tap every button and link in the main journey. Small links close together get mis-tapped.
- Fill in every form. Email fields should bring up the email keyboard and phone fields the number pad. If iPhone Safari zooms into a field when you tap it, the field's text is smaller than 16 pixels.
- Rotate the phone, then rotate it back. Layouts sometimes break or forget where you were.
- Turn on a larger text size in the phone's settings and check that nothing overlaps or gets cut off.
- Open the site from a link in Instagram, Facebook or another app. These open in their own in-app browsers, which can break sign-in, payments and new tabs.

## Step 3: Check speed on a mobile connection

A page that loads in one second on your laptop can take eight on a mid-range phone on 4G. Phones have slower processors, so heavy JavaScript hurts more than it does on desktop.

- **PageSpeed Insights** ([pagespeed.web.dev](https://pagespeed.web.dev)). Enter your URL and look at the Mobile tab. If your site has enough traffic, the top section shows how fast it actually is for real Chrome users. Below that is a lab test on a simulated mid-range phone.
- **Lighthouse.** The same lab test, built into Chrome DevTools. Run it on mobile mode, and on pages that are not public yet.
- **Network throttling.** In Chrome's device mode, set the network to a slow preset and click through the main journey. You will see what people see while the page loads: blank space, jumping layouts, buttons that don't respond yet.

The three numbers Google uses for page experience, the Core Web Vitals, are a sensible target:

| Metric | What it measures | Good |
|---|---|---|
| Largest Contentful Paint (LCP) | How long the main content takes to appear | 2.5 seconds or less |
| Interaction to Next Paint (INP) | How quickly the page responds to taps | 200 milliseconds or less |
| Cumulative Layout Shift (CLS) | How much the page jumps around as it loads | 0.1 or less |

The usual fixes on mobile are smaller, properly sized images, less JavaScript, and reserved space for images, ads and embeds so the layout doesn't move.

## Step 4: Cover the phones you don't own

You can't buy every phone, and you don't need to. Look at your analytics, list the devices and browsers that make up most of your mobile traffic, and cover those. For most sites that means a recent iPhone with Safari, a mid-range Android phone with Chrome, and one small or older phone.

| Option | Cost | Good for | Watch out for |
|---|---|---|---|
| Your own phones and colleagues' phones | Free | The most realistic check you can do | Usually newer and faster than your visitors' phones |
| iOS Simulator (Xcode, Mac only) | Free | Real iPhone Safari rendering at different screen sizes | Uses your Mac's processor, so it says nothing about speed |
| Android Emulator (Android Studio) | Free | Android Chrome on many screen sizes and Android versions | Slow to set up, and heavy on your computer |
| Cloud device labs (such as BrowserStack, LambdaTest or Sauce Labs) | Paid, most have free trials | Hundreds of real phones in the browser, without owning any | Remote control adds lag, so touch feels different |

Older Android phones with little memory are where pages are most likely to be slow or crash, and they are the phones teams are least likely to own. If your audience uses them, borrow one or rent time on one in a device lab.

## Step 5: Test whether people can actually use it

Steps 1 to 4 tell you whether the site works on a phone. They don't tell you whether someone on a phone can do what they came to do. That needs a task, and someone to attempt it: "find a plan that fits a team of five and start a trial", or "book a table for four on Saturday".

That is mobile usability testing. Our guide to [mobile usability testing](/blog/mobile-usability-testing) covers it in depth, with mobile personas to copy, what to watch for and a worked example where a desktop test passed and two mobile tests failed. The short version:

- Give the same task to several kinds of mobile user, such as a commuter with low patience and someone arriving from an Instagram ad.
- Start from the page where mobile visitors actually land, not always the homepage.
- Watch for hesitation, repeated taps and giving up, not just for errors.

## Mobile site test checklist

Copy this into your test notes and work through it on each phone you test.

```text
MOBILE SITE TEST CHECKLIST
Phone and browser: ___________   Page or journey: ___________

Display
[ ] Viewport meta tag is set; page is not a shrunken desktop site
[ ] No horizontal scrolling at 320, 360 and 390 px wide
[ ] Body text readable without zooming (about 16 px or more)
[ ] Cookie banner, chat button and sticky bars don't cover buttons or fields
[ ] Most important content (price, main action) near the top
[ ] Nothing breaks with a larger text setting or after rotating

Tapping and typing
[ ] Buttons and links are easy to hit with a thumb (at least 24x24 px, ideally 44-48)
[ ] Every tap gives visible feedback
[ ] Nothing depends on hover (menus, tooltips, image zoom)
[ ] Email, phone and number fields bring up the right keyboard
[ ] Form fields support autofill
[ ] Inputs don't zoom the page when tapped on iPhone
[ ] Error messages appear next to the field and are visible

Speed
[ ] PageSpeed Insights mobile score checked; LCP, INP and CLS noted
[ ] Main journey clicked through on a throttled connection
[ ] Images are sized for phones, not desktop

Real-world use
[ ] Tested on a real iPhone (Safari) and a real Android phone (Chrome)
[ ] Opened from a link in a social app's in-app browser
[ ] Main task completed one-handed, from the page mobile visitors land on
[ ] Back button keeps filters, form input and scroll position
```

## Automating the basic mobile checks

Manual checks are easy to skip when you are busy. Browser automation tools can load your pages as a phone on every deploy and fail the build if something breaks. This example uses Playwright's built-in phone profiles to check the homepage for horizontal scrolling on an iPhone and an Android phone:

```ts
import { test, expect, devices } from "@playwright/test";

for (const name of ["iPhone 13", "Pixel 5"]) {
  test.describe(name, () => {
    test.use({ ...devices[name] });

    test("homepage has no horizontal scroll", async ({ page }) => {
      await page.goto("https://example.com");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);
    });
  });
}
```

Scripts like this catch regressions, such as a new wide table or a broken menu. They can't tell you whether a page makes sense to someone on a phone, so keep the real-phone and usability checks too.

## What happened to Google's Mobile-Friendly Test?

Google retired its Mobile-Friendly Test tool and the Mobile Usability report in Search Console in December 2023. It now points people to Lighthouse, which runs in Chrome DevTools and powers PageSpeed Insights. If an older guide tells you to "run the Mobile-Friendly Test", use PageSpeed Insights on the Mobile tab instead, then work through the checks above, because no automated score covers whether people can use your site.

## Testing your site on mobile with Phanera

[Phanera](/) runs AI personas through your website in a real browser and reports where each one got stuck. Set a persona's **Device** to **Mobile** and it browses in a phone-sized, touch-enabled viewport with a mobile user agent, while the other personas stay on desktop. That way you can give the same task to mobile and desktop visitors in one test and see which problems only show up on a phone.

It covers step 5 in minutes, and you can run it again after every fix. It doesn't replace checking on real phones, which is still the only way to see real touch, real speed and every browser quirk. Your first five tests are free, with up to three AI personas each.

## FAQ

### How do I test my website on mobile for free?

Use device mode in Chrome, Safari or Firefox to check the layout, then open the site on your own phone and a colleague's phone with a different operating system. Run PageSpeed Insights on the Mobile tab for speed. If you develop on a Mac, the iOS Simulator in Xcode is free, and so is the Android Emulator in Android Studio.

### How do I view my local website on my phone?

Connect the phone and your computer to the same Wi-Fi network, start your dev server so it listens on all network interfaces (for example `next dev -H 0.0.0.0` or `vite --host`), and open `http://<your-computer-ip>:<port>` on the phone. If the network blocks that, use a tunnelling tool such as Cloudflare Tunnel or ngrok.

### Is Chrome's device mode the same as testing on a real phone?

No. Device mode changes the screen size, user agent and touch events, but the page still runs on your computer's processor and network, in desktop Chrome's engine. It is good for layout checks. Speed, the on-screen keyboard, touch and iPhone Safari's behaviour all need a real phone, or at least a simulator.

### Which phones should I test my website on?

Check your analytics and test the devices and browsers most of your mobile visitors use. For most sites that is a recent iPhone with Safari, a mid-range Android phone with Chrome, and one small or older phone. An older, cheaper phone is more representative of real speed than a new flagship.

### Does Google still have a mobile-friendly test?

No. Google retired the Mobile-Friendly Test and the Search Console Mobile Usability report in December 2023. Use Lighthouse or PageSpeed Insights instead, and test on real phones for anything an automated tool can't judge.
