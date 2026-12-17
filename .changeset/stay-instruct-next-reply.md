---
"catwalk": minor
---

`:stay` and `:instruct` now read like prompts. A bare `:stay` or `:instruct <text>` applies to the next new reply, and `=:stay` or `=:instruct <text>` applies to the focus, which is what the bare forms did before. While staying, a bare `:instruct` goes to the stayed node. Forms that name a node, like `:stay n4` and `:instruct n4 <text>`, are unchanged.
