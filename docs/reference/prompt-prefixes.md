<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# Prompt prefixes

::: info Sample documentation
Written from the spec in [issue #5](https://github.com/dwjohnston/catwalk/issues/5), ahead of the implementation.
:::

In catwalk mode, the start of a prompt says where the reply goes. A reply always hangs from a node, never from a section.

| Prefix | The reply goes | Can target a section |
| --- | --- | --- |
| none | Under the focus, as a new node. | No |
| `= …` | In place of the focus, as a revision. | Yes |
| `@n4 …` | Under node `n4`, as a new node. | No |
| `@n4= …` | In place of `n4`, as a revision. | Yes: `@n4.2= …` revises only section `n4.2`. |
| `^ …` | Under the focus's parent, as a new node. | No |
| `^^ …` | Under the focus's grandparent, as a new node. | No |

`@n4` or `@n4.2` with nothing after it only moves the focus. It runs in a hook, with no model turn.

## Examples

```text
Compare the two options in more detail
```

Replies under the focus.

```text
= Shorter, and lead with the recommendation
```

Rewrites the focus in place. If the focus is a section, only that section is rewritten.

```text
@n2 What would this look like with a queue instead?
```

Replies under `n2`, starting a new branch if `n2` already has replies.

```text
@n4.2= Use the numbers from the load test
```

Rewrites section `n4.2` and leaves the rest of `n4` alone.

```text
^ Step back: is caching the right fix at all?
```

Replies under the focus's parent, as a sibling of the focus.

## While a stay is on

After [`:stay n4`](/reference/navigation-commands#stay), every prompt revises `n4` instead, until `:unstay`.

## Open questions

| Question | Proposed answer |
| --- | --- |
| If the focus is a section, does `^` count from its node? | Yes: `^` replies under the parent of the section's node. |
