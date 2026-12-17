# 天倾 · 昆仑千军 v5.0 Alpha 1

[进入 v5.0](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v5/) · [千人压力测试](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v5/?stress=1000) · [离线游戏和模型包](https://github.com/paradisefar/tianqing-buzhou-war/releases/tag/v5.0.0-alpha.1) · [引擎、画面对照和复测方法](docs/v5.0.md) · [原始数据](docs/v5.0-tests.json)

在主菜单点 **千军争渡**，指挥 500 名娲皇氏部众迎战 500 名共工氏守军。持续控制天门 45 秒或全歼对军即可获胜。按 1 到 4 选队，右键行军，A 后左键进攻，H 驻守，D 战技，F 补天。按 F3 查看性能。

![千军争渡实机画面，软件渲染](docs/images/v5/pass5.jpg)

千军争渡是单机固定战局。首页「联网对战」仍使用常规双人规则，可建房并分享邀请。经济、研究、八张地图、兵种克制、演武场、中渡之战和上局回放均保留。操作与配兵可查 [v4.1 玩法说明](docs/v4.1.md)。

**性能验收尚未达到千人稳定 60 FPS。** 千人模拟的单步中位耗时从 19.76 ms 降至 4.76 ms。云端工作机仅有软件光栅化，1280 × 553 战场的动态千人测试从 1.7 FPS 到 1.9 FPS。独显表现待测。

本分支的游戏入口是 `dist/v5/index.html`。在源码根目录运行 `python3 tools/play4.py` 启动本机游戏。离线下载包请解压后运行 `python3 play.py`，Windows 也可双击「启动游戏.cmd」。两种方式都需要 Python 3.8 或更高版本。

## 保留版本

- [v4.1](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v41/) · [源码](https://github.com/paradisefar/tianqing-buzhou-war/tree/v4.1)
- [v4.0](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v4/) · [源码](https://github.com/paradisefar/tianqing-buzhou-war/tree/v4.0)
- [v3.3](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v3/) · [主分支](https://github.com/paradisefar/tianqing-buzhou-war/tree/main)
