import type { Metadata } from "next";
import { Pricing, FAQ } from "@/components/landing/sections";

export const metadata: Metadata = {
  title: "Pricing: AI usability testing plans",
  description:
    "Phanera pricing: start free with 5 AI usability tests and up to 3 AI personas each, or upgrade to Startup for £25/month. Pay by card or PayPal, cancel anytime.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return (
    <>
      <div className="container-reading pt-24 text-center">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Phanera pricing</h1>
        <p className="mt-4 text-muted-foreground sm:text-lg">Start free with AI usability tests in real browsers. Upgrade when you need more AI personas and tests.</p>
      </div>
      <Pricing heading={false} />
      <FAQ />
    </>
  );
}
