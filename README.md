## 天倾 · 山海拓疆 v3.2 性能开发版

[进入游戏](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/) · [400 人团战测试](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v3/?stress=400) · [完整测试报告](https://github.com/paradisefar/tianqing-buzhou-war/blob/v3.2/docs/v3.2.md)

- 在「联网对战」中选择「创建云端房间」，将房间码或邀请链接发给好友。上海服务器裁决，支持 60 秒内重连。仍可选择好友直连。当前仅支持邀请制双人对战。
- 战场按 F3 查看性能数据。地形与深度缓存、中远景共用动作姿势、异步寻路、WebAssembly 索敌和增量快照减少开销。主场景保留 WebGL，支持的设备可用 WebGPU 绘制战争迷雾。
- 标题页「性能测试」可选 100、200、400 或 800 人。400 人固定镜头对照中，平均绘制调用从 289 降到 50.25，单步模拟 P95 从 13.78 降到 7.51 毫秒。测试机只有软件渲染，显示帧率为 0.55 → 0.86 FPS，尚未验证硬件加速下稳定 60 FPS。
- 云端服务和静态网页分别发布。正式站已通过两个独立浏览器会话的云端建房、施放战技、重连、结算、回放、再战和退出检查。107 个线上文件逐字节核对通过。

## 下载

| 文件 | 使用方式 |
| --- | --- |
| [便携联机版](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.2/Tianqing-v3.2-portable.zip) | 两台电脑分别解压，用 Python 3 运行 `python play.py` 或 `python3 play.py`，使用好友直连 |
| [离线单人版](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.2/Tianqing-v3.2-solo.zip) | 解压后用浏览器打开 HTML |
| [网页部署包](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.2/Tianqing-v3.2-web.zip) | 静态站点 107 个文件，其他域名需另配独立云端服务 |
| [模型资源包](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.2/Tianqing-v3.2-models.zip) | 66 个 GLB 及中文索引，已验证 Blender 导入 |
| [v3.2 源码](https://github.com/paradisefar/tianqing-buzhou-war/archive/refs/tags/v3.2.zip) | 游戏代码、图像、对战服、模型生成器、打包和测试工具 |

[文件校验值](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.2/SHA256SUMS.txt) · [联网指南](https://github.com/paradisefar/tianqing-buzhou-war/blob/v3.2/docs/online.md) · [CloudBase 部署](https://github.com/paradisefar/tianqing-buzhou-war/blob/v3.2/docs/tencent-cloud.md) · [v3.1 历史版本](https://github.com/paradisefar/tianqing-buzhou-war/releases/tag/v3.1)
