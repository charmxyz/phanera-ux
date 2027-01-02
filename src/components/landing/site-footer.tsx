import Link from "next/link";
import { PixelAnt } from "@/components/ants/pixel-ant";
import { ContactForm } from "./contact-form";
import { CurrentYear } from "./current-year";
import { FOOTER_COLUMNS } from "./nav-data";

export function SiteFooter() {
  return (
    <footer className="relative z-20 bg-brand-mist">
      <div className="container-marketing py-16 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[1fr_400px] lg:gap-16">
          <nav className="grid grid-cols-2 gap-x-8 gap-y-12 sm:grid-cols-3" aria-label="Footer">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title}>
                <p className="mb-4 text-lg text-brand">{col.title}</p>
                <ul className="grid gap-2.5 text-[15px] font-medium">
                  {col.items.map((item) => (
                    <li key={item.href}>
                      {item.external
                        ? <a href={item.href} target="_blank" rel="noreferrer"><span className="link-grow">{item.label}</span></a>
                        : <Link href={item.href}><span className="link-grow">{item.label}</span></Link>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          <section data-footer-contact aria-labelledby="footer-contact" className="h-fit rounded-[32px] border border-transparent p-7 [background:linear-gradient(#e9efff,#e9efff)_padding-box,linear-gradient(135deg,#fb3455,#a09dff)_border-box] [&_:is(input,textarea)]:rounded-[14px] [&_:is(input,textarea)]:border-brand/50 [&_:is(input,textarea)]:bg-white/50">
            <h2 id="footer-contact" className="mb-5 text-[28px] leading-tight tracking-[-0.025em]"><span className="accent-text">Contact</span> us.</h2>
            <ContactForm compact />
          </section>
        </div>
        <div className="mt-20 flex flex-wrap items-end justify-between gap-6 text-brand-ink">
          <Link href="/" aria-label="Phanera home" className="inline-flex items-center gap-4 text-5xl tracking-[-0.04em] sm:text-6xl"><PixelAnt className="h-12 w-auto sm:h-14" />Phanera</Link>
          <p className="text-sm">© <CurrentYear /> Phanera. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
