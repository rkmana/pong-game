# Rebound

A full-window browser arcade by Rahul Kumar Manna. Choose Classic Pong or Brick Breaker to start.

- Brick Breaker: ten distinct pixel-art boards, from a heart to the final crown, with textured ceramic bricks, visible damage, metal paddles and a chrome ball.
- Catch falling bonuses with the paddle: Wide Paddle (12 seconds), Slow Ball (8 seconds), and Shield (12 seconds or one save). Avoid red diamond nerfs: Narrow Paddle (9 seconds, 35% smaller) and Fast Ball (7 seconds, 25% faster). Opposing effects replace each other; all effects expire during play and reset on a lost life or new level.
- Classic Pong: play against the computer, first to seven points.
- Levels unlock sequentially after clearing every brick. Increasing speed, narrower paddles and reinforced bricks raise difficulty.
- Three lives per run, a level-clear bonus, local personal best, and a full-window layout on desktop (native fullscreen is optional via the browser).
- Direct mouse tracking with the cursor hidden only during play, or touch drag to steer; Left/Right or A/D on keyboard. Space, P or Escape pauses.
- Browser-only: no account, backend, external assets or API.

## Play
[Live game](https://rkmana.github.io/pong-game/)

## Run and test locally
```sh
python -m http.server 8000
node --test test/*.test.mjs
```
Open http://localhost:8000. The engine uses a fixed simulation step independent of display refresh rate, and adapts the court to the viewport aspect ratio. Both modes share the responsive court. The tests cover wall and paddle collisions, all ten levels, classic scoring, and drop, catch, timer and shield behavior.

MIT license. See [LICENSE](LICENSE).
