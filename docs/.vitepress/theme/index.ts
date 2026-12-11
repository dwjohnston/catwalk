/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLgvxGpfYuAcAAiVeUZ
 * Supervising engineer: blacksheep-bot
 *
 * Night Strut theme added in session session_01LCLeLhTK9QwVrUWrM9iyHp.
 *
 * Humans: add your notes here
 *
 *
 */
import "@fontsource/righteous/400.css";
import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme";
import Mermaid from "./components/Mermaid.vue";
import Swatch from "./components/Swatch.vue";
import Layout from "./Layout.vue";
import "./style.css";

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component("Mermaid", Mermaid);
    app.component("Swatch", Swatch);
  },
} satisfies Theme;
