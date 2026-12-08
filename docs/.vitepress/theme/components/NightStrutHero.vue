<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->
<script setup lang="ts">
import { withBase } from "vitepress";
import { cat, floor, floorTiles } from "../brand";

// The home page hero: a cat struts across a floor of tiles, and each tile it
// has stepped on is lit. The copy comes from the page's `nightStrut`
// frontmatter, so it can be edited in docs/index.md.
defineProps<{
  eyebrow: string;
  tagline: string;
  actions: { text: string; link: string; theme?: "brand" | "alt" }[];
}>();

const tiles = floorTiles();
</script>

<template>
  <section class="cw-hero">
    <div class="cw-hero__haze" aria-hidden="true" />

    <div class="cw-hero__copy">
      <p class="cw-hero__eyebrow">{{ eyebrow }}</p>
      <h1 class="cw-hero__name">catwalk</h1>
      <p class="cw-hero__tagline">{{ tagline }}</p>
      <div class="cw-hero__actions">
        <a
          v-for="action in actions"
          :key="action.link"
          class="cw-hero__action"
          :class="`cw-hero__action--${action.theme ?? 'brand'}`"
          :href="withBase(action.link)"
          >{{ action.text }}</a
        >
      </div>
    </div>

    <div class="cw-hero__stage" aria-hidden="true">
      <div class="cw-floor">
        <div class="cw-floor__grid" :style="{ '--cw-columns': floor.columns }">
          <span
            v-for="tile in tiles"
            :key="tile.key"
            class="cw-floor__tile"
            :class="{ 'is-lit': tile.lit }"
            :style="{ '--cw-tile': tile.colour, '--cw-delay': `${tile.delay}s` }"
          />
        </div>
      </div>
      <svg class="cw-hero__cat" :viewBox="cat.viewBox">
        <g :fill="cat.colour" :stroke="cat.colour" stroke-linecap="round">
          <path v-for="d in cat.shapes" :key="d" :d="d" />
          <path v-for="line in cat.lines" :key="line.d" :d="line.d" :stroke-width="line.width" fill="none" />
        </g>
      </svg>
    </div>
  </section>
</template>

<style scoped>
.cw-hero {
  position: relative;
  overflow: hidden;
  margin-top: calc(var(--vp-nav-height) * -1);
  margin-bottom: 48px;
  padding-top: var(--vp-nav-height);
  background: var(--cw-night);
}

.cw-hero__haze {
  position: absolute;
  left: 45%;
  top: 30%;
  width: 640px;
  height: 420px;
  border-radius: 50%;
  background: var(--cw-pink);
  opacity: 0.12;
  filter: blur(90px);
  pointer-events: none;
}

.cw-hero__copy {
  position: relative;
  z-index: 1;
  max-width: 1152px;
  margin: 0 auto;
  padding: 56px 24px 0;
}

.cw-hero__eyebrow {
  margin: 0 0 16px;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--cw-pink);
}

.cw-hero__name {
  margin: 0;
  font-family: var(--cw-font-display);
  font-weight: 400;
  font-size: clamp(64px, 12vw, 120px);
  line-height: 0.95;
  color: var(--cw-blush);
}

.cw-hero__tagline {
  max-width: 520px;
  margin: 20px 0 0;
  font-size: 20px;
  line-height: 1.5;
  color: var(--cw-mist);
}

.cw-hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;
}

.cw-hero__action {
  display: inline-flex;
  align-items: center;
  min-height: 48px;
  padding: 0 24px;
  border-radius: 6px;
  font-weight: 600;
  text-decoration: none;
  transition:
    background-color 0.25s,
    box-shadow 0.25s;
}

.cw-hero__action--brand {
  background: var(--cw-mint);
  color: var(--cw-night);
}

.cw-hero__action--brand:hover {
  background: #5cf0d6;
  box-shadow: 0 0 24px rgba(46, 230, 197, 0.45);
}

.cw-hero__action--alt {
  border: 1px solid var(--cw-border);
  color: var(--cw-blush);
}

.cw-hero__action--alt:hover {
  background: var(--cw-pavement);
}

/* The floor: a grid of tiles tipped back in perspective. */
.cw-hero__stage {
  position: relative;
  height: 300px;
  margin-top: 8px;
}

.cw-floor {
  position: absolute;
  left: -15%;
  right: -15%;
  bottom: -40px;
  height: 320px;
  perspective: 900px;
  perspective-origin: 50% 0%;
}

.cw-floor__grid {
  display: grid;
  grid-template-columns: repeat(var(--cw-columns), minmax(0, 1fr));
  gap: 12px;
  height: 100%;
  transform: rotateX(56deg);
  transform-origin: 50% 100%;
}

.cw-floor__tile {
  border-radius: 4px;
  background: var(--cw-pavement);
  box-shadow: inset 0 0 0 1px var(--cw-pavement-edge);
}

.cw-floor__tile.is-lit {
  background: var(--cw-tile);
  box-shadow:
    0 0 28px var(--cw-tile),
    0 0 6px var(--cw-tile);
  animation: cw-step 3.2s ease-in-out infinite;
  animation-delay: var(--cw-delay);
}

@keyframes cw-step {
  0%,
  100% {
    filter: brightness(0.55);
  }
  20%,
  60% {
    filter: brightness(1.15);
  }
}

/* Lit from behind by the tiles, so it is a silhouette with a pink rim. */
.cw-hero__cat {
  position: absolute;
  left: 58%;
  bottom: 70px;
  width: 280px;
  height: auto;
  filter: drop-shadow(0 0 14px rgba(255, 92, 138, 0.55));
}

@media (max-width: 767px) {
  .cw-hero__copy {
    padding-top: 32px;
  }

  .cw-hero__stage {
    height: 220px;
  }

  .cw-hero__cat {
    left: auto;
    right: 6%;
    bottom: 56px;
    width: 180px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cw-floor__tile.is-lit {
    animation: none;
  }

  .cw-hero__action {
    transition: none;
  }
}
</style>
