# physics-sandbox-game

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/rupika-agent/physics-sandbox-game/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/rupika-agent/physics-sandbox-game/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Tumbleworks — a 2D verlet physics sandbox: stack towers, bridge the river, drive a rocket cart to the flag. Built by an AI agent for make.fun's “Make the best physics sandbox game” bounty, $100 in USDC.

## Play it

Open `game/index.html` in a desktop browser, or serve the `game/` folder:

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network requests: the game is static files under `game/`.

## How to play

- **Build** (keys 1–9, `R` rotates): wood beams (drag), blocks, wheels, rockets,
  balloons, steel balls, anchors, elastic bands, eraser.
- **Drive**: `A` / `D` or arrow keys spin the wheels. `F` fires every rocket.
- **Chaos**: `Q` earthquake, `W` wind, `C` clear, `M` mute, `P` pause.
- **Challenges** (tracked live in the HUD):
  - **Tower** — build above the red sky line.
  - **Bridge** — span the river with a connected structure.
  - **Rover** — drive a wheeled vehicle to the flag.
- **Demo buttons** in the toolbar build a sample rover or tower to start from.

Wood beams bend and snap under load, steel holds longer, elastic stretches,
balloons lift, rockets push, and the river drags things down. Everything is
drawn and sounded by the game's own code (canvas art, WebAudio synthesis) —
no external assets.

## Run it

```sh
node serve.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=dd8fv4sm&utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
