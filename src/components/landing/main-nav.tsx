"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRightIcon, ArrowUpRightIcon, BookOpenIcon, ChevronDownIcon, CodeXmlIcon, FileTextIcon, FlaskConicalIcon, LayoutListIcon,
  MenuIcon, NetworkIcon, PlayIcon, RefreshCwIcon, ScanTextIcon, ServerIcon, Share2Icon, SquareKanbanIcon, UsersIcon, type LucideIcon,
} from "lucide-react";
import { GithubMark } from "@/components/brand/github-mark";
import { Logo } from "@/components/brand/logo";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { artSrc } from "@/lib/art";
import { ArtTile } from "./art-tile";
import type { NavColumn, NavIcon, NavItem, NavMenu } from "./nav-data";
import { cn } from "@/lib/utils";

export type BlogCard = { href: string; title: string; image: string };
/** A menu shown as picture cards, like Blog and Research. */
export type CardSection = { label: string; blurb: string; href: string; more: string; cards: BlogCard[] };

const ICONS: Record<NavIcon, LucideIcon | typeof GithubMark> = {
  personas: UsersIcon,
  tests: FlaskConicalIcon,
  findings: LayoutListIcon,
  journeys: NetworkIcon,
  replays: PlayIcon,
  ai: ScanTextIcon,
  retest: RefreshCwIcon,
  report: Share2Icon,
  api: CodeXmlIcon,
  jira: SquareKanbanIcon,
  server: ServerIcon,
  github: GithubMark,
  book: BookOpenIcon,
  template: FileTextIcon,
  file: FileTextIcon,
};

/** Internal links use next/link; external ones open in a new tab. */
function NavLink({ item, className, children, onNavigate, onHover }: { item: NavItem; className?: string; children: ReactNode; onNavigate?: () => void; onHover?: () => void }) {
  if (item.external)
    return (
      <a href={item.href} target="_blank" rel="noreferrer" className={className} onClick={onNavigate} onMouseEnter={onHover} onFocus={onHover}>
        {children}
      </a>
    );
  return (
    <Link href={item.href} className={className} onClick={onNavigate} onMouseEnter={onHover} onFocus={onHover}>
      {children}
    </Link>
  );
}

function Column({ column, onNavigate, onHover }: { column: NavColumn; onNavigate: () => void; onHover: (item: NavItem) => void }) {
  return (
    <div className="flex h-full flex-col">
      <p className="mb-5 text-sm font-medium text-muted-foreground">{column.title}</p>
      <ul className={cn("grid", column.size === "lg" ? "gap-6" : column.size === "md" ? "gap-x-8 gap-y-5" : "gap-3.5", column.wide && "sm:grid-cols-2")}>
        {column.items.map((item) => {
          const Icon = item.icon ? ICONS[item.icon] : null;
          return (
            <li key={item.href + item.label}>
              <NavLink item={item} onNavigate={onNavigate} onHover={() => onHover(item)} className="group block rounded-md outline-offset-4">
                {column.size === "lg" ? (
                  <>
                    <span className="block text-[1.75rem] leading-tight font-medium tracking-[-0.02em] transition-colors group-hover:text-muted-foreground">{item.label}</span>
                    {item.blurb && <span className="mt-1 block text-sm text-muted-foreground">{item.blurb}</span>}
                  </>
                ) : column.size === "md" ? (
                  <>
                    <span className="block text-[15px] font-medium transition-colors group-hover:text-muted-foreground">{item.label}</span>
                    {item.blurb && <span className="mt-0.5 block text-sm text-muted-foreground">{item.blurb}</span>}
                  </>
                ) : (
                  <span className="inline-flex items-center gap-2.5 text-[15px] transition-colors group-hover:text-muted-foreground">
                    {Icon && <Icon className="size-4 text-muted-foreground" />}
                    {item.label}
                    {item.external && <ArrowUpRightIcon className="size-3.5 text-muted-foreground" />}
                  </span>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>
      {column.more && (
        <NavLink item={column.more} onNavigate={onNavigate} className="group mt-auto inline-flex items-center gap-1.5 pt-8 text-[15px] font-medium">
          {column.more.label} <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
        </NavLink>
      )}
    </div>
  );
}

/** Columns of links, plus a picture card: the menu's feature, or whichever item with art was hovered last. */
function MenuPanel({ menu, onNavigate }: { menu: NavMenu; onNavigate: () => void }) {
  const firstWithArt = menu.columns.flatMap((c) => c.items).find((i) => i.art);
  const [hovered, setHovered] = useState<NavItem | undefined>(menu.feature ? undefined : firstWithArt);
  const card = hovered?.art
    ? { href: hovered.href, art: hovered.art, eyebrow: hovered.label, title: hovered.blurb ?? hovered.label }
    : menu.feature;
  const SPAN = { 2: "lg:col-span-2", 3: "lg:col-span-3", 4: "lg:col-span-4", 5: "lg:col-span-5" } as const;
  const spans = menu.columns.map((c) => SPAN[c.span ?? (c.wide ? 5 : c.size === "lg" ? 4 : 2)]);
  return (
    <div className="grid gap-10 lg:grid-cols-12">
      {menu.columns.map((c, i) => (
        <div key={c.title} className={spans[i]}>
          <Column column={c} onNavigate={onNavigate} onHover={(item) => item.art && setHovered(item)} />
        </div>
      ))}
      {card && (
        <Link href={card.href} onClick={onNavigate} className="group hidden flex-col gap-3 lg:col-span-3 lg:col-start-10 lg:flex">
          <ArtTile src={artSrc(card.art)} className="aspect-[4/3]" />
          <span className="font-mono text-[11px] tracking-[0.18em] text-muted-foreground uppercase">{card.eyebrow}</span>
          <span className="inline-flex items-center gap-1.5 text-[15px] leading-snug font-medium">
            {card.title} <ArrowRightIcon className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      )}
    </div>
  );
}

/** A title and blurb on the left, picture cards on the right: the Blog and Research menus. */
function CardsPanel({ section, onNavigate }: { section: CardSection; onNavigate: () => void }) {
  return (
    <div className="grid lg:grid-cols-2">
      <div className="flex flex-col py-10 pr-10">
        <p className="text-[1.75rem] leading-tight font-medium tracking-[-0.02em]">{section.label}</p>
        <p className="mt-1 text-sm text-muted-foreground">{section.blurb}</p>
        <Link href={section.href} onClick={onNavigate} className="group mt-auto inline-flex items-center gap-1.5 pt-10 text-[15px] font-medium">
          {section.more} <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
      <div className="grid gap-6 py-10 sm:grid-cols-2 lg:pl-10">
        {section.cards.map((p) => (
          <Link key={p.href} href={p.href} onClick={onNavigate} className="group flex flex-col gap-3">
            <ArtTile src={p.image} className="aspect-[16/10]" />
            <span className="text-[15px] leading-snug font-medium text-pretty">
              {p.title} <ArrowRightIcon className="inline size-4 align-[-3px] transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

const triggerClass = "inline-flex h-9 items-center gap-1 rounded-full px-4 text-[15px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function MainNav({ menus, sections, actions }: { menus: NavMenu[]; sections: CardSection[]; actions: ReactNode }) {
  const [open, setOpen] = useState<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  const all = [...menus.map((m) => m.label), ...sections.map((s) => s.label)];
  const active = menus.find((m) => m.label === open);
  const activeSection = sections.find((s) => s.label === open);

  return (
    <header
      ref={headerRef}
      onMouseLeave={scheduleClose}
      onMouseEnter={cancelClose}
      className={cn("sticky top-0 z-40 border-b transition-colors", open ? "border-border bg-background" : "border-border/60 bg-background/80 backdrop-blur")}
    >
      <div className="container-marketing flex h-16 items-center gap-8">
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
              className={cn(triggerClass, open === label ? "bg-muted text-foreground" : "text-foreground/80 hover:text-foreground")}
            >
              {label}
            </button>
          ))}
          <Link href="/company" onMouseEnter={scheduleClose} className={cn(triggerClass, "text-foreground/80 hover:text-foreground")}>
            Company
          </Link>
        </nav>
        <div className="ml-auto hidden items-center lg:flex">{actions}</div>
        <MobileNav menus={menus} sections={sections} />
      </div>

      {open && (
        <div id={panelId} role="region" aria-label={open} className="absolute inset-x-0 top-full border-b border-border bg-background shadow-[0_24px_48px_-24px_rgb(0_0_0/0.12)] animate-in fade-in slide-in-from-top-1 duration-200">
          {activeSection ? (
            <div className="bg-[linear-gradient(to_right,var(--background)_50%,#f4f4f5_50%)] max-lg:bg-background">
              <div className="container-marketing">
                <CardsPanel key={activeSection.label} section={activeSection} onNavigate={close} />
              </div>
            </div>
          ) : (
            active && (
              <div className="container-marketing py-10">
                <MenuPanel key={active.label} menu={active} onNavigate={close} />
              </div>
            )
          )}
        </div>
      )}
    </header>
  );
}

const mobileLink = "flex items-center gap-1.5 py-1.5 text-[15px] no-underline!";

function MobileNav({ menus, sections }: { menus: NavMenu[]; sections: CardSection[] }) {
  return (
    <Sheet>
      <SheetTrigger render={<Button variant="ghost" size="icon" className="ml-auto lg:hidden" aria-label="Open menu" />}>
        <MenuIcon />
      </SheetTrigger>
      <SheetContent side="right" className="w-[88vw] max-w-sm overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        <nav className="px-4 pb-8" aria-label="Mobile">
          <Accordion className="w-full">
            {menus.map((m) => (
              <AccordionItem key={m.label} value={m.label}>
                <AccordionTrigger className="text-base">{m.label}</AccordionTrigger>
                <AccordionContent>
                  <div className="grid gap-5 pb-2">
                    {m.columns.map((c) => (
                      <div key={c.title}>
                        <p className="mb-2 text-xs font-medium text-muted-foreground">{c.title}</p>
                        <ul className="grid gap-1">
                          {[...c.items, ...(c.more ? [c.more] : [])].map((item) => (
                            <li key={item.href + item.label}>
                              <SheetClose
                                render={item.external ? <a href={item.href} target="_blank" rel="noreferrer" className={mobileLink} /> : <Link href={item.href} className={mobileLink} />}
                              >
                                {item.label}
                                {item.external && <ArrowUpRightIcon className="size-3.5 text-muted-foreground" />}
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
            {sections.map((s) => (
              <AccordionItem key={s.label} value={s.label}>
                <AccordionTrigger className="text-base">{s.label}</AccordionTrigger>
                <AccordionContent>
                  <ul className="grid gap-1 pb-2">
                    {[...s.cards, { href: s.href, title: s.more, image: "" }].map((p) => (
                      <li key={p.href}>
                        <SheetClose render={<Link href={p.href} className={mobileLink} />}>{p.title}</SheetClose>
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <SheetClose render={<Link href="/company" className="flex items-center justify-between border-b py-4 text-base font-medium" />}>
            Company <ChevronDownIcon className="size-4 -rotate-90 text-muted-foreground" />
          </SheetClose>
          <div className="mt-6 grid gap-2">
            <SheetClose render={<Link href="/login" className={buttonVariants({ variant: "outline", size: "lg" })} />}>Log in</SheetClose>
            <SheetClose render={<Link href="/#start" className={buttonVariants({ size: "lg" })} />}>Get Started</SheetClose>
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
