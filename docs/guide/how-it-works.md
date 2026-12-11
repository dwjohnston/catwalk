<!--
🤖
This file was created with AI

Harness: Claude Code
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

Catwalk conceptualises a conversation as a graph.

The maintainance of this graph is done by regular deterministic coding, no agents invovled.

The tool makes use of UserPromptSubmit hooks. when the user is invoking a command, the hook intercepts the user's prompt, matches on the start of the prmopt to determine the graph operation required.

The agent is given a prompt to edit the draft.md file. That draft is then deterministically updates the node files.

The conversation file is regenerated from the node files + the graphs state json file.

```mermaid
sequenceDiagram
  actor You
  participant Submit as UserPromptSubmit hook
  participant Agent
  participant Stop as Stop hook
  participant Files as .catwalk/conversations/<name>/
  You->>Submit: a prompt
  alt a command (:fold n3) or a bare @n4
    Submit->>Files: update graph.json, regenerate conversation.md
    Submit-->>You: a status line, no model turn
  else a prompt for the agent
    Submit->>Files: add the node to graph.json, write draft.md with a header saying which node
    Submit->>Agent: the prompt, plus the draft's path and the node
    Agent->>Files: write the whole reply into draft.md
    Agent-->>You: one line in the chat
    Agent->>Stop: the turn ends
    Stop->>Files: read draft.md into graph.json, write nodes/<id>.md, regenerate conversation.md
  end
```
