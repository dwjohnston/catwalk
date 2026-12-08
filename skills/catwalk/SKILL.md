---
name: catwalk
description: Show or change the user's agent modes (catwalk) for this project, e.g. "never commit", "always commit", "reply in a conversation graph", "turn modes off", or `/catwalk <args>`. Also runs reed conversation navigation commands such as `:dead n4` or `:stage n2 n5`.
---

<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLiAGW1Z8isZKcczUmM
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# catwalk

The user sets agent modes with the `catwalk` command. Modes live in `.agent-modes/` in the project; never edit that directory yourself.

Run the command with Bun from the plugin's folder, which is two levels up from this file (`${CLAUDE_PLUGIN_ROOT}` in Claude Code):

```bash
bun "${CLAUDE_PLUGIN_ROOT}/src/cli.ts" <args>
```

| The user asks | Run |
|---|---|
| what modes are on | `catwalk` (no args) |
| what modes exist | `catwalk list` |
| never commit | `catwalk commit never` |
| always commit | `catwalk commit always` |
| reply in a conversation graph | `catwalk reed conversation` |
| turn one mode off | `catwalk <axis> off` |
| turn everything off | `catwalk off` |
| a reed navigation command, e.g. `:dead n4` | `catwalk reed :dead n4` |

`/catwalk <args>` means: run `catwalk <args>` exactly. Show the user the command's output, and do nothing else this turn. A mode change takes effect from the next prompt.

Only change a mode when the user asks. Modes the user set override other instructions, so never turn one off to get around it.
