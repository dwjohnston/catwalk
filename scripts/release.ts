#!/usr/bin/env bun
/**
 * 🤖
 * This file was created with AI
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
import { $ } from "bun";
import { Command } from "commander";
import { readVersions } from "./plugin-version.ts";

const REPO_ROOT = Bun.fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const CHANGELOG = "CHANGELOG.md";

if (import.meta.main) {
  new Command()
    .description(
      `Tag and release the version in package.json, after the Changesets "Release Version" PR is merged.

catwalk is not published to npm. A release is a git tag vX.Y.Z and a GitHub Release
whose notes are that version's section of ${CHANGELOG}.

A version is released when ${CHANGELOG} has a section for it, which only the release PR adds.
Each step checks whether it's already done, so a re-run picks up where a failed run stopped.
Needs gh, authenticated (GH_TOKEN in CI), unless --dry-run is passed.`,
    )
    .option("--github-output <path>", "append published=true|false here (pass $GITHUB_OUTPUT in CI)")
    .option("--dry-run", "print the plan, and tag or release nothing")
    .action(async (opts: { githubOutput?: string; dryRun?: boolean }) => {
      const published = await main(REPO_ROOT, { dryRun: opts.dryRun ?? false });
      if (opts.githubOutput) {
        const output = Bun.file(opts.githubOutput);
        const existing = (await output.exists()) ? await output.text() : "";
        await Bun.write(output, `${existing}published=${published}\n`);
      }
    })
    .parse();
}

export type ReleaseState = {
  packageVersion: string;
  pluginVersion: string;
  changelog: string | undefined;
  tagExists: boolean;
  releaseExists: boolean;
};

export type ReleasePlan =
  | { action: "skip"; reason: string }
  | { action: "release"; tag: string; notes: string; createTag: boolean; createRelease: boolean };

export async function main(repoRoot: string, { dryRun }: { dryRun: boolean }): Promise<boolean> {
  const { packageVersion, pluginVersion } = await readVersions(repoRoot);
  const tag = `v${packageVersion}`;
  const changelogFile = Bun.file(`${repoRoot}/${CHANGELOG}`);
  const plan = planRelease({
    packageVersion,
    pluginVersion,
    changelog: (await changelogFile.exists()) ? await changelogFile.text() : undefined,
    tagExists: (await $`git ls-remote --exit-code --tags origin ${`refs/tags/${tag}`}`.cwd(repoRoot).nothrow().quiet()).exitCode === 0,
    releaseExists: dryRun ? false : (await $`gh release view ${tag}`.cwd(repoRoot).nothrow().quiet()).exitCode === 0,
  });

  if (plan.action === "skip") {
    console.log(plan.reason);
    return false;
  }

  console.log(`Releasing ${plan.tag}. Create tag: ${plan.createTag}. Create GitHub Release: ${plan.createRelease}.`);
  console.log(`Release notes:\n\n${plan.notes}\n`);
  if (dryRun) {
    console.log("Dry run: nothing tagged or released.");
    return false;
  }

  if (plan.createTag) {
    await $`git tag ${plan.tag} HEAD`.cwd(repoRoot);
    await $`git push origin ${`refs/tags/${plan.tag}`}`.cwd(repoRoot);
  }
  if (plan.createRelease) {
    await $`gh release create ${plan.tag} --verify-tag --title ${plan.tag} --notes ${plan.notes}`.cwd(repoRoot);
  }
  return plan.createTag || plan.createRelease;
}

export function planRelease(state: ReleaseState): ReleasePlan {
  const { packageVersion, pluginVersion, changelog, tagExists, releaseExists } = state;
  const tag = `v${packageVersion}`;

  if (tagExists && releaseExists) return { action: "skip", reason: `${tag} is already tagged and released.` };

  const notes = changelog === undefined ? undefined : changelogSection(changelog, packageVersion);
  if (notes === undefined) {
    return { action: "skip", reason: `${CHANGELOG} has no section for ${packageVersion}, so there is nothing to release.` };
  }
  if (pluginVersion !== packageVersion) {
    throw new Error(`.claude-plugin/plugin.json is at ${pluginVersion}, but package.json is at ${packageVersion}.`);
  }
  return { action: "release", tag, notes, createTag: !tagExists, createRelease: !releaseExists };
}

/** The body of the `## <version>` section Changesets writes, without its heading. */
export function changelogSection(changelog: string, version: string): string | undefined {
  const lines = changelog.split("\n");
  const start = lines.findIndex((line) => line.trim() === `## ${version}`);
  if (start === -1) return undefined;
  const end = lines.findIndex((line, i) => i > start && line.startsWith("## "));
  return lines
    .slice(start + 1, end === -1 ? undefined : end)
    .join("\n")
    .trim();
}
