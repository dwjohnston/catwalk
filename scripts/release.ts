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
/** Moves to each release, so users can install the newest release with `marketplace add dwjohnston/catwalk#latest`. */
export const LATEST_TAG = "latest";

if (import.meta.main) {
  new Command()
    .description(
      `Tag and release the version in package.json, after the Changesets "Release Version" PR is merged.

catwalk is not published to npm. A release is a git tag vX.Y.Z and a GitHub Release
whose notes are that version's section of ${CHANGELOG}. It then moves the ${LATEST_TAG} tag
to the release's commit: the install instructions add the marketplace at #${LATEST_TAG}.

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
  /** The commit the version's tag points at on origin, if it's there. */
  tagCommit: string | undefined;
  /** The commit this run would tag: HEAD. */
  headCommit: string;
  releaseExists: boolean;
  /** The commit the latest tag points at on origin, if it's there. */
  latestCommit: string | undefined;
};

export type ReleasePlan =
  | { action: "skip"; reason: string }
  | {
      action: "release";
      tag: string;
      notes: string;
      createTag: boolean;
      createRelease: boolean;
      /** The commit to point the latest tag at, or undefined if it's there already. */
      moveLatestTo: string | undefined;
    };

export async function main(repoRoot: string, { dryRun }: { dryRun: boolean }): Promise<boolean> {
  const { packageVersion, pluginVersion } = await readVersions(repoRoot);
  const tag = `v${packageVersion}`;
  const changelogFile = Bun.file(`${repoRoot}/${CHANGELOG}`);
  const remoteTags = await remoteTagCommits(repoRoot, [tag, LATEST_TAG]);
  const plan = planRelease({
    packageVersion,
    pluginVersion,
    changelog: (await changelogFile.exists()) ? await changelogFile.text() : undefined,
    tagCommit: remoteTags.get(tag),
    headCommit: (await $`git rev-parse HEAD`.cwd(repoRoot).quiet().text()).trim(),
    releaseExists: dryRun ? false : (await $`gh release view ${tag}`.cwd(repoRoot).nothrow().quiet()).exitCode === 0,
    latestCommit: remoteTags.get(LATEST_TAG),
  });

  if (plan.action === "skip") {
    console.log(plan.reason);
    return false;
  }

  console.log(
    `Releasing ${plan.tag}. Create tag: ${plan.createTag}. Create GitHub Release: ${plan.createRelease}. Move ${LATEST_TAG}: ${plan.moveLatestTo !== undefined}.`,
  );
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
  if (plan.moveLatestTo !== undefined) {
    // Moving a tag needs --force. Claude Code and Copilot CLI both fetch the marketplace's
    // ref with a forced refspec, so installs at #latest follow it on update.
    await $`git push --force origin ${`${plan.moveLatestTo}:refs/tags/${LATEST_TAG}`}`.cwd(repoRoot);
  }
  return plan.createTag || plan.createRelease;
}

export function planRelease(state: ReleaseState): ReleasePlan {
  const { packageVersion, pluginVersion, changelog, tagCommit, headCommit, releaseExists, latestCommit } = state;
  const tag = `v${packageVersion}`;
  // Once the version is tagged, later pushes to main don't move latest past the release.
  const releaseCommit = tagCommit ?? headCommit;
  const moveLatestTo = latestCommit === releaseCommit ? undefined : releaseCommit;

  if (tagCommit !== undefined && releaseExists && moveLatestTo === undefined) {
    return { action: "skip", reason: `${tag} is already tagged and released, and ${LATEST_TAG} points at it.` };
  }

  const notes = changelog === undefined ? undefined : changelogSection(changelog, packageVersion);
  if (notes === undefined) {
    return { action: "skip", reason: `${CHANGELOG} has no section for ${packageVersion}, so there is nothing to release.` };
  }
  if (pluginVersion !== packageVersion) {
    throw new Error(`.claude-plugin/plugin.json is at ${pluginVersion}, but package.json is at ${packageVersion}.`);
  }
  return { action: "release", tag, notes, createTag: tagCommit === undefined, createRelease: !releaseExists, moveLatestTo };
}

/** The commit each of these tags points at on origin. Tags that aren't there are left out. */
async function remoteTagCommits(repoRoot: string, tags: string[]): Promise<Map<string, string>> {
  const refs = tags.flatMap((tag) => [`refs/tags/${tag}`, `refs/tags/${tag}^{}`]);
  const out = await $`git ls-remote --tags origin ${refs}`.cwd(repoRoot).quiet().text();
  const commits = new Map<string, string>();
  for (const line of out.split("\n").filter(Boolean)) {
    const [sha, ref] = line.split("\t") as [string, string];
    const peeled = ref.endsWith("^{}");
    const tag = ref.replace(/^refs\/tags\//, "").replace(/\^\{\}$/, "");
    // An annotated tag's peeled line names its commit, so it wins over the tag object.
    if (peeled || !commits.has(tag)) commits.set(tag, sha);
  }
  return commits;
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
