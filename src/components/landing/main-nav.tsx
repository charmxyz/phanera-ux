"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRightIcon, ArrowUpRightIcon, ChevronDownIcon, MenuIcon, PlusIcon, XIcon } from "@/components/pixel-icons";
import { Logo } from "@/components/brand/logo";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { NavItem, NavMenu } from "./nav-data";
import { Scene } from "./site/scene";
import { cn } from "@/lib/utils";

function MenuPanel({ menu, onNavigate }: { menu: NavMenu; onNavigate: () => void }) {
  const [scene, setScene] = useState(menu.scene);
  return (
    <div className={cn("grid gap-8 rounded-[32px] bg-white p-4 shadow-[0_24px_60px_-20px_rgb(10_0_80/0.35)]", menu.overview ? "grid-cols-[1.25fr_1fr_1fr] xl:grid-cols-[340px_1fr_1fr_360px]" : "grid-cols-[1fr_1fr_360px] pl-8 xl:grid-cols-[1fr_1fr_480px]")}>
      {menu.overview && <Link href={menu.overview.href} onClick={onNavigate} className="group flex min-h-[270px] flex-col rounded-[22px] bg-brand-mist p-7 outline-offset-4 transition-colors duration-300 hover:bg-brand-sky/50">
        <span className="flex items-center justify-between text-[2.25rem] leading-none tracking-[-0.035em] text-brand-ink">{menu.overview.label}<ArrowRightIcon className="size-6 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden /></span>
        <span className="mt-auto text-[17px] leading-snug text-pretty">{menu.overview.blurb}</span>
      </Link>}
      {menu.columns.map((c) => (
        <div key={c.title} className="py-5">
          <p className="mb-3 text-sm text-muted-foreground">{c.title}</p>
          <ul className="grid gap-3 border-l border-brand-sky pl-4">
            {c.items.map((item) => (
              <li key={item.href}>
                <Link href={item.href} onClick={onNavigate} onMouseEnter={() => item.scene && setScene(item.scene)} onFocus={() => item.scene && setScene(item.scene)} className="rounded-md text-[17px] font-medium outline-offset-4">
                  <span className="link-grow">{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div aria-hidden className={cn("relative isolate hidden min-h-[270px] overflow-hidden rounded-[22px]", menu.overview ? "xl:block" : "lg:block")}>
        <span key={scene} className="absolute inset-0 -z-10 animate-in overflow-hidden duration-500 fade-in"><Scene name={scene} size="sm" /></span>
      </div>
    </div>
  );
}

const triggerClass = "inline-flex h-9 items-center gap-1 rounded-full px-4 text-[15px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function MainNav({ menus, links, actions }: { menus: NavMenu[]; links: NavItem[]; actions: ReactNode }) {
  const [open, setOpen] = useState<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const panelId = useId();
  const headerRef = useRef<HTMLElement>(null);

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const show = (label: string) => {
    cancelClose();
    setOpen(label);
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(null), 160);
  };
  const close = () => {
    cancelClose();
    setOpen(null);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(null);
      headerRef.current?.querySelector<HTMLElement>(`[data-trigger="${CSS.escape(open)}"]`)?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);
  useEffect(() => cancelClose, []);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const all = menus.map((m) => m.label);
  const active = menus.find((m) => m.label === open);

  return (
    <header
      ref={headerRef}
      onMouseLeave={scheduleClose}
      onMouseEnter={cancelClose}
      className="sticky top-0 z-40"
    >
      <div data-bar data-scrolled={scrolled} className={cn("text-foreground transition-colors duration-500", scrolled ? "bg-white/90 backdrop-blur" : "bg-brand-cream")}>
      <div className="container-marketing flex h-16 items-center gap-6">
        <Logo />
        <nav className="hidden items-center lg:flex" aria-label="Main">
          {all.map((label) => (
            <button
              key={label}
              type="button"
              data-trigger={label}
              aria-expanded={open === label}
              aria-controls={panelId}
              onMouseEnter={() => show(label)}
              onClick={() => (open === label ? close() : show(label))}
              className={cn(triggerClass, open === label ? "bg-brand-sky text-brand-ink" : "text-foreground hover:bg-brand-sky/25")}
            >
              {label}<PlusIcon aria-hidden className={cn("size-[18px] transition-transform duration-300", open === label && "rotate-45")} />
            </button>
          ))}
          {links.map((l) => (
            <Link key={l.href} href={l.href} onMouseEnter={scheduleClose} className={cn(triggerClass, "text-foreground hover:bg-brand-sky/25")}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden items-center lg:flex">{actions}</div>
        <MobileNav menus={menus} links={links} />
      </div>
      </div>

      {active && (
        <div id={panelId} role="region" aria-label={active.label} className="pointer-events-none absolute inset-x-0 top-full animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="container-marketing">
            <div className="pointer-events-auto pt-2"><MenuPanel key={active.label} menu={active} onNavigate={close} /></div>
          </div>
        </div>
      )}
    </header>
  );
}

const mobileLink = "flex items-center gap-1.5 py-1.5 text-[15px] no-underline!";

function MobileNav({ menus, links }: { menus: NavMenu[]; links: NavItem[] }) {
  return (
    <Sheet>
      <SheetTrigger render={<Button variant="ghost" size="icon" className="ml-auto lg:hidden" aria-label="Open menu" />}>
        <MenuIcon />
      </SheetTrigger>
      <SheetContent side="right" showCloseButton={false} className="w-[88vw] max-w-sm overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Menu</SheetTitle>
          <SheetClose render={<Button variant="ghost" size="icon" className="absolute top-3 right-3" aria-label="Close menu" />}><XIcon /></SheetClose>
        </SheetHeader>
        <nav className="px-4 pb-8" aria-label="Mobile">
          <Accordion className="w-full">
            {menus.map((m) => (
              <AccordionItem key={m.label} value={m.label}>
                <AccordionTrigger className="items-center text-base **:data-[slot=accordion-trigger-icon]:hidden!">{m.label}<ChevronDownIcon className="size-[18px] text-muted-foreground transition-transform group-aria-expanded/accordion-trigger:rotate-180" /></AccordionTrigger>
                <AccordionContent>
                  <div className="grid gap-5 pb-2">
                    {m.overview && <SheetClose render={<Link href={m.overview.href} className="rounded-2xl bg-brand-mist px-4 py-3 text-lg text-brand-ink no-underline!" />}>{m.overview.label}</SheetClose>}
                    {m.columns.map((c) => (
                      <div key={c.title}>
                        <p className="mb-2 text-xs font-medium text-muted-foreground">{c.title}</p>
                        <ul className="grid gap-1">
                          {c.items.map((item) => (
                            <li key={item.href + item.label}>
                              <SheetClose
                                render={item.external ? <a href={item.href} target="_blank" rel="noreferrer" className={mobileLink} /> : <Link href={item.href} className={mobileLink} />}
                              >
                                {item.label}
                                {item.external && <ArrowUpRightIcon className="size-[18px] text-muted-foreground" />}
                              </SheetClose>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          {links.map((l) => (
            <SheetClose key={l.href} render={<Link href={l.href} className="flex items-center justify-between border-b py-4 text-base font-medium" />}>
              {l.label} <ChevronDownIcon className="size-[18px] -rotate-90 text-muted-foreground" />
            </SheetClose>
          ))}
          <div className="mt-6 grid">
            <SheetClose render={<Link href="/login" className="btn-glow" />}>Start for free</SheetClose>
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
