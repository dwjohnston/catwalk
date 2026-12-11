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
flowchart TD
  prompt["You send a prompt"] --> submit{"UserPromptSubmit hook:<br/>how does it start?"}
  submit -- ":fold n3, @n4 alone" --> graph1["Update graph.json"]
  graph1 --> view1["Regenerate conversation.md"]
  view1 --> status["Status line back to you<br/>no model turn"]
  submit -- "anything else" --> node["Add the node to graph.json"]
  node --> draft["Write draft.md:<br/>a header naming the node"]
  draft --> agent["Agent writes the reply<br/>into draft.md"]
  agent --> stop["Stop hook reads draft.md<br/>into graph.json"]
  stop --> files["Write nodes/&lt;id&gt;.md"]
  files --> view2["Regenerate conversation.md"]
```
