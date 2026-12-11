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

Your prompt and Claude's reply become a node in a graph, drawn in your editor's markdown preview. Start a prompt with `=` to rewrite that reply: it stays the same node, now at rev 2, and doesn't get repeated further down the chat.

<div class="cw-demo" role="img" aria-label="The first reply, n1, drawn as a card in the conversation graph, then rewritten in place as rev 2">
  <img src="/screenshots/first-reply.png" alt="" />
  <img src="/screenshots/revise-in-place.png" alt="" />
</div>

<style>
.cw-demo { display: grid; margin: 16px 0; border-radius: 12px; overflow: hidden; }
.cw-demo img { grid-area: 1 / 1; width: 100%; }
.cw-demo img:last-child { animation: cw-demo-swap 7s ease-in-out infinite; }
@keyframes cw-demo-swap {
  0%, 40% { opacity: 0; }
  50%, 90% { opacity: 1; }
  100% { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .cw-demo img:last-child { animation: none; opacity: 1; }
}
</style>
