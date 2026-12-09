<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp, session_01LCLeLmRGU35j1sVpkvT78X
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# What is catwalk?

::: info Sample documentation
Written from the spec in [issue #5](https://github.com/dwjohnston/catwalk/issues/5), ahead of the implementation.
:::

catwalk is a plugin for Claude Code and GitHub Copilot CLI. It turns a long design conversation with an agent into a branching graph that you can navigate, instead of a chat that only scrolls one way.

## The problem

Design conversations branch. You ask for three options, dig into the second, then want to go back and push on the first. In a chat, that means scrolling up, quoting, and hoping the agent remembers which version of which answer you mean. Revisions pile up as "here's the updated version" further down the page.

## What catwalk does instead

- **Each prompt and its reply is a node.** Nodes are numbered: `n1`, `n2`, `n3`.
- **Each `##` heading in a reply is a section.** Sections are numbered inside their node, `n4.1`, `n4.2`, so you can point at one part of a reply.
- **You choose where the next reply goes.** By default it goes under the reply you're on, which is called the focus. Start a prompt with `@n2` to reply under an earlier node instead, or with `=` to rewrite the focus in place. See [Prompt prefixes](/reference/prompt-prefixes).
- **You tidy up with commands.** Mark a branch as a dead end, fold it away, squash several replies into one or put up to three side by side. These run in a hook, with no model turn. See [Navigation commands](/reference/navigation-commands).
- **You read the graph, not the chat.** catwalk writes `conversation.md`, which draws the graph with every reply in full in its card. Open it in your editor's markdown preview. The chat gets one short line a turn.

## An example

```text
How should we cache the API responses?        → n1
Compare Redis with an in-process LRU          → n2, under n1
@n1 What about plain HTTP caching instead?    → n3, a second branch under n1
@n2.2= Add numbers for 10k requests a second  → rewrites section n2.2
:dead n3                                      → n3 becomes a dead end
```

After those five prompts, the graph looks like this. The branch to the focus is lit.

```mermaid
flowchart TD
  root(("root"))
  n1["n1 · How should we cache the API responses?"]
  n2["n2 · Redis or an in-process LRU<br/>n2.1 Redis · n2.2 LRU, revised"]
  n3["n3 · Plain HTTP caching<br/>dead end"]
  root --> n1
  n1 --> n2
  n1 --> n3
  classDef spine fill:#1b1628,stroke:#2ee6c5,stroke-width:2px,color:#ffe9f1
  classDef focus fill:#2ee6c5,stroke:#2ee6c5,color:#0e0b1a
  classDef dead fill:#0e0b1a,stroke:#4a3f5e,color:#a499b5,stroke-dasharray:4 3
  class root,n1 spine
  class n2 focus
  class n3 dead
```

## Who does what

The hooks do all the structural work: they parse your prompt, pick the node, write the files and keep the graph. The agent only writes the reply. That keeps the agent's instructions short, and it means navigation never costs a model turn.

| Part | Job |
| --- | --- |
| Hooks | Parse each prompt, run commands, create and revise nodes, write `conversation.md`. |
| The agent | Write the reply into a draft file, and say one line in the chat. |
| You | Read `conversation.md`, and steer with prefixes and commands. |

[How a turn works](/guide/how-a-turn-works) goes through one turn step by step.

## It can also guard your git history

catwalk has a commit setting, enforced by a hook:

- `never`: the agent can't commit, push, merge, rebase, cherry-pick, revert, apply patches or tag.
- `always`: the agent can't end a turn while a file it edited that turn is uncommitted.

See [`/catwalk set`](/reference/catwalk-command#catwalk-set-commit).
