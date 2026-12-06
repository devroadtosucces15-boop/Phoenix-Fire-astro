# Deploying this project

This repo is a copy of [Phoenix-Fire](https://github.com/devroadtosucces15-boop/Phoenix-Fire) wrapped in an Astro
project. The original repo and its live site (https://devroadtosucces15-boop.github.io/Phoenix-Fire/) are separate
and are not changed by anything here.

## How the site is built

The published site is **not** the output of `astro build`. It is the output of the original generator, which now
lives under `public/`:

```bash
cd public
node phoenix/build.mjs --live --out ../site    # writes the site into site/ (ignored by git)
```

`.github/workflows/deploy.yml` runs exactly that and publishes `site/` to GitHub Pages. It only runs when started
by hand (Actions tab, "Deploy site to GitHub Pages", "Run workflow").

Two files under `public/phoenix/` are templates the generator fills in and must stay plain HTML:
`claim.html` (becomes `members.html`) and `studio/player-studio.html`. The `.astro` copies of them in `src/pages/`
are not used by the published site.

## What this repo does not do

The original repo's `update.yml` runs every 15 minutes and also:

- fetches fresh data from EA (`scripts/fetch.mjs`) and commits it to `data/`
- checks patch notes and latest videos
- draws the Discord cards and posts new results to Discord

None of that runs here. The site published from this repo shows the data as it was when the copy was made. On
this repo's Pages address the Worker's API calls are blocked (the Worker only allows the original Pages origin),
so the Rush log, news feed and live banner show their fallback states.

## If this repo later replaces the original

Do these before pushing over `Phoenix-Fire` `main`, not after. The live URL stays the same either way.

1. **Port the workflows.** Copy `update.yml`, `bot.yml`, `backup.yml`, `ea-relay.yml`, `gif-convert.yml`,
   `mickey-relay.yml` and `.github/scripts/pages-unstick.sh` from the original repo. Every step that runs a script
   or touches `data/`, `site/`, `bot/` needs `working-directory: public` or a `public/` path prefix
   (for example `git add data` becomes `git add public/data`).
2. **Check the secrets.** They live in the original repo's Actions secrets and stay there if you push to that
   repo. A different repo needs them added again (names are listed in `public/bot/SECRETS-REGISTRY.md`).
3. **Stop the schedule on one side.** Two repos running the 15-minute update would both post results to Discord.
4. **Test on a branch first.** Push this project to a branch of the original repo and run the ported `update.yml`
   with "Run workflow" on that branch. Compare the built site with the live one before merging.
5. **Replace `main`.** Histories are unrelated, so this is either a merge with `--allow-unrelated-histories`
   or a force push. Tag the old `main` first so it can be restored:

   ```bash
   git remote add original https://github.com/devroadtosucces15-boop/Phoenix-Fire.git
   git fetch original
   git tag pre-astro original/main && git push original pre-astro
   ```

6. **Keep the Pages setting** on "GitHub Actions" (Settings, Pages, Source).
