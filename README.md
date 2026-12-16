# 天倾 · 山海拓疆 v3

中国神话即时战略游戏。选择娲皇氏、共工氏或帝俊氏，在不周川、昆仑隘、扶桑野争夺据点、经营本营、研习科技。浏览器运行，支持单人对战、教学、观摩和复盘。局域网双人对战由房主单独启动。

**[腾讯云自动部署指南（CloudBase / EdgeOne）](docs/tencent-cloud.md)** · [v3 源码与美术](dist/v3/) · [旧版 v0.2](dist/v0.2/)

## 玩一局

下载本仓库并解压，在仓库根目录运行以下命令。需要 Python 3。

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

打开 <http://127.0.0.1:8000/>，选择「开始对战」，选阵营、地图与规则，再点「进入战场」。推荐在电脑上使用启用硬件加速的现代浏览器。没有 WebGL 支持时可使用兼容视图。

| 操作 | 键鼠 |
| --- | --- |
| 选中、框选与下令 | 左键点选或拖动，右键下令，Shift 追加指令 |
| 视角 | 方向键平移，滚轮缩放，逗号和句号旋转，斜杠回正 |
| 调度 | 空格回本营，I 选闲工，N 开全图，Ctrl + 数字编队 |
| 生产与战斗 | B 营建，V 研习，D 技能，F 神通，P 单人暂停 |

## 三种运行方式

- **静态站点**　发布整个 `dist/`。首页默认进入 `/v3/`，可通过标题页的「旧版 v0.2」进入 `/v0.2/`。
- **离线单人**　运行 `python3 tools/pack.py`，打开生成的 `build/Tianqing-v3.html`。该文件内嵌脚本、样式与图片，可单独复制。
- **局域网双人**　房主安装 Node.js 22 或 24，在根目录运行 `node lobby.cjs`。也可以使用 Windows 的 `start.cmd` 或 macOS 的 `start.command`。房主先按终端提示打开本机网址并加入，再把另一条包含局域网 IP、端口及 # 房间号的完整网址发给同一网络的朋友。两人各选阵营并准备。对局保存在进程内，按 Ctrl+C 会关闭房间。仅在可信局域网使用，避免向公网转发端口。

## 源码与资产

仓库发行标签 `v3` 对应《天倾》v0.4-dev 开发版，此次发布沿用其对局和回放格式。旧版标签 `v0.2` 保持原提交。当前版本为可玩开发版，部分单位共用骨架和动作，未提供公网匹配服务。

| 路径 | 内容 |
| --- | --- |
| `dist/v3/war.js` | 固定步长模拟、3 个阵营、3 张地图、48 个技能、27 个科技节点 |
| `dist/v3/world.js`、`sculpture.js`、`drawing.js` | Three.js 战场、模型与动作、兼容绘制 |
| `dist/v3/art/`、`dist/v3/*.webp` | 图标、立绘与场景图 |
| `dist/v3/app.js`、`duel.js`、`tutorial.js` | 操作界面、双人客户端、引导 |
| `start.cjs`、`lobby.cjs` | 双人房间服务和启动入口 |
| `tools/models.cjs` | 运行 `node tools/models.cjs` 导出 66 个 GLB 至 `models/` |

Three.js 的许可文本随 [v3](dist/v3/THREE-LICENSE.txt) 和 [v0.2](dist/v0.2/lib/three-LICENSE.txt) 一同保留。

## 验证

下列命令在仓库根目录运行，使用 Node.js 内置模块。配置了 `npm run build` 的云端部署执行第一项。CloudBase 选择纯静态发布时，建议在推送前本地执行第一项。

```sh
node tests/site.cjs
node tests/war.cjs
node tests/check.cjs
node tests/verify-v4.cjs
node tests/verify-openings.cjs
node tests/verify-film.cjs
node tests/verify-lan.cjs
node tests/room-smoke.cjs
```

浏览器端到端测试另需 Playwright 和 Chromium。将环境变量 `CHROME` 设为 Chromium 可执行文件的完整路径。先按上文启动静态站点，再在另一个终端运行以下命令。双人测试会自行创建本机临时房间。

```sh
node tests/browser-site.cjs http://127.0.0.1:8000/
node tests/browser-lan.cjs
```
