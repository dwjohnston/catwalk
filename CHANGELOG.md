# catwalk

## 0.3.0

### Minor Changes

- 2442766: catwalk mode is per session. Every session starts with it off, and `/catwalk on [conversation]` turns it on in that session only, bound to that conversation, so two sessions can run their own conversations side by side. `/catwalk` lists which session is in which conversation, and warns when two recent sessions share one. Modes set with `/catwalk set` stay per project.
  
  Breaking: `on` and `conversation` in `.catwalk/state.json` are ignored, so after upgrading run `/catwalk on` again in each session. From a shell, navigation names its conversation with `--conversation <name>`, and `on`/`off`/`new`/`switch` need a session (`CLAUDE_CODE_SESSION_ID`, or `--session <id>`).
- eae5e8a: Remove the `^ …` and `^^ …` prompt prefixes. To reply under an earlier node, use `@n4 …`. A prompt starting with `^` is now an ordinary prompt.
- eae5e8a: Remove `/catwalk prompt` and `/catwalk prompt reset`. `.catwalk/prompt.md` is unchanged: edit it to change catwalk mode's instructions, and delete it to get the built-in ones back.
- 6373289: Removed commit mode (`/catwalk set commit never|always|off`). `/catwalk set <mode> <value>` stays, for modes to come.
  
  `.catwalk/` is no longer ignored in git. Its `.gitignore` now ignores `sessions/`, `state.json` and `conversations/`: keep a conversation in git with `:preserve`. The one that earlier versions wrote there is replaced; one you wrote yourself is kept.
- 9c56f31: `:stay` and `:instruct` now read like prompts. A bare `:stay` makes a new empty node under the focus and stays on it, so the next prompt fills it. A bare `:instruct <text>` makes a new empty node with that instruction: fill it with `= <prompt>`. `=:stay` and `=:instruct <text>` act on the focus, which is what the bare forms did before. While staying, a bare `:instruct` goes on the stayed node. Forms that name a node, like `:stay n4` and `:instruct n4 <text>`, are unchanged.

### Patch Changes

- eae5e8a: Each conversation has its own `prompt.md`, beside its `conversation.md`. What you write there is added to the root `prompt.md` for that conversation only.
- 2442766: In GitHub Copilot CLI, a typed `/catwalk …` runs in the prompt hook again. Copilot expands it into the skill's text before the hook sees it.
- 9c56f31: With inject-history on, moving to another branch now sends the replies on it that the session hasn't been given yet.
- 9c56f31: Add `/catwalk set inject-history on|off`. When it's on, a session's first prompt in a conversation comes with the branch's earlier prompts and replies, up to the reply being written. A session started by `/clear` is caught up without having to read `nodes/<id>.md`.
- 9c56f31: Show a node's `:instruct` instruction at the top of its card in the conversation view.
- 4e82d32: Conversation graph layout fixes. Folded, dead and deleted nodes are one-line tabs that stack in rows above their living siblings instead of each taking a column, so they no longer leave an empty channel or squeeze the cards beside them. A lane of tabs alone takes only a tab's width. Full cards never get narrower than a readable minimum: siblings that can't fit stack down a rail or move to "Also here". A folded tab's tooltip no longer leaks part of a `· rev N` title into the page.
- 9c56f31: Add `:instruct [node] [text]` and `:uninstruct [node]`. An instruction says what a node is for, like "a todo list: one checkbox per item" or "a mermaid diagram", and the agent gets it every time it writes or revises that node.
- 6373289: New `:preserve [name] [location]` command: keeps the conversation in `<location>/<name>/` (default `.catwalk/preserved/<conversation>`), and saving again updates the same copy. Set the default location with `preserveDir` in `.catwalk/catwalk.config.ts`. `:snapshot` stays for debugging snapshots, which never overwrite.
- 9c56f31: Show a failed `/catwalk` command's message in red.
- 6373289: New `:snapshot [name] [location]` command: copies the whole conversation, as it is now, into `<location>/<name>/`. The default location can be set with `snapshotDir` in the new `.catwalk/catwalk.config.ts`.
- 9c56f31: In Claude Code, show the user any context catwalk adds for the model, as a coloured system message.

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
