<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLgvxGpfYuAcAAiVeUZ, session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLguyVCkUbTCPzphcYQ, session_01LCLeLmRGU35j1sVpkvT78X
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# Command reference

## The `/catwalk` command

In Claude Code and GitHub Copilot CLI, `/catwalk …` runs in the prompt hook, with no model turn. Asked in plain words ("never commit"), the agent runs it through the plugin's `catwalk` skill. In a terminal, run `bun <plugin folder>/src/cli.ts …`.

| Command | Does |
| --- | --- |
| `/catwalk` | Shows help and the current settings. |
| `/catwalk on` | Turns catwalk mode on. |
| `/catwalk off` | Turns catwalk mode off. The conversation is kept. |
| `/catwalk set commit never` | Denies `git commit`, `push`, `merge`, `rebase`, `cherry-pick`, `revert`, `am` and `tag`. |
| `/catwalk set commit always` | Won't end a turn, once per turn, while a file edited this turn is uncommitted. |
| `/catwalk set commit off` | Neither. |
| `/catwalk new <conversation-name>` | Starts a new conversation. |
| `/catwalk switch <conversation-name>` | Switches to another conversation. |
| `/catwalk prompt` | Says where catwalk mode's instructions to the agent are: `.catwalk/prompt.md`, yours to edit. |
| `/catwalk prompt reset` | Puts the built-in instructions back in it. |

A change reaches a running session with its next prompt, or its next tool call if it was made mid-turn.

## Addresses

- A node is `n4`: one prompt and its reply.
- Each `##` heading in a reply is a section, numbered in order inside its node: `n4.1`, `n4.2`. A `###` under it is a sub-section, `n4.1.2`, and so on to any depth.
- A range: `n1..n5` (down one branch, `n1` above `n5`), or `n4.1..n4.3` (sections of one node, at one level). `n1.2..n4` and `n1.1.1..n1.2` aren't allowed.
- A set: `n1 n3 n5`, which can mix nodes and sections, such as `n1 n4.2`.

## Prompt prefixes

| Prefix | Reply goes |
| --- | --- |
| none | Under the focus, as a new node. If the focus is a section, under its node. |
| `= …` | In place of the focus, as a revision. |
| `@n4 …` | Under node `n4`. A reply always hangs from a node, never from a section. |
| `@n4= …` | In place of `n4`, as a revision. `@n4.2= …` revises only that section. |
| `^ …` | Under the focus's parent. If the focus is a section, it counts from its node. |
| `^^ …` | Under the focus's grandparent. |
| `@n4` | Alone: only moves the focus. |

While a node or section is stayed (`:stay`), every prompt revises it. A prompt with a prefix is refused, and `@n4` alone moves the focus and ends the stay.

The focus is lost when its node is deleted, or when it, or a node above it, is marked dead or folded. Until you move it with `@n4`, a prompt without an address is refused.

## Navigation commands

These run with no model turn.

| Command | Takes | Does | Sections |
| --- | --- | --- | --- |
| `:dead` | a range or a set | Marks the nodes dead. They shrink to a stub, with what's below them hidden. | No |
| `:alive` | a range or a set | Brings dead nodes back. | No |
| `:delete` | a range or a set | Deletes the nodes. Refused for a node with replies below it that aren't being deleted too. A section is deleted with its sub-sections. | Yes |
| `:delete --force` | a range or a set | Deletes the nodes and every node below them. For sections it's the same as `:delete`. | Yes |
| `:splice` | a range or a set | Removes the nodes and joins their children to their parents. For sections it's the same as `:delete`. | Yes |
| `:squash` | a range | Squashes the nodes into the top one. Branches off any node in the range become its children. Sections are merged into the first one: their text is kept, their headings aren't. | Yes |
| `:extract` | sections of one node, then `@<node>` | Moves the sections into a new node under `<node>`: `:extract n4.2 n4.3 @n2`. | Sections only |
| `:fold` | a range or a set | Folds the nodes, but keeps them alive. | Yes |
| `:unfold` | a range or a set | Unfolds them. | Yes |
| `:stage` | a set of up to 3 | Puts the nodes on stage, replacing what was there. | No |
| `:stage` | nothing | Clears the stage. | |
| `:stay` | a node or section, or nothing for the focus | Every prompt revises it until `:unstay`. | Yes |
| `:unstay` | | Ends the stay. | |
| `:end` | | Moves the focus to the end of the active branch: down from the focus, through the newest living reply each time. | |
| `:active` | a node | Makes the branch through that node active: moves the focus to its end. | |
| `:map` | | Prints the graph as an outline. | |

What a delete removes is drawn as a red ghost until your next prompt or command, and section numbers close up after that.

## Files

```text
.catwalk/
  .gitignore                 *
  state.json                 catwalk mode, the commit rule, the conversation
  prompt.md                  catwalk mode's instructions to the agent, yours to edit
  sessions/<id>.json         per session: what was injected, files edited this turn
  conversations/<name>/
    conversation.md          the page
    draft.md                 the one file the agent writes
    graph.json               the graph
    nodes/<id>.md            each reply, for the agent to re-read
    events.jsonl             every operation
```

Everything under `.catwalk/` except the draft is write-protected from the agent.
