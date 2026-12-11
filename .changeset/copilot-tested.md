---
"catwalk": patch
---

GitHub Copilot CLI support, tested against Copilot CLI 1.0.123. `/catwalk …` now runs in the prompt hook there too, with no model turn and no node in the graph. Settings changes reach Copilot with the next prompt. When the Stop hook sends the agent back, the turn continues instead of becoming a new node.
