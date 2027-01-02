import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CONSENT_KEY } from "@/lib/consent";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

// Google tag (sends to Google Analytics). Only in production builds, so local dev traffic stays out of the reports.
const GOOGLE_TAG_ID = "GTM-TR8QD2MM";
const loadGoogleTag = process.env.NODE_ENV === "production";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.phanera.com"),
  title: { default: "Phanera: AI Usability Testing with Personalised User Personas", template: "%s · Phanera" },
  description:
    "Phanera is AI usability testing with personalised user personas. AI personas attempt real tasks on your website and show what to fix, in minutes. Start free.",
  applicationName: "Phanera",
  openGraph: { type: "website", siteName: "Phanera", locale: "en_GB" },
  twitter: { card: "summary_large_image" },
  // ChatGPT business profile ownership check.
  other: { "business-profile-verification": "AutYD7W9WGMuQK74Gze1OoWOjJGTNHSaDklV7Fq7IfU" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster position="bottom-right" />
        {loadGoogleTag && (
          // Consent mode: analytics cookies stay off until the visitor accepts (src/lib/consent.ts holds the
          // same storage key). Set before GTM loads, so GTM is injected from here rather than as its own Script.
          <Script id="google-tag" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
var consent = null;
try { consent = localStorage.getItem('${CONSENT_KEY}'); } catch (e) {}
gtag('consent', 'default', {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: consent === 'granted' ? 'granted' : 'denied'
});
gtag('js', new Date());
dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
var s = document.createElement('script');
s.async = true;
s.src = 'https://www.googletagmanager.com/gtm.js?id=${GOOGLE_TAG_ID}';
document.head.appendChild(s);`}
          </Script>
        )}
      </body>
    </html>
  );
}
