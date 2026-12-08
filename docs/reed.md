<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLiAGW1Z8isZKcczUmM
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# reed conversation

```bash
catwalk reed conversation
```

The chat is a poor place for a long design conversation: answers scroll away, and when an idea turns out to be a dead end there's no clean way back to the alternative you set aside. In `reed conversation` mode the agent writes each reply into a **conversation graph**. The chat gets one line per turn.

Each node (`n7`) is one prompt and the agent's reply. A reply can offer **options** (`n7b`), and you can branch from any reply or option, go back, or have the agent revise a reply in place.

## Steering: prompt prefixes

You type normally. A prefix at the start of a prompt moves the **focus**: where the next reply goes. The hook parses it, so the agent never works out where to write.

| Prefix | Effect |
|---|---|
| *(none)* | a new reply under the focus |
| `= …` | revise the focus in place: same node, rev + 1, the old version kept |
| `@n4 …` | a new reply under n4, a reply or an option (`@n4b`) |
| `@n4= …` | revise n4 in place |
| `@B …` | a new reply under option B of the focus's reply |
| `^ …`, `^^ …` | a new reply under the parent or grandparent |
| `@n4`, `^` alone | only move the focus |

### Navigation commands

These are carried out by the hook. In Claude Code they cost no model turn. They also work from a terminal: `catwalk reed :dead n4`.

| Command | Effect |
|---|---|
| `:dead [id]` | mark a dead end (default: the focus) and move the focus to its parent |
| `:reopen <id>` | undo `:dead` |
| `:delete [id]` | delete a reply nothing is built on (default: the newest) |
| `:splice <id>` | remove a reply from a chain; its one child moves up to its parent |
| `:end` | move the focus to the end of the active branch |
| `:active [id]` | make id (default: the focus) the end of the active branch |
| `:stage <id> [id] [id]` | put 1 to 3 nodes on stage, side by side; `:stage` alone clears it |
| `:map` | print the focus and the active branch |
| `:new <name>`, `:conv <name>` | start or switch to another conversation |

## One turn

1. The prompt hook parses the prefix, creates the node, and writes a fresh `draft.md`. Its header comment says whether this is a new reply or a revision, and the branch it's on. For a revision the draft already holds the current version.
2. The agent does the work and writes its whole reply into `draft.md`. That is the only file under `.agent-modes/` it may write.
3. On Stop, the hook reads the draft in: it assigns the node, turns `## option: …` sections into options whose letters stay the same across revisions, and renders the view.

A turn that skips the draft is sent back once. If the agent answers in the chat again, what it said in chat is saved as the node. Claude Code passes the last message to the hook; with Copilot it's recovered from the transcript.

## The view

`.agent-modes/reed/<name>/conversation.md` opens in any markdown preview (in VS Code: **Open Preview**) and refreshes as replies arrive. `index.html` beside it is the same page for a browser. `catwalk reed view` prints the path.

The graph is static HTML with inline styles on 12-column CSS grids, so it draws the same in a markdown preview, which runs no JavaScript. Below it is every reply on the branch to the focus, in full.

| Term | In the view |
|---|---|
| Focus | the node your next prompt replies under, or revises; a thick teal border and `* focus` |
| Active branch | the path from the root to the newest reply (or the one set with `:active`), drawn as one straight teal line |
| Staged | nodes put "On stage" below the tree, side by side; the tree keeps a one-line marker where each one was |
| Dead | a muted one-line stub; the replies below it are hidden |
| Hidden | not drawn, because an ancestor is dead |
| Sections | the `##` and `###` headings in a reply, drawn as boxes inside the node (n4.1, n4.1.2) |

Each node has buttons for its prefixes (`@n4`, `@n4=`, `:dead n4`, `:stage n4`). In `index.html` a click copies one. In the markdown preview they're text to copy.

## Files

```
.agent-modes/reed/<name>/
  graph.json       nodes and the focus (scripts only)
  events.jsonl     append-only log of every operation
  draft.md         the one file the agent writes
  nodes/n5.md      each reply as last read in
  conversation.md  the view
  index.html       the view, for a browser
```

## Not built yet

Open questions (`?? …`, `?= q3 …`, `:close`) and decisions (`:decide`) from the original design are left out for now. Collapsing a live node, staying on a node (`:freeze`) and section commands (`@n4.2= …`) are drawn by the view, but have no commands yet.
