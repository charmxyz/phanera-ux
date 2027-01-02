import { SiteHeader } from "@/components/landing/site-header";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteMotion } from "@/components/landing/site/motion";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <div data-surface="white" data-site="marketing" className="flex flex-1 flex-col bg-background">
      {/* Scroll reveals start hidden; without JavaScript, show everything. */}
      <noscript><style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style></noscript>
      <SiteHeader />
      <main className="flex-1"><SiteMotion>{children}</SiteMotion></main>
      <SiteFooter />
    </div>
  );
}
