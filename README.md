<!--
🤖
This file was created with AI

Harness: Claude Code
Model: Claude Opus 5.5
Session Id: session_01LCLeLiA8ZP25sKrTAnXJFN
Supervising engineer: dwjohnston


Humans: add your notes here


-->

# catwalk

catwalk is a plugin for Claude Code and GitHub Copilot CLI. It bundles hooks, a `catwalk` CLI written in TypeScript on Bun, and a skill. It isn't published to npm: this repository is its own plugin marketplace, and you install it from git. It's in early development, and nothing works yet.

Docs: https://dwjohnston.github.io/catwalk/

## Install

### Claude Code

Add the marketplace, then install the plugin:

```bash
claude plugin marketplace add dwjohnston/catwalk
```

```bash
claude plugin install catwalk@catwalk
```

Inside a session, `/plugin marketplace add dwjohnston/catwalk` and `/plugin install catwalk@catwalk` do the same.

### GitHub Copilot CLI

```bash
copilot plugin marketplace add dwjohnston/catwalk
```

```bash
copilot plugin install catwalk@catwalk
```

## Development

```bash
bun install
```

| Script | Does |
|---|---|
| `bun run lint` | Lints with oxlint. |
| `bun run typecheck` | Type checks with `bun check`. |
| `bun run test` | Runs the tests. |
| `bun run docs:dev` | Serves the docs locally. |
| `bun run docs:build` | Builds the docs. |
| `bun run changeset` | Adds a changeset for your PR. |

While catwalk is at 0.x, use a `minor` changeset for a breaking change and `patch` for a feature or fix.

Releases are cut by merging the "🚀 Release Version x.y.z" PR that Changesets keeps open. That tags `vX.Y.Z`, creates a GitHub Release from the changelog, and deploys the docs.
