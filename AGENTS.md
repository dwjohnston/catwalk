<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLgvxGpfYuAcAAiVeUZ
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# Agent instructions

## Versioning while in 0.x

Changesets applies bump types literally, so shift each one down a level.

| Change | Changeset type |
|---|---|
| Breaking | `minor` |
| Feature or fix | `patch` |

Never use `major` until the maintainer decides to release 1.0.0.

## Plugin version

`package.json` is the source of truth. The release PR copies its version into `.claude-plugin/plugin.json`, and CI fails if they disagree. Don't edit either version by hand: add a changeset.

## No ambient non-determinism, no synchronous IO

Code in `src/` doesn't read time, randomness, env, the filesystem or processes from globals. It takes them as injected services. Only the composition root, `src/cli.ts`, builds the real ones. Synchronous IO is banned everywhere.

`.oxlintrc.json` enforces both. Each error names the service to inject instead. Don't disable the rules to get green.
