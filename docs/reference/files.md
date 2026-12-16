<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp, session_01LCLeLmRGU35j1sVpkvT78X, session_01LCLeLmBgf5SUUj8Wem9yKS
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# Files on disk

Catwalk keeps its internal state and conversations in a `.catwalk/` folder at the root of your project. The folder has its own `.gitignore`, so none of it is committed. Remember to copy your final artifact out when done.

🙋‍♂️ I don't know if we _want_ to git ignore things.

```text
.catwalk/
  .gitignore                  ignores everything in .catwalk/
  state.json                  the project's settings: the commit mode
  prompt.md                   catwalk mode's instructions to the agent, in every conversation, yours to edit
  sessions/
    <session-id>.json         per agent session: whether catwalk mode is on, its conversation, what it was told, the files it edited this turn
  conversations/
    <name>/
      conversation.md         the view: open this in a markdown preview
      prompt.md               this conversation's own instructions to the agent, yours to edit
      draft.md                the one file the agent writes
      graph.json              the graph
      nodes/
        <id>.md               each reply, for the agent to re-read
      events.jsonl            every operation, one per line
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
