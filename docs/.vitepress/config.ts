/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLgvxGpfYuAcAAiVeUZ, session_01LCLeLmQDibPaP4R8wxnYgr
 * Supervising engineer: blacksheep-bot
 *
 * Night Strut theme, navigation and Mermaid support added in session
 * session_01LCLeLhTK9QwVrUWrM9iyHp.
 *
 * Humans: add your notes here
 *
 *
 */
import { defineConfig } from "vitepress";

const BASE = "/catwalk/";

// The versioned build (scripts/build-versioned-docs.ts) overrides base per version.
export default defineConfig({
  title: "catwalk",
  description: "Conversation graphs and commit rules for Claude Code and GitHub Copilot CLI.",
  base: BASE,
  cleanUrls: true,
  // The Night Strut theme is a night scene, so there is no light mode.
  appearance: "force-dark",
  head: [
    ["link", { rel: "icon", type: "image/svg+xml", href: `${BASE}logo.svg` }],
    ["meta", { name: "theme-color", content: "#0e0b1a" }],
  ],
  markdown: {
    config(md) {
      // Hand ```mermaid fences to the <Mermaid> component, which draws them in the browser.
      const fence = md.renderer.rules.fence!;
      md.renderer.rules.fence = (tokens, index, options, env, self) => {
        const token = tokens[index]!;
        if (token.info.trim() === "mermaid") {
          return `<Mermaid code="${encodeURIComponent(token.content)}" />`;
        }
        return fence(tokens, index, options, env, self);
      };
    },
  },
  themeConfig: {
    logo: { src: "/logo.svg", alt: "" },
    nav: [
      { text: "Guide", link: "/guide/what-is-catwalk", activeMatch: "/guide/" },
      { text: "Reference", link: "/reference/catwalk-command", activeMatch: "/reference/" },
      { text: "Design", link: "/design/theme", activeMatch: "/design/" },
    ],
    sidebar: [
      {
        text: "Guide",
        items: [
          { text: "What is catwalk?", link: "/guide/what-is-catwalk" },
          { text: "Getting started", link: "/guide/getting-started" },
          { text: "Concepts", link: "/guide/concepts" },
          { text: "How a turn works", link: "/guide/how-a-turn-works" },
        ],
      },
      {
        text: "Reference",
        items: [
          { text: "The /catwalk command", link: "/reference/catwalk-command" },
          { text: "Prompt prefixes", link: "/reference/prompt-prefixes" },
          { text: "Navigation commands", link: "/reference/navigation-commands" },
          { text: "Files on disk", link: "/reference/files" },
          { text: "Full command reference", link: "/reference" },
        ],
      },
      {
        text: "Design",
        items: [{ text: "The Night Strut theme", link: "/design/theme" }],
      },
    ],
    search: { provider: "local" },
    outline: { level: [2, 3] },
    socialLinks: [{ icon: "github", link: "https://github.com/dwjohnston/catwalk" }],
    footer: {
      message: "Sample documentation, written from the spec in issue #5 ahead of the implementation.",
    },
  },
});
