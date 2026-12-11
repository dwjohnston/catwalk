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
  prompt.md                   catwalk mode's instructions to the agent, in every conversation, yours to edit
  sessions/
    <session-id>.json         per agent session: what it was told, the files it edited this turn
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

**`prompt.md`** holds catwalk mode's instructions to the agent. catwalk writes it with the built-in instructions when it first sets up `.catwalk/`. Edit it, and your text is what the agent gets from your next prompt. Keep the parts about the draft, or replies won't reach the graph. To get the built-in instructions back, delete the file. They apply at once, and catwalk writes the file again the next time you change a setting.

**`conversations/<name>/prompt.md`** adds instructions for one conversation, such as "keep n1 as the docs todo". catwalk creates it empty with the conversation. Whatever you write in it is given to the agent after the root `prompt.md`, under a "This conversation" heading, and only while that conversation is the current one. Leave it empty to add nothing.

## The files you read

**`conversation.md`** is the view.

Your conversation is rendered as HTML in a markdown file.

It needs a markdown preview that renders HTML. VS Code's built-in preview does.

The intended user experience is

\*\*prmopt.prompt.md"
