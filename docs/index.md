<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLgvxGpfYuAcAAiVeUZ, session_01LCLeLiAGW1Z8isZKcczUmM
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# catwalk

catwalk is a plugin for Claude Code and GitHub Copilot CLI that adds **agent modes**: per-project settings that change how the coding agent behaves.

- [Install](#install)
- [Modes and the `catwalk` command](./modes)
- [reed conversation](./reed): replies in a branching conversation graph instead of the chat

## Install

catwalk isn't on npm. Its repository is its own plugin marketplace. It needs [Bun](https://bun.sh).

### Claude Code

```bash
claude plugin marketplace add dwjohnston/catwalk
```

```bash
claude plugin install catwalk@catwalk
```

Inside a session: `/plugin marketplace add dwjohnston/catwalk`, then `/plugin install catwalk@catwalk`.

### GitHub Copilot CLI

```bash
copilot plugin marketplace add dwjohnston/catwalk
```

```bash
copilot plugin install catwalk@catwalk
```

Copilot CLI reads the same plugin: `.claude-plugin/plugin.json`, `hooks/hooks.json` and `skills/`. Its support hasn't been tested against a live Copilot session yet. See [Copilot](./modes#copilot) for what works differently there.

## What it installs

| Part | What it does |
|---|---|
| `hooks/hooks.json` | runs the `catwalk` CLI with Bun on SessionStart, UserPromptSubmit, PreToolUse, PostToolUse and Stop |
| `skills/catwalk` | lets the agent change modes when you ask in plain words, or type `/catwalk` in Copilot |
| `src/cli.ts` | the `catwalk` command, for hooks and for your terminal |
| `catalog/` | the modes: one markdown file per value |

The hooks do nothing in a project that has no `.agent-modes/` directory, so the plugin is safe to enable everywhere.
