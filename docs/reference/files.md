<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp, session_01LCLeLmRGU35j1sVpkvT78X, session_01LCLeLmBgf5SUUj8Wem9yKS
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# Files on disk

Catwalk keeps its internal state and conversations in a `.catwalk/` folder at the root of your project. Commit it like any other folder. Its own `.gitignore` leaves out `sessions/`, which changes every turn and means nothing to anyone else, `state.json`, your own settings, and `conversations/`, your working conversations. To keep a conversation in git, save it with `:preserve`, which copies it to `preserved/`. Edit that file to change what's ignored.

```text
.catwalk/
  .gitignore                  ignores sessions/, state.json, conversations/; yours to edit
  state.json                  the project's settings: the modes set
  prompt.md                   catwalk mode's instructions to the agent, in every conversation, yours to edit
  sessions/
    <session-id>.json         per agent session: whether catwalk mode is on, its conversation, what it was told
  conversations/
    <name>/
      conversation.md         the view: open this in a markdown preview
      prompt.md               this conversation's own instructions to the agent, yours to edit
      draft.md                the one file the agent writes
      graph.json              the graph
      nodes/
        <id>.md               each reply, for the agent to re-read
      events.jsonl            every operation, one per line
  snapshots/
    <name>/                   :snapshot copies, for debugging the layout
  preserved/
    <name>/                   :preserve copies, kept on purpose
```

## The files you read

### conversation.md

Your conversation is rendered as HTML in a markdown file.

It needs a markdown preview that renders HTML. VS Code's built-in preview does.

The intended user experience is that you view the conversation.md in a preview editor, while typing into the CLI.

### `.catwalk/prompt.md`

Yours to edit. When catwalk is on the agent receives these instructions.

### `.catwalk/conversations/<name>/prompt.md`

Yours to edit. Contains additional instructions specific to this conversation.
