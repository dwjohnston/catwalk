<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp, session_01LCLeLiJUc2spc56txWuXQs
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# How a turn works

::: info Sample documentation
Written from the spec in [issue #5](https://github.com/dwjohnston/catwalk/issues/5), ahead of the implementation.
:::

catwalk runs as hooks around each turn. The hooks keep the graph. The agent only writes the reply.

```mermaid
sequenceDiagram
  actor You
  participant Hooks as catwalk hooks
  participant Agent
  participant Files as .catwalk/
  You->>Hooks: a prompt
  alt a command, or a bare @n4
    Hooks->>Files: update the graph and redraw the view
    Hooks-->>You: a status line, with no model turn
  else a prompt for the agent
    Hooks->>Files: write the draft: a new reply, or the text to revise
    Hooks->>Agent: the prompt, and where the reply goes
    Agent->>Files: write the whole reply into the draft
    Agent-->>You: one line in the chat
    Hooks->>Files: when the turn ends, read the draft into the graph and redraw the view
  end
```

## 1. You send a prompt

A hook reads the prompt before the agent sees it.

- **A command**, such as `:fold n3`, or a bare `@n4` that only moves the focus, runs in the hook. You get a status line, and the agent never sees the prompt, so it costs no model turn.
- **Anything else** is a prompt for the agent. The hook works out where the reply goes from the [prefix](/reference/prompt-prefixes): a new node under the focus, a new node somewhere else, or a revision of a node or section.

For a prompt for the agent, the hook writes the draft file. Its header says whether this turn is a new reply or a revision, and which node or section. For a revision, the draft already holds the current text. The hook then tells the agent where the draft is.

## 2. The agent writes the reply

The agent does whatever the prompt needs, such as reading code or running commands, then writes its whole reply into the draft. It uses `##` headings for the parts of a longer reply, so you can address them later. In the chat, it says one short line, such as `n7: compared the three caching options`.

If the agent ends its turn without touching the draft, the hook sends it back to write it.

## 3. The turn ends

When the agent stops, a hook reads the draft, splits it into sections and stores it in the graph. It then redraws `conversation.md`, and your preview updates.

## What each hook does

| Hook | Does |
| --- | --- |
| Session start | Tells the agent how catwalk works, and where the conversation is. |
| Prompt submitted | Runs `/catwalk` and navigation commands, sets up the draft, and tells the agent where the reply goes. |
| Before a tool runs | Stops the agent from editing anything in `.catwalk/` except the draft. Enforces `commit never`. |
| After a tool runs | Notes which files the agent edited this turn, for `commit always`. |
| Turn ends | Reads the draft into the graph, redraws the view, and enforces `commit always`. |

The hooks always exit cleanly. If one fails, or Bun isn't installed, the turn carries on as if catwalk weren't there.

## What the agent is told

When catwalk mode is on, the agent is told, in short:

- you read the graph, not the chat;
- read the draft first, write the whole reply into it, and say one line in the chat;
- for a revision, edit the text in the draft so it answers the new prompt, without appending a changelog;
- never choose files, ids or parents, and never edit anything else in `.catwalk/`;
- if a prompt was only a navigation command, it has already been carried out: reply `ok` and write nothing.

## Background jobs (experimental) {#jobs}

::: warning Experimental and opt-in
Jobs are off by default. Turn them on with `/catwalk set jobs on`, off with `/catwalk set jobs off`. They work in Claude Code only for now.
:::

With jobs on, the main session never writes replies. Each prompt for the agent becomes a job:

1. The prompt hook routes the prompt as usual, creates the node (or picks the node to revise), and writes the job's own draft in `drafts/`.
2. It starts a background worker, `claude -p "catwalk job j3"`, and blocks the prompt with a status line such as `n7: writing in the background (j3)`. The main session takes no model turn, so you can send the next prompt at once.
3. The worker's own hooks give it the branch so far and the prompt, let it write only its draft, and file the draft into the graph when it stops.

Jobs start at once and race. Two rules keep them apart:

- A reply under a node that is still being written is refused.
- A revision files only if the node hasn't changed since the job started. If another revision landed first, the worker is sent back with the new text to apply its change to.

A reply whose parent was revised while it was written is marked **written against n4 rev 2**. A worker that dies without filing its reply marks the job failed: `:retry n7` runs it again. See [`:jobs`, `:kill` and `:retry`](/reference/navigation-commands#jobs).

Workers run with Claude Code's default permissions. To give every worker a permission mode, set `CATWALK_WORKER_PERMISSION_MODE` (for example `acceptEdits`) in the environment Claude Code runs in: catwalk passes it to each worker as `--permission-mode`.

