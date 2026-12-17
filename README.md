<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLgvxGpfYuAcAAiVeUZ, session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLguyVCkUbTCPzphcYQ, session_01LCLeLmBgf5SUUj8Wem9yKS
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# catwalk

![catwalk: a cat struts across a floor of tiles, lighting each one it steps on](docs/public/night-strut.svg)

[Documentation](https://dwjohnston.github.io/catwalk/)

Catwalk is a plugin for Claude Code and GitHub Copilot CLI. In **catwalk mode** the agent's replies go into a branching conversation graph that you read in your markdown preview and steer with short prompt prefixes.

The plugin isn't published to npm. This repository is its own plugin marketplace, so you install it straight from git. It needs [Bun](https://bun.sh) on the machine.

## Install

### Claude Code

```bash
claude plugin marketplace add dwjohnston/catwalk
```

```bash
claude plugin install catwalk@catwalk
```

### GitHub Copilot CLI

```bash
copilot plugin marketplace add dwjohnston/catwalk
```

```bash
copilot plugin install catwalk@catwalk
```

Both run the same hooks and the same `/catwalk` command. Copilot support has been tested with Copilot CLI 1.0.123.

## Use

```text
/catwalk on                      this session's replies go into the conversation graph
/catwalk set inject-history on   give a new session the branch so far on its first prompt
/catwalk new design-review       start another conversation; /catwalk switch main to go back
```

catwalk mode is per session: each session starts off, and `/catwalk on [name]` binds it to a conversation. Then open `.catwalk/conversations/main/conversation.md` in a markdown preview. Steer with prefixes (`@n4 …`, `@n4.2= …`) and commands (`:dead n3`, `:stage n2 n5`, `:fold n1..n4`).

## Developing

```bash
bun install
```

```bash
bun run lint && bun run typecheck && bun run test
```

To try the plugin from this checkout: `claude --plugin-dir .`.

- `src/domain/`: pure logic: addresses, prompt prefixes, the section tree, the graph operations, the layout and the page.
- `src/app/`: the hooks, the `/catwalk` command and the turn flow, on injected services.
- `src/services/`: the ports (`FileSystem`, `Clock`, `Git`) and their fakes. Only `src/cli.ts` builds the real ones.
- `src/domain/layout/prototype/iteration4.js`: the approved layout prototype's renderer. `layout.test.ts` checks that catwalk draws all its scenarios the same way.
- `hooks/hooks.json` (Claude Code) and `hooks.json` (Copilot) both run `hooks/run.sh`.
