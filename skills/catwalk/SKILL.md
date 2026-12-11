---
name: catwalk
description: Runs the user's /catwalk command (on, off, set commit never|always|off, new <name>, switch <name>, or no arguments for help), and handles plain-words requests to change catwalk settings, like "never commit" or "turn the conversation graph on". Use it when the user types /catwalk or asks to change these settings.
---

<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLguyVCkUbTCPzphcYQ
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# catwalk

catwalk keeps per-project settings in `.catwalk/`, and its hooks apply them. Only the `catwalk` command changes them. Never edit `.catwalk/` yourself.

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
| `/catwalk on`, "turn on the conversation graph" | `on` |
| `/catwalk off` | `off` |
| `/catwalk set commit never`, "never commit" | `set commit never` |
| `/catwalk set commit always`, "always commit" | `set commit always` |
| "stop enforcing commits" | `set commit off` |
| `/catwalk new <name>` | `new <name>` |
| `/catwalk switch <name>` | `switch <name>` |

Only change a setting the user asked for. When a request is unclear, show the help (no arguments) and ask.

## In catwalk mode

The hooks give you the turn's instructions: write your reply into the draft file you're told, then end with one short line in the chat. Prompts that are navigation commands (`:dead n4`, `:fold n2..n5`, `@n4` on its own) are carried out by the hooks. If one reaches you anyway, reply `ok`.
