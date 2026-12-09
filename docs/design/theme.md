<!--
🤖
This file was created with AI

Harness: Claude Code
Session Id: session_01LCLeLhTK9QwVrUWrM9iyHp, session_01LCLeLguyVCkUbTCPzphcYQ, session_01LCLeLmRGU35j1sVpkvT78X
Supervising engineer: blacksheep-bot

Humans: add your notes here
-->

# The Night Strut theme

catwalk's look is called **Night Strut**: a cat struts down a street at night, and each paving tile it steps on lights up. It's a nod to the light-up pavement of early-80s music videos, and to the product: the lit tiles are the path you took through the conversation, like the branch to the focus.

![The Night Strut hero: a cat silhouette walks across a floor of dark tiles, and the tiles behind it glow pink, mint, lavender and white.](/night-strut.svg)

## The motif

- **Lit tiles mean "been here".** A glowing square marks the current page in the sidebar, lights up a card on hover, and lights the path in the hero. Use it for focus and active states, not for decoration.
- **The cat is a silhouette.** It's lit from behind by the tiles, with a pink rim. It stays simple and generic.
- **It's a nod, not a costume.** The reference is the glowing tiles and the strut, and nothing else: no hat, no glove, no likeness of any performer.

## Palette: Miami Night

Night Strut is dark only. There's no yellow, on purpose.

| | Name | Hex | Use |
| --- | --- | --- | --- |
| <Swatch colour="#0e0b1a" /> | Night | `#0e0b1a` | The page background. |
| <Swatch colour="#120e21" /> | Night, raised | `#120e21` | Code blocks, the sidebar. |
| <Swatch colour="#1b1628" /> | Pavement | `#1b1628` | Unlit tiles, cards, inline code. |
| <Swatch colour="#2a2238" /> | Pavement edge | `#2a2238` | Tile edges, dividers. |
| <Swatch colour="#4a3f5e" /> | Kerb | `#4a3f5e` | Borders that must be seen. |
| <Swatch colour="#ff5c8a" lit /> | Flamingo | `#ff5c8a` | Links, the eyebrow line, the cat's rim light. |
| <Swatch colour="#2ee6c5" lit /> | Mint | `#2ee6c5` | Primary buttons, and anything that marks the focus. |
| <Swatch colour="#c7a6ff" lit /> | Lavender | `#c7a6ff` | Inline code, diagram lines, a third lit tile. |
| <Swatch colour="#ffe9f1" lit /> | Blush | `#ffe9f1` | Headings and body text, the brightest tile. |
| <Swatch colour="#d2c7dc" /> | Mist | `#d2c7dc` | Secondary text. |
| <Swatch colour="#a499b5" /> | Dusk | `#a499b5` | Captions and other tertiary text. |

Lit tiles cycle flamingo, mint, lavender, blush.

### Contrast

Every text colour passes WCAG AA (4.5:1) on Night, and on Pavement:

| Text | On Night | On Pavement |
| --- | --- | --- |
| Blush | 16.8:1 | 15.2:1 |
| Mist | 12.0:1 | 10.9:1 |
| Dusk | 7.2:1 | 6.5:1 |
| Flamingo | 6.6:1 | 6.0:1 |
| Mint | 12.2:1 | 11.1:1 |
| Lavender | 9.5:1 | 8.7:1 |

Button text is Night on Mint, 12.2:1.

## Type

| Role | Typeface | Where |
| --- | --- | --- |
| Display | [Righteous](https://fonts.google.com/specimen/Righteous) | The wordmark, page titles, `##` headings, feature titles. |
| Body | Inter | Everything else. VitePress ships it. |
| Code | The VitePress monospace stack | Prompts, addresses, commands. |

Righteous has the curves of an arcade marquee without going full pixel, and it reads well at heading sizes. It has one weight, so headings never use bold. It's bundled from `@fontsource/righteous`, so the docs make no calls to a font service.

## The logo: paw-lit grid

![The catwalk logo: a 4 by 4 grid of dark tiles with four lit on a diagonal.](/logo.svg){width=96}

A 4 × 4 floor seen from above, with four tiles lit on a diagonal from bottom left to top right: a strut across it. It's flat, with no gradients, so it holds up as a 16px favicon.

## Where it lives in the code

| File | Holds |
| --- | --- |
| `docs/.vitepress/theme/brand.ts` | The palette, the tile path and the cat, as data. |
| `docs/.vitepress/theme/style.css` | The same palette as CSS custom properties, and the overrides for VitePress. |
| `docs/.vitepress/theme/components/NightStrutHero.vue` | The home page hero, with its copy in `docs/index.md`. |
| `scripts/brand-images.ts` | Generates `docs/public/logo.svg` and `docs/public/night-strut.svg` from `brand.ts`. |
| `src/domain/layout/palette.ts` | The graph view's colours in `conversation.md`: Electric Blue, below. |

After changing the palette, update `brand.ts` and `style.css` together, then run:

```bash
bun run brand:images
```

## The graph view

The conversation graph in `conversation.md` uses **Electric Blue**, a sister palette from the same Night Strut board, and draws each node as a capsule, as the approved node mockup does. Cards are deep navy with pale blue text, on a near-black panel. The focus and the branch to it are electric blue, the focus with a glow. A stayed node is cyan, and staged nodes are pink. Dead ends sink below the cards. Titles and section headings use the rounded display face where it's installed. The colours are in `src/domain/layout/palette.ts`, and a test checks the text on each of them passes WCAG AA.

## Open questions

- **A light mode.** Night Strut is a night scene, so the docs are dark only. Add a light variant only if someone asks for it.
