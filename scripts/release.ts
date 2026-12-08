#!/usr/bin/env bun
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
import { $, file, write } from "bun";
import getReleasePlan from "@changesets/get-release-plan";
import { Command } from "commander";

const REPO_ROOT = Bun.fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const PACKAGE_JSON = "package.json";
const PLUGIN_JSON = ".claude-plugin/plugin.json";
const CHANGELOG = "CHANGELOG.md";
const STABLE_VERSION = /^(\d+)\.(\d+)\.(\d+)$/;

if (import.meta.main) {
  const program = new Command()
    .description(
      `Release helpers. catwalk isn't published to npm: a release is a git tag and a GitHub Release.

The version lives in ${PACKAGE_JSON}, and ${PLUGIN_JSON} must match it.`,
    )
    .showHelpAfterError();

  program
    .command("next")
    .description("print the version the pending changesets would release, or a patch bump if none are pending")
    .action(async () => {
      console.log(await nextVersion(REPO_ROOT));
    });

  program
    .command("sync-plugin-version")
    .description(`set the version in ${PLUGIN_JSON} to the one in ${PACKAGE_JSON}`)
    .action(async () => {
      const version = await packageVersion(REPO_ROOT);
      await syncPluginVersion(REPO_ROOT, version);
      console.log(`${PLUGIN_JSON} is at ${version}`);
    });

  program
    .command("check-versions")
    .description(`fail if ${PLUGIN_JSON} and ${PACKAGE_JSON} disagree on the version`)
    .action(async () => {
      const [pkg, plugin] = await Promise.all([packageVersion(REPO_ROOT), pluginVersion(REPO_ROOT)]);
      const problem = checkVersions(pkg, plugin);
      if (problem) {
        console.error(problem);
        process.exit(1);
      }
      console.log(`${PACKAGE_JSON} and ${PLUGIN_JSON} are both at ${pkg}`);
    });

  program
    .command("to-release")
    .description(
      `print the version to release: the one in ${PACKAGE_JSON}, if ${CHANGELOG} has a section for it and it has no v<version> tag. Otherwise print nothing`,
    )
    .action(async () => {
      const version = await packageVersion(REPO_ROOT);
      const changelog = await readChangelog(REPO_ROOT);
      const decision = decideRelease(version, await gitTags(REPO_ROOT), changelog);
      if ("skip" in decision) {
        console.error(decision.skip);
        return;
      }
      console.log(decision.version);
    });

  program
    .command("notes")
    .description(`print the ${CHANGELOG} section for a version`)
    .argument("<version>", "the version, without the leading v")
    .action(async (version: string) => {
      const notes = changelogSection((await readChangelog(REPO_ROOT)) ?? "", version);
      if (notes === undefined) {
        console.error(`${CHANGELOG} has no section for ${version}`);
        process.exit(1);
      }
      console.log(notes);
    });

  await program.parseAsync();
}

export async function nextVersion(repoRoot: string): Promise<string> {
  const plan = await getReleasePlan(repoRoot);
  const { name, version } = await file(`${repoRoot}/${PACKAGE_JSON}`).json();
  const release = plan.releases.find((r) => r.name === name);
  if (release && release.type !== "none") return release.newVersion;
  return bumpPatch(version);
}

export function bumpPatch(version: string): string {
  const match = STABLE_VERSION.exec(version);
  if (!match) throw new Error(`Expected a stable x.y.z version, got ${version}`);
  return `${match[1]}.${match[2]}.${Number(match[3]) + 1}`;
}

export function checkVersions(packageVersion: string, pluginVersion: string | undefined): string | undefined {
  if (pluginVersion === packageVersion) return undefined;
  return `${PLUGIN_JSON} is at ${pluginVersion ?? "(no version)"}, but ${PACKAGE_JSON} is at ${packageVersion}. Run: bun scripts/release.ts sync-plugin-version`;
}

export function decideRelease(
  version: string,
  tags: string[],
  changelog: string | undefined,
): { version: string } | { skip: string } {
  if (!STABLE_VERSION.test(version)) return { skip: `${version} is not a stable x.y.z version.` };
  if (tags.includes(`v${version}`)) return { skip: `v${version} is already tagged.` };
  if (changelog === undefined || changelogSection(changelog, version) === undefined) {
    return { skip: `${CHANGELOG} has no section for ${version}, so it wasn't made by a release PR.` };
  }
  return { version };
}

/** The body of the `## <version>` section that `changeset version` writes, without its heading. */
export function changelogSection(changelog: string, version: string): string | undefined {
  const lines = changelog.split("\n");
  const start = lines.findIndex((line) => line.trim() === `## ${version}`);
  if (start === -1) return undefined;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith("## "));
  return (end === -1 ? rest : rest.slice(0, end)).join("\n").trim();
}

async function syncPluginVersion(repoRoot: string, version: string) {
  const path = `${repoRoot}/${PLUGIN_JSON}`;
  const plugin = await file(path).json();
  await write(path, `${JSON.stringify({ ...plugin, version }, null, 2)}\n`);
}

async function packageVersion(repoRoot: string): Promise<string> {
  const { version } = await file(`${repoRoot}/${PACKAGE_JSON}`).json();
  return version;
}

async function pluginVersion(repoRoot: string): Promise<string | undefined> {
  const { version } = await file(`${repoRoot}/${PLUGIN_JSON}`).json();
  return version;
}

async function readChangelog(repoRoot: string): Promise<string | undefined> {
  const changelog = file(`${repoRoot}/${CHANGELOG}`);
  return (await changelog.exists()) ? changelog.text() : undefined;
}

async function gitTags(repoRoot: string): Promise<string[]> {
  return (await $`git tag --list ${"v*"}`.cwd(repoRoot).text()).split("\n").filter(Boolean);
}
