---
layout: home
nightStrut:
  eyebrow: A conversation graph for Claude Code and Copilot CLI
  tagline: Branch, revise and fold long design conversations without losing the thread. Every step lights the way.
  actions:
    - text: Get started
      link: /guide/getting-started
    - text: What is catwalk?
      link: /guide/what-is-catwalk
      theme: alt
features:
  - icon: <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><rect x="3" y="3" width="11" height="11" rx="2" fill="#2a2238"/><rect x="18" y="3" width="11" height="11" rx="2" fill="#2a2238"/><rect x="3" y="18" width="11" height="11" rx="2" fill="#ff5c8a"/><rect x="18" y="18" width="11" height="11" rx="2" fill="#2a2238"/></svg>
    title: Branch from any reply
    details: Each prompt and its reply is a node. Start a prompt with <code>@n4</code> to reply under an earlier node, and the old branch stays where it was.
  - icon: <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><rect x="3" y="3" width="11" height="11" rx="2" fill="#2a2238"/><rect x="18" y="3" width="11" height="11" rx="2" fill="#2ee6c5"/><rect x="3" y="18" width="11" height="11" rx="2" fill="#2a2238"/><rect x="18" y="18" width="11" height="11" rx="2" fill="#2a2238"/></svg>
    title: Revise in place
    details: Start with <code>=</code> to rewrite the reply you're on, or <code>@n4.2=</code> to rewrite one section of it. No more "here's the updated version" further down the chat.
  - icon: <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><rect x="3" y="3" width="11" height="11" rx="2" fill="#c7a6ff"/><rect x="18" y="3" width="11" height="11" rx="2" fill="#2a2238"/><rect x="3" y="18" width="11" height="11" rx="2" fill="#2a2238"/><rect x="18" y="18" width="11" height="11" rx="2" fill="#ffe9f1"/></svg>
    title: Tidy up with no model turn
    details: <code>:dead</code>, <code>:fold</code>, <code>:squash</code>, <code>:stage</code> and the other commands run in a hook, so they're instant and cost nothing.
---

<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

::: info Sample documentation
These docs were written from the spec in [issue #5](https://github.com/dwjohnston/catwalk/issues/5), ahead of the implementation. Commands and file names may change before the first release.
:::

## Three prompts in

```text
How should we cache the API responses?        → n1, under the root
Compare Redis with an in-process LRU          → n2, under n1
@n1 What about plain HTTP caching instead?    → n3, a second branch under n1
@n2.2= Add numbers for 10k requests a second  → rewrites section 2 of n2
:dead n3                                      → n3 becomes a dead end
```

Your replies collect in `conversation.md`, drawn as a graph in your editor's markdown preview. The chat only gets one line a turn. [See how it works](/guide/what-is-catwalk).
