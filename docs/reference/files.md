<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# Files on disk

::: info Sample documentation
Written from the spec in [issue #5](https://github.com/dwjohnston/catwalk/issues/5) and the implementation in progress. The layout may change before the first release.
:::

catwalk keeps everything in a `.catwalk/` folder at the root of your project. The folder has its own `.gitignore`, so none of it is committed.

```text
.catwalk/
  .gitignore                  ignores everything in .catwalk/
  state.json                  whether catwalk mode is on, the commit setting, the current conversation
  sessions/
    <session-id>.json         per agent session: what it was told, the files it edited this turn
  conversations/
    <name>/
      conversation.md         the view: open this in a markdown preview
      draft.md                the one file the agent writes
      graph.json              the graph
      nodes/
        <id>.md               each reply, for the agent to re-read
      events.jsonl            every operation, one per line
```

## The files you read

**`conversation.md`** is the view. It has:

- the graph, drawn as one block of HTML, with the branch to the focus lit;
- **The branch to the focus**: each reply on it in full, with its prompt quoted above it, and anchors for each section;
- links to the replies below the focus;
- **On stage**: up to three staged replies, side by side;
- a short table of the prompt prefixes, as a reminder.

It needs a markdown preview that renders HTML. VS Code's built-in preview does.

## The files catwalk writes

Only catwalk writes `graph.json`, `conversation.md`, `nodes/` and `events.jsonl`. The agent is stopped from editing anything in `.catwalk/` except `draft.md`. Don't edit them by hand either: use [commands](/reference/navigation-commands), and catwalk keeps them in step.

`events.jsonl` records every operation, so you can see how a conversation got to where it is.
