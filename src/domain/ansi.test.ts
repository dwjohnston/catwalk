import { expect, test } from "bun:test";
import { colourMessage, injectedMessage } from "./ansi.ts";

test("catwalk: is magenta and the rest of each line light grey", () => {
  expect(colourMessage("catwalk: no longer staying on n22.\nView: x.md")).toBe(
    "\x1b[35mcatwalk:\x1b[0m\x1b[38;5;250m no longer staying on n22.\x1b[0m\n\x1b[38;5;250mView: x.md\x1b[0m",
  );
});

test("blank lines stay blank", () => {
  expect(colourMessage("a\n\nb")).toBe("\x1b[38;5;250ma\x1b[0m\n\n\x1b[38;5;250mb\x1b[0m");
});

test("injected context gets a header naming the event and a quote bar on each line", () => {
  expect(injectedMessage("PostToolUse", "a\n\nb")).toBe(
    "\x1b[1m\x1b[35mcatwalk ▸ added to Claude's context\x1b[0m\x1b[38;5;250m (PostToolUse)\x1b[0m\n" +
      "\x1b[2;35m│\x1b[0m \x1b[38;5;250ma\x1b[0m\n\x1b[2;35m│\x1b[0m\n\x1b[2;35m│\x1b[0m \x1b[38;5;250mb\x1b[0m",
  );
});

test("an error's message is red after the magenta catwalk:, later lines grey", () => {
  expect(colourMessage('catwalk: unknown command "def"\n\nusage', { error: true })).toBe(
    '\x1b[35mcatwalk:\x1b[0m\x1b[31m unknown command "def"\x1b[0m\n\n\x1b[38;5;250musage\x1b[0m',
  );
});
