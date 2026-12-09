/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLguyVCkUbTCPzphcYQ, session_01LCLeLmRGU35j1sVpkvT78X
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// The graph view's colours: the "Electric Blue" palette from the Night Strut
// board, dark mode, as the approved node mockup ("Node from markdown") draws
// it. The docs theme keeps "Miami Night" (docs/.vitepress/theme/brand.ts).

/** The Electric Blue colours, by the names the node mockup gives them. */
export const electricBlue = {
  bg: "#070b18",
  card: "#111829",
  ink: "#eaf2ff",
  mut: "#b8c4dc",
  line: "#33405e",
  acc: "#4a85ff",
  pink: "#ff6fb5",
  chip: "#1c2540",
  code: "#0a1020",
  codeink: "#d6e4ff",
  onacc: "#070b18",
  tint: "#13203a",
  stay: "#4ade80",
  staybg: "#0f2a1c",
  stgbg: "#2a1430",
  /** The focus glow. */
  gc: "rgba(74,133,255,.35)",
  /** The stayed glow. */
  sc: "rgba(74,222,128,.3)",
  /** acc, a little dimmer: not in the mockup. */
  accdim: "#264a91",
  /** An orange glow, not in the mockup: the node id tile on the branch. */
  oc: "rgba(255,153,51,.6)",
} as const;

/**
 * EXPERIMENT, not approved: a light version of Electric Blue, so the
 * maintainer can see the graph in light mode. Same names as electricBlue.
 */
export const electricBlueLight = {
  bg: "#f4f7fd",
  card: "#ffffff",
  ink: "#0d1630",
  mut: "#4f5d7a",
  line: "#c5cfe3",
  acc: "#1f5ad8",
  pink: "#be185d",
  chip: "#e6ecf8",
  code: "#eef2fa",
  codeink: "#1b2a4d",
  onacc: "#ffffff",
  tint: "#e8f0ff",
  stay: "#15803d",
  staybg: "#e6f7ec",
  stgbg: "#fbe8f3",
  gc: "rgba(31,90,216,.25)",
  sc: "rgba(21,128,61,.22)",
  accdim: "#8fb0f5",
  oc: "rgba(230,120,0,.45)",
} as const satisfies Record<keyof typeof electricBlue, string>;

const E = electricBlueLight;

/** Every colour in the graph view, by the role it plays. */
export const graphColours = {
  /** The panel the drawing sits on. */
  panel: E.bg,
  /** A card, and text drawn on a pill. */
  card: E.card,
  /** Text. */
  ink: E.ink,
  /** Secondary text: prompts, counts, notes, section numbers. */
  muted: E.mut,
  /** Connector lines and quiet borders. */
  line: E.line,
  /** The focus and the branch to it. */
  focus: E.acc,
  /** The border of a card on the branch to the focus, and the line along that branch. */
  branchBorder: E.accdim,
  /** A card on the branch to the focus. */
  focusTint: E.tint,
  /** A stayed card's border and pill. */
  stay: E.stay,
  /** A stayed card. */
  stayTint: E.staybg,
  /** Staged nodes and the stage. */
  stage: E.pink,
  /** A staged card. */
  stageTint: E.stgbg,
  /** A dead end: sunk below the cards. */
  dead: E.code,
  /** The "Also here" strip, and the node id tile off the branch. */
  strip: E.chip,
  /** Code blocks inside a card. */
  code: E.code,
  codeInk: E.codeink,
  /** Text on a lit tile or pill. */
  onAccent: E.onacc,
  focusGlow: E.gc,
  stayGlow: E.sc,
  /** The glow round a node id tile on the branch to the focus. */
  branchGlow: E.oc,
} as const;
