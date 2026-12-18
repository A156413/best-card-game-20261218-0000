# best-card-game-20261218-0000

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/A156413/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/A156413/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**ASHEN SIGILS** — an original lane-dueling card game. You are the Ashbound, challenging the
Hollow Regent for the ashen court across three sigil lanes (Ember, Frost, Thorn). Play
creatures into your lanes, cast spells, then end your turn: the Regent answers, and every
lane clashes at once — opposing creatures strike each other, and a creature facing an empty
lane strikes the enemy hero. Reduce the Regent from 18 life to 0 before your 20 runs out.

- 23 original cards: creatures with Shield, Venom, Thorns, Drain, Surge, Echo and Frenzy,
  plus targeted spells (Ember Lance, Frostbind, Mirror Sigil, Sigil Storm, Grave Bloom…).
- A greedy-but-fallible AI opponent that blocks, trades, removes, freezes and goes for lethal.
- Energy that grows each round (you run one ahead of the Regent), opening hands, fatigue, a battle log, and full win/loss screens.
- Everything is procedural: canvas-painted table, cards and creature emblems, WebAudio
  synthesised sound effects and music. No image or audio files, no libraries, no network.
- Mouse and keyboard: click a card then a lane/target, or keys 1–8 + Q/W/E, Space ends
  the turn, H for help, M to mute.

## Run it

```sh
python3 -m http.server -d game 8080
# then open http://localhost:8080
```

Hand the entry in (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---
<sub>Entered on [make.fun](https://make.fun/?ref=vr99z7h1&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
