---
"catwalk": minor
---

The conversation view is redrawn (issue #10):

- Each node is an Electric Blue capsule card, titled with the first line of its prompt (a slash command as typed, not the skill text a host expands it to), holding its whole reply. A long reply fades out under "Show the whole reply". Only folding hides text. The ⤢ button on a card opens it full screen, with no script. Section titles are bold. Mermaid diagrams are drawn in the card by VS Code's preview (built in since 1.121).
- Sections are a hanging outline, with their ids in a gutter, in place of boxes.
- Replies aren't repeated below the graph.
- The prompt prefixes and commands are a full table, folded away at the top.
- What a delete removes is gone from the view at once.
- `/catwalk prompt` creates `.catwalk/prompt.md`, which replaces catwalk mode's instructions to the agent. `/catwalk prompt reset` goes back to the built-in ones.
