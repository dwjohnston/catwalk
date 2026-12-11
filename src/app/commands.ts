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

// The `/catwalk` command. Typed in Claude Code it runs from the prompt hook with
// no model turn; in a terminal it is `catwalk …`.
import { relative } from "node:path";
import * as conv from "./conversation.ts";
import type { Deps } from "./deps.ts";
import { type CommitAxis, ensureDir, findRoot, promptPath, readState, writeBuiltInPrompt, writeState } from "./state.ts";

export const USAGE = `/catwalk                         help and info
/catwalk on                      turn catwalk mode on: replies go into a conversation graph
/catwalk off                     turn catwalk mode off
/catwalk set commit never        deny git commit, push, merge, rebase, cherry-pick, revert, am, tag
/catwalk set commit always       don't end a turn while a file edited this turn is uncommitted
/catwalk set commit off          neither
/catwalk set jobs on|off         experimental: write each reply in a background worker
/catwalk new <conversation>      start a new conversation
/catwalk switch <conversation>   switch to another conversation
/catwalk prompt                  where catwalk mode's instructions to the agent are: .catwalk/prompt.md
/catwalk prompt reset            put the built-in instructions back in it`;

const NAME = /^[\w.-]{1,64}$/;

async function info(d: Deps, root: string): Promise<string> {
  const s = await readState(d, root);
  const lines = [`catwalk · ${root}`, `  catwalk mode  ${s.on ? "on" : "off"}`, `  commit        ${s.commit ?? "off"}`, `  jobs          ${s.jobs ? "on" : "off"} (experimental)`, `  prompt        ${relative(root, promptPath(root))}`];
  if (s.on) lines.push(...(await conv.status(d, root)));
  return [...lines, "", USAGE, "", conv.HELP].join("\n");
}

/** Run the command. Returns what to print; `ok` is false for a usage error. */
export async function runCatwalk(d: Deps, argv: string[], start: string): Promise<{ ok: boolean; out: string }> {
  const root = await findRoot(d, start);
  const [cmd, a, b, ...more] = argv;
  const done = (out: string) => ({ ok: true, out });
  const fail = (out: string) => ({ ok: false, out: `catwalk: ${out}` });

  if (!cmd || cmd === "help" || cmd === "-h" || cmd === "--help") return done(await info(d, root));

  // Navigation commands also work from a terminal, e.g. `catwalk :dead n4`.
  if (cmd.startsWith(":") || cmd.startsWith("@") || cmd.startsWith("^")) {
    if (!(await readState(d, root)).on) return fail("catwalk mode is off. Turn it on with /catwalk on.");
    return done(await conv.runNavigation(d, root, argv.join(" ")));
  }

  const s = await readState(d, root);
  const view = () =>
    conv.withConv(d, root, async (c) => {
      await conv.saveConv(d, root, c);
      return `conversation "${c.g.name}": ${relative(root, c.p.view)} (open it in the markdown preview)`;
    });

  switch (cmd) {
    case "on":
      if (a) break;
      await writeState(d, root, { ...s, on: true });
      return done(`catwalk mode on.\n${await view()}`);
    case "off":
      if (a) break;
      await writeState(d, root, { ...s, on: false });
      return done("catwalk mode off.");
    case "set": {
      if (a === "jobs" && b && !more.length) {
        if (b !== "on" && b !== "off") return fail(`jobs has no value "${b}": use on or off`);
        const next = { ...s };
        if (b === "on") next.jobs = true;
        else delete next.jobs;
        await writeState(d, root, next);
        return done(`jobs → ${b}${b === "on" ? ". Experimental: each prompt for the agent is written by a background worker, and the prompt itself gets no model turn. :jobs lists them." : ""}`);
      }
      if (a !== "commit" || !b || more.length) return fail(`usage: /catwalk set commit never|always|off, or /catwalk set jobs on|off`);
      if (b !== "never" && b !== "always" && b !== "off") return fail(`commit has no value "${b}": use never, always or off`);
      const next = { ...s };
      if (b === "off") delete next.commit;
      else next.commit = b as CommitAxis;
      await writeState(d, root, next);
      return done(`commit → ${b}`);
    }
    case "prompt": {
      const file = promptPath(root);
      const shown = relative(root, file);
      if (a === "reset" && !b) {
        await ensureDir(d, root);
        await writeBuiltInPrompt(d, root);
        return done(`${shown} holds the built-in instructions again.`);
      }
      if (a) return fail("usage: /catwalk prompt [reset]");
      await ensureDir(d, root);
      return done(`catwalk mode's instructions to the agent are in ${shown}. Edit it: changes apply from the next prompt. /catwalk prompt reset puts the built-in ones back.`);
    }
    case "new":
    case "switch": {
      if (!a || b) return fail(`usage: /catwalk ${cmd} <conversation-name>`);
      if (!NAME.test(a)) return fail(`"${a}" can't be a conversation name: use letters, digits, ".", "-" and "_"`);
      const exists = await d.fs.exists(conv.paths(root, a).graph);
      if (cmd === "new" && exists) return fail(`there's already a conversation "${a}". Use /catwalk switch ${a}.`);
      if (cmd === "switch" && !exists) return fail(`there's no conversation "${a}". Start one with /catwalk new ${a}.`);
      await writeState(d, root, { ...s, conversation: a });
      return done(`${cmd === "new" ? "started" : "switched to"} ${await view()}${s.on ? "" : "\ncatwalk mode is off: turn it on with /catwalk on."}`);
    }
  }
  return fail(`unknown command "${argv.join(" ")}"\n\n${USAGE}`);
}
