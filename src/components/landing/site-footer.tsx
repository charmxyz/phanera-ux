import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { CurrentYear } from "./current-year";
import { DotWordmark } from "./dot-wordmark";
import { FOOTER_COLUMNS } from "./nav-data";
import { OpenSourceBand } from "./open-source-band";

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden">
      <div className="container-marketing grid gap-10 pt-14 lg:grid-cols-[1fr_2fr]">
        <div className="grid content-start gap-2">
          <Logo />
          <p className="max-w-xs text-sm text-pretty text-muted-foreground">
            Phanera is AI usability testing: AI personas use your website and show you what to fix.
          </p>
        </div>
        <nav className="grid grid-cols-2 gap-8 sm:grid-cols-4" aria-label="Footer">
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="mb-3 text-sm font-medium">{col.title}</p>
              <ul className="grid gap-2 text-sm text-muted-foreground">
                {col.items.map((item) => (
                  <li key={item.href}>
                    {item.external ? (
                      <a href={item.href} target="_blank" rel="noreferrer" className="hover:text-foreground">{item.label}</a>
                    ) : (
                      <Link href={item.href} className="hover:text-foreground">{item.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <OpenSourceBand />
      <div className="container-marketing pt-14 sm:pt-20">
        <DotWordmark word="Phanera" />
      </div>
      <div className="container-marketing flex flex-wrap justify-between gap-2 pt-8 pb-8 text-xs text-muted-foreground">
        <span>© <CurrentYear /> Phanera. All rights reserved.</span>
        <span className="font-mono">Made of tiny cubes.</span>
      </div>
    </footer>
  );
}
