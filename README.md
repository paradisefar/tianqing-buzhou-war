# 天倾 · 山海拓疆 v3.1

选择娲皇氏、共工氏或帝俊氏，在不周川、昆仑隘、扶桑野经营本营、争夺据点。可以与电脑交战，也可以邀请好友进行一对一对战。

[下载便携联机版](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.1/Tianqing-v3.1-portable.zip) · [单人版、部署包及模型](https://github.com/paradisefar/tianqing-buzhou-war/tree/downloads/v3.1)

[双人房间与网络要求](docs/online.md) · [开局定策与 48 项战技](docs/tactics.md) · [腾讯云部署](docs/tencent-cloud.md) · [实机截图与验证记录](docs/v3.1.md)

![娲皇氏在不周川开局，左下方显示混编部队的三项战技](docs/images/field.jpg)

## 便携版约战

双方各自在电脑上解压便携联机包，在解压目录用 Python 3 运行 `python play.py`（macOS 或 Linux 用 `python3 play.py`）。保留启动窗口，游戏会在本机浏览器打开。房主创建房间后只发十位房间码，好友在自己电脑的「联网对战」中输入。启动脚本只监听本机，无需设置端口映射。

从源码生成便携版时，在仓库根目录依次运行 `python3 tools/portable.py` 和 `python3 tools/play.py`。生成的 `build/Tianqing-v3.1.html` 与 `tools/play.py` 也可放在同一目录中使用。

## 第一局

- **单人对战**　点击「单人对战」，选择阵营、地图和规则，点击「进入战场」。点右上角「开局定策」选择路线和开局指引。凿井适合扩矿，先登适合抢点，问天适合攀升科技。完成路线目标后有两项进阶可选。
- **联网对战**　双方打开同一 HTTPS 站点。房主点击「联网对战」→「创建房间」，将邀请链接或十位房间码私下发给好友。好友加入后双方选择阵营并准备。房主的浏览器负责对局，关掉房主页面会解散房间。使用 PeerJS 公共信令和 WebRTC，适合可信好友约战。部分网络需要另配 TURN 中继。
- **山海图录**　点击单位头像，拖动模型观察装备与轮廓。切换静立、行进和施术可查看动作。
- **观摩与复盘**　标题页可观摩示范局，结算后可复盘。在新版中播放早期录像，结果可能因技能规则变化而不同。

| 操作 | 键鼠 |
| --- | --- |
| 选中与下令 | 左键点选或框选，右键下令，Shift 追加指令 |
| 视角 | 方向键平移、滚轮缩放、逗号和句号旋转、斜杠回正 |
| 近景 | 选中单位按 F2 或点相机图标，再按一次恢复战术视角 |
| 调度 | 空格回本营，I 选闲工，N 开全图，Ctrl + 数字编队 |
| 战技 | 点左下角技能图标，D 施放第一格，Shift + Q、W 等选择其它格。悬停或触屏长按查看连招 |
| 生产与战斗 | B 营建，V 研习，K 精锐，F 神通，P 暂停 |

## 本地运行和发布

在仓库根目录运行以下命令，然后打开 <http://127.0.0.1:8000/>。推荐在电脑上使用开启硬件加速的现代浏览器。无法创建所需 WebGL 环境时会尝试兼容视图。

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

| 模式 | 使用方法 |
| --- | --- |
| 静态托管 | 发布完整的 `dist/`。首页进入 `/v3/`，旧版在 `/v0.2/`。Git 标签 `v3.1`、`v3`、`v0.2` 分别保留三个版本 |
| 离线单人 | 运行 `python3 tools/pack.py`，用浏览器打开生成的 `build/Tianqing-v3.html`。无需联网，未包含双人模块 |
| 局域网双人 | 房主安装 Node.js 22 或 24，运行 `node lobby.cjs`，或使用 Windows 的 `start.cmd`、macOS 的 `start.command`。房主先打开终端显示的本机网址，再把含局域网 IP、端口和房间号的完整网址交给同一网络的朋友。按 Ctrl+C 关闭，仅在可信局域网使用 |
| 模型导出 | 运行 `node tools/models.cjs`，在 `models/` 取得 66 个带骨架动作的 GLB 文件和模型索引 |

## 开发

| 路径 | 内容 |
| --- | --- |
| `dist/v3/war.js` | 固定步长模拟，3 个阵营、48 个战技、27 个传承节点、3 条开局定策与 6 个进阶选择 |
| `dist/v3/world.js`、`terrain.js` | 战场相机、地形和逆投影、水面与环境 |
| `dist/v3/sculpture.js`、`legion.js` | 形体、动画、材质、三档细节、骨骼纹理与 GPU 实例绘制 |
| `dist/v3/splendor.js`、`drawing.js`、`art/` | 特效、音效、兼容绘制与图像资产 |
| `dist/v3/app.js`、`tactics.css` | 操作界面、混编技能、科技与开局指引 |
| `dist/v3/duel.js`、`online.js`、`authority.js`、`host-worker.js` | 大厅、联网传输、双人模拟与房主工作线程 |
| `start.cjs`、`lobby.cjs` | 局域网服务和启动入口 |

运行 `npm install` 和 `npm run build` 可检查站点产物。游戏部署不依赖额外的 npm 库。浏览器测试另需 Playwright、Chromium，搭建测试信令服务需 PeerServer。完整命令见 [验证记录](docs/v3.1.md)。

随包保留 [Three.js v3 许可](dist/v3/THREE-LICENSE.txt)、[旧版 Three.js 许可](dist/v0.2/lib/three-LICENSE.txt) 与 [PeerJS 许可](dist/v3/PEERJS-LICENSE.txt)。
