import type { SculptureName } from "@/components/voxel/sculptures";

/**
 * Solution landing pages (/solutions/<slug>): five use cases and four industries,
 * all rendered by one template. Icons are names, mapped to lucide in the page.
 */

export type CapabilityIcon =
  | "browser" | "camera" | "brain" | "ranked" | "api" | "jira" | "personas" | "journey" | "replay" | "compare"
  | "ai" | "report" | "mobile" | "trust" | "retest" | "preview" | "search" | "cart" | "server" | "shield" | "docs" | "share";

export type Solution = {
  slug: string;
  kind: "use-case" | "industry";
  art: SculptureName;
  nav: { label: string; blurb: string };
  meta: { title: string; description: string; keywords: string[] };
  hero: { title: string; subtitle: string };
  /** Business outcomes, shown as a three-up strip under the hero. */
  outcomes: { value: string; label: string }[];
  shift: { title: string; before: string[]; after: string[] };
  demo: { title: string; body: string };
  steps: { title: string; body: string }[];
  capabilities: { icon: CapabilityIcon; title: string; body: string }[];
  tasks: { title: string; items: string[] };
  code?: { title: string; body: string };
  faqs: [string, string][];
  related: string[];
};

const NO_ORDERS = "No. AI personas never buy anything or submit forms that change data. On a checkout they stop at the payment step.";
const PUBLIC_ONLY = "Any public URL works, including preview deployments. Logged-in pages, localhost and private networks aren't supported.";

export const SOLUTIONS: Solution[] = [
  /* ------------------------------------------------------------ use cases */
  {
    slug: "quality-assurance",
    kind: "use-case",
    art: "knot",
    nav: { label: "Quality assurance", blurb: "Catch broken journeys before release" },
    meta: {
      title: "AI QA testing: catch broken user journeys before release",
      description: "AI personas run your key user journeys in a real browser before every release and report what broke, with a screenshot of every step.",
      keywords: ["AI QA testing", "UX QA", "release testing", "user journey testing"],
    },
    hero: {
      title: "Faster QA. Fewer broken releases.",
      subtitle: "AI personas walk your key journeys in a real browser and report exactly where they got stuck, with a screenshot of every step. Run it before every release.",
    },
    outcomes: [
      { value: "Minutes", label: "from a URL to a full run of your key journeys" },
      { value: "Every step", label: "recorded with a screenshot, the action and the reason" },
      { value: "Re-tests", label: "of each fix with the personas who hit it, from Jira or the API" },
    ],
    shift: {
      title: "From manual click-throughs to a repeatable check.",
      before: [
        "Someone clicks through checkout by hand before each release",
        "Scripted tests pass while the page is still confusing",
        "Bug reports arrive without steps or screenshots",
      ],
      after: [
        "Personas run the same journeys in minutes, as often as you ship",
        "They judge whether a person could actually finish the task",
        "Every issue comes with the steps, screenshots and a suggested fix",
      ],
    },
    demo: { title: "Watch a release check run.", body: "Four AI personas try to buy a charger on a demo store. Follow each one live, then see what blocked them." },
    steps: [
      { title: "Pick the journeys that matter", body: "Sign-up, checkout, pricing, search. Write each one as a task, like “Can a new visitor start a free trial?”" },
      { title: "Run before you ship", body: "Start a test from the dashboard, from Jira, or from CI with the REST API." },
      { title: "Review what broke", body: "Findings are ranked by severity, with the persona, the step and the screenshot behind each one." },
      { title: "Re-test the fix", body: "From Jira or the API, re-run the task with the personas who hit the problem and get a fixed or still-there verdict." },
    ],
    capabilities: [
      { icon: "browser", title: "Real Chromium browser", body: "Personas click, type and scroll on your live pages, on desktop and mobile." },
      { icon: "camera", title: "A screenshot of every step", body: "See exactly what the persona saw when something went wrong." },
      { icon: "brain", title: "Reasons, not just results", body: "Each step records what the persona was trying to do, so a failure explains itself." },
      { icon: "ranked", title: "Ranked by severity", body: "High, medium and low findings, so the release blockers come first." },
      { icon: "api", title: "REST API", body: "Start tests and read findings from scripts and CI." },
      { icon: "jira", title: "Jira", body: "File findings as work items and re-test them when they're done." },
    ],
    tasks: {
      title: "Journeys teams check before a release",
      items: [
        "Can a new visitor sign up for a free trial?",
        "Can a shopper add an item and reach payment?",
        "Can someone find the price of the Pro plan?",
        "Does the mobile menu reach every key page?",
        "Can a visitor find the returns policy from a product page?",
        "Does search return the product someone typed?",
      ],
    },
    code: { title: "Run it from CI.", body: "Start a test on every deploy and read the findings when it finishes. API access is on request." },
    faqs: [
      ["Does this replace our test suite?", "No. Unit and end-to-end tests check that the code does what you wrote. Phanera checks whether a person could actually complete the task, and catches the confusing labels, hidden buttons and dead ends that scripted tests pass."],
      ["Can it test staging or preview environments?", PUBLIC_ONLY],
      ["Will personas place real orders?", NO_ORDERS],
      ["How do we run it on every release?", "Call the REST API from your CI, or start tests from Jira. API access is on request."],
    ],
    related: ["prototype-testing", "conversion-optimisation", "saas"],
  },
  {
    slug: "ux-research",
    kind: "use-case",
    art: "butterfly",
    nav: { label: "UX research", blurb: "Research insights in minutes, not weeks" },
    meta: {
      title: "AI user research: usability insights in minutes",
      description: "Run usability studies with AI personas before you recruit. See where different kinds of users struggle, with session replays and prioritised findings.",
      keywords: ["AI user research", "synthetic users", "AI usability testing", "UX research tools"],
    },
    hero: {
      title: "User research in minutes, not weeks.",
      subtitle: "Send AI personas with different goals and patience through the same task. See who succeeds, who gets stuck and why, before you spend a week recruiting.",
    },
    outcomes: [
      { value: "Minutes", label: "per study, instead of weeks of recruiting and scheduling" },
      { value: "Up to 10", label: "personas per test, each with its own goal and habits" },
      { value: "Every step", label: "replayable, with the persona's reasoning" },
    ],
    shift: {
      title: "Research before the research.",
      before: [
        "Recruiting and scheduling takes weeks",
        "Small budgets mean testing once a quarter",
        "Session notes are hard to share and harder to act on",
      ],
      after: [
        "Get a first read on a flow the same day",
        "Test every iteration, then take the open questions to real users",
        "Share one report with replays, findings and fixes",
      ],
    },
    demo: { title: "See a study run.", body: "Four personas with different goals attempt the same task on a demo store. Watch where their journeys split." },
    steps: [
      { title: "Describe your audience", body: "Phanera suggests personas from your website. Edit them, or paste in personas from your own research." },
      { title: "Set the task", body: "One clear question, like “Can a first-time visitor work out what we sell?”" },
      { title: "Watch them work", body: "Follow each persona live as it explores your site in a real browser." },
      { title: "Synthesise", body: "An independent review of every session turns them into prioritised findings with evidence." },
    ],
    capabilities: [
      { icon: "personas", title: "Personas from your research", body: "Give each one a goal, context, behaviour and patience, or start from Phanera's suggestions." },
      { icon: "journey", title: "User journey maps", body: "Every page, click and wrong turn, laid out as a journey." },
      { icon: "replay", title: "Session replays", body: "Step through each session with the screenshot and the persona's thinking." },
      { icon: "compare", title: "Compare segments", body: "See which personas finished the task and which gave up, side by side." },
      { icon: "ai", title: "An AI assistant persona", body: "Every test includes one, so you also see how assistants read your site." },
      { icon: "report", title: "Shareable report", body: "One link with findings, evidence and suggested fixes." },
    ],
    tasks: {
      title: "Questions researchers answer with Phanera",
      items: [
        "Do first-time visitors understand what we sell?",
        "Can a skeptical buyer find the pricing details they need?",
        "Where do impatient visitors give up during sign-up?",
        "Is the same task easier on a competitor's site?",
        "Do people understand our navigation labels?",
        "What do visitors expect to find on the pricing page?",
      ],
    },
    faqs: [
      ["Are AI personas a replacement for real users?", "No. They surface usability issues early and cheaply, so your sessions with real customers go further. Use them to narrow down what to ask, not to skip asking."],
      ["Can I use our existing personas?", "Yes. Paste in the details of personas from your own research: their goal, context, behaviour and patience."],
      ["Can I test a competitor's website?", "Yes. Any public website works, so you can run the same task on yours and theirs."],
      ["How long does a study take?", "Usually a few minutes. You can follow each persona live while it works."],
    ],
    related: ["prototype-testing", "conversion-optimisation", "agencies"],
  },
  {
    slug: "conversion-optimisation",
    kind: "use-case",
    art: "shell",
    nav: { label: "Conversion optimisation", blurb: "Find where visitors drop off, and why" },
    meta: {
      title: "Conversion rate optimisation with AI personas",
      description: "Find the friction that costs you sign-ups and sales. AI personas attempt your funnel and show where and why they hesitate, with fixes ranked by severity.",
      keywords: ["conversion rate optimisation", "CRO", "funnel analysis", "checkout friction"],
    },
    hero: {
      title: "Find the friction that costs you customers.",
      subtitle: "Analytics shows where visitors drop off. Phanera shows why: AI personas attempt your sign-up or checkout and report what confused them, step by step.",
    },
    outcomes: [
      { value: "The why", label: "behind each drop-off, in the persona's own words" },
      { value: "Ranked", label: "fixes ordered by severity, so you start with the biggest leak" },
      { value: "Pre-launch", label: "checks on a new funnel before it costs you traffic" },
    ],
    shift: {
      title: "From guessing to knowing.",
      before: [
        "The funnel shows a drop at step three, but not the reason",
        "A/B tests need weeks of traffic before they say anything",
        "Redesigns ship on opinion",
      ],
      after: [
        "See the moment a persona hesitated, and what it was thinking",
        "Check a variant before you spend traffic on it",
        "Back every change with evidence and screenshots",
      ],
    },
    demo: { title: "Watch shoppers hit friction.", body: "Four personas try to reach payment on a demo store. Two of them stall at the same step, for different reasons." },
    steps: [
      { title: "Pick a funnel", body: "Sign-up, checkout, a demo request or the pricing page." },
      { title: "Choose who to send", body: "A bargain hunter, a careful first-time buyer, someone shopping one-handed on a phone." },
      { title: "See the friction", body: "Every hesitation, wrong turn and unanswered question is marked on the journey." },
      { title: "Fix and re-test", body: "Change the page, then re-run the task with the personas who struggled." },
    ],
    capabilities: [
      { icon: "journey", title: "Funnel journeys", body: "Each persona's path through the funnel, with the step where it stalled." },
      { icon: "mobile", title: "Desktop and mobile", body: "Send phone shoppers and desktop shoppers through the same funnel." },
      { icon: "trust", title: "Costs and trust", body: "Personas react to hidden costs, vague policies and missing prices, the way careful visitors do." },
      { icon: "ranked", title: "Ranked fixes", body: "Every finding comes with a severity and a suggested fix." },
      { icon: "replay", title: "Session replays", body: "Show the team the exact moment a visitor would have left." },
      { icon: "retest", title: "Re-tests", body: "From Jira or the API, check a fix worked before real traffic sees it." },
    ],
    tasks: {
      title: "Funnels teams test",
      items: [
        "Can a shopper reach payment without creating an account?",
        "Is the total cost clear before checkout?",
        "Can a visitor book a demo in under two minutes?",
        "Does the mobile checkout work one-handed?",
        "Do visitors understand the difference between plans?",
        "Can someone find a discount code field, and does it scare them off?",
      ],
    },
    faqs: [
      ["Does this replace A/B testing?", "No. A/B tests measure which version wins with real traffic. Phanera tells you why a step is confusing, so you test better ideas and fewer of them."],
      ["Will personas complete purchases?", NO_ORDERS],
      ["Can we test a page before it goes live?", PUBLIC_ONLY],
    ],
    related: ["ecommerce", "ux-research", "quality-assurance"],
  },
  {
    slug: "prototype-testing",
    kind: "use-case",
    art: "bonsai",
    nav: { label: "Prototype testing", blurb: "Validate designs before you build" },
    meta: {
      title: "Prototype testing with AI personas",
      description: "Test a prototype or preview deployment with AI personas before you commit engineering time. See which flows work and what to change.",
      keywords: ["prototype testing", "design validation", "usability testing prototypes", "concept testing"],
    },
    hero: {
      title: "Validate the design before you build the rest.",
      subtitle: "Put a prototype or preview link in front of AI personas the day it's ready. Find the confusing steps while they're still cheap to change.",
    },
    outcomes: [
      { value: "Same day", label: "feedback on a new flow, without booking sessions" },
      { value: "Earlier", label: "fixes, while they're a design change and not a rebuild" },
      { value: "Every version", label: "tested, not just the final one" },
    ],
    shift: {
      title: "Test earlier. Change less later.",
      before: [
        "Prototypes get a quick hallway review",
        "Real feedback arrives after the build",
        "Late changes cost sprints",
      ],
      after: [
        "Every iteration gets a proper usability test",
        "Problems surface while they're still a design change",
        "Engineering builds a flow that's already been tried",
      ],
    },
    demo: { title: "See a flow tested end to end.", body: "The same test you'd run on a prototype, shown here on a demo store." },
    steps: [
      { title: "Share a public link", body: "A coded prototype, a preview deployment or a staging site on a public URL." },
      { title: "Set the task", body: "The job the new design is meant to make easy." },
      { title: "Compare versions", body: "Run the same task on two versions and see which personas finished on each." },
      { title: "Hand over the evidence", body: "Share the report with design and engineering, with replays of every session." },
    ],
    capabilities: [
      { icon: "preview", title: "Preview links", body: "Test a preview deployment or prototype as soon as it has a public URL." },
      { icon: "compare", title: "Compare versions", body: "Same task, same personas, two designs." },
      { icon: "personas", title: "Your target users", body: "Personas built from your audience, not generic testers." },
      { icon: "replay", title: "Session replays", body: "Every step with the screenshot and the persona's reasoning." },
      { icon: "ranked", title: "Suggested fixes", body: "Each finding comes with a severity and a concrete change to try." },
      { icon: "share", title: "One link to share", body: "Send the report to people who weren't in the room." },
    ],
    tasks: {
      title: "Questions to ask a prototype",
      items: [
        "Can a new user get through onboarding without help?",
        "Do people understand the new navigation labels?",
        "Can someone find the setting they need in the new menu?",
        "Is the empty state clear about what to do next?",
        "Is the new pricing layout easier to compare?",
        "Which of two sign-up flows do more personas finish?",
      ],
    },
    faqs: [
      ["Can it test design-tool prototypes?", "Personas use real web pages, so they work best on coded prototypes and preview deployments. Canvas-based prototype viewers are much harder for them to read."],
      ["Do we need the whole product built?", "No. A prototype that covers the flow you're testing is enough."],
      ["Can it test pages behind a login?", PUBLIC_ONLY],
    ],
    related: ["ux-research", "quality-assurance", "saas"],
  },
  {
    slug: "ai-assistant-readiness",
    kind: "use-case",
    art: "orbit",
    nav: { label: "AI assistant readiness", blurb: "Make sure AI assistants get you right" },
    meta: {
      title: "AI assistant readiness: can AI agents read your website?",
      description: "Check whether AI assistants and agents can find, read and use your website, and whether they describe your product correctly.",
      keywords: ["AI readiness", "AI agent accessibility", "llms.txt", "generative engine optimisation"],
    },
    hero: {
      title: "Be the answer when buyers ask AI.",
      subtitle: "More buyers ask ChatGPT and other assistants which product to choose. Phanera checks whether those assistants can find, read and use your pages, and whether they get your product right.",
    },
    outcomes: [
      { value: "Every test", label: "includes an AI assistant persona alongside your human ones" },
      { value: "4 checks", label: "can they find, read and use your pages, and get you right" },
      { value: "Fixes", label: "specific enough to hand straight to your developers" },
    ],
    shift: {
      title: "Your next visitor might not be a person.",
      before: [
        "Sites are built and tested for human eyes only",
        "Nobody knows what assistants say about the product",
        "Agents fail on buttons with no labels",
      ],
      after: [
        "See your site the way an assistant reads it",
        "Check that it describes your product accurately",
        "Get specific fixes for labels, landmarks and links",
      ],
    },
    demo: { title: "Watch an AI shopper alongside people.", body: "Atlas, an AI shopping assistant, attempts the same task as three human personas on a demo store." },
    steps: [
      { title: "Add your URL", body: "Phanera analyses your pages and suggests personas, always including an AI assistant." },
      { title: "Run a test", body: "The assistant persona attempts the task using page structure and text, not visuals." },
      { title: "Read the AI accessibility report", body: "Sitemaps, robots rules, llms.txt, headings, landmarks and labels." },
      { title: "Fix and re-check", body: "Make the changes, then run the test again." },
    ],
    capabilities: [
      { icon: "search", title: "Can they find your pages?", body: "Sitemaps, robots rules and llms.txt." },
      { icon: "docs", title: "Can they read them?", body: "Headings, landmarks and labels." },
      { icon: "journey", title: "Can they get around?", body: "Links and buttons they can use without guessing." },
      { icon: "brain", title: "Do they get you right?", body: "Whether they describe your product accurately." },
      { icon: "ai", title: "Agent persona", body: "An AI assistant attempts the same task as everyone else." },
      { icon: "report", title: "One report", body: "AI findings sit next to human usability findings, ranked the same way." },
    ],
    tasks: {
      title: "Tasks to give an AI assistant",
      items: [
        "Can an assistant find the price of each plan?",
        "Does it describe what the product does correctly?",
        "Can an agent add the right item to the cart?",
        "Can an assistant find the docs for a specific feature?",
        "Does it know which countries you ship to?",
        "Can it tell your plans apart?",
      ],
    },
    faqs: [
      ["Is this the same as SEO?", "Related, but different. SEO is about ranking in search results. This is about whether an assistant can read and use your pages once it gets there, and whether it repeats your story correctly."],
      ["Do I need an llms.txt file?", "It helps assistants find your most important pages. Phanera checks for one alongside your sitemap and robots rules."],
      ["Which assistants does it simulate?", "The assistant persona reads pages the way AI agents do: through structure and text rather than visuals. It isn't a copy of any one product."],
    ],
    related: ["saas", "ux-research", "quality-assurance"],
  },

  /* ----------------------------------------------------------- industries */
  {
    slug: "ecommerce",
    kind: "industry",
    art: "ripple",
    nav: { label: "E-commerce", blurb: "Smoother paths from product to payment" },
    meta: {
      title: "Usability testing for e-commerce stores",
      description: "AI shoppers search, compare and check out on your store, and show you what stops them reaching payment.",
      keywords: ["e-commerce usability testing", "checkout usability", "cart abandonment", "online store UX"],
    },
    hero: {
      title: "More shoppers reach checkout.",
      subtitle: "AI shoppers search, compare and add to cart on your store, then show you every moment they hesitated, from the product page to the payment step.",
    },
    outcomes: [
      { value: "To payment", label: "personas complete the journey and stop before paying" },
      { value: "Any device", label: "phone and desktop shoppers, each with their own habits" },
      { value: "AI shoppers", label: "see how shopping assistants read your product pages" },
    ],
    shift: {
      title: "Small friction, lost sales.",
      before: [
        "Cart abandonment shows up in analytics, unexplained",
        "Mobile checkout gets tested last",
        "Shopping assistants can't read product pages",
      ],
      after: [
        "See why a shopper left, step by step",
        "Test the phone journey with a one-handed shopper",
        "Check an AI assistant can find the right item and price",
      ],
    },
    demo: { title: "Four shoppers, one store.", body: "A parent on a lunch break, a careful retiree, a student on a phone and an AI shopping assistant try to buy a charger." },
    steps: [
      { title: "Add your store", body: "Any public storefront, whatever it's built on." },
      { title: "Pick a journey", body: "Find a product, compare two, reach payment." },
      { title: "Meet your shoppers", body: "Phanera suggests shoppers from your catalogue. Edit them or describe your own." },
      { title: "Fix the leaks", body: "Ranked findings with screenshots, then re-test what you changed." },
    ],
    capabilities: [
      { icon: "search", title: "Search and filters", body: "Can shoppers find the product they came for?" },
      { icon: "cart", title: "Cart and checkout", body: "Every step up to payment, with what slowed each shopper down." },
      { icon: "mobile", title: "Phone shoppers", body: "Personas who tap quickly on a small screen." },
      { icon: "trust", title: "Costs and policies", body: "Delivery costs, returns and dates, checked the way careful buyers check them." },
      { icon: "ai", title: "AI shopping assistants", body: "An agent tries to buy the right item at the right price." },
      { icon: "retest", title: "Re-tests", body: "From Jira or the API, confirm a fix worked before the next sale." },
    ],
    tasks: {
      title: "Store journeys to test",
      items: [
        "Can a shopper find a USB-C charger and reach payment?",
        "Are delivery costs clear before checkout?",
        "Can someone find the returns policy from a product page?",
        "Can a phone shopper filter by size and price?",
        "Can a shopper check out as a guest?",
        "Does a discount code work where people expect it?",
      ],
    },
    faqs: [
      ["Will personas place orders?", NO_ORDERS],
      ["Does it work with our platform?", "Any public storefront works, whatever it's built on."],
      ["Can it test customer account pages?", PUBLIC_ONLY],
    ],
    related: ["conversion-optimisation", "ai-assistant-readiness", "quality-assurance"],
  },
  {
    slug: "saas",
    kind: "industry",
    art: "crystal",
    nav: { label: "SaaS & B2B", blurb: "More visitors into trials" },
    meta: {
      title: "Usability testing for SaaS and B2B websites",
      description: "See whether buyers understand your product, find pricing and start a trial. AI personas play evaluators, budget owners and technical buyers.",
      keywords: ["SaaS website usability", "B2B website testing", "trial conversion", "pricing page testing"],
    },
    hero: {
      title: "Turn more visitors into trials.",
      subtitle: "B2B buyers decide fast and in groups. Send a skeptical budget owner, a hurried evaluator and a technical buyer through your site and see who makes it to sign-up.",
    },
    outcomes: [
      { value: "Whole team", label: "budget owners, evaluators and engineers in one test" },
      { value: "To sign-up", label: "the pages that decide a trial, tested together" },
      { value: "Each release", label: "re-checked so a redesign doesn't break the path" },
    ],
    shift: {
      title: "Every buyer, not just the average one.",
      before: [
        "Visitors leave the homepage without understanding the product",
        "Pricing questions go to sales, or nowhere",
        "Docs and marketing pages are tested separately, if at all",
      ],
      after: [
        "See whether each kind of buyer gets what you do in seconds",
        "Find the questions your pricing page leaves open",
        "Test the path from homepage to docs to sign-up in one go",
      ],
    },
    demo: { title: "See different buyers split up.", body: "The same test, shown on a demo store: each persona takes its own route and hits its own problems." },
    steps: [
      { title: "Add your site", body: "Phanera reads your pages and suggests the buyers who'd visit them." },
      { title: "Set the task", body: "“Can a budget owner find the price for 20 seats?”" },
      { title: "Watch each buyer", body: "Evaluators skim, budget owners read the fine print, engineers head for the docs." },
      { title: "Fix and re-check", body: "Re-test after each release from the dashboard, Jira or the API." },
    ],
    capabilities: [
      { icon: "personas", title: "The buying committee", body: "Evaluators, budget owners and technical buyers, each with their own goal." },
      { icon: "trust", title: "Pricing clarity", body: "Find the questions your plans and limits leave unanswered." },
      { icon: "docs", title: "Docs and sign-up", body: "Test the whole path, not just the homepage." },
      { icon: "ai", title: "AI assistants", body: "Buyers ask assistants to compare tools. Check they get yours right." },
      { icon: "api", title: "API and CI", body: "Run the same checks after every release." },
      { icon: "jira", title: "Jira", body: "Findings become work items your team already tracks." },
    ],
    tasks: {
      title: "Buyer journeys to test",
      items: [
        "Can a new visitor explain what the product does after the homepage?",
        "Can a budget owner find the price for 20 seats?",
        "Can an engineer find the API docs from the homepage?",
        "Can someone start a free trial in under two minutes?",
        "Does the security page answer a reviewer's questions?",
        "Is it clear which plan includes single sign-on?",
      ],
    },
    faqs: [
      ["Can it test our app behind a login?", "Not yet. Test your marketing site, docs, pricing and the start of sign-up. " + PUBLIC_ONLY.replace("Any public URL works, including preview deployments. ", "")],
      ["Can we test against competitors?", "Yes. Any public website works, so you can run the same buyer task on theirs."],
      ["Can we run it on every release?", "Yes, from the REST API or Jira. API access is on request."],
    ],
    related: ["ai-assistant-readiness", "prototype-testing", "quality-assurance"],
  },
  {
    slug: "financial-services",
    kind: "industry",
    art: "cairn",
    nav: { label: "Financial services", blurb: "Clear enough to trust" },
    meta: {
      title: "Usability testing for financial services websites",
      description: "Check that people understand your rates, fees and products and can find what they need to apply, with AI personas who read the fine print.",
      keywords: ["financial services UX", "banking website usability", "fintech usability testing"],
    },
    hero: {
      title: "Clear enough to trust.",
      subtitle: "In finance, confusion looks like risk. AI personas read your rates, fees and product pages the way cautious customers do, and show you where the story breaks down.",
    },
    outcomes: [
      { value: "Fine print", label: "read by personas who check every fee and condition" },
      { value: "Read-only", label: "personas never submit applications or change data" },
      { value: "Self-host", label: "run it on your own servers with your own API key" },
    ],
    shift: {
      title: "Clarity you can check.",
      before: [
        "Customers call support to ask what a fee means",
        "Product pages are written for compliance first",
        "Clarity gets reviewed once a year, if that",
      ],
      after: [
        "See which terms confuse first-time customers",
        "Find the questions your pages leave unanswered",
        "Check clarity every time a page changes",
      ],
    },
    demo: { title: "Watch cautious customers at work.", body: "Shown on a demo store: one persona reads every line of the summary before going any further." },
    steps: [
      { title: "Add your site", body: "Product pages, rate tables, help centre." },
      { title: "Choose your customers", body: "A first-time saver, a cautious retiree, a business owner comparing accounts." },
      { title: "Set the task", body: "“Can a first-time customer find the fees for a current account?”" },
      { title: "Fix what's unclear", body: "Ranked findings with the exact wording that caused confusion." },
    ],
    capabilities: [
      { icon: "trust", title: "Fees and terms", body: "Personas look for the costs and conditions a careful customer would." },
      { icon: "personas", title: "Cautious customers", body: "First-timers, skeptics and people who read every line." },
      { icon: "ai", title: "AI assistants", body: "Check an assistant quotes your rates and products correctly." },
      { icon: "server", title: "Self-hosting", body: "Open source under MIT. Run it inside your own infrastructure." },
      { icon: "shield", title: "Read-only by design", body: "Personas never submit applications or forms that change data." },
      { icon: "report", title: "Evidence for every finding", body: "Screenshots and steps your compliance and product teams can review." },
    ],
    tasks: {
      title: "Questions to test",
      items: [
        "Can a first-time customer find the fees for a current account?",
        "Is the difference between two savings products clear?",
        "Can someone find what they need before starting an application?",
        "Can an AI assistant quote the correct interest rate?",
        "Can a customer find how to report a lost card?",
        "Is the early-repayment charge easy to find?",
      ],
    },
    faqs: [
      ["Will personas start applications?", "No. AI personas never submit forms that change data. They stop before anything is sent."],
      ["Can we run it inside our own environment?", "Yes. Phanera is open source under MIT. Self-host it on your own servers with your own Claude API key."],
      ["Is it a compliance tool?", "No. It tests clarity and usability. It doesn't check regulatory requirements."],
    ],
    related: ["ux-research", "ai-assistant-readiness", "quality-assurance"],
  },
  {
    slug: "agencies",
    kind: "industry",
    art: "dandelion",
    nav: { label: "Agencies", blurb: "Evidence for every client" },
    meta: {
      title: "Usability testing for design and digital agencies",
      description: "Back up design decisions with evidence. Test client websites and prototypes with AI personas and share one report.",
      keywords: ["agency usability testing", "UX audit", "client website audit", "design validation"],
    },
    hero: {
      title: "Show clients evidence, not opinions.",
      subtitle: "Test a prospect's site before the pitch, every prototype during the project and the final build before handover. Share one report with replays and fixes.",
    },
    outcomes: [
      { value: "Pre-pitch", label: "audits of a prospect's site, ready in minutes" },
      { value: "Every iteration", label: "tested, with replays the whole team can watch" },
      { value: "One link", label: "reports clients can open and act on" },
    ],
    shift: {
      title: "Settle the debate with a replay.",
      before: [
        "Design debates end with whoever is most senior",
        "User testing doesn't fit the budget",
        "Audits take days to write up",
      ],
      after: [
        "Show the moment a persona got stuck",
        "Test every project, not just the big ones",
        "Hand over a report with ranked fixes the same day",
      ],
    },
    demo: { title: "The report your client sees.", body: "A full test on a demo store: live sessions, then findings you can share in one link." },
    steps: [
      { title: "Add the client's site", body: "Or a prospect's, or a competitor's. Any public website." },
      { title: "Match their audience", body: "Personas suggested from the site, edited with what you know about the client's customers." },
      { title: "Run the test", body: "Usually a few minutes per task." },
      { title: "Share the report", body: "Findings, evidence and fixes in one link." },
    ],
    capabilities: [
      { icon: "share", title: "Shareable reports", body: "One link with findings, replays and suggested fixes." },
      { icon: "compare", title: "Competitor benchmarks", body: "Run the client's task on a competitor's site too." },
      { icon: "preview", title: "Prototypes and previews", body: "Test work in progress on any public URL." },
      { icon: "personas", title: "Client audiences", body: "Describe the client's customers and test with them." },
      { icon: "replay", title: "Session replays", body: "Every step with the screenshot and the persona's thinking." },
      { icon: "jira", title: "Jira", body: "Turn findings into tickets for the build team." },
    ],
    tasks: {
      title: "Where agencies use it",
      items: [
        "Where does a first-time visitor get stuck on the client's site?",
        "Is the new design easier than the old one for the same task?",
        "How does the client's checkout compare with a competitor's?",
        "Can an AI assistant describe the client's services correctly?",
        "Does the redesign still let visitors find contact details?",
        "Which of two concepts do more personas understand?",
      ],
    },
    faqs: [
      ["Can we test sites for many clients?", "Yes. Add each client's website and run tests on any of them. For higher volumes, get in touch about higher limits."],
      ["Can clients see the report?", "Yes. Share a report link with the client."],
      ["Can we test a prospect's site before we win the work?", "Yes. Any public website works."],
    ],
    related: ["ux-research", "prototype-testing", "conversion-optimisation"],
  },
];

export const solutionsOf = (kind: Solution["kind"]) => SOLUTIONS.filter((s) => s.kind === kind);
export const getSolution = (slug: string) => SOLUTIONS.find((s) => s.slug === slug);
