<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLgvxGpfYuAcAAiVeUZ, session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLguyVCkUbTCPzphcYQ
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# catwalk

![catwalk: a cat struts across a floor of tiles, lighting each one it steps on](docs/public/night-strut.svg)

catwalk is a plugin for Claude Code and GitHub Copilot CLI. In **catwalk mode** the agent's replies go into a branching conversation graph that you read in your markdown preview and steer with short prompt prefixes. It also enforces **commit rules**: never commit, or always commit before ending a turn.

The plugin isn't published to npm. This repository is its own plugin marketplace, so you install it straight from git. It needs [Bun](https://bun.sh) on the machine.

## Install

### Claude Code

```bash
claude plugin marketplace add dwjohnston/catwalk#latest
```

```bash
claude plugin install catwalk@catwalk
```

### GitHub Copilot CLI

```bash
copilot plugin marketplace add dwjohnston/catwalk#latest
```

```bash
copilot plugin install catwalk@catwalk
```

Both run the same hooks and the same `/catwalk` command. Copilot support has been tested with Copilot CLI 1.0.123.

`#latest` is the newest release, not `main`. To stay on one release, add the marketplace at its tag instead, such as `dwjohnston/catwalk#v0.2.0`.

To update to the newest release, refresh the marketplace, then the plugin:

```bash
claude plugin marketplace update catwalk
```

```bash
claude plugin update catwalk@catwalk
```

In Copilot CLI, run `copilot plugin marketplace update catwalk`, then `copilot plugin update catwalk`.

## Use

```text
/catwalk on                      replies go into the conversation graph
/catwalk set commit never        or always, or off
/catwalk new design-review       start another conversation; /catwalk switch main to go back
```

Then open `.catwalk/conversations/main/conversation.md` in a markdown preview. Steer with prefixes (`@n4 …`, `@n4.2= …`, `^ …`) and commands (`:dead n3`, `:stage n2 n5`, `:fold n1..n4`).

## Docs

[dwjohnston.github.io/catwalk](https://dwjohnston.github.io/catwalk/): the [guide](docs/index.md) and the [command reference](docs/reference.md).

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
