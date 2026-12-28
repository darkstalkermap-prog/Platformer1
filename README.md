# Paper Route

Deliver a letter across 100 rooftop levels in ten districts. Every level has an optional stamp. All routes are open from the beginning.

Also in this repository is [Nuclear Playground](nuclear-playground/), a separate pixel-art city building and destruction sandbox. Open [its game page](nuclear-playground/index.html) from a local clone or [build a standalone copy](nuclear-playground/README.md#distribution-and-checks).

## Play

Open `index.html` in a modern browser with JavaScript enabled. The game runs offline, with no install, account, build step or external services. Keep the assets and scripts beside the page. For a portable copy, run `node build.cjs` and open the resulting `Paper-Route.html`.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | A / D or ← / → | Hold a direction |
| Jump | Space, ↑, W or Z | Tap Jump |
| Glide | Hold jump through the peak | Hold Jump with a second finger |
| Fold and drop | Release jump | Lift the Jump finger |
| Restart | R | Circular arrow |
| Pause or resume | Esc or P | Pause, then Resume |
| Continue after delivery | Enter or Space | Next Level |

Run toward the edge, jump, and keep holding to unfold your wings. You can steer in flight. Release to drop early for a stamp. Reach the red mailbox on foot to save the delivery and any stamp you picked up. Missed a jump? There are unlimited retries. The first awning catches you.

## Explore

Open **Level Select** for any route, or select the stamp counter to browse the **Stamp Book**. Each mark represents one level in a district. Replaying a level preserves earned stamps.

| Levels | District | What to look for |
| --- | --- | --- |
| 1–10 | Bell Square | Practice hops, glides and early folds. |
| 11–20 | Old Market | Jump up through striped awnings and double back. |
| 21–30 | Glass Gardens | Golden springs launch you. Hold jump for the descent. |
| 31–40 | Harbour Row | Hold jump in a column of arrows to rise. |
| 41–50 | Windmill Hill | Time your takeoff from moving turquoise ferries. |
| 51–60 | Fairground | Pink ledges break underfoot and return shortly afterward. |
| 61–70 | Grand Station | Fly over red spikes. |
| 71–80 | Moonlit Canal | Combine ferries, currents and springs. |
| 81–90 | Observatory | Chain maneuvers between high platforms. |
| 91–100 | Sunrise Heights | Use every skill for the final deliveries. |

Settings include separate music and sound controls, reduced motion, and a 75% speed option. Slow mode gives you more time to react while keeping the same jump distances. Phones support both orientations. Landscape gives the largest view of the route.

Progress and settings live in browser storage under `paper-route.v1`. Use the same browser and address for later sessions. Some browsers limit storage for local files or private windows. Moving a file or switching between a local copy and a hosted copy may start a new save. No data is sent to a server.

## Development

All code runs as classic scripts. For a local web server, run `python3 -m http.server 3377 --bind 127.0.0.1` in this folder. To package a game elsewhere use `node build.cjs path/to/game.html`.

- `levels.js` defines the 100 rooms in tiles. The screen is 40 by 22.5 tiles. One tile is 12 design pixels. Positions for the player and mailbox refer to their feet.
- `physics.js` advances at 60 steps per game second. Run speed is 8 tiles/s, jump speed 12 tiles/s, gravity 36 tiles/s² and glide descent 2.5 tiles/s. Ledge grace and jump buffering are six steps each.
- `scenery.js` paints district backgrounds. `art.js` draws characters, postmarks, objects, rooftops and the logo.
- `game.js`, `style.css` and `index.html` handle the menus, input, simulation clock, rendering and saves. `audio.js` synthesizes original music and effects with Web Audio after the first user interaction.

### Verification

Run `node tests/routes.cjs` with Node.js 20 or newer. No dependencies are required. The test checks level uniqueness, spawn safety, movement, geometry and two input replays per route. To focus on selected levels, run `node tests/routes.cjs 1 39 78`.

The optional integration test uses the Playwright Node package and Chromium. With Playwright available, run `node tests/browser.cjs`. Set `CHROMIUM_PATH` if using a system Chromium executable. It loads the offline bundle in an isolated browser, supplies deterministic keyboard input for the full campaign, and verifies the saved totals after reload. The tests demonstrate reachability. Balancing difficulty for human players still needs playtesting.

### Font credit

Jersey 10 is copyright 2023 The Soft Type Project Authors and distributed under the SIL Open Font License 1.1. The font and [license](assets/OFL.txt) are included with the project and embedded in the portable build.
