/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLmRGU35j1sVpkvT78X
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
import { MODES } from "./instructions.ts";
import { findRoot, promptPath, readState, writeState } from "./state.ts";

export const USAGE = `/catwalk                         help and info
/catwalk on                      turn catwalk mode on: replies go into a conversation graph
/catwalk off                     turn catwalk mode off
/catwalk set <mode> <value|off> set a mode (none yet)
/catwalk new <conversation>      start a new conversation
/catwalk switch <conversation>   switch to another conversation`;

const NAME = /^[\w.-]{1,64}$/;

async function info(d: Deps, root: string): Promise<string> {
  const s = await readState(d, root);
  const lines = [`catwalk · ${root}`, `  catwalk mode  ${s.on ? "on" : "off"}`, ...Object.keys(MODES).map((m) => `  ${m.padEnd(12)}  ${s.modes?.[m] ?? "off"}`), `  prompt        ${relative(root, promptPath(root))}`];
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
  if (cmd.startsWith(":") || cmd.startsWith("@")) {
    if (!(await readState(d, root)).on) return fail("catwalk mode is off. Turn it on with /catwalk on.");
    return done(await conv.runNavigation(d, root, argv.join(" ")));
  }

  const s = await readState(d, root);
  const view = async () => {
    const c = await conv.openConv(d, root);
    await conv.saveConv(d, root, c);
    return `conversation "${c.g.name}": ${relative(root, c.p.view)} (open it in the markdown preview)`;
  };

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
      const names = Object.keys(MODES);
      if (!a || !b || more.length) return fail(`usage: /catwalk set <mode> <value|off>${names.length ? `; modes: ${names.join(", ")}` : ""}`);
      const values = MODES[a];
      if (!values) return fail(names.length ? `there's no mode "${a}": use ${names.join(", ")}` : `there's no mode "${a}": catwalk has no modes yet`);
      if (b !== "off" && !(b in values)) return fail(`${a} has no value "${b}": use ${[...Object.keys(values), "off"].join(", ")}`);
      const modes = { ...s.modes };
      if (b === "off") delete modes[a];
      else modes[a] = b;
      await writeState(d, root, { ...s, modes });
      return done(`${a} → ${b}`);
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
