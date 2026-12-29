# Speech-to-Summary Break-Even — agent guide

An Astro site for the study described in `README.md`. Committed material is in English, as in the README and the design documents.

## Layout

- `src/pages/index.astro`: the one page. `src/components/`, `src/layouts/Base.astro` and `src/styles/monograph.css` hold the rest of the markup and styles.
- `src/lib/`: `breakeven.ts` (the computation) and `plates.ts` (the SVG renderers for the evidence plates). Both run at build time and in the browser.
- `src/data/`: `study.ts` and `team.ts` (data files), and `evidence/*.json` (generated, see below).
- `public/`: `avatars/` and `poster/break-even-poster.pdf`.
- `scripts/`: `build_evidence.py` and its helper `xlsx_reader.py`.
- `.github/workflows/deploy.yml` (GitHub Pages deploy) and `.gitea/workflows/sync-main.yml` (the NAS job that keeps GitHub's `main` equal to the NAS's `main`).
- `DESIGN.md`, `PRODUCT.md` and `.impeccable/`: the design system, the product notes and the design-review material. `.impeccable/mocks/`, `review/` and `questions/` are git-ignored.

## Commands

Run each command in the repository root. The package manager is pnpm 12.16.1 (`packageManager` in `package.json`). CI builds with Node 22.

- `pnpm install --frozen-lockfile`: install from the lockfile, as CI does.
- `pnpm dev`: local dev server.
- `pnpm build`: static build into `dist/`. CI runs it on every push to `main`.
- `pnpm preview`: serve the built site.
- There is no test script. `@astrojs/check` is a devDependency, but no script runs it.
- `python3 scripts/build_evidence.py --ian-dir <dir> --scotus-dir <dir>`: regenerates `src/data/evidence/*.json`. Its inputs are the upstream spreadsheets and the SCOTUS folder, which are not in this repository; the docstring of `scripts/build_evidence.py` gives the paths. Run it only when the raw data changes, and review the diff it produces.

## Conventions and traps

- Remotes: `origin` is the local hub on the NAS, and `github` is the public host that serves GitHub Pages. Commit on `main` and push to `origin` only. Never push to `github` yourself and never force-push. The workflow form is `local-hub-source` (declared in `.hagicode/project.yaml`; the mono root's `.hagicode/monospecs.yaml` records the same).
- Pushes to GitHub's `main` run `.github/workflows/deploy.yml`, which publishes the site. A push to `origin` `main` reaches GitHub through `.gitea/workflows/sync-main.yml` (on every push to `main` and every 30 minutes). It fast-forwards only; a diverged GitHub `main` fails the run instead of being overwritten. Check a change before you push it to `main`.
- `astro.config.mjs` sets `base: '/speech-summary-breakeven'`. Build asset and link URLs from `import.meta.env.BASE_URL`, as `src/pages/index.astro` does, not from a bare `/`.
- Do not edit `src/data/evidence/*.json` by hand. Change the raw data or `scripts/build_evidence.py`, then regenerate.
- `scripts/__pycache__/xlsx_reader.cpython-315.pyc` is tracked, although `.gitignore` does not list `__pycache__`. Do not commit new `.pyc` files. Removing the tracked one is a separate decision for the user.
