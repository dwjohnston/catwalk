<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp, session_01LCLeLguyVCkUbTCPzphcYQ
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# Getting started

::: info Sample documentation
Written from the spec in [issue #5](https://github.com/dwjohnston/catwalk/issues/5), ahead of the implementation.
:::

## What you need

- Claude Code, or GitHub Copilot CLI.
- [Bun](https://bun.sh). The hooks run on Bun. Without it they do nothing, and your agent works as if catwalk weren't installed.
- An editor with a markdown preview that renders HTML, such as VS Code, to read the graph.

## Install the plugin

This repository is its own plugin marketplace, so you install catwalk straight from git.

### Claude Code

```bash
claude plugin marketplace add dwjohnston/catwalk#latest
```

```bash
claude plugin install catwalk@catwalk
```

Inside a session, use `/plugin marketplace add dwjohnston/catwalk#latest` and then `/plugin install catwalk@catwalk`.

### GitHub Copilot CLI

```bash
copilot plugin marketplace add dwjohnston/catwalk#latest
```

```bash
copilot plugin install catwalk@catwalk
```

catwalk works the same way in both. Copilot support has been tested with Copilot CLI 1.0.123.

`#latest` is the newest release, not `main`. To stay on one release, add the marketplace at its tag instead, such as `dwjohnston/catwalk#v0.2.0`.

To update to the newest release, refresh the marketplace, then the plugin:

```bash
claude plugin marketplace update catwalk
```

```bash
claude plugin update catwalk@catwalk
```

In Copilot CLI, run `copilot plugin marketplace update catwalk`, then `copilot plugin update catwalk`.

## Turn catwalk mode on

In your project, start a session and type:

```text
/catwalk on
```

catwalk creates a `.catwalk/` folder in the project, with its own `.gitignore`, so nothing it writes is committed. Your first conversation is called `main`.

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

The first prompt replies under `n1`, as `n2`. The second goes back to `n1` and starts a second branch, `n3`, and moves the focus there. The third rewrites `n2` in place: it stays `n2`, with the new text.

## Tidy up

Navigation commands start with `:`. They run straight away, with no model turn:

```text
:dead n3
```

```text
:stage n2 n3
```

The first marks `n3` as a dead end. The second puts `n2` and `n3` side by side under **On stage**, at the bottom of the view.

## Turn it off

```text
/catwalk off
```

The graph stays in `.catwalk/`, and `/catwalk on` picks it up again.

## Next

- [Concepts](/guide/concepts): focus, sections, dead ends, folds, stays and the stage.
- [Prompt prefixes](/reference/prompt-prefixes) and [Navigation commands](/reference/navigation-commands): everything you can type.
