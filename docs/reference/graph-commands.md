<!--
🤖
This file was created with AI

Harness: Claude Code
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# Graph commands

When catwalk mode is on, then chat submissions starting with catwalk specific phrasing will be intercepted by a UserPromptSubmit hook and given special functionality.

For example:

```text
:fold n2..n4                         folds n2 to n4, with no model turn
@n3 What about a queue instead?      replies under n3, not under the focus
@n4.2= Use the load test numbers     rewrites section n4.2 in place
```

Anything else is an ordinary prompt, and the reply goes under the focus.

## Colon commands

A prompt that starts with `:` is a command. It runs in the hook, with no model turn, and you get a status line back.

| Command           | Takes                                       | Does                                                                                                                             | Can be applied to sections?       |
| ----------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `:dead`           | a range or a set                            | Marks the node(s) dead. They shrink to a stub, with what's below them hidden.                                                    | No                                |
| `:alive`          | a range or a set                            | Brings dead nodes back.                                                                                                          | No                                |
| `:fold`           | a range or a set                            | Folds the nodes, but keeps them alive.                                                                                           | Yes                               |
| `:unfold`         | a range or a set                            | Unfolds them.                                                                                                                    | Yes                               |
| `:delete`         | a range or a set                            | Deletes the nodes. Refused for a node with replies below it that aren't being deleted too. A section goes with its sub-sections. | Yes                               |
| `:delete --force` | a range or a set                            | Deletes the nodes and every node below them.                                                                                     | Yes, same as `:delete`            |
| `:splice`         | a range or a set                            | Removes the nodes and joins their children to their parents.                                                                     | Yes, same as `:delete`            |
| `:squash`         | a range                                     | Squashes the nodes into the top one.                                                                                             | Yes: merges them into one section |
| `:extract`        | sections of one node, then `@<node>`        | Moves the sections into a new node under `<node>`.                                                                               | Sections only                     |
| `:stage`          | a set of up to 3, or nothing                | Puts the nodes on stage, or clears it.                                                                                           | No                                |
| `:stay`           | a node or section, or nothing for the focus | Every prompt revises it, until `:unstay`.                                                                                        | Yes                               |
| `:unstay`         |                                             | Ends the stay.                                                                                                                   |                                   |
| `:end`            |                                             | Moves the focus to the end of the active branch.                                                                                 |                                   |
| `:active`         | a node                                      | Makes the branch through that node active.                                                                                       |                                   |
| `:map`            |                                             | Prints the graph as an outline.                                                                                                  |                                   |

### `:dead` and `:alive` {#dead}

```text
:dead n3 n5
```

Marks `n3` and `n5` as dead ends: ideas you've ruled out. Each is drawn as a stub, and whatever is below it is hidden. `:alive n3` brings `n3` back. You can't reply under a dead node until it's alive again.

### `:fold` and `:unfold` {#fold}

```text
:fold n2..n4
```

Folds `n2` to `n4` out of the way. A folded node is still alive: it shows as a small tab with a count of what's hidden. Folding a section collapses it inside its reply. `:unfold` opens them again, and so does replying to or revising a folded node.

### `:delete` and `:splice` {#delete}

```text
:delete n6
```

Deletes `n6`. A section, such as `:delete n4.2`, goes with its sub-sections. The root can't be deleted. What a delete removes is drawn as a red ghost until your next prompt or command, and section numbers close up after that.

If `n6` has replies below it, `:delete` is refused. Use one of these instead:

- `:delete --force n6` deletes `n6` and everything below it.
- `:splice n6` removes only `n6`. Its replies move up to hang from `n6`'s parent.

### `:squash` {#squash}

```text
:squash n4..n6
```

Squashes `n4`, `n5` and `n6` into `n4`. Branches off any node in the range become children of `n4`. For sections, `:squash n4.1..n4.3` merges them into the first: their text is kept, their headings aren't.

### `:extract` {#extract}

```text
:extract n4.2 n4.3 @n2
```

Moves sections `n4.2` and `n4.3` out of `n4` into a new node under `n2`. The sections must all be in one node.

### `:stage` {#stage}

```text
:stage n3 n7
```

Puts `n3` and `n7` side by side at full size under **On stage**, below the graph. Up to three fit. A new `:stage` replaces what was there, and `:stage` on its own clears it.

### `:stay` and `:unstay` {#stay}

```text
:stay n4.2
```

Every prompt now revises section `n4.2`, as if you'd typed `@n4.2= …`. A bare `:stay` stays on the focus. `:unstay` ends it.

### `:end`, `:active` and `:map` {#active}

- `:end` moves the focus down from where it is, through the newest living reply each time, to the end of the branch.
- `:active n4` makes the branch through `n4` active, and moves the focus to its end.
- `:map` prints the graph in the chat as an outline. It marks the focus `*`, a stay `=`, dead nodes `✕`, folded nodes `▸` and staged nodes `◆`.

## From a terminal

Commands work from a terminal in the project too, through the [`/catwalk` command's CLI](/reference/catwalk-command#from-a-terminal):

```bash
bun <plugin folder>/src/cli.ts :dead n4
```

## Nodes and Sections

An address names a node or a section.

| Address      | Names                                                              |
| ------------ | ------------------------------------------------------------------ |
| `n4`         | Node 4: one prompt and its reply.                                  |
| `n4.2`       | The second `##` section of `n4`.                                   |
| `n4.2.1`     | The first `###` sub-section of `n4.2`. Sections nest to any depth. |
| `n1..n5`     | A _range_ down one branch, with `n1` above `n5`.                   |
| `n4.1..n4.3` | A range of sections in one node, at one level.                     |
| `n1 n3 n5`   | A _set_. A set can mix nodes and sections, e.g. `n1 n4.2`.         |

`n1.2..n4` and `n1.1.1..n1.2` aren't allowed: a range of sections stays inside one node, at one level.

## Prompt prefixes {#prefixes}

The start of a prompt says where the reply goes. A reply always hangs from a node, never from a section.

| Prefix   | The reply goes                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------ |
| none     | Under the focus, as a new node. If the focus is a section, under its node.                       |
| `= …`    | In place of the focus, as a revision. If the focus is a section, only that section is rewritten. |
| `@n4 …`  | Under `n4`, as a new node. If `n4` already has replies, this starts a new branch.                |
| `@n4= …` | In place of `n4`, as a revision. `@n4.2= …` revises only section `n4.2`.                         |
| `^ …`    | Under the focus's parent. If the focus is a section, it counts from its node.                    |
| `^^ …`   | Under the focus's grandparent.                                                                   |
| `@n4`    | Alone: only moves the focus, with no model turn. `@n4.2` focuses a section.                      |

```text
@n4.2= Use the numbers from the load test
```

Rewrites section `n4.2` and leaves the rest of `n4` alone.

### While a stay is on

After [`:stay`](#stay), every prompt revises the stayed node or section. A prompt with a prefix is refused, and `@n4` alone moves the focus and ends the stay.

### When the focus is lost

The focus is lost when its node is deleted, or when it, or a node above it, is marked dead or folded. The view says where it was. Until you move it with `@n4`, a prompt without an address is refused.
