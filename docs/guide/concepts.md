<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# Concepts

::: info Sample documentation
Written from the spec in [issue #5](https://github.com/dwjohnston/catwalk/issues/5), ahead of the implementation.
:::

## Conversation

A conversation is one graph. You can keep several in a project and switch between them with [`/catwalk new` and `/catwalk switch`](/reference/catwalk-command). The first one is called `main`.

## Node

A node is one prompt and the agent's reply to it. Nodes are numbered in the order they're made, `n1`, `n2`, `n3`, and the numbers never change. Every node has a parent. The first one hangs from the root of the conversation.

## Section

Each `##` heading in a reply starts a section. Sections are numbered in order inside their node: `n4.1` is the first `##` in `n4`, and `n4.2` the second. A `###` under a section is a sub-section, `n4.1.2`, and sections nest to any depth. Text before the first `##` belongs to the node itself.

Sections let you point at one part of a reply: rewrite it with `@n4.2= …`, delete it, or pull it out into a node of its own with `:extract`. A reply always hangs from a node, never from a section.

## Address

An address names a node or section: `n4`, `n4.2`, `n4.2.1`. Commands that take several take either:

- **a range**, `n1..n5` or `n4.1..n4.3`. A range of sections must stay inside one node, at one level, so `n1.2..n4` and `n1.1.1..n1.2` aren't allowed.
- **a set**, `n1 n3 n5`. A set can mix nodes and sections: `n1 n4.2`.

## Focus

The focus is where you are. A plain prompt replies under the focus, and `=` rewrites it. Each new reply becomes the focus. The focus can be a node or a section. Move it with a bare `@n4`, or `@n4.2` for a section.

## Active branch

The active branch, or spine, is the path from the root to the focus. The view draws it as a straight lit line down the left of the graph, and shows each reply on it in full.

```mermaid
flowchart TD
  root(("root"))
  n1["n1"]
  n2["n2"]
  n3["n3 · dead end"]
  n4["n4 · focus"]
  n5["n5 · folded"]
  n6["n6 · on stage"]
  root --> n1
  n1 --> n2
  n1 --> n3
  n2 --> n4
  n2 --> n5
  n1 --> n6
  classDef spine fill:#1b1628,stroke:#2ee6c5,stroke-width:2px,color:#ffe9f1
  classDef focus fill:#2ee6c5,stroke:#2ee6c5,color:#0e0b1a
  classDef dead fill:#0e0b1a,stroke:#4a3f5e,color:#a499b5,stroke-dasharray:4 3
  classDef folded fill:#120e21,stroke:#c7a6ff,color:#d2c7dc
  classDef staged fill:#1b1628,stroke:#ff5c8a,stroke-width:2px,color:#ffe9f1
  class root,n1,n2 spine
  class n4 focus
  class n3 dead
  class n5 folded
  class n6 staged
```

## Dead

A dead node is a dead end: an idea you've ruled out. It's drawn as a small stub, and anything below it is hidden. Mark nodes dead with `:dead` and bring them back with `:alive`.

## Folded

A folded node is collapsed but still alive: you're not done with it, it's just in the way. Fold with `:fold`.

## Stage

The stage holds up to three nodes, drawn side by side at full size under **On stage**, below the graph. Use it to compare replies from different branches. `:stage n2 n5` replaces whatever was on stage, and `:stage` on its own clears it. Sections can't be staged.

## Stay

`:stay n4` stays on a node or section: every prompt revises it, as if you'd typed `@n4= …`, until `:unstay`. Use it to iterate on one reply.

## Deleted nodes

`:delete` removes nodes for good. The view draws them once more, dashed, so you can see what went, then drops them after your next command or prompt.

## Hidden nodes and lost focus

A node under a dead or folded node is hidden. You can't move the focus to a hidden node unless it's on stage.

If the focus, or a node above it, is deleted, marked dead or folded, the focus is lost. The view says where it was, and prompts are refused until you move the focus with `@n…`.
