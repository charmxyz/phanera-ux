import type { Metadata } from "next";
import Link from "next/link";
import { AnalyticsCookieSetting } from "@/components/landing/analytics-cookie-setting";
import { CONTACT_EMAIL } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Phanera collects, uses and protects your data.",
  alternates: { canonical: "/privacy" },
};

const UPDATED = "22 December 2026";

export default function Page() {
  return (
    <article className="py-16 sm:py-24">
      <header className="container-reading">
        <h1 className="text-3xl leading-[1.08] font-medium tracking-[-0.03em] sm:text-[2.75rem]">Privacy Policy</h1>
        <p className="mt-6 font-mono text-xs text-muted-foreground">Last updated {UPDATED}</p>
      </header>
      <div className="container-reading blog-prose mt-10">
        <p>
          This policy explains what information Phanera (&quot;we&quot;, &quot;us&quot;) collects when you use
          phanera.com, the Phanera app and Phanera for Jira, why we collect it, and the choices you have. Phanera is
          based in England. If anything here is unclear, use our{" "}
          <Link href="/contact">contact form</Link> or write to {CONTACT_EMAIL}.
        </p>

        <h2>Information we collect</h2>
        <h3>Information you give us</h3>
        <ul>
          <li><strong>Account details:</strong> your email address, and your name if you provide one.</li>
          <li><strong>Test inputs:</strong> the website URLs you submit, plus any tasks, personas, goals and notes you write or edit.</li>
          <li>
            <strong>Custom instructions:</strong> if you use them, the steps, logins and form details you write. We send
            the text to our AI provider once to separate the details from the steps. Then we store it encrypted and delete
            it when the test starts. Passwords are not shown to the AI personas or in reports. Other details you give, such
            as a username, can appear in screenshots and reports.
          </li>
          <li><strong>API keys:</strong> the name you give each key. We store only a one-way hash of the key itself, so we cannot read it back.</li>
          <li><strong>Messages:</strong> anything you send us by email or through our contact form, with the name and email address you give.</li>
        </ul>
        <h3>Information created when you use Phanera</h3>
        <ul>
          <li>
            <strong>Website analysis and test results:</strong> page content we crawl from the URLs you submit, plus
            screenshots, session recordings, action logs, findings and reports that our AI personas produce while testing
            those sites.
          </li>
          <li><strong>Usage and plan data:</strong> how many tests you have run, your plan, your subscription status, and when each API key was last used.</li>
          <li><strong>API requests:</strong> for each request to the Phanera API, the time, the endpoint, the response status, the key used, and the IP address and browser or tool it came from. We use this for security, to stop abuse and to help with support.</li>
          <li>
            <strong>Technical data:</strong> standard server logs (IP address, browser type, timestamps, requests and
            errors), kept to operate and secure the service.
          </li>
          <li>
            <strong>Analytics data:</strong> if you allow analytics cookies, which pages you visit on our site, how you
            got there (for example a search engine or a link), your device and browser type, and your approximate
            location (country or city). We collect this with Google Analytics. See <a href="#cookies">Cookies</a>.
          </li>
        </ul>
        <h3>Payment information</h3>
        <p>
          Payments are handled by PayPal and Stripe. We do not see or store your full card details. We receive a
          subscription or customer identifier and payment status from them.
        </p>

        <h2>Phanera for Jira</h2>
        <p>Phanera for Jira is our app for Atlassian Jira. If your organisation installs it:</p>
        <ul>
          <li>
            A Jira admin connects the Jira site to a Phanera account with an API key. The key is kept in Atlassian&apos;s
            encrypted app storage on that Jira site.
          </li>
          <li>
            The app sends Phanera only what it needs to run tests: the website addresses people enter, the tasks and
            personas they choose, and the IDs of Phanera websites, tests and findings. It does not send Jira work item
            content, or the names, email addresses or account IDs of Jira users.
          </li>
          <li>
            Results come back into Jira. When someone files findings, the app creates work items as that person and adds
            the problem, its severity and the evidence. It also stores a few small records in Atlassian&apos;s storage on
            your site, such as which finding became which work item.
          </li>
          <li>
            When a work item filed from a finding moves to Done, the app asks Phanera to test it again and adds the result
            as a comment. These re-tests use your Phanera plan&apos;s credits.
          </li>
          <li>
            Screenshots in the Phanera panel load from links that expire after one hour, so people on your Jira site can
            see the evidence without a Phanera login.
          </li>
          <li>
            If you uninstall the app, work items and comments it created stay in Jira. Your tests and results stay in
            your Phanera account until you delete them or ask us to delete your account.
          </li>
        </ul>
        <p>
          Atlassian runs Jira and the platform the app runs on. Atlassian&apos;s own privacy policy covers how it
          handles your Jira data.
        </p>

        <h2>How we use your information</h2>
        <ul>
          <li>To provide the service: crawl the sites you submit, run AI usability tests and generate reports.</li>
          <li>To manage your account, sign-in, API keys, plan limits and billing.</li>
          <li>To send essential service emails, such as sign-in links and billing notices.</li>
          <li>To keep the service secure, prevent abuse and fix problems.</li>
          <li>To reply when you contact us.</li>
          <li>To understand how people find and use our site, so we can improve it (only with your consent).</li>
        </ul>
        <p>We do not sell your personal information, and we do not use your test data to advertise to you.</p>

        <h3>Legal bases</h3>
        <p>Under UK and EU data protection law we rely on:</p>
        <ul>
          <li><strong>Contract:</strong> to provide the service you signed up for, including running tests and billing.</li>
          <li><strong>Legitimate interests:</strong> to keep the service secure, prevent abuse and improve it.</li>
          <li><strong>Consent:</strong> for analytics cookies. You can withdraw it at any time.</li>
          <li><strong>Legal obligation:</strong> to keep billing records when the law requires it.</li>
        </ul>
        <p>
          For your account details we are the data controller. When your organisation uses Phanera to test its websites,
          we process the test inputs and results on its behalf.
        </p>

        <h2>Service providers we share data with</h2>
        <p>We share data only with providers that help us run Phanera, and only as much as they need:</p>
        <ul>
          <li><strong>Supabase:</strong> database, authentication and file storage (including screenshots).</li>
          <li><strong>Vercel:</strong> hosting for the website, app and API.</li>
          <li><strong>Railway:</strong> hosting for the background worker that runs the browsers our personas use.</li>
          <li><strong>Anthropic:</strong> AI models that power personas, analysis and reports. Page content, tasks and screenshots are sent to Anthropic to generate results.</li>
          <li><strong>PayPal and Stripe:</strong> payment processing.</li>
          <li><strong>Google Analytics:</strong> website analytics, only if you allow analytics cookies.</li>
          <li><strong>Atlassian:</strong> runs Phanera for Jira, if your organisation uses it.</li>
        </ul>
        <p>
          We may also disclose information if the law requires it, or to protect the rights, safety or property of
          Phanera, our users or others.
        </p>

        <h3>International transfers</h3>
        <p>
          Some of these providers process data outside the UK and the European Economic Area, mainly in the United
          States. Where they do, the transfer is covered by Standard Contractual Clauses or the UK International Data
          Transfer Addendum in that provider&apos;s data processing terms.
        </p>

        <h2>Shared reports</h2>
        <p>
          If you create a share link for a report, anyone who has the link can view that report, including its
          screenshots and findings. You can turn off sharing at any time.
        </p>

        <h2>Websites you test</h2>
        <p>
          Only submit websites you own or are allowed to test. Our personas visit those sites like a normal visitor
          would. Please avoid testing pages that show other people&apos;s personal data, because it may then appear in
          screenshots and reports.
        </p>

        <h2 id="cookies">Cookies</h2>
        <ul>
          <li>
            <strong>Sign-in cookies (necessary):</strong> keep you signed in to the Phanera app. They are named{" "}
            <code>sb-…-auth-token</code> and are only set when you sign in.
          </li>
          <li>
            <strong>Analytics cookies (optional):</strong> Google Analytics cookies named <code>_ga</code> and{" "}
            <code>_ga_*</code>, used to count visits and see how people use our site. They are only set if you accept
            them. They do not tell us who you are, and analytics data is kept for up to 14 months.
          </li>
          <li>
            <strong>Your cookie choice:</strong> saved in your browser&apos;s local storage, not in a cookie.
          </li>
        </ul>
        <p>
          If you decline, Google Analytics sets no cookies, but it may still receive a basic page view without any
          identifier. We do not use advertising cookies.
        </p>
        <AnalyticsCookieSetting />
        <p>You can also block or delete cookies in your browser settings.</p>

        <h2>How long we keep data</h2>
        <ul>
          <li>Account and test data: while your account is active.</li>
          <li>After you ask us to delete your account: we delete your personal data and test results within 30 days.</li>
          <li>Custom instructions: until the test starts, or shortly after it is stopped.</li>
          <li>Server logs: a short time, usually days, kept by our hosting providers.</li>
          <li>API request records: 90 days.</li>
          <li>Analytics data: up to 14 months.</li>
          <li>Billing records: longer, when the law requires it.</li>
        </ul>
        <p>
          We do not offer custom retention periods. To have specific tests or websites deleted sooner, use our{" "}
          <Link href="/contact">contact form</Link>.
        </p>

        <h2>Security</h2>
        <ul>
          <li>Data is encrypted in transit (HTTPS) and at rest by our hosting and database providers.</li>
          <li>Row-level security in our database means your projects can only be read from your own account.</li>
          <li>API keys are stored only as one-way hashes, and you can revoke a key at any time in Settings.</li>
          <li>Screenshot links shared with Jira expire after one hour.</li>
        </ul>
        <p>
          No system is perfectly secure, but we take reasonable steps to protect your data. If we learn of a breach that
          affects your data, we will tell you without undue delay. To report a security issue, use our{" "}
          <Link href="/contact">contact form</Link>.
        </p>

        <h2>Your rights</h2>
        <p>
          Depending on where you live, you may have the right to access, correct, delete or export your personal data,
          to object to or restrict how we process it, and to withdraw consent. To use any of these rights, use our{" "}
          <Link href="/contact">contact form</Link> or write to {CONTACT_EMAIL}. We will reply within one month. You can also complain
          to the UK Information Commissioner&apos;s Office (ico.org.uk) or your local data protection authority.
        </p>

        <h2>Children</h2>
        <p>Phanera is not meant for children under 16, and we do not knowingly collect their data.</p>

        <h2>Changes to this policy</h2>
        <p>
          If we make significant changes, we will update the date above and tell signed-in users. See also our{" "}
          <Link href="/terms">Terms of Service</Link>.
        </p>

        <h2>Contact</h2>
        <p>
          Questions or requests: use our <Link href="/contact">contact form</Link> or write to {CONTACT_EMAIL}.
        </p>
      </div>
    </article>
  );
}
