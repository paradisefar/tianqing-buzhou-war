# 腾讯云自动部署《天倾》v3.3

[正式站](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/) 同时使用 CloudBase 静态托管和上海的云托管服务。网页与对战服是两次独立发布。v3.3 使用 `tq33` 协议，双方都需刷新至新版后再建房。升级前请安排维护时段，尽量避开进行中的对局。云托管单实例更新会清空内存房间。

## 对战服 tianqing-duel

1. Node.js 22 或 24 下，在仓库根目录执行以下命令。最后一步生成包含运行时依赖和许可的 Docker 构建目录。

```sh
npm --prefix server ci --ignore-scripts
node tests/cloud.cjs
node tools/stage-server.cjs
```

2. 在同一环境的云托管中选择已有的 `tianqing-duel`，从 `build/cloudrun/` 作为构建根目录发布，使用内含 Dockerfile，端口 8080，开放公网 HTTPS 和 WebSocket。当前单实例最小、最大实例数均为 1，0.5 vCPU、1 GB，常驻按量计费。不要直接横向扩容，多个实例之间尚未共享房间。建议在腾讯云设置预算及流量告警。
3. 访问 [健康检查](https://tianqing-duel-366843-12-1562608434.sh.run.tcloudbase.com/health) 确认 `version=3.3`、`protocol=tq33`，再用两个浏览器测试建房和重连。健康检查本身不验证模拟线程。服务的配置上限为 12 个房间，未验证 12 局同时运行的性能。
4. 更换域名时，从服务端将 `TQ_ORIGIN` 设为网页源（含 https，无末尾斜杠），网页端在加载 `cloud.js` 前配置 `window.TQ_SERVER='wss://自己的服务域名/duel'`。请勿在生产环境启用 `TQ_LOCAL`。未配置的其他站点只开启好友直连。无需在网页中写入腾讯云凭据。

## CloudBase 云开发 · 静态网站托管

日志中有 `CloudBase Framework Tools Installer` 时，请在 [CloudBase 静态网站托管](https://tcb.cloud.tencent.com/dev#/static-hosting) 的部署配置中设置下列参数。CloudBase 的自定义命令需要在控制台修改。仓库中的 `edgeone.json` 供 EdgeOne 使用。

### 修复「不允许的命令: echo」

打开现有 Git 部署的配置，先选框架「其他」，再删除安装命令和构建命令中的所有内容。框架切换可能会自动回填这两项。**留空指输入框内没有任何字符。** 保存后从 `main` 最新提交发起一次新部署。直接重试旧任务可能沿用出错的命令。

| 配置项 | 推荐值 |
| --- | --- |
| 仓库与分支 | `paradisefar/tianqing-buzhou-war` → `main` |
| 项目框架 | 其他（Other） |
| 目标目录 | 保留默认仓库根目录 `/` |
| 安装命令 | 清空 |
| 构建命令 | 清空 |
| 构建产物目录 | `./dist` |
| 部署路径 | 现有云应用用 `/buzhoushan2`。仅独占静态托管根目录时用 `/` |
| Node.js | 若需选择，使用 22 |

现有应用 `buzhoushan2` 的发布命令为 `tcb hosting deploy ./dist /buzhoushan2`。访问应用独立域名时直接打开根路径，不要再次追加应用名。若遇到 NoSuchKey，检查托管存储内是否存在 `buzhoushan2/index.html` 和 `buzhoushan2/v3/index.html`。

`dist/` 内已经包含完整的静态网页、脚本和游戏资源，跳过安装和构建仍可随 Git 推送自动发布。请发布整个 `dist/`，这样首页和两个版本目录都会保留。

**如需云端运行发布检查**，使用已包含 `package.json` 的最新 `main`，将安装命令改为 `npm install`，构建命令改为 `npm run build`，其余项不变。两条命令分别填写。当前没有第三方 npm 依赖，构建命令调用 `node tests/site.cjs` 校验现有产物。原始 `v3` 标签可直接静态部署，未包含这两个 npm 配置文件。

### 首次连接与验收

1. 已连接 GitHub 的站点可沿用现有项目。首次连接时，在「静态网站托管」→「新建部署」→「Git 仓库」→「个人仓库」中授权 GitHub，选中本仓库及 `main`，按上表配置后点击「部署」。
2. 打开新任务的日志。静态方式应跳过安装和构建。选择 npm 检查方式时，构建日志应包含 `OK: v3.3 and v0.2`。两种方式都要等到上传和部署成功。
3. 使用本次部署提供的访问地址打开首页，确认进入 `/v3/`，能点击「单人对战」→「进入战场」。通过标题页的「旧版 v0.2」检查 `/v0.2/`。
4. 如需自动发布，在站点部署配置中启用 Git 推送触发并选定生产分支。此后将修改推送或合并到已关联的 `main`，检查部署记录中出现相同提交的任务。静态托管只发布网页，局域网房间按 [README](../README.md) 单独启动。

[CloudBase 官方构建配置](https://docs.cloudbase.net/hosting/web-hosting-guide) · [Git 仓库部署](https://docs.cloudbase.net/hosting/web-hosting)

---

## EdgeOne Makers

使用腾讯云 EdgeOne Makers（原 EdgeOne Pages）的 GitHub 集成。首次在腾讯云绑定仓库后，向 `main` 推送或合并代码就会触发构建，检查通过后发布 `dist/`。无需配置 GitHub Actions、腾讯云密钥或环境变量。

| 发布入口 | 用途 |
| --- | --- |
| `/` | 自动进入 v3，并保留原网址的查询参数和片段 |
| `/v3/` | 《天倾 · 山海拓疆》单人、联网好友房、教学、观摩、复盘 |
| `/v0.2/` | 旧版《天倾 · 不周之战》 |

局域网双人房间依赖持续运行的 Node.js 进程，房主请按 [README](../README.md) 在本地启动。此配置只托管网页。构建期间的 Node.js 进程在检查结束后会退出。

### 1. 首次绑定 GitHub

1. 登录 [腾讯云 EdgeOne Makers 控制台](https://console.cloud.tencent.com/edgeone/makers)。首次使用按提示开通并核对所选套餐。
2. 在项目列表点「创建项目」，选择「导入已有 Git 仓库」→ GitHub。若已绑定本仓库，直接打开已有项目并检查下文的配置。
3. 在 GitHub 授权页面选择 **Only select repositories**，勾选 [paradisefar/tianqing-buzhou-war](https://github.com/paradisefar/tianqing-buzhou-war)。返回控制台，选择这个仓库。
4. 选择生产分支 `main`。Git 标签 `v3.3` 标记此次发行时的快照，后续更新跟随 `main`。
5. 根据域名备案情况选择加速区域。绑定自定义域名时，「中国大陆」和「全球」均要求工信部备案。「全球（不含中国大陆）」无需工信部备案。

### 2. 构建配置

仓库根目录的 [edgeone.json](../edgeone.json) 已定义构建命令、安装命令、Node.js 版本、输出目录和缓存响应头。文件中的同名设置优先于控制台。若导入界面要求填写，请使用下表。

| 配置项 | 填写值 |
| --- | --- |
| 项目名 | `tianqing-buzhou-war`（若已占用可自定） |
| 框架预设 | 其他 / Other |
| 根目录 | `./`（仓库根目录） |
| 安装命令 | `npm install` |
| 构建命令 | `npm run build` |
| 输出目录 | `./dist` |
| Node.js | `22.21.1` |
| 环境变量 | 留空 |

点击「开始部署」。游戏资源已入库，构建命令通过 `tests/site.cjs` 检查两个版本的文件、脚本、游戏数据和八张地图的开局。日志应出现类似下行的结果，资源数量可随版本变化。

```text
OK: v3.3 and v0.2, 117 site files, 8 maps, 48 skills, 27 research nodes, 3 paths and 15 openings.
```

### 3. 开启持续部署并验收

1. 进入「项目设置」→「环境管理」→「生产」→「编辑」，确认关联分支为 `main`，开启「自动部署」并保存。其他分支的预览部署可按需开启。
2. 打开「部署记录」，确认最新一次生产部署成功，提交号与 GitHub 上 `main` 的最新提交一致。
3. 从「项目概览」点击「预览」。确认首页出现「v3.3 开发版」，点击「单人对战」→「进入战场」，确认地图加载、单位活动且资源增加。回到标题页，点击「旧版 v0.2」核对旧版入口。
4. 下次更新时先在本地执行 `npm run build`，再将修改推送或合并到 `main`。部署记录应自动增加一条对应新提交的生产任务。

### 4. 长期访问与域名

中国大陆网络访问平台默认域名时，请使用「项目概览」生成的预览链接，链接有效期为 **3 小时**，过期可能出现 401。重新点「预览」可更新链接。不要把临时链接作为长期游戏入口。

长期分享时，在项目「域名管理」添加自己的域名并关联生产环境。按控制台提示验证所有权，在 DNS 服务商处添加腾讯云提供的 CNAME 记录，记录值以本项目实际显示为准。等待解析和 HTTPS 证书生效后，访问自定义域名的根路径及两个版本路径。

### 5. 排查与回退

| 现象 | 处理办法 |
| --- | --- |
| 导入列表里没有仓库 | 在 GitHub 的应用授权设置中把本仓库加入 EdgeOne 可访问的仓库，再刷新项目列表。 |
| 推送后没有自动部署 | 确认改动已经进入 `main`，核对生产环境自动部署开关和 GitHub 授权。只推送标签不会更新生产分支。 |
| 找不到 `tests/site.cjs` 或 `edgeone.json` | 根目录应为仓库根目录 `./`。只有输出目录指向 `./dist`。 |
| 旧版或脚本返回 404 | 检查发布内容中有两个版本目录，使用末尾带斜杠的入口，关闭将所有请求重写到首页的 SPA 规则。 |
| 默认域名返回 401 | 在「项目概览」重新生成预览链接，或使用已验证的自定义域名。 |
| 更新后异常 | 在部署记录中选取上一次正常的生产记录并「重新部署」。为避免之后的自动部署再次带入问题，在 GitHub 撤销相应改动并合并至 `main`。保留历史提交及版本标签。 |

### EdgeOne 官方文档

[导入 Git 仓库](https://pages.edgeone.ai/zh/document/importing-a-git-repository) · [构建与环境管理](https://pages.edgeone.ai/zh/document/build-guide) · [edgeone.json 配置](https://pages.edgeone.ai/zh/document/edgeone-json) · [创建与重新部署](https://pages.edgeone.ai/zh/document/create-deploys) · [域名和区域](https://pages.edgeone.ai/zh/document/domain-overview)
