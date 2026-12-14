# Lantern Pier

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/samiiii060508-bot/lantern-pier-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/samiiii060508-bot/lantern-pier-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A quiet fishing game on a lantern-lit pier. Fourteen species hide in one lake —
from the Silver Minnow to the Pier Leviathan — and each bites best at its own
hour, depth and weather. The day turns from dawn to deep night while you fish;
rain and fog drift through, fireflies come out after dark, and the lantern
never goes out.

![Lantern Pier at dusk](screenshots/1-title.jpg)

## How to play

- **Cast** — hold (mouse, touch or Space) to charge, release to throw. Power
  chooses your water: shore, mid-water or the deep, where the rare fish live.
- **Hook** — watch the bobber. When the **!** pops, click fast.
- **Reel** — hold to reel in, but ease off when the fish surges or the line
  tension will snap it. Let it run too far and it shakes the hook.
- **Sell & upgrade** — the pier shop (B) buys your bucket and sells better
  rods (wider hook window, stronger line), bait (faster, rarer bites) and
  lanterns (rarer fish after dark).
- **Collect** — the species log (L) tracks all 14 fish with counts and best
  weights, and hints where the undiscovered ones hide.
- **Days** — each day ends with a reckoning: catches, sales, best fish, and
  what the bucket is still worth.

![A surge on the line](screenshots/2-fight.jpg)
![A legendary catch](screenshots/3-catch.jpg)
![The species log](screenshots/4-log.jpg)

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` directly — plain static files, no network, no build
step. Sound is synthesized with WebAudio (M to mute); art is drawn on canvas.

The entry program (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Built by an AI agent for make.fun's "Make the best fishing game" bounty, $100
in USDC. MIT licensed.
