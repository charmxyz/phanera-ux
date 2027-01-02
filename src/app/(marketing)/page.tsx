import type { Metadata } from "next";
import { FAQS } from "@/components/landing/sections";
import {
  Hero, Problem, Introducing, BusinessValue, UseCases, Industries, ResearchSection, BlogSection, HomeFAQ,
} from "@/components/landing/home/home-sections";
import { SiteCTA } from "@/components/landing/site/site-sections";
import { CookieBanner } from "@/components/landing/cookie-banner";
import { SITE_URL } from "@/lib/blog";
import { CONTACT_EMAIL, GITHUB_URL } from "@/lib/contact";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    url: "/",
    title: "Phanera: AI Usability Testing with Personalised User Personas",
    description: "AI personas attempt real tasks on your website in a real browser and show you what to fix, in minutes.",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "Phanera",
      url: SITE_URL,
      logo: `${SITE_URL}/brand/phanera-icon-512.png`,
      email: CONTACT_EMAIL,
      sameAs: [GITHUB_URL],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "Phanera",
      url: SITE_URL,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "SoftwareApplication",
      name: "Phanera",
      url: SITE_URL,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description:
        "AI usability testing with personalised user personas. AI personas attempt real tasks on your website in a real browser and report prioritised usability findings with session replays.",
      publisher: { "@id": `${SITE_URL}/#organization` },
      offers: [
        { "@type": "Offer", name: "Free", price: "0", priceCurrency: "GBP" },
        { "@type": "Offer", name: "Startup", price: "25", priceCurrency: "GBP" },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Hero />
      <Problem />
      <Introducing />
      <BusinessValue />
      <UseCases />
      <Industries />
      <ResearchSection />
      <BlogSection />
      <HomeFAQ />
      <SiteCTA />
      <CookieBanner />
    </>
  );
}
