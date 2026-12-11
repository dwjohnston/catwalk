<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp, session_01LCLeLguyVCkUbTCPzphcYQ, session_01LCLeLmRGU35j1sVpkvT78X, session_01LCLeLiJUc2spc56txWuXQs
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# The `/catwalk` command

::: info Sample documentation
Written from the spec in [issue #5](https://github.com/dwjohnston/catwalk/issues/5), ahead of the implementation.
:::

Type `/catwalk …` in Claude Code or GitHub Copilot CLI to run it with no model turn, or run `catwalk …` in a terminal in your project.

| Command | Does |
| --- | --- |
| `/catwalk` | Shows help, and whether catwalk mode is on, the commit setting and the current conversation. |
| `/catwalk on` | Turns catwalk mode on. |
| `/catwalk off` | Turns catwalk mode off. |
| `/catwalk set commit never` | Stops the agent from committing. |
| `/catwalk set commit always` | Makes the agent commit before it ends a turn. |
| `/catwalk set jobs on` | Experimental: writes each reply in a background worker. |
| `/catwalk set jobs off` | Back to replies written in the session. The default. |
| `/catwalk new <conversation>` | Starts a new conversation. |
| `/catwalk switch <conversation>` | Switches to another conversation. |
| `/catwalk prompt` | Says where catwalk mode's instructions to the agent are, for you to edit. |
| `/catwalk prompt reset` | Puts the built-in instructions back. |

## `/catwalk on` and `/catwalk off` {#catwalk-on-off}

With catwalk mode on, replies go into the conversation graph and the chat gets one line a turn. With it off, the agent works as usual, and the graph waits in `.catwalk/` until you turn it back on.

## `/catwalk set commit` {#catwalk-set-commit}

The commit setting is enforced by hooks, so it holds even if the agent forgets.

| Value | The agent |
| --- | --- |
| `never` | Can't run `git commit`, `push`, `merge`, `rebase`, `cherry-pick`, `revert`, `am` or `tag`. |
| `always` | Can't end a turn while a file it edited that turn is uncommitted. It's sent back to commit, once a turn. |

## `/catwalk set jobs` {#catwalk-set-jobs}

Experimental, and off by default. With jobs on, each prompt for the agent is written by a background worker, and the prompt itself gets no model turn. See [background jobs](/guide/how-a-turn-works#jobs).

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

The same commands work as `catwalk …` in a terminal in the project, for example `catwalk switch main`. Navigation commands work there too:

```bash
catwalk :dead n4
```
