/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Model: Claude Opus 5.5
 * Session Id: session_01LCLeLiA8ZP25sKrTAnXJFN
 * Supervising engineer: dwjohnston
 *
 *
 * Humans: add your notes here
 *
 *
 */
import { describe, expect, test } from "bun:test";
import { bumpPatch, changelogSection, checkVersions, decideRelease } from "../scripts/release.ts";

const CHANGELOG = `# catwalk

## 0.2.0

### Minor Changes

- abc123: Something breaking.

## 0.1.0

### Patch Changes

- def456: First release.
`;

describe("changelogSection", () => {
  test("returns the body of the version's section", () => {
    expect(changelogSection(CHANGELOG, "0.2.0")).toBe("### Minor Changes\n\n- abc123: Something breaking.");
    expect(changelogSection(CHANGELOG, "0.1.0")).toBe("### Patch Changes\n\n- def456: First release.");
  });

  test("is undefined for a version with no section", () => {
    expect(changelogSection(CHANGELOG, "0.3.0")).toBeUndefined();
  });
});

describe("decideRelease", () => {
  test("releases an untagged version with a changelog section", () => {
    expect(decideRelease("0.2.0", ["v0.1.0"], CHANGELOG)).toEqual({ version: "0.2.0" });
  });

  test("skips a version that is already tagged", () => {
    expect(decideRelease("0.2.0", ["v0.2.0"], CHANGELOG)).toHaveProperty("skip");
  });

  test("skips a version no release PR made", () => {
    expect(decideRelease("0.0.0", [], undefined)).toHaveProperty("skip");
    expect(decideRelease("0.3.0", [], CHANGELOG)).toHaveProperty("skip");
  });
});

describe("checkVersions", () => {
  test("passes when the versions match", () => {
    expect(checkVersions("1.2.3", "1.2.3")).toBeUndefined();
  });

  test("fails when they differ or plugin.json has none", () => {
    expect(checkVersions("1.2.3", "1.2.2")).toContain("1.2.2");
    expect(checkVersions("1.2.3", undefined)).toContain("no version");
  });
});

test("bumpPatch", () => {
  expect(bumpPatch("0.1.9")).toBe("0.1.10");
  expect(() => bumpPatch("1.0.0-rc.1")).toThrow();
});
