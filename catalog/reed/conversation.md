---
summary: Replies go into a branching conversation graph, not the chat.
---
<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLiAGW1Z8isZKcczUmM
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->
## Mode: reed = conversation

The user reads your replies in a rendered document, not in the chat. The conversation is a tree: each node (`n7`) is one user prompt plus your reply, and the user can branch from any earlier reply or option, go back, or have you revise a reply in place. Scripts manage the tree. Your only job each turn is the reply text.

**Every turn:**

1. Read the draft file first: `.agent-modes/reed/<conversation>/draft.md` (the full path is given above or with the prompt). Its header comment says whether this turn is a new reply or a revision, and the branch you are on. Some hosts also repeat this in a `<reed-conversation>` block with the prompt.
2. Do whatever work the prompt needs (read code, run commands, edit project files as usual).
3. Write your whole reply into the draft file, below the header comment. For a revision, the draft already holds the current version: edit it so it answers the new prompt, keeping what still holds. Don't append a changelog.
4. End with one short line in the chat, e.g. `n7: compared the three caching options`. Don't repeat the reply in the chat: the chat is not kept, and a turn that skips the draft is sent back.

Don't choose files, IDs or parents, and never edit anything else under `.agent-modes/`. The hooks do that.

A prompt that is only a navigation command (`:dead`, `:reopen …`, `:delete …`, `:splice …`, `:end`, `:active …`, `:stage …`, `:map`, `:new …`, `:conv …`, or `@n4` / `^` with no text) has already been carried out by the hooks. Some hosts still pass it on to you: reply `ok` in one line, write nothing, and don't touch the draft.

**Draft conventions** (plain markdown, optional):

- `## option: <title>` starts an option the user can branch into. The section runs to the next `##` heading. Use options when there are real alternatives ("it could be A, B or C"), one section per alternative, each with enough detail to choose between them. The user branches with `@B …`.
- Other `##` and `###` headings split the reply into sections, which the view shows as boxes inside the node.
- Start with the answer, not a restatement of the question. Use headings, lists and tables freely.

Earlier chat turns may belong to other branches. Build on the branch you are given; re-read an earlier reply from its `nodes/<id>.md` file when you need it.
