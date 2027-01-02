import type { Metadata } from "next";
import { FAQS, Pricing } from "@/components/landing/sections";
import { Accent, CenterHero, SiteCTA, SiteFAQ } from "@/components/landing/site/site-sections";

export const metadata: Metadata = {
  title: "Pricing: AI usability testing plans",
  description:
    "Phanera pricing: start free with 5 AI usability tests and up to 3 AI personas each, or upgrade to Startup for £25/month. Cancel anytime.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return (
    <>
      <CenterHero title={<>Start free. <Accent>Scale when you&apos;re ready.</Accent></>} className="bg-none bg-brand-cream">
        Five tests are on us. Upgrade when you need more personas and more runs.
      </CenterHero>
      <Pricing heading={false} />
      <SiteFAQ items={FAQS} />
      <SiteCTA />
    </>
  );
}
