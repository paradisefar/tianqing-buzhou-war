# 天倾 v3.3 · 联网对战

双方请刷新至 v3.3 后新建房间。新版本使用 `tq33` 协议，默认 1× 为新版标准节奏。房间倒计时和断线保护按现实时间计算。

## 腾讯云双人房

双方打开[正式站](https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/)。一方点「联网对战」→「创建云端房间」，私下分享邀请链接或十位房间码。另一方点「加入房间」。两人选好阵营并准备后倒计时开战。房间码以 C 开头时，游戏会连接上海的云托管服务。两种房间使用同一套大厅和操作方式，不能跨模式加入同一局。当前为邀请制双人对战，未开放自动匹配或排位。

- 云端房间使用 WSS。服务器运行模拟、校验指令、按视野分发快照。云端房间无需 PeerJS、TURN 或本地端口映射。
- 断线请保留原标签页，等待自动重连。必要时在原标签页用邀请链接重新加入。对局中断线超过 60 秒可能判负。服务器重启或升级会丢失内存中的房间。对战服满载时可选「好友直连」另开一局。
- 便携版和未配置对战服的其他站点只提供好友直连。自建云端服务见[腾讯云部署](tencent-cloud.md)。

## 便携联机版

使用 `Tianqing-v3.3-portable.zip` 时，两人分别解压，用 Python 3 在各自解压目录执行 `python play.py`（macOS 或 Linux 可用 `python3 play.py`）。游戏将自动在浏览器打开。保留启动窗口，房主点击「联网对战」→「创建房间」→「复制房间码」。好友只需在自己的游戏中输入十位房间码。请勿分享本机网址。选族和准备的操作与网页版一致。

## 网页版好友直连

1. 两位玩家用支持 WebRTC 和 Web Worker 的现代浏览器，打开同一个 HTTPS 游戏地址。桌面测试也可以用 `http://127.0.0.1`。单独提供的 solo 离线版只支持单人。
2. 房主点「联网对战」→「好友直连」（纯静态副本显示「创建房间」）。点击「复制邀请链接」发给好友，也可只告知对方十位房间码。请保持房主页面开启。
3. 好友打开链接后点「加入房间」，也可以直接在「联网对战」输入房间码或粘贴整条链接。房间只容纳两人。双方可选同族，地图、胜法、视野、开局速度由房主设置。
4. 两人点「准备」后倒计时四秒。改动设置会取消准备。按 P 或点暂停按钮可暂停、继续或认负。结算后可另页复盘，或双方各自返回大厅继续选族。房主点击「解散房间」关闭本次会话。

当前支持好友私房邀请。没有公开房间列表、陌生人匹配或排位系统。请勿公开分享邀请链接。使用这类浏览器直连时，信令和穿透服务会处理连接元数据，对手可能得知你的网络地址。

## 好友直连的连接与恢复

- 建房和加入时才加载本地随包附带的 [PeerJS 1.5.5](https://www.npmjs.com/package/peerjs/v/1.5.5) 客户端及联机模块。[MIT 许可](../dist/v3/PEERJS-LICENSE.txt) 随包保留。默认使用 PeerJS 公共 WSS 信令和该版本内置的 STUN / TURN 配置。静态部署只需完整的 `dist/`，无需在 CloudBase 静态站点运行 Node.js。
- 房间码由浏览器随机生成。邀请链接把它放在 `#duel=…` 片段中，配对时使用带版本前缀的摘要作为信令标识。对局数据通过 WebRTC 的可靠有序数据通道传输，浏览器支持时对较大快照压缩。若双方无法直接连接，可能使用 TURN 中继。公共服务可用性、跨地区延迟和网络穿透成功率没有保证。
- 房主在专用 Web Worker 运行对局逻辑，按玩家视野过滤快照，校验席位与指令序号。访客只提交指令。房主可以控制自己的浏览器，适合好友约战。若要做排位赛，需要独立可信的服务器裁决。
- 对局中断线后会暂停并尝试重连。访客请保留原标签页和浏览器会话，以便复用席位。需要重载时，仍在原标签页打开邀请链接再点「加入房间」。对战中连续掉线超过 60 秒由仍在运行的房主判负。大厅离线空席约 45 秒后释放。房主关闭、刷新或浏览器回收页面会丢失局内状态。后台标签页若被系统限速，对局可能卡顿。
- 如果提示找不到房间，先核对房间码和房主页面。若提示信令超时，确认浏览器与网络可访问所用的 WSS 服务。若能建房却不能直连，可换网络或配置下方的 TURN 中继。纯局域网环境还可按 [README](../README.md) 运行原 Node.js 大厅。

## 好友直连的运维选项

默认配置开箱即可使用。需要自建时可在网页加载 `duel.js` 前，通过站点自己的脚本设置 `window.TQ_PEER_OPTIONS`，也可直接在 `dist/v3/online.js` 的开头配置。所有玩家须使用同一信令服务。允许传入选项对象，或返回选项对象的异步函数。

### 自建信令

在常驻服务中安装 [PeerServer](https://github.com/peers/peerjs-server)。例如用 `npx --yes --package peer@1.0.2 peerjs --port 9000 --path /tq` 启动，在 HTTPS 反向代理中将 `/tq/` 原样转发到该服务并支持 WebSocket 升级。为域名配置有效证书和限流。静态托管自身不运行该进程。

仅替换信令可写为

```js
window.TQ_PEER_OPTIONS = {
  host: 'signal.example.com', port: 443, path: '/tq', secure: true
};
```

### 自建 TURN

1. 在有公网地址的服务器安装 [coturn](https://github.com/coturn/coturn)。设置域名、有效 TLS 证书、`realm`、`use-auth-secret`、服务端私有的 `static-auth-secret`，以及受限的转发端口范围。按需启用 3478 UDP/TCP 和 5349 TLS/TCP，并允许所设的中继端口。云主机处于 NAT 后时还需正确配置外网地址映射。遵循 coturn 官方部署文档，禁止匿名中继、内网和回环目的地址，设置配额和费用告警。
2. 在可信后端为已授权玩家签发限时 TURN 凭据。用户名使用带过期时间戳的标识，凭据按 coturn TURN REST API 计算。有效时间应覆盖预期局长。同源 HTTPS 接口返回 JSON，例如 `{"username":"临时用户名","credential":"限时凭据"}`。限制请求频率，返回 `Cache-Control: no-store`，密钥只留在服务端。
3. 在配置函数中取得凭据。例如下面的 `/api/turn` 需要由站点运营方提供，示例域名要换成真实服务地址。若继续使用默认信令，只需保留返回对象中的 `config`。

```js
window.TQ_PEER_OPTIONS = async () => {
  const response = await fetch('/api/turn', {cache:'no-store'});
  if (!response.ok) throw new Error('暂时无法取得中继凭据');
  const {username, credential} = await response.json();
  return {
    host:'signal.example.com', port:443, path:'/tq', secure:true,
    config:{
      iceServers:[
        {urls:'stun:turn.example.com:3478'},
        {urls:['turn:turn.example.com:3478?transport=udp',
               'turn:turn.example.com:3478?transport=tcp',
               'turns:turn.example.com:5349?transport=tcp'], username, credential}
      ]
    }
  };
};
```

若要求仅经中继连接，可在 `config` 加 `iceTransportPolicy:'relay'`。此时所有游戏流量都经 TURN，需考虑带宽成本和可用性。

## 集成测试

[测试脚本](../tests/browser-online.cjs) 需要 Chromium、Playwright 以及本地信令测试用的 `peer@1.0.2`。请在测试环境中运行，不需要将这些依赖部署到静态站点。Linux 参考命令如下。

```sh
npm install --no-save --package-lock=false playwright peer@1.0.2
CHROME=/usr/bin/chromium node tests/browser-online.cjs
```

默认在本机临时端口托管游戏和 PeerServer，打开两个独立浏览器上下文并通过真实的 RTCDataChannel 建立会话。依次核验复制链接、选族和地图、倒计时、双方技能回执、强制断流与重连、认负、另页复盘、重返大厅和离开房间。截图输出到 `evidence/`。

如果运行环境限制直接 UDP，可以准备隔离的本机 coturn 测试实例。下方的回环选项和固定测试账号仅供本机回归，禁止用于公网部署。只监听 127.0.0.1、阻止其他地址，并只允许本机测试端口。

```sh
turnserver -n --listening-ip=127.0.0.1 --relay-ip=127.0.0.1 \
  --listening-port=35472 --no-tls --no-dtls --no-udp --lt-cred-mech \
  --realm=local-test --user=local:testOnly --allow-loopback-peers \
  --denied-peer-ip=127.0.0.2-255.255.255.255 --no-cli --no-multicast-peers \
  --min-port=49540 --max-port=49560 --relay-threads=1 \
  --pidfile="$PWD/coturn-test.pid" --log-file=stdout --userdb="$PWD/turn-test.sqlite"
```

另开一个终端执行 `TQ_TEST_LOCAL_TURN=1 node tests/browser-online.cjs`。测试会强制走本机 TCP TURN，并从 WebRTC 统计确认实际选中的中继候选。用完请关闭本机测试服务器。

| 可选环境变量 | 行为 |
| --- | --- |
| `TQ_PORTABLE=1` | 先运行 `python3 tools/portable.py`。测试便携版的房间码邀请、双端操作、重连和复盘，使用公网信令。 |
| `TQ_TEST_PUBLIC_SIGNAL=1` | 使用两个临时标识经过公网 PeerJS 服务交换配对信息，游戏页仍由本机提供。 |
| `TQ_TEST_TENCENT=https://你的应用.webapps.tcloudbase.com` | 使用本作已部署的 CloudBase HTTPS 页面和公网信令，跳过本机页面服务。 |
| `TQ_TEST_LOCAL_TURN=1` | 仅测试时把 ICE 指向本机中继，可与以上任一变量组合。 |

本机中继复测可确认浏览器通道、压缩和对局逻辑是否联通。实际异地延迟、运营商 NAT 穿透和公共 TURN 质量还需要两台不同网络的设备验证。
