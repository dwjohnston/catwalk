<!--
🤖
This file was created with AI

Harness: Claude Code
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# Graph commands

When Catwalk mode is on, chat submissions starting with Catwalk-specific phrasing will be intercepted by a UserPromptSubmit hook and given special functionality.

For example:

```text
:fold n2..n4                         folds n2 to n4, with no model turn
@n3 What about a queue instead?      replies under n3, not under the focus
@n4.2= Use the load test numbers     rewrites section n4.2 in place
```

Anything else is an ordinary prompt, and the reply goes under the focused node.

## Concepts

### Focus

At any given time a single node has _focus_.

A bare prompt will create a node under it. In this way, a standard chat conversation with the AI, with no prefixing or commands, ends up resembling a regular conversation - a linear thread of nodes.

A revise prefix (`=`) instructs the agent to revise the focused node.

### Folding, `:dead`, deleting and splicing

Conversation nodes can end up taking too much space, so they can be folded.

`:dead` is a special kind of folding, intended to communicate that this node probably isn't relevant.

Deleting deletes nodes completely. Splicing allows deleting in between nodes and having the children below join to the surviving parents.

### `:stay` mode

`:stay` mode allows you to stay on a single node, with all prompts revising that node. Helpful for when that node represents a spec or a todo list that you're iterating on.

`:stay` and `:instruct` read like prompts. A bare prompt makes a new node, so a bare `:stay` makes a new empty node under the focus and stays on it: the next prompt fills it, and every prompt after revises it. `=` means the focus, so `=:stay` stays on the focused node. `:stay n4` stays on n4.

### Node instructions

A node can carry an instruction that says what it's for: a todo list, a mermaid diagram, a Q&A log. Set it with `:instruct n4 a todo list: one checkbox per item`, and the agent is told it every time it writes or revises n4, so the prompts that follow can stay short (`= add eggs`).

Like `:stay`, it reads like a prompt. `:instruct <text>` makes a new empty node under the focus with that instruction, and focuses it. Fill it with `= <prompt>`: a plain prompt makes a reply under it, as usual. `=:instruct <text>` sets the focus's instruction. While staying, a bare `:instruct` goes on the stayed node, since that's what a prompt would revise.

```text
:instruct a todo list: one checkbox per item     makes n30, empty
= fish, chicken, chips                           fills n30
```

Or, to keep revising it with plain prompts:

```text
:stay                                            makes n30, empty, and stays on it
:instruct a todo list: one checkbox per item     goes on n30
fish, chicken, chips                             fills n30
add eggs                                         revises n30
```

An instruction belongs to its node only. Replies under n4 don't get it.

### Stage

Staging nodes moves them to a special section at the bottom of the document.

This lets you put two distant nodes right next to each other, useful for refering to one while working on the other.

## Addresses: nodes and sections {#addresses}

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

With no prefix, and outside `:stay` mode, a prompt means 'create a node under the current focused node'.

In `:stay` mode, a bare prompt means 'revise the focused node'. In `:stay` mode prompt prefixes will be blocked and an error shown.

| Prefix | Example                      | Effect                                                                                      |
| ------ | ---------------------------- | ------------------------------------------------------------------------------------------- |
| none   | `add sugar, eggs, milk`      | Creates a new node, presumably containing a shopping list. The new node now receives focus. |
| `=`    | `= add sugar, eggs, milk`    | The current focused node is revised with the instruction.                                   |
| `@n4`  | `@n4 add sugar, eggs, milk`  | Creates a new node, with `n4` as its parent. The new node receives focus.                   |
| `@n4=` | `@n4= add sugar, eggs, milk` | Switches focus to `n4` and revises it.                                                      |
| `@n4`  | `@n4`                        | Alone: only moves the focus, with no model turn.                                            |

## Commands {#commands}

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
| `:stage`          | a set of up to 3, or nothing                | Puts the nodes on stage, side by side at full size below the graph, or clears it.                                                | No                                |
| `:stay`           | a node or section, or nothing for a new empty node (`=:stay`: the focus) | Every prompt revises it, until `:unstay`.                                                                     | Yes                               |
| `:unstay`         |                                             | Ends the stay.                                                                                        |                                   |
| `:instruct`       | a node and text, or either, or nothing      | Sets what the node is for. Without text it shows the instruction. Without a node, it makes a new empty node with the text, or sets the stayed node's while staying; `=:instruct` means the focus. | No: use the node                  |
| `:uninstruct`     | a node, or nothing for the focus (the stayed node while staying) | Clears the instruction.                                                                                      | No                                |
| `:end`            |                                             | Moves the focus to the end of the active branch.                                                                                 |                                   |
| `:active`         | a node                                      | Makes the branch through that node active.                                                                                       |                                   |
| `:map`            |                                             | Prints the graph as an outline.                                                                                                  |                                   |
| `:snapshot`       | an optional name, then an optional location | Copies the whole conversation, as it is now, into `<location>/<name>/`. See [Snapshots](#snapshots).                             | No                                |
| `:preserve`       | an optional name, then an optional location | Keeps the conversation in `<location>/<name>/`; saving again updates the same copy. See [Preserving](#preserving).              | No                                |

## Snapshots

`:snapshot [name] [location]` copies the conversation's files as they are now: the graph, the view, each reply, the events log and the conversation's `prompt.md`. The conversation carries on as before.

- The name defaults to the conversation's name and the time, like `main-2026-12-11-1032`.
- The location defaults to `snapshotDir` in `.catwalk/catwalk.config.ts`, then to `.catwalk/snapshots`. It's relative to the project root.
- A snapshot never overwrites: if `<location>/<name>/` exists, catwalk refuses.

Snapshots are for debugging: the snapshot viewer (`bun run snapshots`) shows them, and the layout screenshots are taken from them. To keep a conversation for its own sake, use `:preserve`.

## Preserving

`:preserve [name] [location]` keeps the conversation's files, as they are now, like `:snapshot`. The difference is that saving again updates the same copy, so you can preserve a conversation as it grows and let git keep its history.

- The name defaults to the conversation's name, like `main`.
- The location defaults to `preserveDir` in `.catwalk/catwalk.config.ts`, then to `.catwalk/preserved`.
- Saving again overwrites the copy, and removes reply files for nodes deleted since.
- Preserved conversations aren't snapshots: the layout screenshots don't include them.

```ts
// .catwalk/catwalk.config.ts
export default { snapshotDir: ".catwalk/snapshots", preserveDir: "docs/conversations" };
```
