# 天倾 v5.1 Beta 1 · 造化工坊

[游戏](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v51/) · [造化工坊](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v51/studio/) · [下载 Windows x64 版](https://raw.githubusercontent.com/paradisefar/tianqing-buzhou-war/e09da62c935d9afa730465263fdffa84e4a281b7/v5.1/Tianqing-v5.1-win-x64.zip) · [使用及测试说明](docs/v5.1.md)

- 工坊提供三族 27 个兵种的属性、战技与克制编辑，以及研究与传承配置。
- 全局控制可改人口、经济、18 套建筑参数、对局规则和首页显示项。调整首页时可以直接看到真实菜单。
- [全局控制 → 速度倍率](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v51/studio/#rates) 可统一调整 24 个战斗兵种的移速、攻速、技能冷却和前摇时长，以及锁定鼠标灵敏度和边缘移屏速度。
- 用相同种子对比已发布版与草稿，可选择等人数、等灵玉或完整 AI 模拟。可进入试玩、导出报告。
- 发布和回滚须使用管理员密钥。新规则只应用到新对局，新房间的两个席位共享一个规则版本。
- Windows 解压后运行 `Start.cmd`。本机首次启动自动生成 `build/local51/studio.key`。它仅用于本机服务。

线上已发布 [R6 技能计时与鼠标更新](docs/v5.1.md)。Windows 下载包和 Beta 1 标签保留首次发布时的版本。旧站和旧版对战服务独立运行。本版没有新的千人 60 FPS 验收结论。

Windows 包 SHA-256 为 `8e3e6cd8418a2d5e0c6bbeb1bf19e050b502a8fc24f01356784b4ef25f7733f0`。解压服务在 Linux 上验证，Windows 启动脚本待真机验证。

![工坊兵种编辑与三维预览](docs/images/v51/studio51.jpg)

## 从源码启动

使用 Node.js 22 或 24。在源码根目录运行以下命令。

```sh
npm ci --prefix server
node server/local.cjs
```

打开 [本机工坊](http://127.0.0.1:18551/v51/studio/) 或 [本机游戏](http://127.0.0.1:18551/v51/)。云端管理密钥不包含在源码和离线包中。查阅 [测试数据](docs/v5.1-tests.json) 与 [44 场自动试炼明细](docs/v5.1-trials.json)。

## 保留版本

- [v5.0](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v5/)
- [v4.1](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v41/)
- [v4.0](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v4/)
- [v3.3](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v3/)
