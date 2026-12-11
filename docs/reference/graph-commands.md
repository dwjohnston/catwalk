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
| `:stage`          | a set of up to 3, or nothing                | Puts the nodes onto the stage. This is so                                                                                        | No                                |
| `:stay`           | a node or section, or nothing for the focus | Every prompt revises it, until `:unstay`.                                                                                        | Yes                               |
| `:unstay`         |                                             | Ends the stay.                                                                                                                   |                                   |
| `:end`            |                                             | Moves the focus to the end of the active branch.                                                                                 |                                   |
| `:active`         | a node                                      | Makes the branch through that node active.                                                                                       |                                   |
| `:map`            |                                             | Prints the graph as an outline.                                                                                                  |                                   |

## Nodes and Sections

An address names a node or a section.

Addresses are either a single node or section, a _range_ or a _set_.

| Kind   | Example            | Deletes                                                       |
| ------ | ------------------ | ------------------------------------------------------------- |
| Single | `:delete n1`       | n1.                                                           |
| Range  | `:delete n1..n5`   | n1, n5, and every node on the path between them in the graph. |
| Set    | `:delete n1 n3 n5` | n1, n3 and n5.                                                |

A range follows the graph, not the id order. n1 must be above n5 on one branch, and nodes on other branches are left alone, even if their ids fall in between.

| Address      | Names                                                              |
| ------------ | ------------------------------------------------------------------ |
| `n4`         | Node 4: one prompt and its reply.                                  |
| `n4.2`       | The second `##` section of `n4`.                                   |
| `n4.2.1`     | The first `###` sub-section of `n4.2`. Sections nest to any depth. |
| `n1..n5`     | A range down one branch, with `n1` above `n5`.                     |
| `n4.1..n4.3` | A range of sections in one node, at one level.                     |
| `n1 n3 n5`   | A set. A set can mix nodes and sections, e.g. `n1 n4.2`.           |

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
