---
name: catwalk
description: Runs the user's /catwalk command (on, off, set <mode> <value>, set inject-history on|off, new <name>, switch <name>, or no arguments for help), and handles plain-words requests to change catwalk settings, like "turn the conversation graph on". Use it when the user types /catwalk or asks to change these settings.
---

<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLguyVCkUbTCPzphcYQ, session_01LCLeLmBgf5SUUj8Wem9yKS
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# catwalk

catwalk keeps its settings in `.catwalk/`, and its hooks apply them. catwalk mode and its conversation are per session; the commit and inject-history settings are per project. Only the `catwalk` command changes them. Never edit `.catwalk/` yourself.

## Run the command

In Claude Code and GitHub Copilot CLI a typed `/catwalk …` is normally run by catwalk's prompt hook before you see it. If it reaches you anyway, or the user asks in plain words, run the command in a shell from the project folder, then show the user its output:

```bash
bun "${CLAUDE_PLUGIN_ROOT}/src/cli.ts" <arguments>
```

If that variable is empty, find the plugin's copy:

```bash
bun "$(find ~/.copilot ~/.claude -path '*catwalk*/src/cli.ts' 2>/dev/null | sort | tail -1)" <arguments>
```

| User says | Arguments |
| --- | --- |
| `/catwalk` | none: shows help and the current settings |
| `/catwalk on`, "turn on the conversation graph" | `on` (or `on <name>` for a named conversation) |
| `/catwalk off` | `off` |
| `/catwalk set <mode> <value>` | `set <mode> <value>` |
| `/catwalk set inject-history on`, "give new sessions the conversation so far" | `set inject-history on` |
| `/catwalk set inject-history off` | `set inject-history off` |
| `/catwalk new <name>` | `new <name>` |
| `/catwalk switch <name>` | `switch <name>` |

The shell command acts on this session through `CLAUDE_CODE_SESSION_ID`. If it says the shell doesn't say which session, ask the user to type the `/catwalk …` command themselves.

Only change a setting the user asked for. When a request is unclear, show the help (no arguments) and ask.

## In catwalk mode

The hooks give you the turn's instructions: write your reply into the draft file you're told, then end with one short line in the chat. Prompts that are navigation commands (`:dead n4`, `:fold n2..n5`, `@n4` on its own) are carried out by the hooks. If one reaches you anyway, reply `ok`.
