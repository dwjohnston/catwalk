<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLiAGW1Z8isZKcczUmM
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# Modes

A mode is a per-project setting. Each **axis** is one independent setting with one value at a time, or off.

| Axis | Value | Injected | Enforced by hooks |
|---|---|---|---|
| `commit` | `always` | commit before ending a turn | **Stop** refuses to end a turn, once per turn, while a file edited this turn is still uncommitted |
| `commit` | `never` | leave changes uncommitted | **PreToolUse** denies `git commit`, `push`, `merge`, `rebase`, `cherry-pick`, `revert`, `am` and `tag` |
| `reed` | `conversation` | reply in the conversation graph | see [reed conversation](./reed) |

The instructions are injected at session start, and again on the next prompt after a mode changes, so a change reaches sessions that are already running.

## The `catwalk` command

```console
$ catwalk                       # what is on
$ catwalk list                  # every axis and value
$ catwalk commit never          # set one axis
$ catwalk conversation          # a value alone picks its axis: catwalk reed conversation
$ catwalk reed off              # turn one axis off
$ catwalk off                   # turn everything off
$ catwalk reed view             # the path of the conversation view
$ catwalk reed :dead n4         # a reed navigation command, from the terminal
```

### From the chat

- **Claude Code:** type `/catwalk commit never`. The prompt hook runs the command and shows you its output. The agent gets no turn.
- **Copilot CLI:** Copilot ignores a blocked prompt, so `/catwalk …` goes through the `catwalk` skill, which runs the command.
- **Either:** ask in plain words ("never commit"), and the skill runs the command.

### From a terminal

Point an alias at the installed plugin:

```bash
alias catwalk='bun "$(ls -d ~/.claude/plugins/cache/catwalk/catwalk/*/ | tail -1)src/cli.ts"'
```

Or clone the repository and run `bun link` in it, which puts `catwalk` on your `PATH`.

The command acts on the project in the current directory, or the nearest parent that has `.agent-modes/`. Set `CATWALK_ROOT` to name another project.

## State

```
.agent-modes/
  .gitignore            *   (the directory ignores itself, in any repo)
  state.json            {"modes": {"commit": "never"}, "conversation": "main"}
  sessions/<id>.json    what each session was last told; files edited this turn
  reed/<name>/          reed conversations
```

Every path under `.agent-modes/` is write-protected by a PreToolUse hook, except the reed draft. Change modes only with `catwalk`.

## Adding a mode

Add `catalog/<axis>/<value>.md`: frontmatter with a `summary`, and a body, which is the text injected. A new axis also needs `catalog/<axis>/_axis.md` with a `description`. If the mode needs enforcing, add it to `src/hooks.ts`.

## Copilot

Copilot CLI reads the same `hooks/hooks.json`. Registered under Claude's PascalCase event names, its payloads come in Claude's shape plus a `timestamp`, which is how the hook tells the two apart and answers in each host's output format.

| | Claude Code | Copilot CLI |
|---|---|---|
| Modes injected at session start | ✓ | ✓ |
| A mode change mid-session | on the next prompt | on the next tool call (Copilot drops the prompt hook's output) |
| `commit never` | ✓ | ✓ |
| `commit always` | ✓ | ✓ |
| Typed `/catwalk …` | run by the hook, no model turn | run by the skill |
| Reed navigation commands | done by the hook, no model turn | done by the hook; the agent still gets the prompt and replies `ok` |
| A reed reply given only in chat | saved from `last_assistant_message` | saved from the transcript (best effort) |

Not tested against a live Copilot session yet.

## Debugging

`touch .agent-modes/debug.jsonl` makes every hook append its payload and output to that file. Delete it to stop. The hooks always exit 0, so a catwalk bug never blocks a session; errors go to stderr.
