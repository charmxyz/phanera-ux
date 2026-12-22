import type { Metadata } from "next";
import { ContactForm } from "@/components/landing/contact-form";
import { CONTACT_EMAIL } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Send the Phanera team a message.",
  alternates: { canonical: "/contact" },
};

export default function Page() {
  return (
    <section className="container-marketing grid gap-12 py-14 sm:py-24 lg:grid-cols-2 lg:gap-20">
      <div className="max-w-[480px]">
        <p className="mb-6 font-mono text-[11px] tracking-[0.22em] text-muted-foreground uppercase">Contact</p>
        <h1 className="text-[2.6rem] leading-[1.02] font-medium tracking-[-0.035em] text-balance sm:text-6xl">Talk to us.</h1>
        <p className="mt-6 text-pretty text-muted-foreground sm:text-lg">
          Questions, higher limits or a custom deployment? Send us a message and we&apos;ll reply by email.
        </p>
        <p className="mt-8 text-sm text-muted-foreground">
          Prefer email?{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-foreground underline underline-offset-4">{CONTACT_EMAIL}</a>
        </p>
      </div>
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
        <ContactForm />
      </div>
    </section>
  );
}
