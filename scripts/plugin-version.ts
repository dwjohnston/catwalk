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
import { Command } from "commander";

const REPO_ROOT = Bun.fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const PACKAGE_JSON = "package.json";
const PLUGIN_JSON = ".claude-plugin/plugin.json";

if (import.meta.main) {
  const program = new Command()
    .description(
      `Keep the plugin version in ${PLUGIN_JSON} the same as the version in ${PACKAGE_JSON}.

${PACKAGE_JSON} is the source of truth: Changesets bumps it, and the release PR copies it into ${PLUGIN_JSON}.`,
    )
    .showHelpAfterError();

  program
    .command("check")
    .description(`exit 1 if ${PLUGIN_JSON} and ${PACKAGE_JSON} disagree on the version`)
    .action(async () => {
      const { packageVersion, pluginVersion } = await readVersions(REPO_ROOT);
      if (packageVersion !== pluginVersion) {
        console.error(
          `${PLUGIN_JSON} has version ${pluginVersion}, but ${PACKAGE_JSON} has ${packageVersion}. Run: bun scripts/plugin-version.ts sync`,
        );
        process.exit(1);
      }
      console.log(`${PLUGIN_JSON} and ${PACKAGE_JSON} are both at ${packageVersion}.`);
    });

  program
    .command("sync")
    .description(`set the version in ${PLUGIN_JSON} to the version in ${PACKAGE_JSON}`)
    .action(async () => {
      console.log(await sync(REPO_ROOT));
    });

  await program.parseAsync();
}

export async function readVersions(repoRoot: string) {
  const pkg = await Bun.file(`${repoRoot}/${PACKAGE_JSON}`).json();
  const plugin = await Bun.file(`${repoRoot}/${PLUGIN_JSON}`).json();
  return { packageVersion: requireVersion(pkg, PACKAGE_JSON), pluginVersion: requireVersion(plugin, PLUGIN_JSON) };
}

export async function sync(repoRoot: string): Promise<string> {
  const { packageVersion, pluginVersion } = await readVersions(repoRoot);
  if (packageVersion === pluginVersion) return `${PLUGIN_JSON} is already at ${packageVersion}.`;

  const plugin = await Bun.file(`${repoRoot}/${PLUGIN_JSON}`).json();
  await Bun.write(`${repoRoot}/${PLUGIN_JSON}`, `${JSON.stringify({ ...plugin, version: packageVersion }, null, 2)}\n`);
  return `${PLUGIN_JSON}: ${pluginVersion} -> ${packageVersion}`;
}

function requireVersion(json: { version?: unknown }, path: string): string {
  if (typeof json.version !== "string" || json.version === "") {
    throw new Error(`${path} has no version.`);
  }
  return json.version;
}
