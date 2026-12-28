# 贡献指南 · Contributing

运行游戏只需要静态服务器。完整检查建议使用 Node.js 24、Python 3.12 及以下工具。
The game needs only a static server. For all checks, use Node.js 24 and Python 3.12 with these tools.

```sh
python -m pip install playwright fonttools brotli Pillow
python -m playwright install chromium
npm run check
python tools/verify-font.py
npm run test:browser
npm run package
```

- 关卡文件位于 `src/game/levels/`。保持关卡 ID、存档键和入口路径稳定。新增中文后运行 `npm run assets` 或在已有完整字体缓存时执行 `python tools/subset-font.py`。
- 测试会在本机端口 18975 启动独立服务，可用 `TEST_PORT` 更换端口。仅在本机地址添加 `?debug` 才会公开测试接口。提交前请实测改动涉及的跳跃、移动平台、菜单和小屏操作。
- Edit levels in `src/game/levels/`. Keep IDs, save keys and public entry points stable. After adding Chinese text run `npm run assets`, or `python tools/subset-font.py` with the full font cached.
- Browser checks use a private profile and port 18975, configurable with `TEST_PORT`. Only local URLs with `?debug` expose the test interface. Manually check changed jumps, moving platforms, menus and small screens.
- [发布与镜像检查 · Deployment and mirrors](docs/hosting.md)

## 正式发行 · Stable releases

先更新 package.json、index.html、两版 README 和 CHANGELOG.md。合并到 main 后，在已通过测试的提交上创建并推送对应的版本标签。普通提交不会发布。标签必须与版本号对应，更新日志使用不带 v 的二级标题。

Update package.json, index.html, both READMEs and CHANGELOG.md. On the tested main commit, use the commands below. Only a matching stable tag publishes the checked bundle and checksum. Use a changelog heading such as `## 1.2.0`. For corrections, publish a new version.

```sh
tag="v$(node -p "require('./package.json').version")"
npm run package
python tools/prepare-release.py "$tag"
git tag -a "$tag" -m "COMPOSITION $tag"
git push origin "refs/tags/$tag"
```
