---
summary: Commit every change before ending the turn.
---
<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLiAGW1Z8isZKcczUmM
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->
## Mode: commit = always

Commit your changes before you end each turn. One logical change per commit; if the user is refining your last unpushed commit from this session, amend it instead of stacking a fix-up commit. Stage only the files you changed, never `git add -A` or `git commit -a`.

This is enforced: if a file you edited this turn is still uncommitted when you stop, the stop is refused and you are told which files.
