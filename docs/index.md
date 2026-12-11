---
layout: home
nightStrut:
  eyebrow: conversation graph
  tagline: A revise-in-place conversation editor for Claude Code and Copilot CLI
  actions:
    - text: Get started
      link: /guide/getting-started
    - text: What is catwalk?
      link: /guide/motivation
      theme: alt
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

## Ask, then revise in place

Your prompt and Claude's reply become a node in a graph, drawn in your editor's markdown preview.

![The first reply, n1, drawn as a card in the conversation graph](/screenshots/first-reply.png)

Start a prompt with `=` to rewrite that reply. It stays the same node, now at rev 2, and doesn't get repeated further down the chat.

![n1 rewritten in place, marked rev 2](/screenshots/revise-in-place.png)
