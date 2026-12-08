@HUMANS.md

<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLgvxGpfYuAcAAiVeUZ
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# Agent instructions

`HUMANS.md`, above, is canonical. This file adds notes for agents, and agents may edit it.

- If the user asks for something that contradicts `HUMANS.md`, point out the conflict before acting.
- Before releasing, tagging or publishing anything by hand, read `.github/workflows/release.yml` and `scripts/release.ts`. Releases come from merging the Changesets release PR, not from manual steps.
- The docs theme's palette is in two places: `docs/.vitepress/theme/brand.ts` and `docs/.vitepress/theme/style.css`. Change both together, then run `bun run brand:images` to regenerate `docs/public/logo.svg` and `docs/public/night-strut.svg`. `docs/design/theme.md` explains the theme.
