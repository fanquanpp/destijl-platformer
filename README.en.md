# COMPOSITION

[简体中文](README.md) · **English** · **[Play in your browser](https://fanquanpp.github.io/destijl-platformer/)**

A De Stijl platformer built with three.js. Guide a red square through a grid of black lines and Mondrian paintings. Follow the yellow coins, jump off walls and swing across gaps to reach the finish.

![Primary Forms gameplay showing the red square, a spring, moving platforms and a trail of yellow coins](docs/gameplay.png)

## Three levels

| Level | Target time | Tip |
| --- | ---: | --- |
| I · Primary Forms | 1:45 | Tap jump to clear low obstacles. Save your second jump for wide gaps. |
| II · The Grid | 2:20 | Slide against a wall and jump again to climb vertical shafts. |
| III · Boogie Woogie | 2:50 | Time your landing on the rhythm platforms or swing across with the grapple. |

Finishing a level unlocks the next one. Progress, personal bests and settings stay in your browser’s local storage. The game follows your browser language by default. Open Settings to switch between English and Simplified Chinese or enable reduced motion.

## Controls

| Action | Keyboard and mouse | Standard gamepad |
| --- | --- | --- |
| Move | A / D or ← / → | Left stick |
| Jump, double jump, wall jump | Space, W, ↑, Z or J | A / Y |
| Dash | Shift, X or K | B / X |
| Grapple (level III only) | F, Q or right mouse button | LB / RB |
| Pause | Esc or P | Start / Select |
| Restart level | R | Press left stick |
| Mute | M | — |

Hold jump for extra height. To swing, aim at a platform with the mouse and hold the grapple button to reel in. Release mid-swing to carry your momentum into the next jump.

## Run locally

Node.js 24 is recommended. The repository includes three.js, fonts, paintings and sound effects. No npm install or build step is required.

```sh
git clone https://github.com/fanquanpp/destijl-platformer.git
cd destijl-platformer
npm run serve
```

Open <http://127.0.0.1:8080/>. On Windows, you can also double-click `start.bat`. Use HTTP so the browser can load ES modules correctly.

## Development

- **Levels** · Edit platforms, enemies and checkpoints in [levels.js](src/game/levels.js). Tune movement in [config.js](src/config.js). Run `npm run validate` to check layout and reachability.
- **Translation** · After editing [i18n.js](src/core/i18n.js), run `npm run check-font` to check new characters against the Chinese font subset.
- **Assets** · To rebuild the font subset or refresh assets, run `python -m pip install fonttools brotli Pillow`, then `npm run assets` with an internet connection. Use `npm run clean` to clear the download cache.
- **Before committing** · Run `npm run check` for both level and font checks. Use `npm run serve:prefix` to preview the GitHub Pages site at <http://127.0.0.1:8081/destijl-platformer/>.

## License and credits

The project code and [three.js](vendor/three/LICENSE) are both licensed under [MIT](LICENSE). Fonts use SIL OFL 1.1, the paintings are in the public domain and the sound effects are released under CC0. See [asset credits](assets/CREDITS.md) and [design references](REFERENCE-REPOS.md).
