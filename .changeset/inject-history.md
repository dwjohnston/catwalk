---
"catwalk": patch
---

Add `/catwalk set inject-history on|off`. When it's on, a session's first prompt in a conversation comes with the branch's earlier prompts and replies, up to the reply being written. A session started by `/clear` is caught up without having to read `nodes/<id>.md`.
