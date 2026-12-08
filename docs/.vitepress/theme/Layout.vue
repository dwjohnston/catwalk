<!--
🤖 This file was created with AI, from the github-actions-docs-and-changesets skill template.
Harness: Claude Code. Session Id: session_01LCLeLgvxGpfYuAcAAiVeUZ. Supervising engineer: blacksheep-bot.
Night Strut hero added in session session_01LCLeLhTK9QwVrUWrM9iyHp.
Humans: add your notes here
-->
<script setup lang="ts">
import { useData } from "vitepress";
import DefaultTheme from "vitepress/theme";
import NightStrutHero from "./components/NightStrutHero.vue";
import VersionSwitcher from "./VersionSwitcher.vue";

const { Layout } = DefaultTheme;
const { frontmatter } = useData();
</script>

<template>
  <Layout>
    <template #nav-bar-content-after>
      <VersionSwitcher />
    </template>
    <template #home-hero-before>
      <NightStrutHero v-if="frontmatter.nightStrut" v-bind="frontmatter.nightStrut" />
    </template>
  </Layout>
</template>
