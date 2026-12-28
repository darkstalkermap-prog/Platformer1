# Nuclear Playground

![Nuclear Playground gameplay in Sunset Bay](preview.png)

A 2D pixel-art sandbox by Slop Game Studios. Build a waterfront city, drop a meteor through the skyline or watch a UFO lift pieces of a bridge out of the bay. Switch to slow motion to see where the first support gives way.

## Play

Open `nuclear-playground/index.html` from a clone of the repository in a modern browser. No server, account or network connection is needed. The page draws its own art and uses the Jersey 10 font in the parent project's assets directory.

Pick **Sunset Bay**, **Port Azure**, **Neon Heights** or **Empty Shore** in the city menu. Click or tap inside the scene. On tall screens drag across the scene to pan. All the physics, distances and dollar amounts are fictional arcade rules.

| Input | Action |
| --- | --- |
| D / B | Switch between Destroy and Build |
| 1–6 | Choose the corresponding tool in the bottom row |
| Arrows / Shift + arrows | Move the target / take larger steps |
| Enter | Use the tool at the keyboard target |
| Space | Pause or resume |
| T | Cycle 1×, ½×, ¼× and 2× speed |
| V / Escape | Replay the last disaster / leave replay |
| R | Rebuild the current layout |
| M / S / F | City picker / sound / fullscreen when available |
| ? | Instructions and reduced camera shake |

**Destroy** has a nuke, a meteor, lightning, a tornado, an earthquake and a UFO. The destruction meter measures how much of the original structure grid has broken free. The damage counter also tracks cars. Aim for 100% including the suspension bridge. Replay shows a separate copy of the last action for up to 12 game seconds. Choose Return to go straight back to your city.

**Build** places towers, shops, houses and factories on the waterfront. Aim higher to build taller towers and shops. A new lot replaces overlapping buildings. Bulldoze removes an entire lot. Cars are temporary traffic. Reset repairs the current layout. Use **Restore original layout** in the map picker to discard all building edits for that city.

Layouts and settings use browser storage under `nuclear-playground.v1`. If storage is blocked, they last for the session. Current damage, traffic and replays are not saved after a reload or map change. Sound effects start after a user gesture. The game makes no external requests.

## Distribution and checks

Run the following from this directory with Node.js 20 or newer.

```sh
node build.cjs
node tests/browser.cjs
```

The first command creates `Nuclear-Playground.html`, a standalone game with the font, license, CSS and scripts embedded. Pass a different output path to choose its name. For itch.io, put the standalone file in an empty folder as `index.html` and zip that file at the archive root. Use the HTML game type, 960 × 540 embed and the fullscreen option.

The optional test uses the Playwright Node package and Chromium. Set `CHROMIUM_PATH` for a system browser. It exercises the bundled game with a controlled clock and desktop and emulated phone input.

## Design

- `city.js`, `facades.js`, `scenery.js` and `icons.js` draw building sprites, traffic, the waterfront, cached skies and the tool palette.
- `simulation.js` steps at 60 Hz. Connected groups of occupied cells must have a path to a foundation or bridge support. Detached groups become rotating fragments with simplified ground contact. Bodies do not simulate full rigid-body collisions with each other.
- `renderer.js` and `spectacle.js` draw effects, smoke, fires, water reflections and the editor preview. `audio.js` synthesizes the sound effects.
- `game.js` handles input, the camera, layouts, the fixed-step clock and snapshot replay.

Jersey 10 is copyright 2023 The Soft Type Project Authors and distributed under the [SIL Open Font License 1.1](../assets/OFL.txt).
