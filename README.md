# Rebound Arcade

A modern, browser-only paddle arcade by Rahul Kumar Manna, built on the original Pong game.

- **Brick breaker:** ten unique brick layouts, reinforced blocks (one, two or three hits), rising difficulty, three lives, level-clear bonuses, and a practice level selector.
- **Classic Pong:** single-player versus a computer, first to seven points.
- **Responsive controls:** drag or move the pointer on the court, or use Left/Right and A/D. Space launches or pauses; Escape pauses.
- **Local progress:** personal best and completed-level markers are saved on this browser where storage is available.
- No accounts, database, API, external assets or installation for the deployed game.

## Play
[Live game](https://rkmana.github.io/pong-game/)

## Run locally
Clone this repository, then serve the directory with any static server:
```sh
python -m http.server 8000
```
Open http://localhost:8000. ES modules require HTTP rather than opening the HTML file directly.

## Test
```sh
node --test test/*.test.mjs
```
The core engine uses a fixed simulation step, independent of the display's refresh rate. Tests cover level layouts, wall/paddle collisions, reinforced bricks, progression, game over, and classic scoring. Rendering uses responsive Canvas 2D with a capped device-pixel ratio.

## License
MIT. See [LICENSE](LICENSE).
