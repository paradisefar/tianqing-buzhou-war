## 《天倾 · 山海拓疆》v3.1 开发版

- 主界面增加「联网对战」。创建私人房间，将邀请链接或房间码发给好友，双方选好阵营后准备开战。需要 HTTPS 或本机 localhost，房主需保持页面打开。默认依赖 PeerJS 公共信令和 WebRTC，部分网络需要配置 TURN。
- 混编小队可直接施放各兵种的主动技。48 项技能单独配图，其中 28 项有条件二段。加入三条定策、六项进阶和 15 套可逐步操作的开局指引。
- 重制三张地图、66 个角色和建筑模型。近看按 F2，战场用小型短标显示选中状态。提供三档模型细节与 GPU 实例绘制。

## 下载

| 文件 | 用法 |
| --- | --- |
| [Tianqing-v3.1-portable.zip](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.1/Tianqing-v3.1-portable.zip) | 两台电脑分别解压，用 Python 3 运行 `python play.py` 或 `python3 play.py`，在「联网对战」中分享十位房间码 |
| [Tianqing-v3.1-solo.zip](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.1/Tianqing-v3.1-solo.zip) | 解压后双击 HTML，离线游玩单人版 |
| [Tianqing-v3.1-web.zip](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.1/Tianqing-v3.1-web.zip) | 99 个生产文件，可直接部署到静态站点。压缩包根部即有 index.html，其余为 v3 和 v0.2 等目录 |
| [Tianqing-v3.1-models.zip](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.1/Tianqing-v3.1-models.zip) | 66 个 GLB 模型及中文索引，可在 Blender 中查看 |
| [完整源码与便携打包工具](https://github.com/paradisefar/tianqing-buzhou-war/archive/refs/heads/main.zip) | 下载完整源码、图像、服务器、模型生成器和测试工具 |

[下载目录](https://github.com/paradisefar/tianqing-buzhou-war/tree/downloads/v3.1) · [SHA-256](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.1/SHA256SUMS.txt) · [实机截图和测试](https://github.com/paradisefar/tianqing-buzhou-war/blob/v3.1/docs/v3.1.md) · [联机指南](https://github.com/paradisefar/tianqing-buzhou-war/blob/main/docs/online.md) · [定策与技能表](https://github.com/paradisefar/tianqing-buzhou-war/blob/v3.1/docs/tactics.md)

本版为可玩的风格化 3D 开发版。双人测试使用独立浏览器会话与本机 TCP TURN，尚未验证异地跨运营商连接质量或独立显卡的实际帧率。
