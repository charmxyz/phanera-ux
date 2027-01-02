# Marketing site

How the public site is built, and how to change it. For the product itself, see [TECHNICAL.md](TECHNICAL.md).

## Pages

All pages are in `src/app/(marketing)`.

| Page | URL | Where the content lives |
|---|---|---|
| Home | `/` | `src/components/landing/home/home-sections.tsx` |
| Product | `/product` | its `page.tsx` |
| Solutions | `/solutions`, `/solutions/<slug>` | `src/lib/solutions.ts` (nine pages, one template) |
| Pricing | `/pricing` | `PLANS` in `src/components/landing/sections.tsx` |
| Resources | `/resources` | built from the blog, research and templates |
| Blog | `/blog`, `/blog/<slug>` | Markdown in `content/blog` |
| Research | `/research`, `/research/<slug>` | `src/lib/research.ts` |
| Glossary | `/glossary` | `src/lib/glossary.ts` |
| FAQs | `/faqs` | `FAQS` in `sections.tsx`, plus each solution's questions |
| Why Phanera | `/company` | its `page.tsx` |
| Contact | `/contact` | its `page.tsx`; the footer has the same form |
| Integrations, Jira, API, self-host | `/integrations`, `/jira`, `/docs/api`, `/self-host` | their `page.tsx` |

Home page order: hero, demo, problem, introduction, business value, use cases, industries, research, blog, FAQ, call to action, footer.

## Navigation

Menus and footer links are in `src/components/landing/nav-data.ts`; the header is `main-nav.tsx`.

- **Platform** opens with an overview link. **Solutions** has none.
- The picture in each menu is decoration, not a link. In Solutions it follows the link being hovered.
- The header has one button: *Start for free*, or *Dashboard* when signed in.
- The bar above the header (the Startup offer) is in `site-header.tsx`. The struck-through price is `was` and `off` in `PLANS`. Change or remove both together.

## Contact

Every contact link goes to the form on `/contact` (also in the footer); don't add `mailto:` links. Messages are saved to the `contact_messages` table in Supabase. **Nothing sends an email when one arrives**, so check the table.

## Look

- **Colours:** `--color-brand-*` in `src/app/globals.css`.
- **Shared sections:** `src/components/landing/site/site-sections.tsx` (heroes, FAQ, closing call to action).
- **Width:** `container-marketing`, 1280px of content.
- **Icons:** import from `src/components/pixel-icons.tsx` (pixelarticons, MIT). The signed-in app uses lucide.

## Pixel art

Every picture is drawn by code. Nothing is stock or downloaded.

```bash
node scripts/pixel-art.mjs                      # everything
node scripts/pixel-art.mjs public/pixel saas    # one scene
node scripts/pixel-art.mjs public/pixel covers  # blog and research covers
node scripts/og-backgrounds.mjs                 # then refresh the share images
```

- Files go to `public/pixel` as lossless WebP. Scenes have a large and a small (`-sm`) size, each with a `-still` for people who prefer reduced motion.
- Use them through `Scene`, `Backdrop` (`site/scene.tsx`) and `Cover` (`site/cover.tsx`).
- **Art is always shown at exactly 2 CSS pixels per drawn pixel.** Crop it to fit; never scale it, and don't add parallax or hover zoom. Any fraction makes it blurry.

## Demo

The home page demo is a live component (`src/components/landing/demo/demo-film.tsx`), not a video. To render it as a video (1080p, 60fps, silent), with the dev server running:

```bash
node scripts/render-demo-film.mjs http://localhost:3000 launch-video/demo.mp4
```

It films `/promo/demo-film`, which search engines are told to skip. `launch-video/` is not committed.

## Search and AI assistants

| What | Where | Updates itself? |
|---|---|---|
| Sitemap | `src/app/sitemap.ts` | Posts, papers and solutions do. Add other new pages by hand. |
| Robots | `src/app/robots.ts` | No. AI crawlers are allowed by name, with the same private paths blocked. |
| `llms.txt` | `src/app/llms.txt/route.ts` | Posts, papers and solutions do. Add other new pages by hand. |
| Share images | `opengraph-image.tsx` files, template in `src/lib/og.tsx` | Yes. Posts, papers and solutions get their own; other pages share one. |
| Structured data | JSON-LD in each `page.tsx` | Yes, from the page's own data. |

Every indexable page needs:

- a `title` that makes sense in a search result. `brandedTitle` adds the brand only when it fits.
- a `description` of 70 to 160 characters
- `alternates.canonical`
- exactly one `h1`

A page that sets its own `openGraph` needs its own `opengraph-image.tsx` too, unless it sits directly in `(marketing)`.

## Adding things

- **A blog post:** add `content/blog/<slug>.md` with `title`, `description`, `date` and `keyword`. Add a `## FAQ` section with `###` questions to get FAQ structured data.
- **A solution:** add an entry to `src/lib/solutions.ts` and a scene with the same slug to `scripts/pixel-art.mjs`, then run both art scripts.

## Releasing

The web app is on Vercel and the worker is on Railway. Before pushing to `main`:

```bash
pnpm typecheck && pnpm lint && pnpm build
```
