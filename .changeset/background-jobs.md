---
"catwalk": patch
---

Experimental, opt-in background jobs: with `/catwalk set jobs on`, each prompt for the agent is written by a detached `claude -p` worker while the prompt itself gets no model turn. Jobs race, a revision that lands second is sent back with the new text, and `:jobs`, `:kill` and `:retry` manage them. `CATWALK_WORKER_PERMISSION_MODE` sets every worker's permission mode. Claude Code only for now.
