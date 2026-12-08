<!--
🤖 This file was created with AI, from the github-actions-docs-and-changesets skill template.
Harness: Claude Code. Session Id: session_01LCLeLgvxGpfYuAcAAiVeUZ. Supervising engineer: blacksheep-bot.
Humans: add your notes here
-->
<script setup lang="ts">
import DefaultTheme from "vitepress/theme";
import VersionSwitcher from "./VersionSwitcher.vue";

const { Layout } = DefaultTheme;
</script>

<template>
  <Layout>
    <template #nav-bar-content-after>
      <VersionSwitcher />
    </template>
  </Layout>
</template>
