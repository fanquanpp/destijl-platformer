# COMPOSITION

[简体中文](README.md) · **English** · **[Play in your browser](https://fanquanpp.github.io/destijl-platformer/)**

A De Stijl platformer built with three.js. Guide a red square through a grid of black lines and Mondrian paintings. Follow the yellow coins, jump off walls and swing across gaps to reach the finish.

![Primary Forms gameplay showing the red square, a spring, moving platforms and a trail of yellow coins](docs/gameplay.png)

**v1.1.1** · [Download game ZIP](https://github.com/fanquanpp/destijl-platformer/releases/latest/download/destijl-platformer.zip) · [Changes](CHANGELOG.md) · [Hosting guide](docs/hosting.md) · [Contributing](CONTRIBUTING.md)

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
| Move | A / D or ← / → | Left stick or D-pad |
| Jump, double jump, wall jump | Space, W, ↑, Z or J | A / Y |
| Dash | Shift, X or K | B / X |
| Grapple (level III only) | F, Q or right mouse button | LB / RB |
| Pause | Esc or P | Start / Select |
| Restart level | R | Press left stick |
| Mute | M | — |

Hold jump for extra height. To swing, aim at a platform with the mouse and hold the grapple button to reel in. Release mid-swing to carry your momentum into the next jump.

**Gamepad** · Navigate with the D-pad or left stick, A to confirm and B to go back. In level III, aim with the right stick and hold LB/RB.

**Touch** · Use the arrows, Jump and Dash. In level III, drag from Hook to aim or hold it to fire diagonally forward. Release to detach. Tap Ⅱ to pause. In portrait, turn your phone sideways or tap **Rotate** on the title or pause screen. The same control sits beside Pause during play. If orientation lock is unavailable, the game rotates inside the page. Tap again to follow the device.

**Keyboard** · In Settings → Keyboard controls, select an action and press an unused letter or digit. P is reserved. Esc cancels. Arrow keys and other default shortcuts stay available.

## Progress and compatibility

Each level has its own score. Restarting resets the current attempt and restores three lives. Moving on carries remaining lives. After all three clears, Play starts at I. The final summary combines each level’s best score, highest coin count and fewest deaths independently. Old scores are preserved, including any inflated by older versions.

Progress is stored under `composition.destijl.save.v1` in local storage. In Settings, **Export progress** downloads a JSON file. **Merge progress** combines unlocks and personal bests without changing settings. Clearing progress requires confirmation and keeps settings. Clearing site data can erase the save. Export before switching browsers or sites.

Use a current browser with WebGL 2 and import maps. If startup reports WebGL failure, check hardware acceleration. Embedded pages may restrict storage, downloads or gamepads. Keyboard and touch remain available when gamepad access is denied. Gamepad labels assume standard mapping.

[FreeHub](https://freehub-games.pages.dev/play/destijl/) hosts its own copy. Its release and storage can differ from the [official game](https://fanquanpp.github.io/destijl-platformer/). Transfer requires a version with export and merge on both sites. Look for the version in Credits.

## Run locally

Node.js 24 is recommended. The repository includes three.js, fonts, paintings and sound effects. No npm install or build step is required.

```sh
git clone https://github.com/fanquanpp/destijl-platformer.git
cd destijl-platformer
npm run serve
```

Open <http://127.0.0.1:8080/>. On Windows, you can also double-click `start.bat`. Use HTTP so the browser can load ES modules correctly.

## Development

- **Levels** · Edit platforms, enemies and checkpoints in [src/game/levels/](src/game/levels/). Tune movement in [config.js](src/config.js). Run `npm run validate` to check layout and reachability.
- **Translation** · After editing [i18n.js](src/core/i18n.js), run `npm run check-font` to check new characters against the Chinese font subset.
- **Assets** · To rebuild the font subset or refresh assets, run `python -m pip install fonttools brotli Pillow`, then `npm run assets` with an internet connection. Use `npm run clean` to clear the download cache.
- **Before committing** · Run `npm run check` for both level and font checks. Use `npm run serve:prefix` to preview the GitHub Pages site at <http://127.0.0.1:8081/destijl-platformer/>.

Run `npm run test:browser` after installing the [test tools](CONTRIBUTING.md). The tests use Chromium, emulated touch and a simulated gamepad. They check goal collisions and transitions without playing every jump. Hardware and browser behavior can vary. Use `npm run package` to create a static ZIP.

## License and credits

The project code and [three.js](vendor/three/LICENSE) are both licensed under [MIT](LICENSE). Fonts use SIL OFL 1.1, the paintings are in the public domain and the sound effects are released under CC0. See [asset credits](assets/CREDITS.md) and [design references](REFERENCE-REPOS.md).
