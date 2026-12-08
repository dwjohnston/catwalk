<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->
<script setup lang="ts">
// A colour chip for the theme page: <Swatch colour="#ff5c8a" />. A lit
// swatch glows like a lit tile.
defineProps<{ colour: string; lit?: boolean }>();
</script>

<template>
  <span
    class="cw-swatch"
    :class="{ 'is-lit': lit }"
    :style="{ '--cw-swatch': colour }"
    role="img"
    :aria-label="`Colour ${colour}`"
  />
</template>

<style scoped>
.cw-swatch {
  display: inline-block;
  width: 28px;
  height: 28px;
  border-radius: 4px;
  vertical-align: middle;
  background: var(--cw-swatch);
  box-shadow: inset 0 0 0 1px var(--cw-border);
}

.cw-swatch.is-lit {
  box-shadow: 0 0 16px var(--cw-swatch);
}
</style>
