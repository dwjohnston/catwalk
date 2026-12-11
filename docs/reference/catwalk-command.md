<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp, session_01LCLeLguyVCkUbTCPzphcYQ, session_01LCLeLmRGU35j1sVpkvT78X
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# The `/catwalk` command

::: info Sample documentation
Written from the spec in [issue #5](https://github.com/dwjohnston/catwalk/issues/5), ahead of the implementation.
:::

Type `/catwalk …` in Claude Code or GitHub Copilot CLI. It runs in the prompt hook, with no model turn. Asked in plain words, such as "never commit", the agent runs it through the plugin's `catwalk` skill.

| Command                          | Does                                                                      |
| -------------------------------- | ------------------------------------------------------------------------- |
| `/catwalk`                       | Shows help, and information about what modes are on                       |
| `/catwalk on`                    | Turn catwalk mode on.                                                     |
| `/catwalk off`                   | Turn catwalk mode off.                                                    |
| `/catwalk set commit never`      | Stops the agent from committing.                                          |
| `/catwalk set commit always`     | Makes the agent commit before it ends a turn.                             |
| `/catwalk set commit off`        | Neither. This is the default.                                             |
| `/catwalk new <conversation>`    | Start a new conversation.                                                 |
| `/catwalk switch <conversation>` | Switch to another conversation.                                           |

A change reaches a running session with its next prompt, or with its next tool call if you made it mid-turn.

## `/catwalk on` and `/catwalk off` {#catwalk-on-off}

With catwalk mode on, replies go into the conversation graph and the chat gets one line a turn. With it off, the agent works as usual, and the graph waits in `.catwalk/` until you turn it back on.

## `/catwalk set commit` {#catwalk-set-commit}

The commit setting is enforced by hooks, so it holds even if the agent forgets.

| Value    | The agent                                                                                                |
| -------- | -------------------------------------------------------------------------------------------------------- |
| `never`  | Can't run `git commit`, `push`, `merge`, `rebase`, `cherry-pick`, `revert`, `am` or `tag`.               |
| `off`    | Commits, or doesn't, as it would without catwalk.                                                        |
| `always` | Can't end a turn while a file it edited that turn is uncommitted. It's sent back to commit, once a turn. |

## `/catwalk new` and `/catwalk switch` {#catwalk-new-switch}

A project can hold several conversations, each its own graph with its own `conversation.md`.

```text
/catwalk new auth-redesign
```

```text
/catwalk switch main
```

Each conversation is a folder under `.catwalk/conversations/`, named after it.

## From a terminal

Run the same commands with Bun, from the project's folder:

```bash
bun <plugin folder>/src/cli.ts switch main
```

[Graph commands](/reference/graph-commands#commands) work there too, e.g. `bun <plugin folder>/src/cli.ts :dead n4`.
