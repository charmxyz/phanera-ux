"use client";

import { useState } from "react";
import Link from "next/link";
import { SearchIcon } from "@/components/pixel-icons";
import { Cover } from "@/components/landing/site/cover";
import { cn } from "@/lib/utils";

const TYPES = ["Research", "Guide", "Comparison", "Template"] as const;
export type Resource = { href: string; type: (typeof TYPES)[number]; title: string; body: string; external?: boolean };

export function ResourceLibrary({ resources }: { resources: Resource[] }) {
  const [type, setType] = useState<Resource["type"] | null>(null);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = resources.filter((r) => (!type || r.type === type) && (!q || `${r.title} ${r.body}`.toLowerCase().includes(q)));

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {[null, ...TYPES].map((x) => (
          <button
            key={x ?? "All"}
            type="button"
            aria-pressed={type === x}
            onClick={() => setType(x)}
            className={cn("h-10 rounded-full px-4 text-[15px] outline-none focus-visible:ring-3 focus-visible:ring-brand/40", type === x ? "bg-brand text-white" : "bg-brand-mist hover:bg-brand-sky/50")}
          >
            {x ?? "All"}
          </button>
        ))}
        <label className="flex h-10 w-full items-center gap-2 rounded-full border border-input px-4 focus-within:ring-3 focus-within:ring-brand/40 sm:ml-auto sm:w-64">
          <SearchIcon className="size-[18px] text-muted-foreground" aria-hidden />
          <span className="sr-only">Search resources</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" className="min-w-0 flex-1 bg-transparent text-base outline-none sm:text-[15px]" />
        </label>
      </div>
      <p role="status" className="sr-only">{shown.length} resources</p>
      {shown.length === 0 && <p className="mt-16 text-muted-foreground">Nothing matches that. Try a shorter search.</p>}
      <ul className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((r, i) => {
          const inner = (
            <>
              <Cover seed={r.href} tone={i} className="aspect-[16/10] rounded-[28px]" />
              <p className="mt-5 text-sm text-brand">{r.type}</p>
              <h2 className="mt-1 text-xl leading-snug tracking-[-0.02em] text-balance group-hover:text-brand">{r.title}</h2>
              <p className="mt-2 line-clamp-2 text-sm text-pretty text-muted-foreground">{r.body}</p>
            </>
          );
          const cls = "group block rounded-[28px] outline-none focus-visible:ring-4 focus-visible:ring-brand/40";
          return <li key={r.href}>{r.external ? <a href={r.href} target="_blank" rel="noreferrer" className={cls}>{inner}</a> : <Link href={r.href} className={cls}>{inner}</Link>}</li>;
        })}
      </ul>
    </>
  );
}
