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
import { defineConfig } from "vitepress";

// scripts/build-versioned-docs.ts overrides `base` for each versioned build.
export default defineConfig({
  title: "catwalk",
  description: "A plugin for Claude Code and GitHub Copilot CLI.",
  base: "/catwalk/",
  cleanUrls: true,
  themeConfig: {
    socialLinks: [{ icon: "github", link: "https://github.com/dwjohnston/catwalk" }],
  },
});
