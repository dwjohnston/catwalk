---
"catwalk": minor
---

Removed commit mode (`/catwalk set commit never|always|off`). `/catwalk set <mode> <value>` stays, for modes to come.

`.catwalk/` is no longer ignored in git, so conversations can be committed. The `.gitignore` that earlier versions wrote there is removed; one you wrote yourself is kept.
