import Link from "next/link";
import { ArrowRightIcon, Loader2Icon, PlayIcon } from "lucide-react";
import { AntAvatar } from "@/components/ants/pixel-ant";
import { DiscoveryUrlForm } from "@/components/dashboard/url-form";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** What the account has done so far, which decides what the board asks for when it has no findings. */
export type TestState = {
  /** At least one test produced a report. */
  hasResults: boolean;
  /** A test that is queued or running now. */
  activeTestId: string | null;
  /** The website used last, to start a test on. */
  website: { id: string; domain: string } | null;
};

const GHOSTS = [{ name: "To do", cards: 3 }, { name: "In progress", cards: 2 }, { name: "Done", cards: 1 }];

/** The board before the first test: one clear thing to do, in front of the board it will fill. */
export function StartTest({ tests, seed, onAddOwn }: { tests: TestState; seed: string; onAddOwn: () => void }) {
  const running = tests.activeTestId !== null;
  return (
    <div className="relative isolate grid min-h-[34rem] place-items-center overflow-hidden rounded-2xl">
      <div aria-hidden className="absolute inset-0 -z-10 grid grid-cols-3 gap-4 opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent)] max-sm:grid-cols-1">
        {GHOSTS.map((g, i) => (
          <div key={g.name} className={cn("flex flex-col gap-2.5 rounded-2xl bg-[#f6f6f7] p-3", i > 0 && "max-sm:hidden")}>
            <span className="px-1.5 pt-1 font-medium text-muted-foreground/60">{g.name}</span>
            {Array.from({ length: g.cards }, (_, n) => (
              <div key={n} className="grid gap-2.5 rounded-xl border border-border/70 bg-background p-3.5">
                <span className="h-2.5 w-4/5 rounded-full bg-muted" /><span className="h-2.5 w-1/2 rounded-full bg-muted/70" />
                <span className="mt-1 h-4 w-14 rounded-md bg-muted/70" />
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="mx-4 my-10 flex w-full max-w-xl flex-col items-center rounded-2xl border border-border bg-background px-6 py-10 text-center shadow-lg max-sm:w-auto sm:px-10">
        <AntAvatar seed={seed} size={64} state={running ? "active" : undefined} className="mb-5" />
        <h2 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">{running ? "Your test is running" : "Run a test to fill your board"}</h2>
        <p className="mt-2 max-w-sm text-muted-foreground text-pretty">
          {running ? "Each problem it finds will land here as a card." : "AI personas use your website. Each problem they hit becomes a card you can assign, schedule and close."}
        </p>
        <div className="mt-7 w-full">
          {running ? (
            <Link href={`/dashboard/tests/${tests.activeTestId}`} className={cn(buttonVariants({ size: "lg" }), "h-12 px-7 text-base")}><Loader2Icon className="animate-spin" /> Watch the test</Link>
          ) : tests.website ? (
            <div className="grid justify-items-center gap-3">
              <Link href={`/dashboard/new?website=${tests.website.id}`} className={cn(buttonVariants({ size: "lg" }), "h-12 w-full px-8 text-base sm:w-auto")}><PlayIcon /> Start a test</Link>
              <p className="text-sm text-muted-foreground">on <span className="font-mono text-foreground">{tests.website.domain}</span>, or <Link href="/dashboard/new" className="underline underline-offset-4 hover:text-foreground">another website</Link></p>
            </div>
          ) : (
            <DiscoveryUrlForm cta="Start a test" />
          )}
        </div>
        <Button variant="link" size="sm" className="mt-5 text-muted-foreground" onClick={onAddOwn}>Or add your own cards first</Button>
      </div>
    </div>
  );
}

/** The same call to action, above a board that only has people's own cards on it. */
export function StartTestBanner({ tests }: { tests: TestState }) {
  const running = tests.activeTestId !== null;
  const text = running
    ? { title: "Your test is running", body: "Each problem it finds will land here as a card." }
    : tests.hasResults
      ? { title: "No findings on your board", body: "Test another page or task, and each problem lands here as a card." }
      : { title: "Run a test to fill your board", body: "Each problem AI personas hit on your website becomes a card here." };
  const href = running ? `/dashboard/tests/${tests.activeTestId}` : tests.website ? `/dashboard/new?website=${tests.website.id}` : "/dashboard/new";
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-foreground px-5 py-4 text-background sm:px-6">
      <div className="grid gap-0.5">
        <p className="text-lg font-semibold tracking-tight">{text.title}</p>
        <p className="text-sm text-background/70">{text.body}</p>
      </div>
      <Link href={href} className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "h-11 px-6 text-base")}>{running ? "Watch the test" : "Start a test"} <ArrowRightIcon /></Link>
    </div>
  );
}
