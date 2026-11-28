# Upfall — gravity is a switch

A voxel sky slice you can flip. Mine the floating islands, build with what you dig, and press **G**
to invert gravity: you fall upward, walk the underside of the ceiling island, and the sand rains the
other way. Six sunshards hide on the ceiling. Light the beacon and get out.

Built for [make.fun](https://make.fun)'s “Make Minecraft (with a twist!)” bounty, $1,000 in USDC.

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/XiYuan680/upfall/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/XiYuan680/upfall/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

## Play

Serve the folder and open it in desktop Chrome:

```sh
node serve.ts
# http://localhost:8080
```

Controls: `Enter` start · `A`/`D` move · `W`/`Space` jump · `G` invert gravity · left click mine ·
right click place · `1`–`4` blocks · `R` restart · `P` pause.

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Licence

MIT — see [LICENSE](LICENSE).
