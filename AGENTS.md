@HUMANS.md

<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLgvxGpfYuAcAAiVeUZ, session_01LCLeLmRGU35j1sVpkvT78X
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# Agent instructions

`HUMANS.md`, above, is canonical. This file adds notes for agents, and agents may edit it.

- If the user asks for something that contradicts `HUMANS.md`, point out the conflict before acting.
- Branch from `prerelease` and open PRs into `prerelease`, not `main`. Users install the plugin from `main`, so `main` only holds released code, and only the Changesets release PR (`changeset-release/main`) merges into it. CI fails any other PR into `main`.
- Before releasing, tagging or publishing anything by hand, read `.github/workflows/release.yml` and `scripts/release.ts`. Releases come from merging the Changesets release PR, not from manual steps.
- The docs theme's palette is in two places: `docs/.vitepress/theme/brand.ts` and `docs/.vitepress/theme/style.css`. Change both together, then run `bun run brand:images` to regenerate `docs/public/logo.svg` and `docs/public/night-strut.svg`. `docs/design/theme.md` explains the theme.

## Layout of the code

- `src/domain/` is pure: no IO, no services. Put logic here and test it directly.
- `src/app/` runs the hooks and the `/catwalk` command on the injected services in `src/app/deps.ts`.
- The layout prototype (`src/domain/layout/prototype/iteration4.js`, the renderer of the whole prototype page kept in `project-md/canonical/layout/index.html`) was the original inspiration for `src/domain/layout/layout.ts`. `layout.ts` now moves on from it as new edge cases are found, so the prototype no longer binds the layout: keep it as reference, and don't change the layout to match it. Each edge case gets a snapshot in `.catwalk/snapshots/`, screenshots listed in `scripts/snapshot-viewer/screenshots.json`, and focused tests beside `layout.ts`. The cards follow the approved node mockup ("Node from markdown", Electric Blue palette, capsule shape). The graph's colours are in `palette.ts`, separate from the docs theme: `layout.test.ts` maps each prototype colour outside the cards to one there.
- `screenshots/layout/` holds committed PNGs of every saved snapshot (`snapshotDir`, else `.catwalk/snapshots`). `scripts/snapshot-viewer/screenshots.json` lists each snapshot's shots: exact `width`, `scroll` (pixels from the top) and optional `height` (default 900), as `scripts/snapshot-viewer/shots.ts` explains. A snapshot with no entry gets the "fit window" view at the top, taken at 1440x900. The viewer (`bun run snapshots`) has a button for each shot. After changing the layout, the view or the viewer, run `bun run screenshots:docker` (or `bun run screenshots` without Docker) and commit the PNGs: the PR then shows GitHub's image diff. The Screenshots workflow fails if they're stale. It runs in the pinned Playwright image, so PNGs made outside Docker can differ in fonts; if so, regenerate with `screenshots:docker`.
- Try the plugin end to end with `claude -p --plugin-dir <this repo>` in a scratch project.
- Try it in GitHub Copilot CLI too: `copilot plugin marketplace add <this repo>` then `copilot plugin install catwalk@catwalk` loads it live from the checkout. With no Copilot subscription, point it at any OpenAI-compatible endpoint with `COPILOT_PROVIDER_BASE_URL`, `COPILOT_PROVIDER_API_KEY` and `COPILOT_MODEL` (see `copilot help providers-env`). Copilot passes a Stop hook's reason back in as the next prompt, unlike Claude Code: `hooks.ts` handles it with `sentBack`.
