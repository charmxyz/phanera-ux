import { MailIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { API_ACCESS_EMAIL } from "@/lib/api/keys";

/** Shown in Settings instead of key management until the account has API access. */
export function ApiAccessRequestCard({ accountEmail }: { accountEmail: string }) {
  const body = `Hi,\n\nI'd like API access for my Phanera account (${accountEmail}).\n\nWhat I'll use it for:\n\n`;
  const href = `mailto:${API_ACCESS_EMAIL}?subject=${encodeURIComponent("Phanera API access")}&body=${encodeURIComponent(body)}`;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">API keys</CardTitle>
        <CardDescription>
          The Phanera API and the Jira app are available on request. Tell us what you&apos;ll use it for, and you can create keys
          here once it&apos;s on.{" "}
          <Link href="/docs/api" className="underline underline-offset-4 hover:text-foreground">Read the API docs</Link>
        </CardDescription>
      </CardHeader>
      <CardContent className="text-sm">
        <a href={href} className={buttonVariants({ variant: "outline", className: "gap-2" })}>
          <MailIcon /> Request API access
        </a>
      </CardContent>
    </Card>
  );
}
