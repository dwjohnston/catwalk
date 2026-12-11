import { expect, test } from "bun:test";
import { colourMessage } from "./ansi.ts";

test("catwalk: is magenta and the rest of each line light grey", () => {
  expect(colourMessage("catwalk: no longer staying on n22.\nView: x.md")).toBe(
    "\x1b[35mcatwalk:\x1b[0m\x1b[38;5;250m no longer staying on n22.\x1b[0m\n\x1b[38;5;250mView: x.md\x1b[0m",
  );
});

test("blank lines stay blank", () => {
  expect(colourMessage("a\n\nb")).toBe("\x1b[38;5;250ma\x1b[0m\n\n\x1b[38;5;250mb\x1b[0m");
});
