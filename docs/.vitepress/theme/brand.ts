/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// The "Night Strut" brand: one source for the docs theme, the home hero and
// the generated images (scripts/brand-images.ts). docs/design/theme.md
// explains the choices. style.css repeats these values as CSS custom
// properties, so change both together.

/** The "Miami Night" palette. There is no yellow, on purpose. */
export const palette = {
  /** The page background: the street at night. */
  night: "#0e0b1a",
  /** A slightly raised background: code blocks, the sidebar. */
  nightAlt: "#120e21",
  /** An unlit tile, and cards. */
  pavement: "#1b1628",
  /** The edge of an unlit tile, and dividers. */
  pavementEdge: "#2a2238",
  /** Borders that need to be seen. */
  border: "#4a3f5e",
  /** Links, the eyebrow line, the first lit tile. */
  pink: "#ff5c8a",
  /** Primary buttons, and anything marking the focus. */
  mint: "#2ee6c5",
  /** Secondary accent. */
  lavender: "#c7a6ff",
  /** Body text, and the brightest tile. */
  blush: "#ffe9f1",
  /** Secondary text. */
  mist: "#d2c7dc",
  /** Tertiary text: captions, placeholders. */
  dusk: "#a499b5",
} as const;

/** The colours a tile lights up in, one per step, in order. */
export const stepColours = [palette.pink, palette.mint, palette.lavender, palette.blush] as const;

/** The size of the floor of tiles in the hero. */
export const floor = { columns: 12, rows: 4 } as const;

export type Step = { row: number; column: number };

/**
 * The paw path across the floor, oldest step first. Rows count from the back
 * of the floor. The cat stands on the last step, so a lit tile is a place it
 * has been: like the branch to the focus in a conversation graph.
 */
export const steps: readonly Step[] = [
  { row: 1, column: 3 },
  { row: 2, column: 4 },
  { row: 1, column: 5 },
  { row: 2, column: 6 },
  { row: 1, column: 7 },
  { row: 2, column: 8 },
];

/** Seconds between one step lighting up and the next. */
export const stepInterval = 0.35;

/**
 * A walking cat, side on and facing right, in a 220 × 160 box. Its paws touch
 * y = 140. Fill the shapes and stroke the lines, both in the cat's colour.
 */
export const cat = {
  viewBox: "0 0 220 160",
  width: 220,
  height: 160,
  pawLine: 140,
  shapes: [
    // body
    "M50 70 C60 50 150 48 165 66 C172 78 168 95 155 98 L60 98 C45 96 42 80 50 70 Z",
    // head
    "M158 58 A20 20 0 1 0 198 58 A20 20 0 1 0 158 58 Z",
    // ears
    "M164 46 L168 20 L183 40 Z",
    "M182 40 L197 22 L197 50 Z",
  ],
  lines: [
    // whiskers
    { d: "M195 62 L214 66", width: 3 },
    // legs, mid-stride
    { d: "M58 92 L48 140", width: 11 },
    { d: "M74 94 L82 140", width: 11 },
    { d: "M146 94 L170 132", width: 11 },
    { d: "M158 92 L150 140", width: 11 },
    // tail
    { d: "M52 76 C30 70 18 40 32 18 C38 10 50 14 44 24", width: 10 },
  ],
  colour: "#07060b",
} as const;

export type Tile = { key: string; row: number; column: number; lit: boolean; colour: string; delay: number };

/** Every tile on the floor, back row first, with the lit ones marked. */
export function floorTiles(): Tile[] {
  const tiles: Tile[] = [];
  for (let row = 0; row < floor.rows; row++) {
    for (let column = 0; column < floor.columns; column++) {
      const index = steps.findIndex((s) => s.row === row && s.column === column);
      const lit = index !== -1;
      tiles.push({
        key: `${row}-${column}`,
        row,
        column,
        lit,
        colour: lit ? stepColours[index % stepColours.length]! : palette.pavement,
        delay: lit ? index * stepInterval : 0,
      });
    }
  }
  return tiles;
}
