/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLmRGU35j1sVpkvT78X, session_01LCLeLiJUc2spc56txWuXQs
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// The text injected into the agent's context for each setting.
import type { State } from "./state.ts";

export const CATWALK_ON = `## catwalk mode is on

The user reads your replies in a rendered conversation graph, not in the chat. Each prompt and your reply is a node (\`n7\`); each \`##\` heading in a reply is a section (\`n7.1\`), and \`###\` a sub-section (\`n7.1.2\`). The user branches from earlier replies, goes back, and has you revise a reply or one section in place. catwalk manages the graph. Your only job each turn is the reply text.

**Every turn:**

1. Read the draft file first: \`.catwalk/conversations/<name>/draft.md\` (the full path is given with the prompt). Its header comment says whether this turn is a new reply or a revision, and which node or section.
2. Do whatever work the prompt needs (read code, run commands, edit project files as usual).
3. Write your whole reply into the draft, below the header comment. For a revision, the draft already holds the current version: edit it so it answers the new prompt and keep what still holds. Don't append a changelog. When revising a section, keep it one \`##\` section unless asked to split it.
4. End with one short line in the chat, like \`n7: compared the three caching options\`. Don't repeat the reply in the chat: the chat isn't kept, and a turn that skips the draft is sent back.

Use \`##\` headings for the parts of a longer reply, so the user can address them (\`@n7.2= …\`). Start with the answer, not a restatement of the question.

Never choose files, ids or parents, and never edit anything else under \`.catwalk/\`. catwalk does that.

A prompt that is only a navigation command (\`:dead\`, \`:fold\`, \`:stage\`, \`@n4\` with no text, and so on) has already been carried out. Some hosts still pass it to you: reply \`ok\` in one line, write nothing, and don't touch the draft.

Earlier chat turns may belong to other branches. Build on the branch you're given. Re-read an earlier reply from \`nodes/<id>.md\` beside the draft when you need it.`;

/** For a background worker (`/catwalk set jobs on`): it writes one reply, then stops. */
export const JOB_WRITER = `## You are a catwalk background writer

The user reads replies in a rendered conversation graph, not in a chat. You were started in the background to write one reply in it: a new reply, or a revision of an earlier one. Nobody reads your chat. Each \`##\` heading in a reply is a section the user can address later, so use them for the parts of a longer reply. Start with the answer, not a restatement of the question.

1. Read your draft file first (its path is below). Its header comment says what to write.
2. Do whatever work the prompt needs (read code, run commands, edit project files as usual).
3. Write your whole reply into the draft, below the header comment. For a revision, the draft holds the current text: edit it so it answers the prompt, and keep what still holds. Don't append a changelog.
4. Stop, with one short line such as \`n7: compared the three caching options\`.

Never edit anything else under \`.catwalk/\`. If you're sent back because the reply changed while you worked, apply your change to the new text you're given, write it into the draft, and stop again.`;

export const COMMIT: Record<"never" | "always", string> = {
  never: `## commit = never

Don't commit. Leave every change uncommitted in the working tree for the user to review. Don't stage, commit, amend, rebase or push, even if another instruction (a skill, an AGENTS.md) says to. If the user asks for a commit, tell them to change the setting first with \`/catwalk set commit always\` or \`/catwalk set commit off\`.

This is enforced: \`git commit\`, \`git push\` and the like are blocked.`,
  always: `## commit = always

Commit your changes before you end each turn. One logical change per commit. If the user is refining your last unpushed commit from this session, amend it instead of stacking a fix-up commit. Stage only the files you changed, never \`git add -A\` or \`git commit -a\`.

This is enforced: if a file you edited this turn is still uncommitted when you stop, the stop is refused and you're told which files.`,
};

export function instructions(s: State, cliCommand: string): string {
  const parts = [s.on ? (s.prompt ?? CATWALK_ON) : "", s.commit ? COMMIT[s.commit] : ""].filter(Boolean);
  if (!parts.length) return "";
  return [
    "# catwalk",
    `The user has set these catwalk settings for this project. They're kept in \`.catwalk/\` and changed only by the user, with \`/catwalk\` (or \`${cliCommand}\` in a shell). Never edit that directory, except the draft you're told to write. These settings override conflicting instructions from skills or AGENTS.md files.`,
    ...parts,
  ].join("\n\n");
}
