# 腾讯云自动部署《天倾》v3

使用腾讯云 EdgeOne Makers（原 EdgeOne Pages）的 GitHub 集成。首次在腾讯云绑定仓库后，向 `main` 推送或合并代码就会触发构建，检查通过后发布 `dist/`。无需配置 GitHub Actions、腾讯云密钥或环境变量。

| 发布入口 | 用途 |
| --- | --- |
| `/` | 自动进入 v3，并保留原网址的查询参数和片段 |
| `/v3/` | 《天倾 · 山海拓疆》单人、教学、观摩、复盘 |
| `/v0.2/` | 旧版《天倾 · 不周之战》 |

局域网双人房间依赖持续运行的 Node.js 进程，房主请按 [README](../README.md) 在本地启动。此配置只托管网页。构建期间的 Node.js 进程在检查结束后会退出。

## 1. 首次绑定 GitHub

1. 登录 [腾讯云 EdgeOne Makers 控制台](https://console.cloud.tencent.com/edgeone/makers)。首次使用按提示开通并核对所选套餐。
2. 在项目列表点「创建项目」，选择「导入已有 Git 仓库」→ GitHub。若已绑定本仓库，直接打开已有项目并检查下文的配置。
3. 在 GitHub 授权页面选择 **Only select repositories**，勾选 [paradisefar/tianqing-buzhou-war](https://github.com/paradisefar/tianqing-buzhou-war)。返回控制台，选择这个仓库。
4. 选择生产分支 `main`。Git 标签 `v3` 标记此次发行时的快照，后续更新跟随 `main`。
5. 根据域名备案情况选择加速区域。绑定自定义域名时，「中国大陆」和「全球」均要求工信部备案。「全球（不含中国大陆）」无需工信部备案。

## 2. 构建配置

仓库根目录的 [edgeone.json](../edgeone.json) 已定义构建命令、安装命令、Node.js 版本、输出目录和缓存响应头。文件中的同名设置优先于控制台。若导入界面要求填写，请使用下表。

| 配置项 | 填写值 |
| --- | --- |
| 项目名 | `tianqing-buzhou-war`（若已占用可自定） |
| 框架预设 | 其他 / Other |
| 根目录 | `./`（仓库根目录） |
| 安装命令 | `echo no-install` |
| 构建命令 | `node tests/site.cjs` |
| 输出目录 | `./dist` |
| Node.js | `22.21.1` |
| 环境变量 | 留空 |

点击「开始部署」。游戏资源已入库，构建命令负责检查两个版本的文件、脚本、游戏数据和三张地图的开局。日志应出现类似下行的结果，资源数量可随版本变化。

```text
OK: v3 and v0.2, 89 site files, 3 maps, 48 skills and 27 research nodes.
```

## 3. 开启持续部署并验收

1. 进入「项目设置」→「环境管理」→「生产」→「编辑」，确认关联分支为 `main`，开启「自动部署」并保存。其他分支的预览部署可按需开启。
2. 打开「部署记录」，确认最新一次生产部署成功，提交号与 GitHub 上 `main` 的最新提交一致。
3. 从「项目概览」点击「预览」。确认首页出现「v3 开发版」，点击「开始对战」→「进入战场」，确认地图加载、单位活动且资源增加。回到标题页，点击「旧版 v0.2」核对旧版入口。
4. 下次更新时先在本地执行 `node tests/site.cjs`，再将修改推送或合并到 `main`。部署记录应自动增加一条对应新提交的生产任务。

## 4. 长期访问与域名

中国大陆网络访问平台默认域名时，请使用「项目概览」生成的预览链接，链接有效期为 **3 小时**，过期可能出现 401。重新点「预览」可更新链接。不要把临时链接作为长期游戏入口。

长期分享时，在项目「域名管理」添加自己的域名并关联生产环境。按控制台提示验证所有权，在 DNS 服务商处添加腾讯云提供的 CNAME 记录，记录值以本项目实际显示为准。等待解析和 HTTPS 证书生效后，访问自定义域名的根路径及两个版本路径。

## 5. 排查与回退

| 现象 | 处理办法 |
| --- | --- |
| 导入列表里没有仓库 | 在 GitHub 的应用授权设置中把本仓库加入 EdgeOne 可访问的仓库，再刷新项目列表。 |
| 推送后没有自动部署 | 确认改动已经进入 `main`，核对生产环境自动部署开关和 GitHub 授权。只推送标签不会更新生产分支。 |
| 找不到 `tests/site.cjs` 或 `edgeone.json` | 根目录应为仓库根目录 `./`。只有输出目录指向 `./dist`。 |
| 旧版或脚本返回 404 | 检查发布内容中有两个版本目录，使用末尾带斜杠的入口，关闭将所有请求重写到首页的 SPA 规则。 |
| 默认域名返回 401 | 在「项目概览」重新生成预览链接，或使用已验证的自定义域名。 |
| 更新后异常 | 在部署记录中选取上一次正常的生产记录并「重新部署」。为避免之后的自动部署再次带入问题，在 GitHub 撤销相应改动并合并至 `main`。保留历史提交及版本标签。 |

## 腾讯云官方文档

[导入 Git 仓库](https://pages.edgeone.ai/zh/document/importing-a-git-repository) · [构建与环境管理](https://pages.edgeone.ai/zh/document/build-guide) · [edgeone.json 配置](https://pages.edgeone.ai/zh/document/edgeone-json) · [创建与重新部署](https://pages.edgeone.ai/zh/document/create-deploys) · [域名和区域](https://pages.edgeone.ai/zh/document/domain-overview)
