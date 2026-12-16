<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp, session_01LCLeLguyVCkUbTCPzphcYQ, session_01LCLeLmRGU35j1sVpkvT78X, session_01LCLeLmBgf5SUUj8Wem9yKS
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# The `/catwalk` command

`/catwalk` is a skill, so it shows up as a slash command, but a UserPromptSubmit hook intercepts it and blocks the submission, so it doesn't actually have any effect. It's just there to be a slash command.

| Command                          | Does                                                                          |
| -------------------------------- | ----------------------------------------------------------------------------- |
| `/catwalk`                       | Shows help, which modes are on, and which session is in which conversation.   |
| `/catwalk on [conversation]`     | Turns catwalk mode on in this session, in `main` or the conversation named.   |
| `/catwalk off`                   | Turns catwalk mode off in this session.                                       |
| `/catwalk set <mode> <value>`    | Sets a mode for the project. See [Modes](#modes) below.                       |
| `/catwalk new <conversation>`    | Starts a new conversation in this session.                                    |
| `/catwalk switch <conversation>` | Switches this session to another conversation.                                |

## Sessions {#sessions}

catwalk mode is per session. Every session starts with it off, and `/catwalk on` binds that session to a conversation. Two sessions in the same project can each have their own conversation. If you turn it on in a conversation that another recent session is using, catwalk warns you: both would write the same draft and graph.

A resumed session keeps its id, so it comes back on, in its conversation. The commit mode is the project's, for every session.

## From a shell {#shell}

The command also runs from a shell, as `bun <plugin>/src/cli.ts …`. A shell isn't a session, so:

- Navigation names its conversation: `catwalk --conversation design-review :dead n4`.
- `on`, `off`, `new` and `switch` act on the session in `CLAUDE_CODE_SESSION_ID` (or `CATWALK_SESSION`), which Claude Code sets for the agent's shell commands. Elsewhere pass `--session <id>`.

## Modes {#modes}

### Commit mode {#commit}

| Command                      | Does                                          |
| ---------------------------- | --------------------------------------------- |
| `/catwalk set commit never`  | Stops the agent from committing.              |
| `/catwalk set commit always` | Makes the agent commit before it ends a turn. |
| `/catwalk set commit off`    | Neither. This is the default.                 |
