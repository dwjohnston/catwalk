<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp, session_01LCLeLmRGU35j1sVpkvT78X, session_01LCLeLiJUc2spc56txWuXQs
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# Navigation commands

::: info Sample documentation
Written from the spec in [issue #5](https://github.com/dwjohnston/catwalk/issues/5), ahead of the implementation.
:::

In catwalk mode, a prompt that starts with `:` is a command. Commands run in a hook, with no model turn, and you get a status line back. They also work from a terminal, as `catwalk :dead n4`.

Commands take [addresses](/guide/concepts#address): a node `n4`, a section `n4.2`, a range `n1..n5`, or a set `n1 n3 n5`.

| Command | Takes | Does | Sections |
| --- | --- | --- | --- |
| `:dead` | a set | Marks nodes as dead ends. | No |
| `:alive` | a set | Brings dead nodes back. | No |
| `:delete` | a range or a set | Deletes nodes. A section goes with its sub-sections. | Yes |
| `:delete --force` | a range or a set | Deletes nodes and every node below them. | Yes, same as `:delete` |
| `:splice` | a range or a set | Removes nodes and joins their children to their parents. | Yes, same as `:delete` |
| `:squash` | a range | Squashes nodes into one. | Yes: merges them into one section |
| `:extract` | sections in one node, then `@<node>` | Pulls sections out into a new node under `<node>`. | Sections only |
| `:fold` | a range or a set | Folds nodes away, but keeps them alive. | Yes |
| `:stage` | a set of up to 3, or nothing | Puts nodes on stage, or clears it. | No |
| `:stay` | a node or section, or nothing for the focus | Revises it with every prompt, until `:unstay`. | Yes |
| `:unstay` | | Ends the stay. | |
| `:end` | | Ends the active branch. | |
| `:active` | | Sets the active branch. | |
| `:map` | | Shows the graph. | |
| `:jobs` | | Lists background jobs (experimental). | |
| `:kill` | a node | Stops the job writing or revising it. | No |
| `:retry` | a node | Runs its failed job again. | No |

## Marking ideas

### `:dead` and `:alive` {#dead}

```text
:dead n3 n5
```

Marks `n3` and `n5` as dead ends: ideas you've ruled out. They're drawn as stubs, and whatever is below them is hidden. `:alive n3` brings `n3` back.

### `:fold` {#fold}

```text
:fold n2..n4
```

Folds `n2` to `n4` out of the way. A folded node is still alive: it shows as a collapsed tab with a count of what's hidden. Folding a section collapses it inside its reply.

## Removing and merging

### `:delete` {#delete}

```text
:delete n6
```

```text
:delete n4.2
```

Deletes `n6`, or section `n4.2` with its sub-sections. It's gone from the view at once. The root can't be deleted.

If `n6` has replies below it, use one of these instead:

```text
:delete --force n6
```

```text
:splice n6
```

`--force` deletes `n6` and everything below it. `:splice` removes only `n6`, and its replies move up to hang from `n6`'s parent. For sections, both do the same as `:delete`.

### `:squash` {#squash}

```text
:squash n4..n6
```

Squashes `n4`, `n5` and `n6` into one node. Any branches off nodes in the range become children of that one node. For a range of sections, such as `:squash n4.1..n4.3`, the sections are merged into one section.

### `:extract` {#extract}

```text
:extract n4.2 n4.3 @n2
```

Pulls sections `n4.2` and `n4.3` out of `n4` into a new node, whose parent is `n2`. The sections must all be in one node.

## Comparing and iterating

### `:stage` {#stage}

```text
:stage n3 n7
```

Puts `n3` and `n7` on stage: they're drawn side by side at full size under **On stage**, below the graph. A new `:stage` replaces whatever was on stage, and up to three nodes fit. `:stage` on its own clears it.

### `:stay` and `:unstay` {#stay}

```text
:stay n4.2
```

Every prompt now revises section `n4.2`, so you can iterate on it without typing `@n4.2=` each time. A bare `:stay` stays on the focus. `:unstay` ends the stay, and prompts go back to using their [prefixes](/reference/prompt-prefixes).

## The active branch

### `:end` {#end}

Ends the active branch.

### `:active` {#active}

Sets the active branch.

### `:map` {#map}

Shows the graph.

## Background jobs (experimental) {#jobs}

These work with [jobs](/guide/how-a-turn-works#jobs) on.

- `:jobs` lists the running and failed jobs: the node, new reply or revision, how long it has run, the rev a revision started from, and the worker's process id.
- `:kill n7` stops the worker writing or revising `n7`. A new reply that was never written is dropped; a node being revised stays as it was.
- `:retry n7` runs `n7`'s failed job again, with its prompt. A job fails when its worker exits without filing a reply.

`:delete` of a node with a running job stops the job first.

## Open questions

These aren't settled in the spec yet. The proposed answers come from the implementation in progress.

| Question | Proposed answer |
| --- | --- |
| How is the active branch set with `:active`? | `:active n4` makes the branch through `n4` active, and moves the focus to the end of it, following the newest living reply down. |
| What does `:end` do exactly? | Moves the focus to the end of the branch it's on. |
| What does `:map` show? | A text outline of the graph in the chat, marking the focus `*`, a stay `=`, dead nodes `✕`, folded nodes `▸` and staged nodes `◆`. |
| Can a folded node be unfolded without replying under it? | Add `:unfold`, taking a range or a set. |
| Can you reply under a dead node? | No: bring it back with `:alive` first. |
