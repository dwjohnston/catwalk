---
"catwalk": minor
---

Removed commit mode (`/catwalk set commit never|always|off`). `/catwalk set <mode> <value>` stays, for modes to come.

`.catwalk/` is no longer ignored in git. Its `.gitignore` now ignores `sessions/`, `state.json` and `conversations/`: keep a conversation in git with `:preserve`. The one that earlier versions wrote there is replaced; one you wrote yourself is kept.
