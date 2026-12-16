## 天倾 · 山海拓疆 v3.3 八荒新境 · 开发版

[进入游戏](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/) · [400 人团战测试](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v3/?stress=400) · [完整测试报告](https://github.com/paradisefar/tianqing-buzhou-war/blob/v3.3/docs/v3.3.md)

- 请双方刷新后新建房间。默认 1× 时钟每秒走一秒，采集、生产、行军和战技采用上一版 0.25× 的节奏。步态与瞬时特效按独立时钟播放。
- 左键选择或框选，点空处清空。右键点地脱战移动，右键点敌军集火。A 后左键进攻，选战技后左键指定目标。全屏首次点击战场时申请锁定指针，向上推到信息栏下沿卷屏，F8 释放或重锁。
- 新增归墟海眼、祝融裂谷、青丘夜樱、流沙故都和雷泽悬峰。八张地图各有主题音乐。图录可放大看甲片、羽翼、披帛与金属反光。
- 528 条寻路检查、288 组双人组合和 66 个 Blender 模型导入通过。400 人单步模拟 P95 为 7.53 毫秒。测试机只有软件渲染，实测 0.8 FPS，尚未验证独显 60 FPS 和 Windows Edge 全屏菜单。

## 线上验收

网页 buzhoushan2-005 与对战服 tianqing-duel-002 已发布。服务器使用 tq33 协议，保留原有单实例配置。正式站的 117 个文件与发布包一致。延迟加载界面脚本时，音乐会等待用户激活音频后再播放。

两个独立的浏览器会话在青丘夜樱验证了云端建房、双方施法、重连、认负结算、回放、再战和退出。另已验证便携版双人直连、离线单人开局与线上全屏锁定、向上卷屏及释放操作。

## 下载

| 文件 | 使用方式 |
| --- | --- |
| [便携联机版](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.3/Tianqing-v3.3-portable.zip) | 两台电脑分别解压，用 Python 3 运行 `python play.py` 或 `python3 play.py`，使用好友直连 |
| [离线单人版](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.3/Tianqing-v3.3-solo.zip) | 解压后用浏览器打开 HTML |
| [网页部署包](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.3/Tianqing-v3.3-web.zip) | 静态站点 117 个文件，其他域名需另配独立云端服务 |
| [模型资源包](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.3/Tianqing-v3.3-models.zip) | 66 个 GLB 及中文索引，已验证 Blender 导入 |
| [原声音乐](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.3/Tianqing-v3.3-music.zip) | 序曲与八首战场主题曲，MP3 格式 |
| [v3.3 源码](https://github.com/paradisefar/tianqing-buzhou-war/archive/refs/tags/v3.3.zip) | 游戏代码、图像、对战服、模型生成器、打包和测试工具 |

[文件校验值](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/downloads/v3.3/SHA256SUMS.txt) · [联网指南](https://github.com/paradisefar/tianqing-buzhou-war/blob/v3.3/docs/online.md) · [CloudBase 部署](https://github.com/paradisefar/tianqing-buzhou-war/blob/v3.3/docs/tencent-cloud.md) · [v3.2 历史版本](https://github.com/paradisefar/tianqing-buzhou-war/releases/tag/v3.2)
