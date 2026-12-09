---
"catwalk": minor
---

The conversation view is redrawn (issue #10):

- Each node is an Electric Blue capsule card, titled with the first line of its prompt (a slash command as typed, not the skill text a host expands it to), holding its whole reply. A long reply fades out under "Show the whole reply". Only folding hides text. The ⤢ button on a card opens it full screen, with no script. Section titles are bold. Mermaid diagrams are drawn in the card by VS Code's preview (built in since 1.121).
- Sections are a hanging outline, with their ids in a gutter, in place of boxes.
- Replies aren't repeated below the graph.
- The prompt prefixes and commands are a full table, folded away at the top.
- A bare `:stay` stays on the focus.
- A refused prompt or command says so with ⚠️⚠️⚠️, e.g. `catwalk: ⚠️⚠️⚠️ refused: …`.
- What a delete removes is gone from the view at once.
- catwalk mode's instructions to the agent are in `.catwalk/prompt.md`, written with the built-in ones when `.catwalk/` is set up, for the user to edit. `/catwalk prompt` says where it is; `/catwalk prompt reset` puts the built-in ones back.
