# catwalk

## 0.3.0

### Minor Changes

- eae5e8a: Remove the `^ …` and `^^ …` prompt prefixes. To reply under an earlier node, use `@n4 …`. A prompt starting with `^` is now an ordinary prompt.
- eae5e8a: Remove `/catwalk prompt` and `/catwalk prompt reset`. `.catwalk/prompt.md` is unchanged: edit it to change catwalk mode's instructions, and delete it to get the built-in ones back.

### Patch Changes

- eae5e8a: Each conversation has its own `prompt.md`, beside its `conversation.md`. What you write there is added to the root `prompt.md` for that conversation only.

## 0.2.0

### Minor Changes

- eae5e8a: Remove the `^ …` and `^^ …` prompt prefixes. To reply under an earlier node, use `@n4 …`. A prompt starting with `^` is now an ordinary prompt.
- eae5e8a: Remove `/catwalk prompt` and `/catwalk prompt reset`. `.catwalk/prompt.md` is unchanged: edit it to change catwalk mode's instructions, and delete it to get the built-in ones back.

### Patch Changes

- eae5e8a: Each conversation has its own `prompt.md`, beside its `conversation.md`. What you write there is added to the root `prompt.md` for that conversation only.

## 0.1.0

### Minor Changes

- f86c07f: The conversation view is redrawn (issue #10):
  
  - Each node is an Electric Blue capsule card, titled with the first line of its prompt (a slash command as typed, not the skill text a host expands it to), holding its whole reply. A long reply fades out under "Show the whole reply". Only folding hides text. The ⤢ button on a card opens it full screen, with no script. Section titles are bold. Mermaid diagrams are drawn in the card by VS Code's preview (built in since 1.121).
  - Sections are a hanging outline, with their ids in a gutter, in place of boxes.
  - Replies aren't repeated below the graph.
  - The prompt prefixes and commands are a full table, folded away at the top.
  - A bare `:stay` stays on the focus.
  - A refused prompt or command says so with ⚠️⚠️⚠️, e.g. `catwalk: ⚠️⚠️⚠️ refused: …`.
  - What a delete removes is gone from the view at once.
  - catwalk mode's instructions to the agent are in `.catwalk/prompt.md`, written with the built-in ones when `.catwalk/` is set up, for the user to edit. `/catwalk prompt` says where it is; `/catwalk prompt reset` puts the built-in ones back.

### Patch Changes

- ceeb24a: The node labels on the active branch now have a thick outline instead of a solid fill and glow, and are a little shorter.
- b536098: catwalk mode and commit rules. `/catwalk on` puts the agent's replies into a branching conversation graph, drawn to the approved layout, with sections, prompt prefixes and navigation commands. `/catwalk set commit never|always` enforces a commit rule.
- 5909d3f: Colour catwalk's messages in Claude Code: `catwalk:` in magenta, the rest in light grey.
- 1143bc2: GitHub Copilot CLI support, tested against Copilot CLI 1.0.123. `/catwalk …` now runs in the prompt hook there too, with no model turn and no node in the graph. Settings changes reach Copilot with the next prompt. When the Stop hook sends the agent back, the turn continues instead of becoming a new node.
- 4227fe1: The conversation graph is drawn in the Night Strut palette of the docs: Mint for the focus and its branch, Lavender for the stage, Flamingo for deletions, on a dark panel.
- 4205799: A node on the branch to the focus now takes the full width of its block in the conversation graph, rather than the spine's width. A root with siblings beside its child no longer sits narrow above empty columns. The teal line still runs straight down the spine.
- be5b119: Nodes on the branch to the focus take the full width again once the branches beside them end. A sibling lane only sits beside as many levels of the branch as it is deep. Below that, the branch goes back to the full width, and the teal line steps across to the new centre.
- e3bedcc: Add the Night Strut theme to the docs site, with sample documentation for catwalk mode: a guide, a reference for the `/catwalk` command, prompt prefixes and navigation commands, and a page on the theme.
- 7335f46: When catwalk is on, the session start hook gives the agent every prompt and reply from the first reply down to the focused node.
