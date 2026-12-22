"use client";

import { Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { sendContactMessage } from "@/app/actions/contact";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ContactForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();

  if (sent) {
    return <p role="status">Thanks, we got your message. We&apos;ll reply by email.</p>;
  }

  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        if (!consent) {
          setError("Please agree to be contacted so we can reply.");
          return;
        }
        startTransition(async () => {
          try {
            const result = await sendContactMessage({ fullName, email, message, consent });
            if (result.ok) setSent(true);
            else setError(result.error);
          } catch {
            setError("Something went wrong. Check your connection and try again.");
          }
        });
      }}
    >
      <div className="grid gap-2">
        <Label htmlFor="contact-name">Full name</Label>
        <Input
          id="contact-name" autoComplete="name" required maxLength={120} className="h-10"
          value={fullName} onChange={(e) => setFullName(e.target.value)}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="contact-email">Email</Label>
        <Input
          id="contact-email" type="email" autoComplete="email" required maxLength={254} className="h-10"
          value={email} onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="contact-message">Message</Label>
        <Textarea
          id="contact-message" required maxLength={5000} className="min-h-36"
          value={message} onChange={(e) => setMessage(e.target.value)}
        />
      </div>
      <div className="flex items-center gap-2.5">
        <Checkbox id="contact-consent" checked={consent} onCheckedChange={(v) => setConsent(v)} />
        <Label htmlFor="contact-consent" className="font-normal">I agree to be contacted</Label>
      </div>
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      <Button type="submit" size="lg" className="h-10 justify-self-start" disabled={pending}>
        {pending && <Loader2Icon className="animate-spin" />}
        Send message
      </Button>
      <p className="text-xs text-muted-foreground">
        See our <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">Privacy Policy</Link>.
      </p>
    </form>
  );
}
