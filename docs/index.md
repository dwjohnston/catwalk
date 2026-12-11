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

## Ask, revise, branch

Your prompt and Claude's reply become a node in a graph, drawn in your editor's markdown preview. Start a prompt with `=` to rewrite that reply in place: it stays the same node, now at rev 2. Start with `@n1` to branch from an earlier reply, and the old branch stays where it was.

<div class="cw-demo" role="img" aria-label="The first reply, n1, drawn as a card in the conversation graph; then rewritten in place as rev 2; then two branches, n2 and n3, under it">
  <img src="/screenshots/first-reply.png" alt="" />
  <img src="/screenshots/revise-in-place.png" alt="" />
  <img src="/screenshots/branch.png" alt="" />
</div>

<style>
.cw-demo { display: grid; margin: 16px 0; border-radius: 12px; overflow: hidden; }
.cw-demo img { grid-area: 1 / 1; width: 100%; animation: cw-demo-frame 12s ease-in-out infinite; }
.cw-demo img:nth-child(2) { animation-delay: -8s; }
.cw-demo img:nth-child(3) { animation-delay: -4s; }
@keyframes cw-demo-frame {
  0%, 28% { opacity: 1; }
  33%, 95% { opacity: 0; }
  100% { opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .cw-demo img { animation: none; opacity: 0; }
  .cw-demo img:last-child { opacity: 1; }
}
</style>
