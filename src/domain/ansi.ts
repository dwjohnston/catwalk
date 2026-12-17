/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 *
 *
 * Humans: add your notes here
 *
 *
 */

const MAGENTA = "\x1b[35m";
/** A grey a shade lighter than the host's dim text (256-colour 250). */
const GREY = "\x1b[38;5;250m";
const RED = "\x1b[31m";
const RESET = "\x1b[0m";

/**
 * Colour a message for a terminal: each line light grey, with a leading
 * `catwalk:` in magenta. Each line is reset at its end, so no colour leaks.
 * An error shows the message after `catwalk:` in red; later lines stay grey.
 */
export function colourMessage(text: string, opts: { error?: boolean } = {}): string {
  return text
    .split("\n")
    .map((line, i) => {
      if (!line) return line;
      const m = /^catwalk:/.exec(line);
      const head = m ? `${MAGENTA}catwalk:${RESET}` : "";
      const rest = m ? line.slice(m[0].length) : line;
      const colour = opts.error && i === 0 ? RED : GREY;
      return `${head}${rest ? `${colour}${rest}${RESET}` : ""}`;
    })
    .join("\n");
}

const BOLD = "\x1b[1m";
const DIM_MAGENTA = "\x1b[2;35m";

/**
 * Show the user context catwalk injected for the model: a bold magenta header
 * naming the hook event, then each line of the context in light grey behind a
 * dim magenta bar, so it reads as quoted material rather than a reply.
 */
export function injectedMessage(event: string, context: string): string {
  const header = `${BOLD}${MAGENTA}catwalk ▸ added to Claude's context${RESET}${GREY} (${event})${RESET}`;
  const body = context
    .split("\n")
    .map((line) => `${DIM_MAGENTA}│${RESET}${line ? ` ${GREY}${line}${RESET}` : ""}`)
    .join("\n");
  return `${header}\n${body}`;
}
