[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/IqbalRebel21/musecloe-turkey/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/IqbalRebel21/musecloe-turkey/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

# GOBBLE OR GONE — The Great Turkey Escape

Thanksgiving dinner is coming, and you are the main course. Outrun the farmer
across the farmyard, through the barn, and into the kitchen — 1500 metres to
freedom, or collect all six pardon letters **P-A-R-D-O-N** for a presidential
pardon.

## How to play

Open `game/index.html` in a browser (no build step, no network requests).

- **Space / click** — jump (press again mid-air for a flutter jump)
- **↓ / S** — slide under the hanging carving knives
- **Shift / X** — dash to push the farmer back
- **R** — restart · **M** — mute

## The run

- **Jump** the fences, hay bales, rolling pumpkins and ovens. **Slide** under
  the carving knives that hang from ropes in the kitchen.
- **Corn** (+10 score) slows the farmer down. A **golden feather** is a shield
  that absorbs one hit. A **pie** restores one life. You have three hearts.
- The **farmer** chases from the left. Every hit and every stumble lets him
  creep closer — at 100 he catches you and dinner is served.
- **Three stages** that get faster and denser: Farmyard (dawn) → Barn (dusk)
  → Kitchen (night). Reach 1500 m to escape, or collect P-A-R-D-O-N to be
  pardoned. Your best distance is saved locally.

## Tech

- Pure HTML5 canvas + vanilla JavaScript, no libraries, no assets: all art is
  drawn with canvas shapes and all sounds are synthesised with WebAudio.
- The game is split into small modules with one job each (`config`, `random`,
  `input`, `audio`, `world`, `render`, `shots`, `main`).
- The screenshot scenes are driven by a deterministic autopilot that plans
  each move by simulating the next 1.5 seconds of the run
  (`game/src/shots.js`).

## Screenshots

| Title | Farmyard | Kitchen | Pardoned |
|---|---|---|---|
| ![title](screenshots/1-title.jpg) | ![play](screenshots/2-play.jpg) | ![kitchen](screenshots/3-kitchen.jpg) | ![pardon](screenshots/4-pardon.jpg) |

## License

MIT — see [LICENSE](LICENSE).
