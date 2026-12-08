/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLguyVCkUbTCPzphcYQ
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// The graph view's colours, from the docs' "Night Strut" theme ("Miami Night"
// palette, docs/.vitepress/theme/brand.ts). palette.test.ts checks the named
// colours still match brand.ts. The tints are Mint, Lavender and Flamingo laid
// over Pavement, as solid colours because the drawing is plain inline styles.

/** The Night Strut colours the graph uses, as brand.ts names them. */
export const nightStrut = {
  night: "#0e0b1a",
  nightAlt: "#120e21",
  pavement: "#1b1628",
  border: "#4a3f5e",
  pink: "#ff5c8a",
  mint: "#2ee6c5",
  lavender: "#c7a6ff",
  blush: "#ffe9f1",
  dusk: "#a499b5",
} as const;

/** Every colour in the graph view, by the role it plays. */
export const graphColours = {
  /** The panel the drawing sits on. */
  panel: nightStrut.night,
  /** A card or section, and text drawn on Mint or Lavender. */
  card: nightStrut.pavement,
  /** Text, and the border of a card off the branch. */
  ink: nightStrut.blush,
  /** Secondary text: prompts, counts, notes. */
  muted: nightStrut.dusk,
  /** Connector lines and quiet borders. */
  line: nightStrut.border,
  /** The focus and the branch to it. */
  focus: nightStrut.mint,
  /** A card on the branch to the focus: Mint at 16% over Pavement. */
  focusTint: "#1e3741",
  /** A stayed card: Mint at 32% over Pavement. */
  stayTint: "#21595a",
  /** Staged nodes and the stage. The theme has no yellow, so not amber. */
  stage: nightStrut.lavender,
  /** A staged card: Lavender at 16% over Pavement. */
  stageTint: "#372d4a",
  /** A dead end: sunk below the cards. */
  dead: nightStrut.nightAlt,
  /** What a delete removed. */
  deleted: nightStrut.pink,
  /** A deleted card: Flamingo at 16% over Pavement. */
  deletedTint: "#402138",
  /** The "Also here" strip. */
  strip: nightStrut.nightAlt,
} as const;
