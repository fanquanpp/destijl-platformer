# COMPOSITION

**简体中文** · [English](README.en.md) · **[在线试玩](https://fanquanpp.github.io/destijl-platformer/)**

一款用 three.js 制作的风格派（De Stijl）平台跳跃游戏。操控红色方块，在蒙德里安画作与黑色网格之间蹬墙、冲刺、摆荡，沿着黄色金币找出通往终点的路线。

![第一关「原色构成」实机画面，红色方块前方是弹簧、移动平台和一串金币](docs/gameplay.png)

**v1.1.1** · [下载游戏 ZIP](https://github.com/fanquanpp/destijl-platformer/releases/latest/download/destijl-platformer.zip) · [更新记录](CHANGELOG.md) · [第三方部署](docs/hosting.md) · [贡献指南](CONTRIBUTING.md)

## 三个关卡

| 关卡 | 目标时间 | 过关提示 |
| --- | ---: | --- |
| I · 原色构成 | 1:45 | 短按跳跃越过小障碍，把二段跳留给宽沟。 |
| II · 网格 | 2:20 | 贴墙下滑时再次起跳，沿竖直通道向上爬。 |
| III · 布吉乌吉 | 2:50 | 看准节奏平台的出现时机，或用抓钩摆过缺口。 |

通关后解锁下一关。进度、最好成绩和设置保存在当前浏览器的本地存储中。游戏默认跟随浏览器语言，可在设置中切换简体中文和英文，也可开启「减少动态效果」。

## 操作

| 动作 | 键盘与鼠标 | 标准手柄 |
| --- | --- | --- |
| 左右移动 | A / D 或 ← / → | 左摇杆或方向键 |
| 跳跃、二段跳、蹬墙跳 | 空格、W、↑、Z 或 J | A / Y |
| 冲刺 | Shift、X 或 K | B / X |
| 抓钩（仅第三关） | F、Q 或鼠标右键 | LB / RB |
| 暂停 | Esc 或 P | Start / Select |
| 重开本关 | R | 按下左摇杆 |
| 静音 | M | — |

按住跳跃键可以跳得更高。用鼠标瞄准平台，按住抓钩键收绳，摆到合适的角度后松手，角色会沿原来的方向飞出。

**手柄** · 方向键或左摇杆移动菜单焦点，A 确认，B 返回。第三关用右摇杆瞄准，按住 LB / RB 发射抓钩。

**触屏** · 用方向键、跳跃和冲刺操作。第三关从抓钩键拖动瞄准，或直接按住向斜上方发射。松手脱钩，点 Ⅱ 暂停。竖屏时，标题页和暂停页会提示横握手机。点「旋转」或游戏内暂停键旁的转向按钮即可切换横屏。浏览器不允许锁定屏幕方向时，游戏会在页面内旋转。再次点击可恢复跟随设备。

**键盘** · 在「设置 → 键盘按键」中选中操作，按未占用的字母或数字键。P 保留给暂停，Esc 取消。方向键等默认快捷键继续有效。

## 进度与兼容性

各关独立计分。重开本关会清零本次得分并恢复三条命，进入下一关则继承剩余生命。全部通关后再开始会从第一关出发。总览分别汇总各关最高分、最多金币和最少死亡次数。旧版成绩原样保留，包括可能重复计分的历史记录。

进度保存在浏览器本地存储的 `composition.destijl.save.v1` 中。「设置 → 导出进度」会下载 JSON 文件。「合并进度」会合并解锁记录并逐项保留更好的成绩，当前设置不变。清除进度需要确认，设置会保留。清理网站数据可能删除存档，换浏览器或站点前请先导出。

请使用支持 WebGL 2 和 import maps 的现代浏览器。启动提示 WebGL 不可用时，请检查硬件加速。嵌入页面可能限制存储、下载或手柄权限。手柄不可用时仍可使用键盘或触屏。按键名按标准手柄布局标注。

[FreeHub 收录页](https://freehub-games.pages.dev/play/destijl/)使用独立副本，版本和存档可能与[官方游戏](https://fanquanpp.github.io/destijl-platformer/)不同。跨站迁移需要两边都支持导出与合并。版本号可在「素材与致谢」查看。

## 本地运行

建议使用 Node.js 24。three.js、字体、画作和音效均已随仓库提供，无需安装 npm 依赖或构建。

```sh
git clone https://github.com/fanquanpp/destijl-platformer.git
cd destijl-platformer
npm run serve
```

打开 <http://127.0.0.1:8080/>。Windows 用户也可以双击 `start.bat`。请通过 HTTP 访问，直接双击 `index.html` 会影响浏览器加载 ES 模块。

## 开发与检查

- **调整关卡** · 在 [src/game/levels/](src/game/levels/) 编辑平台、敌人和检查点，在 [config.js](src/config.js) 调整移动参数。运行 `npm run validate` 检查关卡布局和可达性。
- **修改文案** · 编辑 [i18n.js](src/core/i18n.js) 后运行 `npm run check-font`，检查新增字符是否在中文字体子集中。
- **更新素材** · 缺字或需要重新生成素材时，先运行 `python -m pip install fonttools brotli Pillow`，再联网执行 `npm run assets`。用 `npm run clean` 可清除下载缓存。
- **提交前** · 运行 `npm run check` 完成关卡与字体检查。用 `npm run serve:prefix` 在 <http://127.0.0.1:8081/destijl-platformer/> 模拟 GitHub Pages 的子路径。

安装[测试工具](CONTRIBUTING.md)后运行 `npm run test:browser`。测试使用 Chromium、模拟触屏和模拟手柄，检查终点碰撞与关卡切换，未覆盖全程逐跳通关。实际设备和浏览器表现可能有差异。执行 `npm run package` 生成静态发行包。

## 许可与致谢

项目代码采用 [MIT 许可](LICENSE)。[three.js](vendor/three/LICENSE) 同样采用 MIT 许可。字体采用 SIL OFL 1.1，画作为公有领域作品，音效以 CC0 发布。详见[素材来源](assets/CREDITS.md)和[玩法设计参考](REFERENCE-REPOS.md)。
