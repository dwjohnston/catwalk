#!/usr/bin/env bun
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
import {
  cat,
  floor,
  floorTiles,
  palette,
  stepColours,
  stepInterval,
  type Tile,
} from "../docs/.vitepress/theme/brand.ts";

const PUBLIC_DIR = new URL("../docs/public/", import.meta.url);
const FONT_FILE = new URL(
  "../node_modules/@fontsource/righteous/files/righteous-latin-400-normal.woff2",
  import.meta.url,
);

// The hero image is a 2:1 social card.
const HERO = { width: 1280, height: 640 } as const;
// The floor, in world units, and the camera that projects it onto the image.
const WORLD = { tileWidth: 150, tileDepth: 120, gap: 14 } as const;
const CAMERA = { focal: 600, horizonY: 220, nearY: 680, centreX: HERO.width / 2 } as const;

function help() {
  console.log(`
Generate the Night Strut brand images from docs/.vitepress/theme/brand.ts:

  docs/public/logo.svg         the paw-lit grid: the favicon and nav logo
  docs/public/night-strut.svg  the hero image, a ${HERO.width} × ${HERO.height} card for the README

Both are written over the existing files. Run it after changing brand.ts.
The hero embeds the Righteous font from node_modules, so run bun install first.

Usage:
  bun scripts/brand-images.ts

Options:
  -h, --help     Show this message
`);
}

if (import.meta.main) {
  const args = Bun.argv.slice(2);

  if (args.includes("-h") || args.includes("--help")) {
    help();
    process.exit(0);
  }

  if (args.length > 0) {
    console.error(`Unexpected arguments: ${args.join(" ")}`);
    help();
    process.exit(1);
  }

  await main();
}

async function main() {
  const font = Buffer.from(await Bun.file(FONT_FILE).arrayBuffer()).toString("base64");
  await Bun.write(new URL("logo.svg", PUBLIC_DIR), logoSvg());
  await Bun.write(new URL("night-strut.svg", PUBLIC_DIR), heroSvg(font));
  console.log("Wrote docs/public/logo.svg and docs/public/night-strut.svg");
}

/**
 * The paw-lit grid: a 4 × 4 floor seen from above, with four tiles lit on a
 * diagonal, bottom left to top right, like a strut across it.
 */
export function logoSvg(): string {
  const size = 64;
  const tile = 10;
  const gap = 3;
  const offset = (size - (4 * tile + 3 * gap)) / 2;
  const lit = new Map<number, string>([
    [12, stepColours[0]],
    [9, stepColours[1]],
    [6, stepColours[2]],
    [3, stepColours[3]],
  ]);

  const tiles = Array.from({ length: 16 }, (_, i) => {
    const x = offset + (i % 4) * (tile + gap);
    const y = offset + Math.floor(i / 4) * (tile + gap);
    const colour = lit.get(i);
    return colour
      ? `<rect x="${x}" y="${y}" width="${tile}" height="${tile}" rx="2" fill="${colour}" filter="url(#glow)"/>`
      : `<rect x="${x}" y="${y}" width="${tile}" height="${tile}" rx="2" fill="${palette.pavementEdge}"/>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="catwalk">
<defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
<rect width="${size}" height="${size}" rx="14" fill="${palette.night}"/>
${tiles.join("\n")}
</svg>
`;
}

/** The home page hero, flattened into one static image. */
export function heroSvg(fontBase64: string): string {
  const tiles = floorTiles().map(tilePolygon).join("\n");
  const catPlacement = placeCat();

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${HERO.width} ${HERO.height}" width="${HERO.width}" height="${HERO.height}" role="img" aria-label="catwalk: a cat struts across a floor of tiles, lighting each one it steps on">
<defs>
<style>
@font-face { font-family: "Righteous"; src: url(data:font/woff2;base64,${fontBase64}) format("woff2"); }
.lit { animation: step ${(stepInterval * 9).toFixed(1)}s ease-in-out infinite; }
@keyframes step { 0%, 100% { opacity: 0.55; } 20%, 60% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .lit { animation: none; } }
</style>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="haze" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="80"/></filter>
<filter id="rim" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="0" stdDeviation="7" flood-color="${palette.pink}" flood-opacity="0.6"/></filter>
</defs>
<rect width="${HERO.width}" height="${HERO.height}" fill="${palette.night}"/>
<ellipse cx="900" cy="420" rx="320" ry="200" fill="${palette.pink}" opacity="0.14" filter="url(#haze)"/>
${tiles}
<g transform="translate(${catPlacement.x.toFixed(1)} ${catPlacement.y.toFixed(1)}) scale(${catPlacement.scale.toFixed(3)})" filter="url(#rim)">
<g fill="${cat.colour}" stroke="${cat.colour}" stroke-linecap="round">
${cat.shapes.map((d) => `<path d="${d}"/>`).join("\n")}
${cat.lines.map((l) => `<path d="${l.d}" stroke-width="${l.width}" fill="none"/>`).join("\n")}
</g>
</g>
<text x="72" y="118" font-family="Inter, ui-sans-serif, system-ui, sans-serif" font-size="15" font-weight="600" letter-spacing="2.4" fill="${palette.pink}">A CONVERSATION GRAPH FOR CLAUDE CODE AND COPILOT CLI</text>
<text x="66" y="236" font-family="Righteous, sans-serif" font-size="124" fill="${palette.blush}">catwalk</text>
<text x="72" y="292" font-family="Inter, ui-sans-serif, system-ui, sans-serif" font-size="24" fill="${palette.mist}">Every step lights the way.</text>
</svg>
`;
}

/** Projects a point on the floor, in world units, onto the image. */
function project(x: number, z: number): { x: number; y: number; scale: number } {
  const scale = CAMERA.focal / (CAMERA.focal + z);
  return {
    x: CAMERA.centreX + (x - CAMERA.centreX) * scale,
    y: CAMERA.horizonY + (CAMERA.nearY - CAMERA.horizonY) * scale,
    scale,
  };
}

/** The world box of a tile: x left to right, z from the front of the floor back. */
function tileBox(row: number, column: number) {
  const pitchX = WORLD.tileWidth + WORLD.gap;
  const pitchZ = WORLD.tileDepth + WORLD.gap;
  const left = CAMERA.centreX - (floor.columns * pitchX) / 2 + column * pitchX;
  const front = (floor.rows - 1 - row) * pitchZ;
  return { left, right: left + WORLD.tileWidth, front, back: front + WORLD.tileDepth };
}

function tilePolygon(tile: Tile): string {
  const box = tileBox(tile.row, tile.column);
  const corners = [
    project(box.left, box.back),
    project(box.right, box.back),
    project(box.right, box.front),
    project(box.left, box.front),
  ];
  const points = corners.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  return tile.lit
    ? `<polygon class="lit" style="animation-delay:${tile.delay.toFixed(2)}s" points="${points}" fill="${tile.colour}" filter="url(#glow)"/>`
    : `<polygon points="${points}" fill="${palette.pavement}" stroke="${palette.pavementEdge}" stroke-width="1"/>`;
}

/** Stands the cat just past the last step, its paws on the floor between the two lit rows. */
function placeCat(): { x: number; y: number; scale: number } {
  const lastColumn = Math.max(...floorTiles().filter((t) => t.lit).map((t) => t.column));
  const box = tileBox(1, lastColumn + 1);
  const foot = project((box.left + box.right) / 2, box.front - WORLD.gap / 2);
  // Sized to the floor at that depth, a little larger than a tile.
  const scale = 1.8 * foot.scale;
  return {
    x: foot.x - (cat.width * scale) / 2,
    y: foot.y - cat.pawLine * scale,
    scale,
  };
}
