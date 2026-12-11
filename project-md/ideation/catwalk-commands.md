<!--
🤖
This file was created with AI

Harness: Claude Code
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# catwalk commands

The spec from [issue #5](https://github.com/dwjohnston/catwalk/issues/5), updated to match the code as of 2026-12-09.

## The /catwalk command

Changes settings. It runs in the prompt hook, with no model turn.

1. `/catwalk`
   - Shows help and the current settings.
2. `/catwalk on`, `/catwalk off`
   - Turns catwalk mode on or off.
3. `/catwalk set commit never|always|off`
   - Whether the agent commits after each turn.
4. `/catwalk prompt [reset]`
   - Shows where the agent's instructions live, so you can edit them. `reset` restores the built-in ones.
   - Not in the issue: added since.
5. `/catwalk new <name>`, `/catwalk switch <name>`
   - Starts a conversation, or switches to one.

## Graph commands

Typed into the prompt in catwalk mode. The hook runs them, with no model turn.

### Where a reply goes

1. No prefix
   - Replies under the focus.
2. `= …`
   - Revises the focus. If the focus is a section, it revises just that section.
3. `@n4 …`
   - Replies under n4.
4. `@n4= …`
   - Revises n4.
   - e.g. `@n4.2= …` revises only section n4.2.
5. `^ …`, `^^ …`
   - Replies under the focus's parent, or grandparent.
6. `@n4` or `^` with no text
   - Only moves the focus.

A reply always hangs from a node, never a section.

### Addresses

1. A node or a section
   - e.g. `n4`, `n4.2`, `n4.2.1`
2. A set
   - e.g. `n1 n3 n4.2`
   - It can mix nodes and sections.
3. A range
   - e.g. `n1..n5`, `n4.1..n4.3`
   - A range of sections stays inside one node, at one level. `n1.2..n4` and `n1.1.1..n1.2` are refused.

### Commands

| Command | Takes | Sections |
| --- | --- | --- |
| `:dead` | a set | No |
| `:alive` | a set | No |
| `:delete` | a range or a set | Yes: takes the sub-sections with it |
| `:delete --force` | a range or a set | Same as `:delete` |
| `:splice` | a range or a set | Same as `:delete` |
| `:squash` | a range | Yes: merges them into one section |
| `:extract` | sections of one node, then `@<node>` | Sections only |
| `:fold` | a range or a set | Yes |
| `:unfold` | a range or a set | Yes |
| `:stage` | a set of up to 3, or nothing to clear | No |
| `:stay` | a node or section, or nothing for the focus | Yes |
| `:unstay` | nothing | |
| `:end` | nothing | |
| `:active` | a node | No |
| `:map` | nothing | |
| `:help` | nothing | |

1. `:dead`, `:alive`
   - Marks nodes as dead ends, or brings them back.
   - `:alive` was called `:reopen` in the issue.
2. `:delete`
   - Deletes nodes. If a node has replies, it's refused: use one of the two below.
3. `:delete --force`
   - Deletes the nodes and everything below them.
4. `:splice`
   - Removes the nodes. Their replies move up to the parent.
5. `:squash`
   - Squashes a chain of nodes into one. Branches off it hang from the new node.
6. `:extract`
   - Moves sections into a new node under another node.
   - e.g. `:extract n4.2 n4.3 @n2`
7. `:fold`, `:unfold`
   - Collapses nodes or sections, which stay alive.
   - `:unfold` wasn't in the issue: added since.
8. `:stage`
   - Shows up to 3 nodes side by side below the graph. A new `:stage` replaces the old one.
9. `:stay`, `:unstay`
   - While a stay is on, every prompt revises its node or section.
10. `:end`
    - Moves the focus to the end of its branch.
11. `:active`
    - Makes the branch through a node active, and moves the focus to its end.
12. `:map`
    - Prints a text outline of the graph.

## Changes from the issue

1. `:reopen` is `:alive`.
2. Added: `:unfold`, `:help` and `/catwalk prompt`.
3. "Options" and the `reed` axis are gone. Settings live under `/catwalk set`.
4. The open questions about `:end`, `:active` and `:map` are settled as above.
