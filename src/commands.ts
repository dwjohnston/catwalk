/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLiAGW1Z8isZKcczUmM
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// `catwalk`: show and change the agent modes of the current project.
import { loadCatalog, type Catalog } from "./catalog.ts";
import * as reed from "./reed/conversation.ts";
import { loadGraph, paths, saveGraph } from "./reed/graph.ts";
import type { IO, Services } from "./services.ts";
import { DIR_NAME, ensureModesDir, findRoot, modesDir, readState, writeState } from "./state.ts";

export const USAGE = `catwalk: agent modes for this project (state in ${DIR_NAME}/, which git ignores)

  catwalk                     show the current modes
  catwalk list                every axis and value
  catwalk <axis> <value>      e.g. catwalk commit never · catwalk reed conversation
  catwalk <value>             the same, when only one axis has that value
  catwalk <axis> off          turn one axis off
  catwalk off                 turn every mode off

  reed conversation:
  catwalk reed view           path of the conversation view (open it in a markdown preview)
  catwalk reed <command…>     run a navigation command without a model turn, e.g.
                              catwalk reed :dead n4 · catwalk reed @n3 · catwalk reed :stage n2 n5
                              catwalk reed :new topic-b · catwalk reed :conv main · catwalk reed :map

Changes reach running sessions on their next prompt.`;

/** One emoji per axis, as a label at the start of its status line. */
const AXIS_EMOJI: Record<string, string> = { commit: "💾", reed: "🌿" };

async function status(svc: Services, root: string, catalog: Catalog): Promise<string> {
  const s = await readState(svc.fs, root);
  const lines = [`🧭 catwalk · ${root}`];
  for (const axis of Object.values(catalog)) {
    const v = s.modes[axis.name];
    const icon = v ? (AXIS_EMOJI[axis.name] ?? "🔧") : "·";
    lines.push(`  ${icon} ${axis.name.padEnd(8)} ${v ? `${v} — ${axis.values[v]?.summary ?? "(unknown value)"}` : "off"}`);
  }
  if (s.modes.reed === "conversation") {
    lines.push(`  🗂 conversation "${await reed.conversationName(svc, root)}"`, ...(await reed.humanStatus(svc, root)));
  }
  return lines.join("\n");
}

/** `catwalk <value>` is `catwalk <axis> <value>` when exactly one axis has that value. */
function expandShorthand(argv: string[], catalog: Catalog): string[] {
  const [a, ...rest] = argv;
  if (!a || catalog[a]) return argv;
  const axes = Object.values(catalog).filter((x) => x.values[a]);
  return axes.length === 1 ? [axes[0]!.name, a, ...rest] : argv;
}

/** Run one catwalk command from `start`. Returns the exit code. */
export async function runCatwalk(svc: Services, argv: string[], io: IO, start: string): Promise<number> {
  const root = await findRoot(svc.fs, start);
  const catalog = await loadCatalog(svc.fs, svc.catalogDir);
  const [a, b, ...rest] = expandShorthand(argv, catalog);

  if (!a || a === "status") {
    io.out((await svc.fs.exists(modesDir(root))) ? await status(svc, root, catalog) : `project: ${root}\n  no modes set`);
    return 0;
  }
  if (a === "-h" || a === "--help" || a === "help") {
    io.out(USAGE);
    return 0;
  }
  if (a === "list") {
    for (const axis of Object.values(catalog)) {
      io.out(`${axis.name}: ${axis.description}`);
      for (const v of Object.values(axis.values)) io.out(`  ${v.value.padEnd(14)} ${v.summary}`);
      io.out(`  ${"off".padEnd(14)} default`);
    }
    return 0;
  }
  if (a === "off") {
    const s = await readState(svc.fs, root);
    s.modes = {};
    await writeState(svc.fs, root, s);
    io.out("all modes off");
    return 0;
  }

  const axis = catalog[a];
  if (!axis) {
    io.err(`catwalk: unknown axis "${a}". Axes: ${Object.keys(catalog).join(", ")}\n\n${USAGE}`);
    return 2;
  }

  if (a === "reed" && b && !axis.values[b] && b !== "off") {
    await ensureModesDir(svc.fs, root);
    if (b === "view") {
      const g = await loadGraph(svc, root, await reed.conversationName(svc, root));
      io.out(await reed.render(svc, root, g));
      return 0;
    }
    const r = await reed.onPrompt(svc, root, [b, ...rest].join(" "));
    if (r.context) {
      io.err("catwalk reed: that is a prompt, not a navigation command. Send it in the agent chat.");
      return 2;
    }
    io.out(r.block ?? "");
    return 0;
  }

  if (!b) {
    io.out(`${a}: ${(await readState(svc.fs, root)).modes[a] ?? "off"}`);
    return 0;
  }
  const s = await readState(svc.fs, root);
  if (b === "off") delete s.modes[a];
  else if (axis.values[b]) s.modes[a] = b;
  else {
    io.err(`catwalk: ${a} has no value "${b}". Values: ${Object.keys(axis.values).join(", ")}, off`);
    return 2;
  }
  await writeState(svc.fs, root, s);
  io.out(`${a} → ${b}`);
  if (a === "reed" && b === "conversation") {
    const g = await loadGraph(svc, root, await reed.conversationName(svc, root));
    await saveGraph(svc, root, g);
    io.out(`conversation "${g.name}": ${await reed.render(svc, root, g)}`);
    io.out(`the agent writes each reply to: ${paths(root, g.name).draft}`);
  }
  return 0;
}
