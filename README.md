<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLgvxGpfYuAcAAiVeUZ, session_01LCLeLiAGW1Z8isZKcczUmM
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# catwalk

catwalk is a plugin for Claude Code and GitHub Copilot CLI that adds **agent modes**: per-project settings that change how the coding agent behaves, such as "never commit" or "reply in a branching conversation instead of the chat".

You set a mode with the `catwalk` command. The plugin's hooks then do two things:

- **Inject** the mode's instructions into the session, at its start and on the next prompt after a change, so a change reaches sessions that are already running.
- **Enforce** what can be checked mechanically: a denied `git commit`, or a turn sent back because it skipped the conversation.

The plugin isn't published to npm. This repository is its own plugin marketplace, so you install it straight from git. It needs [Bun](https://bun.sh) on the machine.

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

Copilot support follows GitHub's hooks reference but hasn't been tested against a live Copilot session yet.

## Use

The hooks do nothing in a project until you set a mode there. The state lives in `.agent-modes/` in the project, and that directory ignores itself in git.

```console
$ catwalk                       # what is on
$ catwalk list                  # every axis and value
$ catwalk commit never          # set one axis
$ catwalk reed conversation
$ catwalk reed off              # turn one axis off
$ catwalk off                   # turn everything off
```

A value on its own picks its axis when only one axis has it: `catwalk conversation` is `catwalk reed conversation`.

In Claude Code, type `/catwalk commit never` and the prompt hook runs the command: you get its output and the agent gets no turn. In Copilot, `/catwalk` and requests in plain words ("never commit") go through the `catwalk` skill.

To run `catwalk` in a terminal, point an alias at the installed plugin:

```bash
alias catwalk='bun "$(ls -d ~/.claude/plugins/cache/catwalk/catwalk/*/ | tail -1)src/cli.ts"'
```

Or clone this repository and run `bun link` in it, which puts `catwalk` on your `PATH`.

## Modes

| Axis | Value | Injected | Enforced by hooks |
|---|---|---|---|
| `commit` | `always` | commit before ending a turn | **Stop** refuses to end a turn, once per turn, while a file edited this turn is uncommitted |
| `commit` | `never` | leave changes uncommitted | **PreToolUse** denies `git commit`, `push`, `merge`, `rebase`, `cherry-pick`, `revert`, `am` and `tag` |
| `reed` | `conversation` | reply in the conversation graph | see the docs |

Everything under `.agent-modes/` is write-protected, except the reed draft.

Each value is a markdown file in [`catalog/<axis>/<value>.md`](catalog); its body is the injected text.

## reed conversation

In `reed conversation` mode, the agent writes each reply into a **conversation graph** instead of the chat. You read it in `.agent-modes/reed/main/conversation.md`, in any markdown preview (in VS Code: **Open Preview**), or in `index.html` next to it in a browser. You steer with prefixes at the start of a prompt:

| Prefix | Effect |
|---|---|
| *(none)* | a new reply under the focus |
| `= …` | revise the focus in place |
| `@n4 …`, `@n4= …` | reply under n4, or revise n4 in place |
| `@B …` | reply under option B of the focus |
| `^ …`, `^^ …` | reply under the parent or grandparent |
| `:dead`, `:reopen`, `:delete`, `:splice`, `:end`, `:active`, `:stage`, `:map`, `:new`, `:conv` | navigation, done by the hook with no model turn |

See the [docs](https://dwjohnston.github.io/catwalk/) for the whole guide.

## Develop

```bash
bun install
```

```bash
bun run lint && bun run typecheck && bun test
```

## Docs

[dwjohnston.github.io/catwalk](https://dwjohnston.github.io/catwalk/)
