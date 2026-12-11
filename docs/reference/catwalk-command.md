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

| Command | Does |
| --- | --- |
| `/catwalk` | Shows help, and whether catwalk mode is on, the commit setting and the current conversation. |
| `/catwalk on` | Turns catwalk mode on. |
| `/catwalk off` | Turns catwalk mode off. |
| `/catwalk set commit never` | Stops the agent from committing. |
| `/catwalk set commit always` | Makes the agent commit before it ends a turn. |
| `/catwalk set commit off` | Neither. This is the default. |
| `/catwalk new <conversation>` | Starts a new conversation. |
| `/catwalk switch <conversation>` | Switches to another conversation. |
| `/catwalk prompt` | Says where catwalk mode's instructions to the agent are, for you to edit. |
| `/catwalk prompt reset` | Puts the built-in instructions back. |

A change reaches a running session with its next prompt, or with its next tool call if you made it mid-turn.

## `/catwalk on` and `/catwalk off` {#catwalk-on-off}

With catwalk mode on, replies go into the conversation graph and the chat gets one line a turn. With it off, the agent works as usual, and the graph waits in `.catwalk/` until you turn it back on.

## `/catwalk set commit` {#catwalk-set-commit}

The commit setting is enforced by hooks, so it holds even if the agent forgets.

| Value | The agent |
| --- | --- |
| `never` | Can't run `git commit`, `push`, `merge`, `rebase`, `cherry-pick`, `revert`, `am` or `tag`. |
| `off` | Commits, or doesn't, as it would without catwalk. |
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

## `/catwalk prompt` {#catwalk-prompt}

catwalk mode tells the agent how to work in the graph: write the reply into the draft, use `##` headings for sections, keep the chat to one line. That text is in `.catwalk/prompt.md`, written with the built-in instructions when catwalk first sets up `.catwalk/`. Edit it, and your text is what the agent gets from your next prompt. Keep the parts about the draft, or replies won't reach the graph.

```text
/catwalk prompt
```

tells you where the file is.

```text
/catwalk prompt reset
```

puts the built-in instructions back in it. Like everything in `.catwalk/`, the file is yours alone and isn't committed.

## From a terminal

Run the same commands with Bun, from the project's folder:

```bash
bun <plugin folder>/src/cli.ts switch main
```

[Graph commands](/reference/graph-commands#commands) work there too, e.g. `bun <plugin folder>/src/cli.ts :dead n4`.
