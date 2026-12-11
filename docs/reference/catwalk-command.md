<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp, session_01LCLeLguyVCkUbTCPzphcYQ, session_01LCLeLmRGU35j1sVpkvT78X
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# The `/catwalk` command

`/catwalk` is a skill, so it shows up as a slash command, but a UserPromptSubmit hook intercepts it and blocks the submission, so it doesn't actually have any effect. It's just there to be a slash command.

| Command                          | Does                                       |
| -------------------------------- | ------------------------------------------ |
| `/catwalk`                       | Shows help, and which modes are on.        |
| `/catwalk on`                    | Turns catwalk mode on.                     |
| `/catwalk off`                   | Turns catwalk mode off.                    |
| `/catwalk set <mode> <value>`    | Sets a mode. See [Modes](#modes).          |
| `/catwalk new <conversation>`    | Starts a new conversation.                 |
| `/catwalk switch <conversation>` | Switches to another conversation.          |

## Modes

### Commit mode

| Command                      | Does                                          |
| ---------------------------- | --------------------------------------------- |
| `/catwalk set commit never`  | Stops the agent from committing.              |
| `/catwalk set commit always` | Makes the agent commit before it ends a turn. |
| `/catwalk set commit off`    | Neither. This is the default.                 |
