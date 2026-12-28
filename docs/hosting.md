# 静态部署 · Static hosting

| 标识 / Identity | 值 / Value |
| --- | --- |
| Game | COMPOSITION |
| Repository | [fanquanpp/destijl-platformer](https://github.com/fanquanpp/destijl-platformer) |
| Official | [GitHub Pages](https://fanquanpp.github.io/destijl-platformer/) |
| Independent listing | [FreeHub](https://freehub-games.pages.dev/play/destijl/) |
| Independent runtime | [FreeHub game](https://freehub-games.pages.dev/g/destijl/) |
| Entry | `index.html` |
| Local storage | `composition.destijl.save.v1` |

## 镜像同步 · Mirror updates

[最新稳定版 / Latest release](https://github.com/fanquanpp/destijl-platformer/releases/latest) · [Game ZIP](https://github.com/fanquanpp/destijl-platformer/releases/latest/download/destijl-platformer.zip) · [SHA256SUMS](https://github.com/fanquanpp/destijl-platformer/releases/latest/download/SHA256SUMS)

FreeHub 可检查 [Releases API](https://api.github.com/repos/fanquanpp/destijl-platformer/releases/latest) 的 `tag_name`。发现新版本时，从同一次响应的 `assets` 获取 ZIP 和校验文件，验证成功后更新。请选用 `destijl-platformer.zip`，GitHub 自动附带的源码压缩包有额外目录层级。

For automatic updates, poll the [latest release](https://api.github.com/repos/fanquanpp/destijl-platformer/releases/latest). When `tag_name` changes, use the `browser_download_url` entries for `destijl-platformer.zip` and `SHA256SUMS` from that same response. Run `sha256sum -c SHA256SUMS` before staging. Keep the previous deployment if validation fails.

## 发布

1. 执行 `npm run package`，从 `dist/` 取得带版本号的 ZIP。解压到现有游戏目录，保持相对路径，保留 LICENSE、字体许可、three.js 许可和素材署名。
2. 在暂存目录完整验证后整体切换版本。使用 HTTPS，JavaScript 文件应返回 JavaScript MIME 类型。刷新 HTML、CSS 和模块缓存，避免新旧文件混用。不要删除玩家的站点数据。
3. 用 `npm run serve:prefix` 模拟官方路径。官方发布完成后，在对应提交执行 `npm run verify:live`，逐文件与 GitHub Pages 对比。脚本只读取公开文件。
4. FreeHub 独立维护副本、封面和收录信息。更新时请保留原有路径、作者与仓库链接，核对致谢页版本、第三关抓钩、触屏、暂停和存档。仅在画面发生明显变化时重新检查封面。
5. 嵌入时允许脚本和手柄，提供键盘焦点和足够的可视区域。若要求存档导出，请允许下载。允许全屏与方向锁定可启用原生横屏，受限时使用页面内旋转。不同域名不能直接共享本地存储。

## Release checklist

1. Run `npm run package` and extract the versioned ZIP from `dist/` into the existing game directory. Preserve relative paths, LICENSE, font licenses, the three.js license and asset credits.
2. Stage the complete bundle before switching. Serve over HTTPS with JavaScript MIME types. Refresh HTML, CSS and module caches together. Keep site storage intact.
3. Test the official subpath with `npm run serve:prefix`. After deployment, use `npm run verify:live` from the matching revision to compare the official public files with local bytes.
4. FreeHub maintains its own copy, cover and listing. Retain the URLs, author and repository link. Check Credits, level III grapple, touch, pause and progress. Review the cover if the visuals change materially.
5. Embeds need scripts, keyboard focus and room for controls. Allow gamepads and downloads for controller support and save export. Allow fullscreen and orientation lock for native landscape. In-page rotation also works in restricted embeds. Different origins have separate local storage.
