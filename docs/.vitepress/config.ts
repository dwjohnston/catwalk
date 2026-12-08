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
import { defineConfig } from "vitepress";

// The versioned build (scripts/build-versioned-docs.ts) overrides base per version.
export default defineConfig({
  title: "catwalk",
  description: "Hooks, a CLI and a skill for Claude Code and GitHub Copilot CLI.",
  base: "/catwalk/",
  cleanUrls: true,
  themeConfig: {
    sidebar: [
      { text: "Install", link: "/" },
      { text: "Modes", link: "/modes" },
      { text: "reed conversation", link: "/reed" },
    ],
    socialLinks: [{ icon: "github", link: "https://github.com/dwjohnston/catwalk" }],
  },
});
