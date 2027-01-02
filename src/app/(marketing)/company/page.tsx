import type { Metadata } from "next";
import { EyeIcon, ScaleIcon, GitForkIcon, ZapIcon } from "@/components/pixel-icons";
import { Accent, SceneHero, SiteCTA, SplitIntro, ToneCards, type ToneCard } from "@/components/landing/site/site-sections";

export const metadata: Metadata = {
  title: { absolute: "Why Phanera: AI usability testing with evidence" },
  description: "Phanera builds AI personas that test websites in real browsers, so every team can see what to fix before their customers do. Open source under MIT.",
  alternates: { canonical: "/company" },
};

const PRINCIPLES: ToneCard[] = [
  { icon: EyeIcon, title: "Evidence over opinion", body: "Every finding comes with the steps and screenshots behind it, so the debate is about what happened, not who's most senior." },
  { icon: ScaleIcon, title: "Honest about limits", body: "AI personas complement research with real people. They don't replace it, and we say so." },
  { icon: GitForkIcon, title: "Open by default", body: "The code is MIT-licensed on GitHub. Self-host it with your own API key and pay nothing for the app." },
  { icon: ZapIcon, title: "Careful with your site", body: "Personas never pay for anything, and only log in or submit forms when you tell them to." },
];

export default function CompanyPage() {
  return (
    <>
      <SceneHero eyebrow="Company" title={<>Usability testing <Accent>for every team.</Accent></>} scene="company" cta={{ href: "/contact", label: "Contact us" }}>
        We&apos;re an independent software company. We build AI personas that use websites in real browsers, so you can see what to fix before your customers find it.
      </SceneHero>
      <SplitIntro eyebrow="Why we exist" title={<>Most teams ship <Accent>without watching anyone use it.</Accent></>}>
        <p>Usability testing works. It also takes weeks to recruit, schedule and write up, so most teams do it rarely or not at all. Problems a five-minute session would have caught reach customers instead.</p>
        <p className="mt-5">We think every team should be able to test a journey the same day they build it. Then you take the open questions to real people.</p>
      </SplitIntro>
      <ToneCards eyebrow="What we believe" title={<>A few things <Accent>we won&apos;t budge on.</Accent></>} items={PRINCIPLES} />
      <div className="h-24 bg-brand-cream" />
      <SiteCTA />
    </>
  );
}
