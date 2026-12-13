import type { SculptureName } from "@/components/voxel/sculptures";

/** Papers shown on /research. Newest first. Numbers come from the paper itself. */

export type Paper = {
  slug: string;
  title: string;
  /** Voxel art (public/art), not shared with any other page. */
  art: SculptureName;
  /** The paper's subtitle, shown under the title on its own page. */
  subtitle?: string;
  /** One or two plain sentences for cards and meta descriptions. */
  summary: string;
  abstract: string;
  date: string;
  authors: string[];
  doi: string;
  pdf: string;
  code: string;
  status: string;
  /** Topic labels on cards. */
  tags: string[];
  /** Plain headline numbers: a big stat, a short label under it, one sentence of detail. */
  findings: { stat: string; label: string; text: string }[];
  /** Share of planted problems found, per condition, for the chart on the paper page. */
  chart?: { caption: string; bars: { label: string; value: number }[] };
  bibtex: string;
};

export const PAPERS: Paper[] = [
  {
    slug: "do-personas-help-ai-agents",
    art: "lens",
    title: "Do personas help AI agents find usability problems?",
    subtitle: "A controlled comparison of no-persona, thin-persona and rich-persona web agents on websites with planted problems",
    summary: "We ran 720 AI test sessions on websites with planted usability problems. Agents with a detailed persona found 26% more problems than agents with no persona.",
    tags: ["AI agents", "Usability testing"],
    abstract:
      "AI agents that browse websites are increasingly used to run usability tests, and almost every such system gives each agent a persona. Whether the persona helps has not been tested against a known answer. We compare three agents that are identical except for the persona: no persona, a one-line persona (name, age and job), and the rich, generated persona used by the open-source Phanera system. We built three websites (a shop, a software product and a local council) with 36 planted usability problems and a problem-free twin of each, and ran 720 browser sessions with Claude Opus 5.5, in panels of five sessions per task. Panels of rich-persona agents found 65% of the planted problems on their task's path, against 52% with no persona (a gain of 13 percentage points, 95% CI 5 to 22) and 51% with one-line personas, which gave no benefit at all. The gain did not come from better single sessions, which found a similar share in every condition, but from rich-persona sessions taking more varied paths, so that a panel covered more of the site. Rich personas also wrote twice as many findings and completed fewer tasks (86% against 98%), because agents gave up more often; every give-up happened at a planted problem on the task's path. For persona-sensitive problems alone, our primary measure, the gain over no persona was similar in size but not statistically reliable. False alarms on the problem-free twins rose from 0.7 to 1.4 per report, also not statistically reliable. We release the websites, code, prompts and logs.",
    date: "2026-12-13",
    authors: ["Saffan Firdaus"],
    doi: "10.5281/zenodo.25158376",
    pdf: "/research/do-personas-help-ai-agents.pdf",
    code: "https://github.com/charmxyz/phanera-research",
    status: "Preprint, not yet peer reviewed",
    findings: [
      // 64.8% vs 51.6% (results/summary.json): 1.26 times as many.
      { stat: "+26%", label: "more problems found", text: "Agents with a detailed persona found 65% of the planted problems. Agents with no persona found 52%." },
      { stat: "720", label: "test sessions", text: "Run on 3 websites we built, with 36 usability problems planted in them." },
      { stat: "No gain", label: "from one-line personas", text: "Just a name, age and job found 51%, the same as no persona." },
    ],
    chart: {
      caption: "Share of planted problems on the task's path found by a panel of five agents.",
      bars: [
        { label: "No persona", value: 52 },
        { label: "One-line persona", value: 51 },
        { label: "Phanera persona", value: 65 },
      ],
    },
    bibtex: `@misc{firdaus2026personas,
  author    = {Firdaus, Saffan},
  title     = {Do Personas Help AI Agents Find Usability Problems? A Controlled Comparison of No-Persona, Thin-Persona and Rich-Persona Web Agents on Websites with Planted Problems},
  year      = {2026},
  publisher = {Zenodo},
  doi       = {10.5281/zenodo.25158376},
  url       = {https://doi.org/10.5281/zenodo.25158376}
}`,
  },
];

export const getPaper = (slug: string) => PAPERS.find((p) => p.slug === slug);

export function formatPaperDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
