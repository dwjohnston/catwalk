<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp, session_01LCLeLmRGU35j1sVpkvT78X
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# Files on disk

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

If your `.catwalk/` also has a `prompt.md`, an older version of catwalk wrote it, for the `/catwalk prompt` command that has since been removed. catwalk no longer reads it, so you can delete it.

## The files you read

**`conversation.md`** is the view.

Your conversation is rendered as HTML in a markdown file.

It needs a markdown preview that renders HTML. VS Code's built-in preview does.

The intended user experience is

\*\*prmopt.prompt.md"
