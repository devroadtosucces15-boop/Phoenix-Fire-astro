# Handoff: porting Phoenix Fire to real Astro pages (option C)

Written 2026-12-06. Read `DEPLOY.md` first for how this repo is built and published today.

## Goal

Make the Phoenix Fire site's pages real `.astro` files so Stacki can open and edit them, while the site keeps
its live data, its URLs and everything that depends on it.

## Where things stand

| | Address | State |
|---|---|---|
| Original site | https://devroadtosucces15-boop.github.io/Phoenix-Fire/ | Live. Rebuilt every 15 minutes by the original repo's `update.yml`. **Do not touch.** |
| Original repo | `devroadtosucces15-boop/Phoenix-Fire` (local: `../Phoenix-Fire`) | Source of truth for the generator, bot, data and workflows. **Do not touch.** |
| Working copy | `devroadtosucces15-boop/Phoenix-Fire-astro` (this repo) | All port work happens here. |
| Working copy site | https://devroadtosucces15-boop.github.io/Phoenix-Fire-astro/ | Manual deploy only. On 2026-12-06 eight sampled files were byte-identical to the original. Data is frozen at the copy date. |

In this repo the original project lives under `public/`. `astro build` today produces only 13 tool and demo
pages; the published site is still the generator's output (`cd public && node phoenix/build.mjs --live --out ../site`).

## Rules that keep the existing site safe

1. **Nothing is pushed to the original repo** until the cutover phase, and that phase needs the owner's
   explicit go-ahead. No remote for it is configured here; keep it that way until then.
2. **No scheduled workflow in this repo.** Two repos running the 15-minute update would double-post to Discord.
   `deploy.yml` stays manual.
3. **No secrets here.** The port needs none. Bot tokens and webhooks stay in the original repo's Actions secrets.
4. **The generator keeps working throughout.** Do not delete or edit files under `public/` that
   `phoenix/build.mjs` reads. It is the reference every ported page is checked against. (The Stacki import
   already broke it once by converting `phoenix/claim.html` and `phoenix/studio/player-studio.html`; both are
   restored and must stay plain HTML.)
5. **A page counts as ported only when the parity check passes** (phase 1). Until then the generator's version
   of that page is the one that ships.
6. **Work on a branch** (`astro-port`), merge to `main` per phase.
7. **This copy is a preview only. The bots must not run from it.** `public/bot/` and `public/dj/` are kept
   as files because the generator reads `bot/*.js`, but this repo has no bot workflows (`bot.yml` and the
   relay workflows were not copied), no Actions secrets and no Worker deploy. Do not add any of them, and do
   not run `wrangler deploy` or the slash-command registration from this copy.

## How the generator works (what is being ported)

`public/phoenix/build.mjs` (166 long lines) is a wrapper. In a temp folder it:

1. copies `next/`, `web/`, `scripts/` and `bot/*.js`
2. copies `config.json` and `data/` (live mode)
3. rebrands the copy: `phoenix/recolor.sh` swaps colours, and a list of regexes swaps NOREX names for PHOENIX
4. overlays files from `phoenix/overlay/` and writes brand tokens from `config.json` into `phoenix.css`
5. runs `next/build.mjs --preview`, which writes the pages
6. runs the classic `scripts/build.mjs` (135 KB) only to produce `api/*.json`, `sw.js`, `offline.html`, `404.html`
7. post-processes every HTML file: root paths, first-visit defaults script, `phoenix.css`, `phoenix3d.js`,
   robots and Open Graph tags, home hero text
8. writes `members.html` from `phoenix/claim.html`, the player studio page, `assets/`, and 759 redirect stubs
9. runs `phoenix/leakcheck.mjs` so no NOREX text ships

The actual page markup comes from `public/next/`:

| Part | Files | Size |
|---|---|---|
| Page shell (head, nav, footer) | `next/lib/ui.mjs` | 24 KB |
| Shared widgets | `next/lib/widgets.mjs` | 35 KB |
| Data loading | `next/lib/data.mjs` | 14 KB |
| Page builders | `next/pages/*.mjs` (13 files) | 0.8 to 38 KB each |
| Browser JS and CSS, copied as-is | `next/static/` (135 files, 3.3 MB), six files from `web/` | |
| Standalone tools | `next/stream/overlay`, `next/stream/activity` | |

Output: 614 top-level `.html` pages (flat names such as `match-<id>.html`), plus `clubs/`, `matches/`,
`players/` folders that are almost all redirect stubs (776 stub files counted).

The pages are HTML strings built in JavaScript, with most behaviour in browser scripts that read `api/*.json`
and call the Worker.

## What must not change (the contract)

- **URLs.** Flat `.html` file names and the redirect stubs. Discord posts link to `matches/<id>.html`.
  `astro.config.mjs` already uses `build.format: 'preserve'` for this.
- **Relative links.** Pages use relative URLs and `window.NOREX_ROOT`, which is why the same build works under
  both `/Phoenix-Fire/` and `/Phoenix-Fire-astro/`. Do not introduce root-absolute links.
- **Files other things read:** `api/*.json` (the bot reads `api/cards.json`), `cards/*.png`, `assets/crest.png`,
  `sw.js`, `manifest.webmanifest`, `share.png`, `members.html`.
- **Robots and Open Graph tags**, including which pages are indexable (`next/lib/swap.mjs`, `indexable()`).
- **No NOREX text** in the output.

## Roadmap

Each phase ends with a check. Do not start the next phase until it passes.

### Phase 0: prove Stacki can use it (half a day)

The whole plan rests on Stacki editing data-driven Astro pages usefully. That is **unverified**.

- Hand-port the home page, `index.html`, to `src/pages/index.astro` with a first cut of a `Layout.astro` taken
  from `next/lib/ui.mjs`. The owner asked to start from the home page. Find its builder first: it is not one of
  the obviously named files in `next/pages/` (check `club.mjs` and the page list in `next/build.mjs`). Include
  the home hero rewrite that `phoenix/build.mjs` applies to `index.html` in its post-processing step.
- If the home page turns out to be too large for a first trial, do `about.html` first
  (`next/pages/about.mjs`, 4.6 KB) and the home page second.
- Open the project in Stacki. Check: does the page render on the canvas, can text and styles be edited, and
  does Stacki keep or mangle the frontmatter, `{expressions}` and imported components when it saves?
- Port one data-driven page type as a `getStaticPaths` route (suggest `player-*.html`) and repeat the check.

**Exit:** the owner has seen the home page and one data-driven page in Stacki and decides to continue. If Stacki rewrites expressions or
cannot open dynamic routes, stop and reconsider (see "If phase 0 fails").

### Phase 1: parity harness (1 day)

- Script `tools/parity.mjs`: build the generator into `site/`, build Astro into `dist/`, and compare each
  ported page after normalising whitespace and attribute order. Report missing files and differing pages.
- Compare the non-HTML contract files (`api/`, `sw.js`, manifest, assets) byte for byte.
- Wire the existing suite: `public/tests/run.mjs` has 222 test files that check the built site. Find how it
  locates the build (`--no-build` uses an existing `site/`) and add a way to point it at the Astro output.
- Add a CI job on pull requests that runs both. Manual `deploy.yml` stays as is.

**Exit:** harness passes for the phase 0 pages and fails loudly when a page is edited on purpose.

### Phase 2: shared foundation (2 to 3 days)

- `src/lib/data.ts`: load `public/data/` and `public/config.json` once. Port from `next/lib/data.mjs`; keep the
  same derived values so pages do not recompute them differently.
- `src/layouts/Layout.astro`: the shell from `next/lib/ui.mjs`, with the post-processing from
  `phoenix/build.mjs` step 7 folded in (init script, `phoenix.css`, 3D scripts, robots, Open Graph).
- `src/components/`: port `next/lib/widgets.mjs` one widget at a time.
- **Decide the branding question first** (see "Decisions for the owner"): the generator rebrands NOREX source
  at build time with regexes. The simplest port bakes PHOENIX names and colours into the Astro source once.
- Browser scripts and CSS: serve `next/static/` and the six `web/` files unchanged. Do not rewrite client JS
  in this project.

**Exit:** phase 0 pages rebuilt on the shared layout still pass parity.

### Phase 3: port the pages, smallest first

Order by builder size, each in its own pull request, each passing parity before merge:

1. `about`, `rush`, `rushboard`, `seasoncards`, `swap`, `canvas`
2. `burners`, `stats`
3. `tactics`, `lookbook`
4. `club`, `hub` (and the `hub-*.html` family)
5. `matches` (largest; produces the `match-<id>.html` pages)
6. The pages written by the small `scripts/*-page.mjs` files (docs, feed, leaders, builder, and so on); check
   which of them the Phoenix build actually ships before porting.

While a page type is unported, the published site takes it from the generator. Build step for the hybrid:
generator into `site/`, Astro into `dist/`, then copy only the ported pages from `dist/` over `site/`.

**Exit:** every top-level `.html` page comes from Astro and parity is green.

### Phase 4: the non-page output (2 days)

Move what the generator still does into the Astro build or small scripts beside it:

- `api/*.json` (currently from the 135 KB classic build; consider keeping that script as a data step rather
  than porting it)
- `sw.js`, `offline.html`, `404.html`, `manifest.webmanifest`
- redirect stubs (Astro `redirects` config or a generated set of pages; must stay as files, since GitHub Pages
  has no server redirects)
- `members.html` and the player studio page (keep the `__PHOENIX_API__` substitution)
- `assets/`, stream overlay and Activity folders
- the NOREX leak check, run against `dist/`

**Exit:** `dist/` alone equals `site/` under the parity harness. The generator is now only a reference.

### Phase 5: soak on the working copy site (1 to 2 weeks)

- Switch `deploy.yml` to publish `dist/`.
- Refresh `public/data/` from the original repo by hand a few times and redeploy, to check new matches and
  players build correctly.
- Click-test on the working copy address. Worker-backed features show fallback states there (the Worker only
  allows the original origin); to test them, add the working copy origin to the Worker's allow list or use the
  mock build (`phoenix/build.mjs` without `--live`).

**Exit:** owner signs off on the working copy site.

### Phase 6: cutover (separate, needs explicit approval)

Follow "If this repo later replaces the original" in `DEPLOY.md`. In addition:

- Port `update.yml` so its build step runs the Astro build; keep fetch, cards, Discord posting unchanged.
- First run on a branch of the original repo with "Run workflow", compare the built site with the live one.
- Tag the old `main` (`pre-astro`) before replacing it. Rollback is: restore that tag and run the old workflow.

## Decisions for the owner

1. **Branding:** bake PHOENIX into the Astro source (simple, recommended), or keep one shared source that can
   still be themed as NOREX (needs a theming layer; `next/` is marked "shared source, not Phoenix-only").
2. **Layout of this repo:** keep the original project under `public/` (Astro copies all 441 MB into `dist/` on
   every build, about 2 minutes), or move it to a folder Astro ignores, such as `legacy/`, once the generator
   paths are updated.
3. **What Stacki should edit:** everything, or only layout, styles and the fixed pages, with data pages treated
   as templates.

## If phase 0 fails

Fallback is option B from the earlier discussion: import only the fixed pages into a separate Stacki project
as a design sandbox, and carry accepted changes back into `next/` by hand.

## Unverified

- How Stacki handles frontmatter, expressions, components and dynamic routes on save.
- That the 222 tests can be pointed at a different output folder without changes.
- Which `scripts/*-page.mjs` pages the Phoenix build ships.
- Whether `api/burners.json` differing between two builds is only a timestamp (it must be excluded or
  normalised in the parity check either way).

## First session checklist

```bash
cd /run/media/maep15/DEV_WORK/ASTRO-PHX/Phoenix-Fire-astro
git switch -c astro-port
(cd public && node phoenix/build.mjs --live --out ../site)   # reference build
npm run build                                                # Astro build, 2 to 3 min while public/ is 441 MB
# then start phase 0: src/layouts/Layout.astro and src/pages/index.astro
```
