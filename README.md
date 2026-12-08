<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLgvxGpfYuAcAAiVeUZ
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# catwalk

![catwalk: a cat struts across a floor of tiles, lighting each one it steps on](docs/public/night-strut.svg)

catwalk is a plugin for Claude Code and GitHub Copilot CLI. It bundles hooks, a `catwalk` command-line tool written in TypeScript on Bun, and a skill. It isn't published to npm. This repository is its own plugin marketplace, so you install it straight from git. It's in early development: the hooks, CLI and skill are placeholders for now.

## Install

### Claude Code

```bash
claude plugin marketplace add dwjohnston/catwalk
```

```bash
claude plugin install catwalk@catwalk
```

Inside a session, use `/plugin marketplace add dwjohnston/catwalk` and `/plugin install catwalk@catwalk`.

### GitHub Copilot CLI

```bash
copilot plugin marketplace add dwjohnston/catwalk
```

```bash
copilot plugin install catwalk@catwalk
```

## Docs

[dwjohnston.github.io/catwalk](https://dwjohnston.github.io/catwalk/)
