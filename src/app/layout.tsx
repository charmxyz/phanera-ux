import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

// Google tag (sends to Google Analytics). Only in production builds, so local dev traffic stays out of the reports.
const GOOGLE_TAG_ID = "GTM-TR8QD2MM";
const loadGoogleTag = process.env.NODE_ENV === "production";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.phanera.com"),
  title: { default: "Phanera — AI Usability Testing with Personalised User Personas", template: "%s · Phanera" },
  description:
    "Phanera is AI usability testing with personalised user personas. AI personas attempt real tasks on your website and show what to fix, in minutes. Start free.",
  applicationName: "Phanera",
  openGraph: { type: "website", siteName: "Phanera", locale: "en_GB" },
  twitter: { card: "summary" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster position="bottom-right" />
        {loadGoogleTag && (
          <>
            <Script src={`https://www.googletagmanager.com/gtm.js?id=${GOOGLE_TAG_ID}`} strategy="afterInteractive" />
            <Script id="google-tag" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
