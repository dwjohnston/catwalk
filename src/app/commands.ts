/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr, session_01LCLeLmRGU35j1sVpkvT78X, session_01LCLeLmBgf5SUUj8Wem9yKS
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// The `/catwalk` command. Typed in Claude Code it runs from the prompt hook with
// no model turn; in a terminal it is `catwalk …`.
//
// catwalk mode and the conversation belong to a session. Typed in a session, the
// hook passes its id. From a shell the id comes from the host's environment or
// `--session`, and navigation names its conversation with `--conversation`.
import { relative } from "node:path";
import * as conv from "./conversation.ts";
import type { Deps } from "./deps.ts";
import { MODES } from "./instructions.ts";
import { DEFAULT_CONVERSATION, type Session, ensureDir, findRoot, promptPath, readSession, readState, sessionKey, sessionsOn, writeSession, writeState } from "./state.ts";

export const USAGE = `/catwalk                         help and info
/catwalk on [conversation]       turn catwalk mode on in this session: replies go into a conversation graph
/catwalk off                     turn catwalk mode off in this session
/catwalk set <mode> <value|off> set a mode for every session in this project (none yet)
/catwalk set inject-history on   give a session the branch's earlier replies on its first prompt (after /clear too)
/catwalk set inject-history off  don't: the agent reads them from nodes/<id>.md when it needs them
/catwalk new <conversation>      start a new conversation in this session
/catwalk switch <conversation>   switch this session to another conversation

From a shell:  catwalk --conversation <name> :dead n4   (navigation names its conversation)
               catwalk --session <id> on                (when the host doesn't say which session)`;

const NAME = /^[\w.-]{1,64}$/;

/** Sessions not seen for this long aren't counted as sharing a conversation. */
const ACTIVE_MS = 24 * 60 * 60 * 1000;

/** Pull `--conversation <name>` and `--session <id>` out of the arguments. */
function flags(argv: string[]): { args: string[]; conversation?: string; session?: string; bad?: string } {
  const args: string[] = [];
  const out: { conversation?: string; session?: string; bad?: string } = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === "--conversation" || a === "--session") {
      const v = argv[++i];
      if (!v) return { args, bad: `${a} needs a value` };
      out[a === "--conversation" ? "conversation" : "session"] = v;
    } else args.push(a);
  }
  return { args, ...out };
}

/** Other sessions, active lately, with catwalk mode on in this conversation. */
async function sharing(d: Deps, root: string, sid: string, name: string): Promise<string> {
  const now = Date.parse(d.clock.nowIso());
  const others = (await sessionsOn(d, root)).filter(
    (o) => o.id !== sessionKey(sid) && (o.session.conversation || DEFAULT_CONVERSATION) === name && o.session.seen !== undefined && now - Date.parse(o.session.seen) < ACTIVE_MS,
  );
  if (!others.length) return "";
  return `\n⚠️ ${others.length === 1 ? "another session is" : `${others.length} other sessions are`} also on conversation "${name}" (${others.map((o) => o.id).join(", ")}). Turns in both write the same draft and graph: take turns, or use /catwalk new <name> in one of them.`;
}

async function info(d: Deps, root: string, sid: string | undefined): Promise<string> {
  const session = sid ? await readSession(d, root, sid) : undefined;
  const s = await readState(d, root, session);
  const mode = !sid ? "no session (run /catwalk in a session, or pass --session)" : s.on ? `on · conversation "${s.conversation}"` : "off in this session";
  const lines = [`catwalk · ${root}`, `  catwalk mode  ${mode}`, ...Object.keys(MODES).map((m) => `  ${m.padEnd(12)}  ${s.modes?.[m] ?? "off"}`), `  inject-history ${s.injectHistory ? "on" : "off"}`, `  prompt        ${relative(root, promptPath(root))}`];
  if (s.on) lines.push(...(await conv.status(d, root, s.conversation)));
  const on = await sessionsOn(d, root);
  if (on.length) {
    lines.push("  sessions on");
    for (const o of on) lines.push(`    ${o.id}${sid && o.id === sessionKey(sid) ? " (this one)" : ""} → ${o.session.conversation || DEFAULT_CONVERSATION}${o.session.seen ? ` · last prompt ${o.session.seen}` : ""}`);
  }
  return [...lines, "", USAGE, "", conv.HELP].join("\n");
}

/**
 * Run the command. `sessionId` is the session it was typed in, when a hook runs it.
 * Returns what to print; `ok` is false for a usage error.
 */
export async function runCatwalk(d: Deps, argv: string[], start: string, sessionId?: string): Promise<{ ok: boolean; out: string }> {
  const root = await findRoot(d, start);
  const done = (out: string) => ({ ok: true, out });
  const fail = (out: string) => ({ ok: false, out: `catwalk: ${out}` });
  const f = flags(argv);
  if (f.bad) return fail(f.bad);
  if (f.conversation !== undefined && !NAME.test(f.conversation)) return fail(`"${f.conversation}" can't be a conversation name: use letters, digits, ".", "-" and "_"`);
  const sid = sessionId ?? f.session ?? d.config.sessionId;
  const [cmd, a, b, ...more] = f.args;

  if (!cmd || cmd === "help" || cmd === "-h" || cmd === "--help") return done(await info(d, root, sid));

  // Navigation commands also work from a terminal, e.g. `catwalk --conversation main :dead n4`.
  if (cmd.startsWith(":") || cmd.startsWith("@")) {
    let name = f.conversation;
    if (!name && sid) {
      const session = await readSession(d, root, sid);
      if (session.on) name = session.conversation || DEFAULT_CONVERSATION;
    }
    if (!name) return fail(`name the conversation: catwalk --conversation <name> ${f.args.join(" ")}`);
    if (!(await d.fs.exists(conv.paths(root, name).graph))) return fail(`there's no conversation "${name}".`);
    return done(await conv.runNavigation(d, root, name, f.args.join(" ")));
  }

  if (cmd === "set") {
    if (a === "inject-history" && b && !more.length) {
      if (b !== "on" && b !== "off") return fail(`inject-history has no value "${b}": use on or off`);
      await writeState(d, root, { injectHistory: b === "on" ? true : undefined });
      return done(`inject-history → ${b} (for every session in this project)`);
    }
    const s = await readState(d, root);
    const names = Object.keys(MODES);
    if (!a || !b || more.length) return fail(`usage: /catwalk set <mode> <value|off>${names.length ? `; modes: ${names.join(", ")}` : ""}`);
    const values = MODES[a];
    if (!values) return fail(names.length ? `there's no mode "${a}": use ${names.join(", ")}` : `there's no mode "${a}": catwalk has no modes yet`);
    if (b !== "off" && !(b in values)) return fail(`${a} has no value "${b}": use ${[...Object.keys(values), "off"].join(", ")}`);
    const modes = { ...s.modes };
    if (b === "off") delete modes[a];
    else modes[a] = b;
    await writeState(d, root, { modes: Object.keys(modes).length ? modes : undefined });
    return done(`${a} → ${b} (for every session in this project)`);
  }

  if (cmd !== "on" && cmd !== "off" && cmd !== "new" && cmd !== "switch") return fail(`unknown command "${argv.join(" ")}"\n\n${USAGE}`);
  if (!sid) return fail(`catwalk mode is per session, and this shell doesn't say which. Type /catwalk ${f.args.join(" ")} in the session, or pass --session <id>.`);

  await ensureDir(d, root);
  const session: Session = await readSession(d, root, sid);
  const bind = async (name: string, on: boolean) => {
    session.on = on;
    session.conversation = name;
    await writeSession(d, root, sid, session);
    const c = await conv.openConv(d, root, name);
    await conv.saveConv(d, root, c);
    return `conversation "${c.g.name}": ${relative(root, c.p.view)} (open it in the markdown preview)${on ? await sharing(d, root, sid, name) : ""}`;
  };

  switch (cmd) {
    case "on": {
      if (b) break;
      const name = a ?? f.conversation ?? session.conversation ?? DEFAULT_CONVERSATION;
      if (!NAME.test(name)) return fail(`"${name}" can't be a conversation name: use letters, digits, ".", "-" and "_"`);
      return done(`catwalk mode on in this session.\n${await bind(name, true)}`);
    }
    case "off":
      if (a) break;
      session.on = false;
      await writeSession(d, root, sid, session);
      return done("catwalk mode off in this session.");
    case "new":
    case "switch": {
      if (!a || b) return fail(`usage: /catwalk ${cmd} <conversation-name>`);
      if (!NAME.test(a)) return fail(`"${a}" can't be a conversation name: use letters, digits, ".", "-" and "_"`);
      const exists = await d.fs.exists(conv.paths(root, a).graph);
      if (cmd === "new" && exists) return fail(`there's already a conversation "${a}". Use /catwalk switch ${a}.`);
      if (cmd === "switch" && !exists) return fail(`there's no conversation "${a}". Start one with /catwalk new ${a}.`);
      const on = session.on === true;
      return done(`${cmd === "new" ? "started" : "switched to"} ${await bind(a, on)}${on ? "" : "\ncatwalk mode is off in this session: turn it on with /catwalk on."}`);
    }
  }
  return fail(`unknown command "${argv.join(" ")}"\n\n${USAGE}`);
}
