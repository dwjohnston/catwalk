#!/usr/bin/env bun
/**
 * 🤖
 * This file was created with AI, from the github-actions-docs-and-changesets
 * skill's release-versions.ts, with the release candidate and preview commands removed.
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLgvxGpfYuAcAAiVeUZ
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */
import getReleasePlan from "@changesets/get-release-plan";

const REPO_ROOT = Bun.fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");

function help() {
  console.log(`
Print the version the pending changesets would release. The release PR is titled with it.
With no pending changesets, print a patch bump of the current version.

Usage:
  bun scripts/next-version.ts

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
  console.log(await main(REPO_ROOT));
}

export async function main(repoRoot: string): Promise<string> {
  const plan = await getReleasePlan(repoRoot);
  const { name, version } = await Bun.file(`${repoRoot}/package.json`).json();
  const release = plan.releases.find((r) => r.name === name);
  if (release && release.type !== "none") return release.newVersion;
  return bumpPatch(version);
}

export function bumpPatch(version: string): string {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) throw new Error(`Expected a stable x.y.z version, got ${version}`);
  return `${match[1]}.${match[2]}.${Number(match[3]) + 1}`;
}
