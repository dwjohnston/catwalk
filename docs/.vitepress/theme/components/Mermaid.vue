<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->
<script setup lang="ts">
import { onMounted, ref, useId } from "vue";
import { palette } from "../brand";

// Draws a ```mermaid fence. config.ts turns each fence into <Mermaid code="…">,
// with the diagram URI-encoded. Mermaid is loaded in the browser only, on the
// first page that has a diagram.
const props = defineProps<{ code: string }>();

const svg = ref("");
const failed = ref(false);
const id = `mermaid-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`;
const source = decodeURIComponent(props.code);

onMounted(async () => {
  try {
    const { default: mermaid } = await import("mermaid");
    // Measure labels in the font they're drawn in, or the boxes come out too small.
    await document.fonts.ready;
    mermaid.initialize({
      startOnLoad: false,
      // SVG text, not HTML: the page's line-height can't grow a label past the box Mermaid measured.
      htmlLabels: false,
      theme: "base",
      fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
      themeVariables: {
        darkMode: true,
        background: palette.night,
        fontSize: "15px",
        primaryColor: palette.pavement,
        primaryTextColor: palette.blush,
        primaryBorderColor: palette.mint,
        secondaryColor: palette.nightAlt,
        secondaryTextColor: palette.blush,
        secondaryBorderColor: palette.lavender,
        tertiaryColor: palette.pavementEdge,
        tertiaryTextColor: palette.blush,
        tertiaryBorderColor: palette.border,
        lineColor: palette.lavender,
        textColor: palette.blush,
        edgeLabelBackground: palette.night,
        actorBkg: palette.pavement,
        actorBorder: palette.mint,
        actorTextColor: palette.blush,
        actorLineColor: palette.border,
        signalColor: palette.mist,
        signalTextColor: palette.blush,
        labelBoxBkgColor: palette.pavement,
        labelBoxBorderColor: palette.pink,
        labelTextColor: palette.blush,
        loopTextColor: palette.blush,
        noteBkgColor: palette.pavementEdge,
        noteBorderColor: palette.pink,
        noteTextColor: palette.blush,
        activationBkgColor: palette.pavementEdge,
        activationBorderColor: palette.mint,
      },
    });
    svg.value = (await mermaid.render(id, source)).svg;
  } catch {
    failed.value = true;
  }
});
</script>

<template>
  <div class="cw-mermaid">
    <div v-if="svg" class="cw-mermaid__svg" v-html="svg" />
    <pre v-else-if="failed" class="cw-mermaid__source"><code>{{ source }}</code></pre>
    <div v-else class="cw-mermaid__loading">Drawing the diagram…</div>
  </div>
</template>

<style scoped>
.cw-mermaid {
  margin: 16px 0;
  padding: 24px 16px;
  border: 1px solid var(--cw-pavement-edge);
  border-radius: 8px;
  background: var(--cw-night-alt);
  overflow-x: auto;
}

.cw-mermaid__svg {
  width: 100%;
}

/* Mermaid sizes the svg to fill its box, up to its natural width. */
.cw-mermaid__svg :deep(svg) {
  display: block;
  margin: 0 auto;
}

.cw-mermaid__loading {
  text-align: center;
  color: var(--cw-dusk);
  font-size: 14px;
}

.cw-mermaid__source {
  margin: 0;
  white-space: pre-wrap;
}
</style>
