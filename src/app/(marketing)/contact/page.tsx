import type { Metadata } from "next";
import { ContactForm } from "@/components/landing/contact-form";
import { Scene } from "@/components/landing/site/scene";
import { Accent, Eyebrow } from "@/components/landing/site/site-sections";
import { CONTACT_EMAIL } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Questions about AI usability testing, plans, self-hosting or security? Send the Phanera team a message and a person will reply.",
  alternates: { canonical: "/contact" },
};

export default function Page() {
  return (
    <section data-page="contact" className="relative isolate overflow-hidden bg-brand-mist">
      <div className="container-marketing grid items-start gap-12 py-16 sm:py-24 lg:grid-cols-2 lg:gap-20">
        <div className="max-w-[500px]">
          <Eyebrow>Contact</Eyebrow>
          <h1 className="mt-5 text-[2.6rem] leading-[1.1] tracking-[-0.03em] text-balance sm:text-6xl">Talk to <Accent>a person.</Accent></h1>
          <p className="mt-5 font-medium text-pretty sm:text-lg">Questions, higher limits or a custom deployment? Send us a message and we&apos;ll reply by email.</p>
          <p className="mt-5">Prefer email? <a href={`mailto:${CONTACT_EMAIL}`} className="text-brand underline underline-offset-4">{CONTACT_EMAIL}</a></p>
          <div className="relative mt-10 hidden aspect-[3/2] w-full max-w-[480px] overflow-hidden rounded-[32px] lg:block"><Scene name="contact" size="sm" /></div>
        </div>
        <div className="rounded-[32px] bg-white p-7 shadow-[0_20px_60px_-20px_rgb(10_0_80/0.3)] sm:p-10"><ContactForm /></div>
      </div>
    </section>
  );
}
