import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Phanera for Jira",
  description: "Run AI usability tests from Jira, file the findings as work items, and re-test them when they're done.",
  alternates: { canonical: "/jira" },
};

export default function Page() {
  return (
    <article className="py-16 sm:py-24">
      <header className="container-reading">
        <h1 className="text-3xl leading-[1.08] font-medium tracking-[-0.03em] sm:text-[2.75rem]">Phanera for Jira</h1>
        <p className="mt-6 text-lg text-muted-foreground">
          Run usability tests from Jira, turn the findings into work items, and re-test them when they&apos;re done.
        </p>
      </header>
      <div className="container-reading blog-prose mt-10">
        <h2>Before you start</h2>
        <ul>
          <li>A Phanera account. <Link href="/login">Sign in or create one</Link>.</li>
          <li>The Phanera app installed on your Jira site, by a Jira admin.</li>
        </ul>
        <p>
          Tests use your Phanera plan&apos;s credits: 1 credit for a test with a task, 3 for an exploration. Re-tests use
          credits the same way. See <Link href="/pricing">pricing</Link>.
        </p>

        <h2>1. Connect your Phanera account</h2>
        <p>A Jira admin does this once for the whole site.</p>
        <ol>
          <li>
            Ask for API access: <a href="mailto:support@phanera.com?subject=Phanera%20API%20access">email support@phanera.com</a>, or use{" "}
            <strong>Request API access</strong> in Phanera&apos;s <strong>Settings</strong>.
          </li>
          <li>Once it&apos;s on, open <strong>Settings → API keys</strong> in Phanera and create a key.</li>
          <li>In Jira, open <strong>Apps → Phanera</strong> and paste the key. (Or use <strong>Settings → Apps → Phanera</strong>.)</li>
        </ol>
        <p>Everyone on the Jira site can then run tests with that account&apos;s credits.</p>

        <h2>2. Run a test</h2>
        <ol>
          <li>Open <strong>Apps → Phanera</strong>. The first time, paste your website&apos;s address. Phanera reads the site in about a minute.</li>
          <li>Choose what the personas do: <strong>explore</strong> the site and look for problems, or <strong>attempt a task</strong>, such as finding pricing.</li>
          <li>Pick the personas and click <strong>Run test</strong>. You can watch each persona&apos;s progress.</li>
        </ol>
        <p>Next time, the page opens on your website. Use <strong>Switch website</strong> or <strong>Add a website</strong> for others.</p>

        <h2>3. File findings as work items</h2>
        <p>
          When the test finishes, tick the findings you want to track, choose a Jira space and click <strong>Create work
          items</strong>. Each work item describes the problem: its severity, what went wrong, the page, who ran into it and
          what they saw. Phanera doesn&apos;t suggest a fix; your team decides.
        </p>
        <p>Work items are labelled <code>phanera</code> and <code>ux-&lt;area&gt;</code>. A finding is never filed twice.</p>

        <h2>4. See the evidence</h2>
        <p>
          On a work item, open the <strong>Apps</strong> menu under the title and choose <strong>Phanera</strong>. You&apos;ll
          see each persona who hit the problem, the steps where it went wrong, and their screenshots. Anyone who can see the
          work item can see this, without a Phanera login.
        </p>

        <h2>5. Re-test when it&apos;s done</h2>
        <p>
          Move a work item that came from Phanera to <strong>Done</strong>, and Phanera runs the same task again with the
          personas who hit the problem. It comments on the work item when it starts and when it finishes:
        </p>
        <ul>
          <li><strong>Fixed:</strong> the work item stays in Done.</li>
          <li><strong>Still happening:</strong> it moves back to To Do.</li>
          <li><strong>Couldn&apos;t confirm:</strong> the personas didn&apos;t reach that part of the site. It stays in Done.</li>
        </ul>
        <p>A re-test usually takes 5 to 15 minutes.</p>

        <h2>Permissions and data</h2>
        <ul>
          <li>The app reads and creates work items in the spaces you choose, adds re-test comments, and stores which finding each work item came from.</li>
          <li>
            It sends Phanera the website addresses, tasks and personas you choose. It doesn&apos;t send Jira work item content
            or your Jira user details.
          </li>
          <li>The API key is kept in Atlassian&apos;s encrypted app storage.</li>
        </ul>
        <p>
          See our <Link href="/privacy">Privacy Policy</Link> and <Link href="/terms">Terms of Service</Link>.
        </p>

        <h2>Disconnect</h2>
        <p>
          A Jira admin can disconnect in <strong>Settings → Apps → Phanera</strong>. To stop the key working entirely, revoke
          it in Phanera under <strong>Settings → API keys</strong>.
        </p>

        <h2>Help</h2>
        <p>
          Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </div>
    </article>
  );
}
