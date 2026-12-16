# 天倾 · 中渡风雷 v4.0 先行版

[直接试玩](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v4/) · [实机画面与测试结论](docs/v4.0.md) · [游戏包、Blender 工程及 66 个模型](https://github.com/paradisefar/tianqing-buzhou-war/tree/downloads/v4.0) · [500 人压力测试](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v4/?stress=500)

进入「中渡之战」，指挥百人过河。1 到 4 选队，右键移动，A 后左键进攻，D 使用战技。守住中渡 45 秒或击溃敌方守军。常规对局保留八张地图、三个阵营和云端双人房。

![中渡实机](docs/images/v4/contact.jpg)

本分支的游戏位于 `dist/v4/`。运行 `python3 tools/play4.py` 即可本机试玩。服务器仍使用 v3.3 兼容协议，根网址保留旧版。主渲染为 WebGL2，WebGPU 用于部分特效和迷雾。云端工作机仅有软件渲染，硬件 60 FPS 目标尚未通过验收。

---

以下为 v3.3 发布说明。运行和打包 v4 请使用上方链接中的新版说明。

# 天倾 · 山海拓疆 v3.3

选择娲皇氏、共工氏或帝俊氏，在八处山海战场经营本营、争夺据点。可以与电脑交战，也可以邀请好友进行一对一对战。

[进入腾讯云正式站](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/) · [400 人性能测试](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v3/?stress=400) · [下载便携联机版](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.3/Tianqing-v3.3-portable.zip) · [单人版、部署包、模型与原声](https://github.com/paradisefar/tianqing-buzhou-war/tree/downloads/v3.3)

[双人房间与网络要求](docs/online.md) · [开局定策与 48 项战技](docs/tactics.md) · [腾讯云部署](docs/tencent-cloud.md) · [实机截图与验证记录](docs/v3.3.md)

新局默认 1×。对局时钟每秒走一秒，采集、行军、战斗与研究相当于 v3.2 的 0.25×。步态、挥击和瞬时光效独立播放。点击页面启动声音，进入交战后可听到配器变化。

![八张战场可选，每张都有玩法说明](docs/images/regions.jpg)

## 便携版约战

双方各自在电脑上解压便携联机包，在解压目录用 Python 3 运行 `python play.py`（macOS 或 Linux 用 `python3 play.py`）。保留启动窗口，游戏会在本机浏览器打开。房主创建房间后只发十位房间码，好友在自己电脑的「联网对战」中输入。启动脚本只监听本机，无需设置端口映射。

从源码生成便携版时，在仓库根目录依次运行 `python3 tools/portable.py` 和 `python3 tools/play.py`。生成的 `build/Tianqing-v3.3.html` 与 `tools/play.py` 也可放在同一目录中使用。

## 第一局

- **单人对战**　点击「单人对战」，选择阵营、地图和规则，点击「进入战场」。点右上角「开局定策」选择路线和开局指引。凿井适合扩矿，先登适合抢点，问天适合攀升科技。完成路线目标后有两项进阶可选。
- **联网对战**　打开正式站，选择「联网对战」→「创建云端房间」。私下发给好友邀请链接或十位房间码。两人选族、准备后开战。服务器负责裁决，可在掉线后 60 秒内重连。另可选「好友直连」，此时由房主浏览器模拟，房主关页房间即解散。
- **性能测试**　标题页选 100、200、400 或 800 人。战斗中按 F3 查看帧时间和绘制统计。默认自动画质，可手动固定高、低档。当前压力测试使用软件渲染，尚未验证真机稳定 60 FPS。
- **山海图录**　点击单位头像，拖动旋转，滚轮缩放观察甲片与兽纹。切换静立、行进和施术可查看动作。
- **观摩与复盘**　标题页可观摩示范局，结算后可复盘。在新版中播放早期录像，结果可能因技能规则变化而不同。

| 操作 | 键鼠 |
| --- | --- |
| 选中与下令 | 左键点选或框选己方，点击空地、矿点或敌方清空选择 |
| 撤离与进攻 | 右键点地移动，途中不接敌。右键敌方集火，A 后左键点地沿途接战。Shift 追加指令 |
| 全屏 | 第一次点击战场时申请锁定鼠标。触碰信息栏下沿向上卷屏，F8 释放或再次锁定 |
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
| 静态托管 | 发布完整的 `dist/`。首页进入 `/v3/`，旧版在 `/v0.2/`。历次版本由 Git 标签保留。自建云端房间需另行部署对战服 |
| 离线单人 | 运行 `python3 tools/pack.py`，用浏览器打开生成的 `build/Tianqing-v3.html`。无需联网，未包含双人模块 |
| 局域网双人 | 房主安装 Node.js 22 或 24，运行 `node lobby.cjs`，或使用 Windows 的 `start.cmd`、macOS 的 `start.command`。房主先打开终端显示的本机网址，再把含局域网 IP、端口和房间号的完整网址交给同一网络的朋友。按 Ctrl+C 关闭，仅在可信局域网使用 |
| 原声导出 | 安装 Playwright、Chromium 和 FFmpeg 后运行 `node tools/score.cjs`，在 `build/music/` 取得九首 MP3 |
| 模型导出 | 运行 `node tools/models.cjs`，在 `models/` 取得 66 个带骨架动作的 GLB 文件和模型索引 |

## 开发

| 路径 | 内容 |
| --- | --- |
| `dist/v3/war.js` | 固定步长模拟，3 个阵营、48 个战技、27 个传承节点、3 条开局定策与 6 个进阶选择 |
| `dist/v3/world.js`、`terrain.js` | 战场相机、地形和逆投影、水面与环境 |
| `dist/v3/sculpture.js`、`legion.js` | 形体、动画、材质、三档细节、骨骼纹理与 GPU 实例绘制 |
| `dist/v3/score.js`、`splendor.js`、`drawing.js`、`art/` | 特效、音效、兼容绘制与图像资产 |
| `dist/v3/app.js`、`cursor.js`、`tactics.css` | 操作界面、混编技能、科技与开局指引 |
| `dist/v3/duel.js`、`online.js`、`authority.js`、`host-worker.js` | 大厅、联网传输、双人模拟与房主工作线程 |
| `engine/combat.rs`、`kernel.js`、`routes-worker.js` | Rust/WASM 索敌内核、异步队伍寻路 |
| `backdrop.js`、`mist-gpu.js`、`meter.js`、`benchmark.js` | 地形缓存、WebGPU 战争迷雾、帧统计与压力测试 |
| `server/main.cjs`、`dist/v3/cloud.js`、`wire.js` | 云托管 WebSocket 对战服、重连、增量快照 |
| `start.cjs`、`lobby.cjs` | 局域网服务和启动入口 |

运行 `npm install` 和 `npm run build` 可检查站点产物。静态站点不需要安装依赖。独立对战服使用 `npm --prefix server ci`。浏览器测试另需 Playwright、Chromium，搭建测试信令服务需 PeerServer。完整命令见 [验证记录](docs/v3.3.md)。

随包保留 [Three.js v3 许可](dist/v3/THREE-LICENSE.txt)、[旧版 Three.js 许可](dist/v0.2/lib/three-LICENSE.txt) 与 [PeerJS 许可](dist/v3/PEERJS-LICENSE.txt)。
