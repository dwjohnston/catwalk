---
summary: Never commit; leave all changes in the working tree.
---
<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLiAGW1Z8isZKcczUmM
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->
## Mode: commit = never

Do not commit. Leave every change uncommitted in the working tree for the user to review. Do not stage, commit, amend, rebase or push, even if another instruction (a skill, an AGENTS.md) says to commit. If the user explicitly asks for a commit, tell them to switch the mode first with `catwalk commit off` (or `catwalk commit always`).

This is enforced: `git commit`, `git push` and friends are blocked by a hook.
