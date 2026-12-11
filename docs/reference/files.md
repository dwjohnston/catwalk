<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp, session_01LCLeLmRGU35j1sVpkvT78X, session_01LCLeLiJUc2spc56txWuXQs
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
  prompt.md                   catwalk mode's instructions to the agent, yours to edit (/catwalk prompt)
  sessions/
    <session-id>.json         per agent session: what it was told, the files it edited this turn
  conversations/
    <name>/
      conversation.md         the view: open this in a markdown preview
      draft.md                the one file the agent writes
      graph.json              the graph
      drafts/
        <node>-<job>.md       with jobs on: each background job's own draft
      jobs/
        <job>.log             with jobs on: each worker's output
      graph.lock, locks/      short-lived locks, while a hook changes the graph
      nodes/
        <id>.md               each reply, for the agent to re-read
      events.jsonl            every operation, one per line
```

## The files you read

**`conversation.md`** is the view. It has:

- the prompt prefixes and commands, in a table folded away at the top;
- the graph, drawn as one block of HTML, with the branch to the focus lit. Each card is titled with the first line of its prompt, with the whole prompt in a **Full prompt** fold when that cuts it. The card holds the whole reply, sections and all. A long reply fades out under **Show the whole reply**, and the ⤢ button opens the whole card full screen. Only a folded node or section hides its text;
- **On stage**: up to three staged replies in full, side by side.

Each reply appears once: nothing is repeated below the graph.

It needs a markdown preview that renders HTML. VS Code's built-in preview does.

## The files catwalk writes

Only catwalk writes `graph.json`, `conversation.md`, `nodes/` and `events.jsonl`. The agent is stopped from editing anything in `.catwalk/` except `draft.md`. Don't edit them by hand either: use [commands](/reference/navigation-commands), and catwalk keeps them in step.

`events.jsonl` records every operation, so you can see how a conversation got to where it is.

## Background jobs (experimental)

With [jobs](/guide/how-a-turn-works#jobs) on, each job writes its own draft in `drafts/`, and each worker's output goes to `jobs/<job>.log`. `graph.json` lists the running and failed jobs. Hooks of the main session and of the workers run at the same time, so each takes `graph.lock` while it changes the graph, and a revision takes its node's lock in `locks/` while it files.

