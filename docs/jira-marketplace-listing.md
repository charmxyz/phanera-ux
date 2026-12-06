# Marketplace listing: Phanera for Jira

Copy for the Atlassian Marketplace submission form and the Privacy & Security tab.
Fields marked **(Saffan to confirm)** are legal or business answers only the founder can give.

---

## Listing

**App name:** Phanera: AI Usability Testing

**Tagline (short; 59 characters):**
See your website through your users' eyes, right from Jira.

**App summary (250 characters max; this is 203):**
Phanera sends AI personas to use your website the way real visitors do. You see exactly where people get confused or give up, and you get the results in minutes instead of waiting weeks for user testing.

**Highlights** (title, then one line; pair each with a screenshot):

1. **Test your site from Jira.** Paste a URL, let the personas explore or give them a task, and watch them work.
2. **Findings become work items.** Each problem is filed with its severity, who ran into it, where, and what they saw.
3. **Re-tested when it's Done.** Phanera retries the task and comments "fixed", or moves the work item back to To Do.
4. **Evidence in the work item.** Open the Phanera panel to see each persona's steps and screenshots, no extra login needed.

**More details (1000 characters max; this is 838; use the editor's bullet list for the four lines starting with "-"):**

Phanera tests your website with AI personas. Each persona has its own reason for visiting, such as a commuter in a hurry or a careful first-time buyer. They use your site in a real browser and Phanera reports where they got stuck.

What you can do in Jira:
- Run a test from the Phanera page. Paste your site's address and choose whether the personas explore freely or try a specific task.
- Turn the problems you care about into work items. Each one includes the severity, the page and what the personas saw.
- Open the Phanera panel on a work item to see each persona's steps and screenshots.
- Move a work item to Done and Phanera tests it again. It comments with the result and reopens the work item if the problem is still there.

You need a Phanera account to use the app. Tests use your Phanera plan's credits.

Language: English.

**Description (longer version, if another field asks for one):**

Phanera runs usability tests with AI personas. Each persona has a different motivation, like a commuter in a hurry or a careful first-time buyer, and uses your website in a real browser. Phanera reports where they got stuck, misread something or gave up.

With Phanera for Jira:

- Run a test from Jira: paste your site's address, choose whether the personas explore freely or attempt a task, and pick who tries it.
- Turn the findings you care about into work items in any Jira space, with severity, the page, the personas affected and the evidence. Phanera describes the problem; your team decides the fix.
- Move a work item to Done and Phanera re-tests it with the same personas. It comments with the result and reopens the work item if the problem is still there.
- Open the Phanera panel on a work item to step through what each persona did, with screenshots.

**Requirements:** a Phanera account (phanera.com). A Jira admin connects it once with an API key. Tests use your Phanera plan's credits: 1 credit for a test with a task, 3 for an exploration. Re-tests use credits the same way.

**Pricing on Marketplace:** Free. (Testing is paid through your Phanera plan.)

**Categories (2):** Software development; Design and diagramming

**Keywords:** usability testing, user testing, UX research, personas, website QA, accessibility, bug reporting, AI

**Links:**
- Documentation: https://www.phanera.com/jira *(page to be published before submitting)*
- Support: saffan@phanera.com
- Privacy policy: https://www.phanera.com/privacy
- End-user terms: https://www.phanera.com/terms

**Logo:** `public/brand/phanera-icon-512.png` (512 × 512).

**Screenshots to take** (from the Jira site, at full width):
1. The Phanera page on a website: New test with "Let them explore" and personas.
2. A test running: personas with live status.
3. Findings with severity, "Add to Jira space" and "Create N work items".
4. The board with Phanera work items (labels `phanera`, `ux-…`).
5. A work item with the Phanera panel open (persona tabs, screenshot).
6. The re-test comments: blue "re-testing", then red "still happening" (or green "fixed").

---

## Submission questions

### Why each scope is needed

- **read:jira-work**: to check whether the person changing the Phanera connection is a Jira admin; to list the spaces and work types a person can create work items in; to read a work item's status and its `phanera` property (which finding it came from) when it moves to Done; and to receive the "work item updated" event that starts a re-test.
- **write:jira-work**: to create work items from the findings a person selects (created as that person); to store the `phanera` property on those work items; to add the re-test result as a comment; and to move a work item back to To Do when the re-test shows the problem is still there.
- **storage:app**: to keep the site's Phanera API key in encrypted Forge storage, and to remember which finding became which work item (so nothing is filed twice), the space last filed into, and the website last tested.

### Remote hosts, what is sent, and why

- **https://www.phanera.com**: Phanera's API. The app sends the site's Phanera API key (to authenticate), the website addresses people enter, the task and personas they choose for a test, and Phanera ids of websites, tests and findings. It receives test progress, findings and evidence to show in Jira and to file as work items. No Jira work item content, Jira user names, emails or account ids are sent.
- **https://lvixwlrcdzxmhdqwexdh.supabase.co**: Phanera's file storage. The browser loads persona screenshots from short-lived (1 hour) signed links to show them in the work item panel. Nothing is sent to it.

---

## Privacy & Security tab

| Question | Answer |
|---|---|
| Stores End-User Data outside Atlassian? | Yes: the website addresses and test tasks entered in the app, and the test results, are stored in the customer's Phanera account. No Jira work item content or Atlassian personal data. |
| Processes End-User Data outside Atlassian? | Yes, the same data (identical to what is stored). |
| Logs End-User Data? | No personal data. Request logs may contain website addresses. **(Saffan to confirm)** |
| Shares End-User Data with third parties? | Yes, Phanera's sub-processors: Supabase (database and file storage), Vercel (hosting), Railway and Daytona (background jobs and sandboxed browsers), Anthropic (AI models; page content, tasks and screenshots). List: https://www.phanera.com/privacy |
| Data residency | No. App does not support data residency options. |
| Stores data after uninstall? | Yes: the data stays in the customer's Phanera account until they delete it. Deleted within 30 days of an account deletion request (per the privacy policy). |
| GDPR role | Processor for data entered through the app; controller for Phanera account data. **(Saffan to confirm)** |
| CCPA role | Service provider. **(Saffan to confirm)** |
| Privacy policy | https://www.phanera.com/privacy |
| DPA for customers? | No. **(Saffan to confirm; say Yes only if you have one to link)** |
| Transfers EEA data outside the EEA? | Yes: sub-processors such as Anthropic and Vercel process data in the US. Transfer mechanism: Standard Contractual Clauses through those providers' terms. **(Saffan to confirm)** |
| Security contact | saffan@phanera.com |
| Full disk encryption at rest for End-User Data outside Atlassian? | Yes (Supabase encrypts data at rest). |
| Uses Atlassian PATs, passwords or other shared secrets? | No. The app stores only a Phanera API key, in Forge's encrypted secret storage. |
| Compliance certifications | None. |
| Scope justification | Use the text under "Why each scope is needed". |

### Notes for reviewers (if asked)

- `npm audit` reports high-severity advisories only inside Atlassian's own latest UI Kit packages (`@forge/react` 12.6.0, `@forge/bridge` 7.4.0 and their `@atlaskit/*` dependencies); the app's own code has no other dependencies.
- The app acts as the signed-in user (`asUser`) for everything a person does. It acts as the app (`asApp`) only for the re-test flow, which runs from a product event with no signed-in user, and only on work items that carry the `phanera` property (ones a user filed from a Phanera finding).
