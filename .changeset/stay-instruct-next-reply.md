---
"catwalk": minor
---

`:stay` and `:instruct` now read like prompts. A bare `:stay` makes a new empty node under the focus and stays on it, so the next prompt fills it. A bare `:instruct <text>` makes a new empty node with that instruction: fill it with `= <prompt>`. `=:stay` and `=:instruct <text>` act on the focus, which is what the bare forms did before. While staying, a bare `:instruct` goes on the stayed node. Forms that name a node, like `:stay n4` and `:instruct n4 <text>`, are unchanged.
