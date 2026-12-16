---
"catwalk": minor
---

catwalk mode is per session. Every session starts with it off, and `/catwalk on [conversation]` turns it on in that session only, bound to that conversation, so two sessions can run their own conversations side by side. `/catwalk` lists which session is in which conversation, and warns when two recent sessions share one. Modes set with `/catwalk set` stay per project.

Breaking: `on` and `conversation` in `.catwalk/state.json` are ignored, so after upgrading run `/catwalk on` again in each session. From a shell, navigation names its conversation with `--conversation <name>`, and `on`/`off`/`new`/`switch` need a session (`CLAUDE_CODE_SESSION_ID`, or `--session <id>`).
