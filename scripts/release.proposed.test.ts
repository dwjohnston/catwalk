/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLgv1Uchx3hTDAeU8BU
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */
import { describe, expect, test } from "bun:test";
import { planRelease, type ReleaseState } from "./release.ts";

const CHANGELOG = "# catwalk\n\n## 0.2.0\n\n### Minor Changes\n\n- Something new\n\n## 0.1.0\n\n- First\n";
const HEAD = "a".repeat(40);
const OLD = "b".repeat(40);

function state(overrides: Partial<ReleaseState>): ReleaseState {
  return {
    packageVersion: "0.2.0",
    pluginVersion: "0.2.0",
    changelog: CHANGELOG,
    tagCommit: undefined,
    headCommit: HEAD,
    releaseExists: false,
    latestCommit: OLD,
    ...overrides,
  };
}

describe("planRelease and the latest tag", () => {
  test("a new release tags HEAD and moves latest to it", () => {
    expect(planRelease(state({}))).toEqual({
      action: "release",
      tag: "v0.2.0",
      notes: "### Minor Changes\n\n- Something new",
      createTag: true,
      createRelease: true,
      moveLatestTo: HEAD,
    });
  });

  test("the first release creates latest", () => {
    expect(planRelease(state({ latestCommit: undefined }))).toMatchObject({ moveLatestTo: HEAD });
  });

  test("a re-run after the tag and release were made still moves latest", () => {
    expect(planRelease(state({ tagCommit: HEAD, releaseExists: true }))).toMatchObject({
      action: "release",
      createTag: false,
      createRelease: false,
      moveLatestTo: HEAD,
    });
  });

  test("latest goes to the tagged commit, not to a later HEAD", () => {
    expect(planRelease(state({ tagCommit: OLD, headCommit: HEAD, releaseExists: true, latestCommit: undefined }))).toMatchObject({
      moveLatestTo: OLD,
    });
  });

  test("nothing to do once the release is tagged, released and latest points at it", () => {
    expect(planRelease(state({ tagCommit: OLD, headCommit: HEAD, releaseExists: true, latestCommit: OLD }))).toEqual({
      action: "skip",
      reason: "v0.2.0 is already tagged and released, and latest points at it.",
    });
  });

  test("an ordinary merge, with no changelog section for the version, moves nothing", () => {
    expect(planRelease(state({ changelog: "# catwalk\n\n## 0.1.0\n\n- First\n" }))).toMatchObject({ action: "skip" });
  });
});
