# Rebound

A full-screen, ten-level brick breaker by Rahul Kumar Manna.

- Ten distinct pixel-art boards, from a heart to the final crown.
- Levels unlock sequentially after clearing every brick. Increasing speed, narrower paddles and reinforced bricks raise difficulty.
- Three lives per run, a level-clear bonus, local personal best, and full-screen support on desktop.
- Pointer or touch drag to steer; Left/Right or A/D on keyboard. Space, P or Escape pauses.
- Browser-only: no account, backend, external assets or API.

## Play
[Live game](https://rkmana.github.io/pong-game/)

## Run and test locally
```sh
python -m http.server 8000
node --test test/*.test.mjs
```
Open http://localhost:8000. The engine uses a fixed simulation step independent of display refresh rate, and adapts the court to the viewport aspect ratio. The classic Pong engine from the earlier revision is retained in the source history and engine tests; the current UI is focused on brick-breaking.

MIT license. See [LICENSE](LICENSE).
