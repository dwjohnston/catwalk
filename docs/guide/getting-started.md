<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp, session_01LCLeLguyVCkUbTCPzphcYQ, session_01LCLeLmBgf5SUUj8Wem9yKS
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# Getting started

## What you need

- Claude Code, or GitHub Copilot CLI.
- [Bun](https://bun.sh). The hooks run on Bun. Without it they do nothing, and your agent works as if Catwalk weren't installed.
- An editor with a markdown preview that renders HTML, such as VS Code, to read the graph.

## Install the plugin

This repository is its own plugin marketplace, so you install Catwalk straight from git. You get the latest release.

### Claude Code

```bash
claude plugin marketplace add dwjohnston/catwalk
claude plugin install catwalk@catwalk
```

#### Updating

```bash
claude plugin marketplace update catwalk
```

### GitHub Copilot CLI

```bash
copilot plugin marketplace add dwjohnston/catwalk
copilot plugin install catwalk@catwalk
```

#### Updating

```
copilot plugin marketplace update catwalk
```

### Check it's installed

Start a new session and type `/catwalk`. It prints help and the current settings, with no model turn.

## Turn catwalk mode on

In your project, start a session and type:

```text
/catwalk on
```

Catwalk creates a `.catwalk/` folder in the project. Commit it: its own `.gitignore` leaves out the per-session state, your own settings and the working conversations. To keep a conversation in git, save it with `:preserve`. Your first conversation is called `main`.

catwalk mode is per session: a new session starts with it off, so type `/catwalk on` in each session you want it in. To run two conversations side by side, give each session its own: `/catwalk on design-review`.

## Open the view

Open `.catwalk/conversations/main/conversation.md` and switch to the markdown preview. In VS Code that's **Open Preview to the Side**. The preview updates after every turn.

## Ask something

Type a prompt as usual:

```text
How should we cache the API responses?
```

The agent writes its reply into the graph as `n1` and says one line in the chat, such as `n1: three caching options, by where the cache lives`. Read the reply in the preview.

Now try a branch and a revision:

```text
Compare Redis with an in-process LRU
```

```text
@n1 What about plain HTTP caching instead?
```

```text
@n2= Make it shorter, and lead with the recommendation
```

## Tidy up

Navigation commands start with `:`. They run straight away, with no model turn:

```text
:dead n3
```

Marks `n3` as a dead end.

---

```text
:stage n2 n3
```

Puts `n2` and `n3` on stage, useful for putting two distant nodes side by side.

---

```text
:delete n3
```

Deletes the node.

## Turn it off

```text
/catwalk off
```

This turns it off in this session only. The graph stays in `.catwalk/`, and `/catwalk on` picks it up again.

## Next

- [How it works](/guide/how-it-works): nodes, sections, the focus, and what happens in a turn.
- [Graph commands](/reference/graph-commands): everything you can type.
