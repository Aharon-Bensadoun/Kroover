# Kroover

An endless runner for the browser, on phone (vertical) and computer, built with [three.js](https://threejs.org).

Two maps:

- **Galaxy** (default): a neon rainbow road through space, with five other runners on their own ribbons.
- **The Dragon**: a run along the back of a giant dragon, above the clouds.

**Play it here: https://aharon-bensadoun.github.io/Kroover/**

## Controls

| | Phone | Computer |
| --- | --- | --- |
| Move | swipe left / right | ← → |
| Jump | swipe up | ↑ |
| Slide | swipe down | ↓ |
| Start | tap Play | Space |

Bends are taken automatically. The best distance is saved per map, in the browser.

## Run it

```sh
cd jeu
npm install
npm run dev     # http://localhost:5211
npm run build   # static site in jeu/dist
```

Add `?carte=galaxie` or `?carte=dragon` to the address to open a given map.

## Folders

- `jeu/`: the game (`src/` code, `public/` models, textures and fonts)
- `outils/`: scripts that check the game (controls, obstacles, jump margins, smoothness) and prepare its pictures and models. They use paths from the original machine.
- `scripts/enligne.mjs`: builds the game and puts it online (GitHub Pages)
- `marque/`: logo, fonts and character pictures

The heavy source models, drafts and captures are not in this repository.
