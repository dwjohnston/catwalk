<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLgvxGpfYuAcAAiVeUZ
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# catwalk: instructions for humans and agents

This file is canonical, and it's maintained by humans. Agents read it through `AGENTS.md`. `.github/CODEOWNERS` requires a maintainer's review for any change to it.

## HUMANS files

- These files are HUMANS files: `HUMANS.md`, anything in `project-md/human-safe-space/`, and any `*.humans.*` file.
- Agents don't modify HUMANS files. If one is out of date, the agent says so: in a chat, it ends the message with 🔔📄. In a PR, it ends the description with 🔔📄.
- `*.humans.test.ts` files are the reference examples for the codebase. To follow their pattern, an agent writes a `.comprehensive.test.ts` beside the file. For a new feature, it writes a `.proposed.test.ts` for a human to review.

## Versioning while in 0.x

Changesets applies bump types literally, so shift each one down a level.

| Change | Changeset type |
|---|---|
| Breaking | `minor` |
| Feature or fix | `patch` |

Never use `major` until the maintainer decides to release 1.0.0.

## Plugin version

`package.json` holds the version. The release PR copies it into `.claude-plugin/plugin.json`, and CI fails if the two disagree. Don't edit either version by hand: add a changeset.

## No ambient non-determinism, no synchronous IO

Code in `src/` doesn't read time, randomness, env, the filesystem or processes from globals. It takes them as injected services. Only the composition root, `src/cli.ts`, builds the real ones. Synchronous IO is banned everywhere.

`.oxlintrc.json` enforces both. Each error names the service to inject instead. Don't disable the rules to get green.
