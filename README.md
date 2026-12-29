# QQ ↔ DeepSeek Harness 桥接

> **想参与或报告问题？** → [CONTRIBUTING.md](CONTRIBUTING.md)（分支/测试/PR 流程）· [SECURITY.md](SECURITY.md)（漏洞怎么私下报）
> **维护模式（2026-10-31 起）**：本仓库**独立维护**，不以「追平上游」为目标。上游只作为安全与技术情报来源，有价值的修复按 [docs/UPSTREAM-SECURITY-REGISTER.md](docs/UPSTREAM-SECURITY-REGISTER.md) 登记后**定向移植**。

> ✅ **Official 通道（QQ 官方机器人）已验证可用**（2026-11-02）：
> 群 @ / 单聊收发、**markdown 渲染**（标题/加粗/列表/引用/链接）、图片、主动消息 + 频控账本、
> **扫码绑定**（不用手抄 AppID/Secret，手机扫一次即得）、429 退避重试、被动回复配额按群/单聊分别记账。
> 踩到报错先看 [docs/guides/OFFICIAL-TROUBLESHOOTING.md](docs/guides/OFFICIAL-TROUBLESHOOTING.md)。
> 仍在打磨的部分：语音/视频发送、按钮交互、频道（guild）场景。
> **只锁仓库口径，不锁本地运行**：个人号通道、插件模式、控制台、记忆全部不受影响。
> **双击就能用**：根目录 `排错程序.exe`（GUI，按钮式：体检/日志/自检/检查更新/网关扫码/启动网关…）。
  > **状态一眼可见**：控制台顶栏三颗灯（DSH / 网关 / 官方通道），坏了红、重连中灰、正常绿；
  > 网关支持一键启停；音乐账号（网易云 / QQ 音乐）扫码登录后点歌直接拿 VIP 高音质。
> **插件形态已列入 awesome-dsh-plugin 清单**（PR [#10986](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/10986) 已于 2026-12-30 合并，条目 `juju114514/qq-bridge#plugin`）：
> 从本仓库 `plugin/` 子目录安装的**通道薄插件**，默认关闭（配置里 `enabled: true` 才启用）——OneBot v11 双向通路（群/私聊各成一个会话）、进程内 `qqb_*` 工具（发消息、引用回复、读最近/未读、等新消息）、同一份 state 只允许一个通道收消息（通道互斥）。
> 需自备 SnowLuma / NapCat 等 OneBot v11 网关；群聊只响应 `allowGroups` 里列出的群（留空 = 一个都不响应），私聊对任何能给该账号发消息的人都会响应。
> 群记忆交接、人物印象、控制台与守护进程视图属于同仓库里另行运行的 bridge（sidecar），不是插件自带；本仓库基于 Derpyu520/qq-bridge，不要与上游 bridge 在同一 QQ 账号上同时运行。
> **从插件市场安装（DSH 0.2.1+）**：Plugins → Experimental plugins 旁 More 打开 **Custom plugin markets** → Plugins → **Discover** → Index sources 添加 `https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json` → 搜 `juju114514/qq-bridge#plugin` 点 Install → 插件配置里把 `enabled` 设为 `true` 并填网关与 `allowGroups`（步骤见 [docs/guides/PLUGIN-MODE.md](docs/guides/PLUGIN-MODE.md)）。
> 命令行安装：`dsh plugin --profile <profile> add github:juju114514/qq-bridge#path:/plugin`（Windows 桌面版 profile 通常是 `desktop`）。
> 目录包在清单合并前发布，刷新后才能在 Discover 搜到本条目；在此之前用命令行安装得到的是同一份代码。


> **这是个人增强分支（fork）**：在上游 `qq-bridge` 基础上加了攻略模板、点歌/唱歌/说话、斗图、
> 点赞、发动态、人格卡、守护进程等能力，改动清单见 [FORK.md](FORK.md)。
> 上游版权归 Derpyu520 与各位贡献者；本分支同样 **MIT**（[LICENSE](LICENSE) 是纯 MIT 正文，
> 第三方组件与数据出机清单在 [NOTICE.md](NOTICE.md)）。**仓库不含任何真实账号、群号、令牌或 Cookie。**

> **已经装过、要升级？** → [docs/UPGRADE.md](docs/UPGRADE.md)（按版本看要做什么，含回滚）
> **还在用 0.2.x / 0.3.x？** → [docs/guides/UPGRADE-FROM-OLD.md](docs/guides/UPGRADE-FROM-OLD.md)（30 秒版 + 配置对照表）
> **第一次用（没写过代码）？** → [docs/guides/BEGINNER.md](docs/guides/BEGINNER.md)（零基础八步：每步都写了「应该看到什么 / 没看到怎么办」）
> **想直接跑起来（会命令行）？** → [QUICKSTART.md](QUICKSTART.md)（一页版：体检 → 三条路线选一条 → 验证）
> **想让 AI 替你装？** → [docs/guides/INSTALL-SKILL.md](docs/guides/INSTALL-SKILL.md)（把手册给你的 AI 助手，它照着装）
> **想自己选「谁收 QQ」？** → 两条路可随时切换：[docs/guides/PLUGIN-MODE.md](docs/guides/PLUGIN-MODE.md)（常驻 bridge / DSH 插件；`node scripts/switch-mode.mjs status|bridge|plugin`）
> **只想让 AI 在群里答问题、不想碰个人号？** → QQ 官方插件 3 步搞定、无封号风险 →
> [docs/guides/OFFICIAL-VS-BRIDGE.md](docs/guides/OFFICIAL-VS-BRIDGE.md)（官方 vs 本仓库，诚实对照）
>
#
> [!WARNING]
> **插件模式（路线 B）的安全前提**：QQ 会话来自**陌生人**。
> 插件会给 agent 一套工具，如果没限制住，群友一句话就能让它操作你本机的文件/命令（=你本人的权限）。
> 插件默认对 agent 应用**工具白名单**（只有 `qqb_*` + `todo_write` + `ask_user_question`），
> 并且要求 `agentPreset`（`qq-chat-v2`）生效——它会再套一层执行期 guard。
> 启用前请确认 `plugin.log` 里有这两行：
> `已对 agent 应用工具白名单`、`agent 已建：preset=qq-chat-v2`。
> 桥接模式（路线 A）本来就有这层边界，见 `docs/guides/SECURITY_BASELINE.md`。


> **网关下不了？** SnowLuma / NapCat 的上游仓库在 2026-11 已下架（404 / 源码清空）。
> 本仓库已把**原始安装包**存档到自己的 Release，并提供一键脚本 →
> [网关（协议端）怎么拿](#网关协议端怎么拿)。

## 三种安装方式（按你的情况选）

| 方式 | 适合谁 | 怎么装 |
| --- | --- | --- |
| **绿色整合包** [qq-bridge-portable-0.5.42.zip](https://github.com/juju114514/qq-bridge/releases/download/v0.5.42/qq-bridge-portable-0.5.42.zip)（约 43 MB） | 绝大多数人 | 解压 → 双击 `启动.cmd` → 浏览器开 `http://127.0.0.1:3100`。**不用装 Node、不用开命令行** |
| **手机 APK** [qq-bridge-android-0.5.42.apk](https://github.com/juju114514/qq-bridge/releases/download/v0.5.42/qq-bridge-android-0.5.42.apk)（约 4 MB） | 只想用手机管 | 装 APK → 电脑控制台「调试与运维 → 手机设备 → 显示连接二维码」→ 手机扫一下 |
| **源码** | 想改代码 / 部署到服务器 | `git clone` → `npm i` → `node src/bridge.js` |

> 全部发布物在 [Releases](https://github.com/juju114514/qq-bridge/releases/latest)（含 SHA256 与历史版本）。
> 绿色包自带 `node.exe` 与全部依赖（已扁平化，无符号链接），解压即用；
> 里含 `排错程序.exe`（GUI 入口）与 `说明.txt`（三步上手 + 手机怎么连 + 常见问题）。

## 下载（国内加速）

GitHub 直连不稳定时，用下面任一加速通道（实测可用，随时可能失效）：

- 源码 zip：`https://ghproxy.com/https://github.com/juju114514/qq-bridge/archive/refs/heads/main.zip`
- 仓库页面：`https://gh-proxy.com/https://github.com/juju114514/qq-bridge`
- 网关镜像（SnowLuma）：`https://gh-proxy.com/https://github.com/juju114514/snowluma-mirror/releases`
- 网关镜像（NapCat）：`https://gh-proxy.com/https://github.com/juju114514/napcat-mirror/releases`

> 这类公益加速服务会随时关停（kkgithub / bgithub 已经 404）。如果两个都失效，
> 把上面的 `ghproxy.com` 换成当时的可用镜像即可——链接格式是 `<镜像>/<原始 URL>`。

## 网关（协议端）怎么拿

桥接本身**不含网关**，只走 OneBot v11。两个主流网关的上游仓库在 2026-11 都已下架
（SnowLuma 转 private、NapCat 源码清空并删 releases），所以本仓库把**原始发行包**
存档到了自己的 Release：

| 网关 | 存档仓库 | 文件 | 大小 |
| --- | --- | --- | --- |
| SnowLuma v2.4.2 | [snowluma-mirror](https://github.com/juju114514/snowluma-mirror/releases/tag/v2.4.2) | `SnowLuma-v2.4.2-win-x64.zip` | 41.4 MB |
| NapCat v4.18.42 | [napcat-mirror](https://github.com/juju114514/napcat-mirror/releases/tag/v4.18.42) | `NapCat.Shell.Windows.Node.zip` | 118.4 MB |
| | | `NapCat.Framework.zip` | 35.1 MB |
| | | `NapCat.Shell.zip` | 34.3 MB |
| | | `NapCat.Shell.Windows.OneKey.zip` | 0.9 MB |

一键下载 + 解压（SHA256 校验，镜像挂了自动换源）：

```powershell
powershell -ExecutionPolicy Bypass -File scripts\fetch-gateway.ps1 -Kind list
powershell -ExecutionPolicy Bypass -File scripts\fetch-gateway.ps1 -Kind snowluma -To D:\QQBot\snowluma
powershell -ExecutionPolicy Bypass -File scripts\fetch-gateway.ps1 -Kind napcat   -To D:\QQBot\napcat
```

直链（也可以手动下）：

```
https://github.com/juju114514/snowluma-mirror/releases/download/v2.4.2/SnowLuma-v2.4.2-win-x64.zip
sha256 0912926c5e73260f35b000278a8658493fc9452f36782c32fa86f0e825bad81a

https://github.com/juju114514/napcat-mirror/releases/download/v4.18.42/NapCat.Shell.Windows.Node.zip
sha256 77397ac38d66f46383e48f08f35d5f9d37ec575c22069f62d6c600e73b4521ed
```

> 只存档原始压缩包：**不修改、不反编译、不再分发源码树**；版权与许可归原作者（非商业许可）。
> 上游消失的经过、其它社区镜像、长期选型见 [docs/guides/GATEWAY.md](docs/guides/GATEWAY.md)。

## 你已经装了什么？不用换，直接用

| 你现在的环境 | 能不能直接用 | 怎么做 |
| --- | --- | --- |
| **已装 NapCat**（AstrBot / 其它方案常带） | ✅ **不用换网关** | `gateway-select` 自动识别 SnowLuma 与 NapCat，谁在跑用谁；一个挂了自动降级，带 60 秒冷却不回跳 |
| 已装 SnowLuma | ✅ 主通道 | 默认就走它 |
| 正在用 **AstrBot** | ✅ 可以共存 | 先开只读模式试跑，两条轨道互不影响 → [迁移指南](docs/guides/MIGRATE-FROM-ASTRBOT.md) |
| 什么都没有 | ✅ 从零装 | → [BEGINNER.md](docs/guides/BEGINNER.md)（零基础）或 [QUICKSTART.md](QUICKSTART.md)（一页版） |

**只想先看看效果、不想动现有机器人？** 用只读模式：

```powershell
# 群里只记录、不回复（AI 潜水观察），随时可以关
node src/bridge.js   # 然后 /role 里切到 silent，或控制台点「暂停」
```

命令行快速体验（不需要 QQ 账号，30 秒）：`npm run demo`

### 选一条路，别从头读

```
你现在的情况？
│
├─ 只想让 AI 在群里答问题 →  官方插件（3 步，无封号风险）→ docs/guides/OFFICIAL-VS-BRIDGE.md
  │
├─ 只想先看看它怎么想   →  npm run demo          （不用 QQ、不联网，30 秒）
│
├─ 什么都没有（新手）    →  docs/guides/BEGINNER.md（零基础八步，含截图）
  │
  ├─ 什么都没有（会命令行）→  QUICKSTART.md          （体检 → 三条路线选一条）
│      └ 装不上/报错    →  npm run doctor        （逐条告诉你缺什么）
│
├─ 已经装了 NapCat      →  直接用，不用换         （start-all.ps1 -StatusOnly 自检）
│
├─ 正在用 AstrBot       →  MIGRATE-FROM-ASTRBOT.md（字段对照 + 只读试用）
│
└─ 卡住了 / 行为怪       →  运维指南.md           （17 节，全是真实事故）
```

> **踩坑了 / 要换网关？** → [docs/运维指南.md](docs/运维指南.md)（人工 + AI 双视角：症状速查、网关能力差异、双 token、改 bridge.js 的固定动作）
> 装不上先跑 `npm run doctor`，它会逐条告诉你缺什么、怎么修。

## 这个分支和上游、以及别的分叉有什么不一样

上游是 **[Derpyu520/qq-bridge](https://github.com/Derpyu520/qq-bridge)（已于 2026-11-18 归档，最终版本 v0.2.2-final，★3.7k）**，
本仓库是它的个人增强分支之一。生态里还有不少兄弟分支，各自的取舍不同（数据截至 2026-12-30，star 数会变）：

| 分支 | 它擅长什么 | 适合谁 |
| --- | --- | --- |
| [Derpyu520/qq-bridge](https://github.com/Derpyu520/qq-bridge)（上游，已归档） | 基线实现，v0.2.2-final，★3.7k | 想参考原版，或自己再分叉 |
| [h-D-ACE/dsh-qq](https://github.com/h-D-ACE/dsh-qq)（★105） | TOTP 三级权限、控制中心、定时任务、跨平台 | 要给一群人用 |
| [adj18311/qq-bridge-plus](https://github.com/adj18311/qq-bridge-plus)（★62） | SuperMemory、会话接管/故障恢复、贴吧、QQ 空间、小黑盒等；B 站视频教程 | Windows + 想玩模块化扩展 |
| [Lu-mi-nous/whale-talk](https://github.com/Lu-mi-nous/whale-talk)（★6） | bridge.js 拆得干净（约 4.5k 行）、227 个测试文件 | 想读架构 |
| **本分支（juju114514/qq-bridge）** | **QQ 官方通道（合规、不封号）+ Docker + 死信队列 + 外部触发 API** | 想长期跑、又怕封号 |

> 上游已归档，不再接收新安装支持、兼容性适配或安全更新；本仓库独立维护（见文首维护模式说明）。

### 我们独有或明显更完整的几件事

1. **两条轨道同时跑**：本地注入（全群消息、可分条斗图）+ 官方 Bot（合规不封号）。
   别人通常只做一条；两条共用同一套人格卡、记忆、工具与白名单。
   见 [TWO-TRACKS.md](docs/guides/TWO-TRACKS.md)。
2. **官方通道的完整闭环**：被动回复窗口管理、主动消息、互动召回、意向识别
   （"明天见"只开窗不发）。见 [OFFICIAL-QQ.md](docs/guides/OFFICIAL-QQ.md)。
3. **可运维性**：死信队列（失败消息可补偿）、外部触发 `POST /api/inject`（webhook / CI / 监控）、
   Docker 部署、健康检查、Windows 一键脚本与守护进程。
4. **给 AI 与人共用的排障手册**：[docs/运维指南.md](docs/运维指南.md) —— 17 节，全部来自真实事故
   （网关能力差异、双 token、配置不生效、备份误提交、测试写死绝对路径……）。

### 我们**不**擅长的（诚实说明）

- **star 与用户量**：本分支 ★1，没有经过大量真实用户验证。上游和 h-D-ACE 更成熟。
- **多用户权限体系**：没有 TOTP / 多管理员分级，我们是"单人自用"取向。
- **官方通道的多媒体是"部分实现"**：图片与表情包**已实现并真机验证**（上传 → `msg_type=7`）；
  **语音未实现**（官方要 silk 编码，需要额外转码链路）。

> 如果你的诉求是"给一群人用、要权限分级"，优先看 h-D-ACE；
> 如果你是"自己长期挂一个、最怕封号"，这个分支值得一试。

---

把 QQ 接进 [DeepSeek Harness](https://github.com/deepseek-ai)（下称 DSH）：群里/私聊的消息变成
DSH 会话里的用户消息，AI 的回复（分条、表情、语音、拍一拍、点歌）发回 QQ。

**两条独立的轨道，可以只跑一条，也可以同时跑**（[TWO-TRACKS.md](docs/guides/TWO-TRACKS.md)）：

| 轨道 | 身份 | 注册难度 | 能力边界 |
| --- | --- | --- | --- |
| **本地注入** | 你自己的 QQ 号（SnowLuma / OneBot v11） | 低（扫码即用） | 能读到**全群消息**，可分条/潜水/斗图（拟人的地基） |
| **官方机器人** | 独立的 bot 账号（q.qq.com · QQ Bot） | 高（主体认证、个人主体仅限自建群） | 默认只收 @、被动回复 5 分钟/5 条；**合规、不封号**，可主动消息与互动召回 |

两条轨道**共用**人格卡、记忆、工具、白名单与额度，只在外层换协议 —— 所以能力不重复实现。

**AI 不直连 QQ** —— 所有出站消息都要过桥接的白名单、额度、脱敏与令牌校验。这是刻意的：
模型被提示词注入怂恿也刷不了屏、越不了权。

```
QQ（个人号）──► SnowLuma（OneBot v11）──┐
                                      ├──► 本桥接 ──► DSH ──► DeepSeek / 其他 provider
QQ（官方 Bot）──► q.qq.com WebSocket ──┘        ▲                    │
                                               └──── AI 用工具回消息 ─┘
```

## 谁在用（如实写）

这个仓库 **star 是 0，但有真实用户在跑** —— 这点必须说清楚，否则会被当成"没人用的实验品"。

| 谁 | 怎么用 | 状态 |
| --- | --- | --- |
| 作者本人 | 个人号 + 官方 Bot 双轨，7×24 挂在一台 Windows 机器上 | 日常使用 |
| 一个约 **10 人**的小圈子 | 直接 `git pull` 取代码自建，不走 Star / Fork | 长期使用中 |

> 为什么 star 是 0：这些人是**直接拉代码**用的，没点 star 也不提 issue。
> 所以别用 star 数判断它有没有人用——它只是没被"发现"，不是没被"使用"。

### 独立环境验证（不是只有作者在跑）

| 环境 | 结果 |
| --- | --- |
| **Linux**（Debian / Node 22 / 4 核 7.9G，非作者开发机） | 审计 **84/84**，[复跑报告](docs/validation/linux-run-2026-10-30.md) |
| **Windows**（作者日常） | 双轨长期运行（本地注入 + 官方 Bot） |
| **官方通道** | 图片/表情**真机验证过**（[实作记录](docs/guides/OFFICIAL-MEDIA.md)） |

> 欢迎你复跑后把结果贴进 Issues —— 一张"能在你机器上跑通"的截图，比作者自述有用得多。

### 如果你也在用，欢迎留一句

不用写长文，一句话就够（贴在 [Issues](https://github.com/juju114514/qq-bridge/issues) 里，标题写「使用反馈」）：

```
- 跑在什么环境（Windows / Linux / Docker）
- 用哪条轨道（本地注入 / 官方 Bot / 两条都用）
- 最有用的一点 / 最坑的一点
```

真实的使用反馈比作者自吹有用得多；发现 bug 也请直接开 issue，
`docs/运维指南.md` 里的每一条几乎都来自真实事故。

---

## 两条路：谁收 QQ，你自己选

| | 路线 A：常驻 bridge | 路线 B：DSH 插件 |
| --- | --- | --- |
| 谁收 QQ | 独立进程 `src/bridge.js` | DSH 进程内的 `qq-bridge` 插件 |
| 控制台/记忆/工具 | bridge 自己提供 | bridge 降为 sidecar-only |
| 适合 | 长期 24/7 挂机 | 已经在用 DSH，想让 QQ 成为入口 |
| 安全 | 工具白名单 + 执行期 guard | 同上 + 插件侧 allowlist + **2 秒熔断** |

```powershell
node scripts/switch-mode.mjs status   # 看现在谁在收
node scripts/switch-mode.mjs bridge   # 走路线 A
node scripts/switch-mode.mjs plugin   # 走路线 B
```

Windows 上也可以直接双击 `切换-桥接模式.bat` / `切换-插件模式.bat`。
**顺序**：切 A 先重启 DSH，切 B 先重启桥接；反了会空窗或双回复。

> ⚠️ 路线 B 的前提是工具边界真的生效。启用后确认 `state/plugin.log` 里有
> `已对 agent 应用工具白名单` 和 `agent 已建：preset=qq-chat-v2`，否则**不要**把通道交给插件。
> 见 [PLUGIN-MODE.md 的安全边界一节](docs/guides/PLUGIN-MODE.md)。

## 人格卡（联网生成，0.5.64 起）

控制台 → 人格与角色 → 填「人格名」+「偏好/关键词」→ 点 **AI 联网生成**：

```
1 web-search 搜「名字 + 偏好」（失败也继续，返回里带 warning）
2 生成正文：优先本机 Ollama（role-draft 的默认），没有就退化成结构化模板 + 资料摘录
3 末尾自动补「## 参考资料」（标题 + 链接），方便核对有没有编造设定
4 填进编辑器，可继续手改 → 「新建人格」→ 「切换当前启用的人格」
```

| 生成后端 | 打开方式 | 实测 |
| --- | --- | --- |
| 本机 Ollama（默认） | 装 Ollama + 任意中文模型即可 | qwen2.5vl:3b-cpu 约 57 秒 / 6 条资料 |
| DSH 的模型 | `config.json` 设 `role.draftProvider: "dsh"` | ⚠️ 见下 |

> **DSH 后端怎么开**：仓库已带专用无工具预设 `role-draft`（`dsh/agent-presets/role-draft/`），
> 生成时用它建会话，不受 QQ 场景规则影响。
>
> ```
> 1 部署预设：node scripts/build-agent-preset-patches.mjs --write
>            （产物 plugins/qq-agent-presets/presets/role-draft.patch.yml 拷到
>             %USERPROFILE%\.dsh\plugins\qq-agent-presets\presets\ 并在其 package.json 的 dsh.bundle.patch 里登记）
> 2 重启 DSH（预设只在启动/建会话时生效）
> 3 config.json 里设 role.draftProvider = "dsh"（可选 role.draftPreset = "role-draft"）
> ```
>
> 没做这三步就设成 `dsh` 会退回模板（并给出 warning）。

## 生图（ComfyUI，0.5.64 起）

控制台 → 人格与角色 → **生图（ComfyUI）**：填提示词 → 生成 → 直接出图预览。

```
前置：本机跑 ComfyUI（默认 http://127.0.0.1:8188），models/checkpoints 里至少有一个模型
配置：config.json 的 image 段（comfyUrl / width / height / steps / cfg / checkpoint / timeoutMs）
接口：POST /api/image/generate { prompt, negative?, width?, height?, steps?, seed? }
      GET  /api/image/list
产物：state/images/<时间戳>-<promptId>.png（≤3MB 时同时返回 dataUrl 供控制台预览）
```

ComfyUI 没启动时会返回一句人话（不是堆栈）：

```
连不上 ComfyUI（http://127.0.0.1:8188）：fetch failed。先启动 ComfyUI，或把 image.comfyUrl 改成实际地址
```

> 内置的是最小 txt2img 工作流（CheckpointLoaderSimple → CLIPTextEncode ×2 → KSampler → VAEDecode → SaveImage），
> 只依赖一个 checkpoint；想用自己的工作流，把 API 格式 JSON 里的节点 id 填进 `image.promptNode` / `image.negativeNode` 即可（后续版本支持）。

## 运行所需工具（缺什么一目了然）

一键体检，缺哪个、怎么装都会直接说：

```powershell
node tools/doctor-tools.mjs
#  带一条真实抖音链接顺带测识别：
node tools/doctor-tools.mjs --url https://v.douyin.com/xxxx/
```

| 工具 | 必需性 | 作用 |
| --- | --- | --- |
| Node.js ≥ 22.13 | **必须** | 桥接本体 |
| SnowLuma + 扫码登录 | **必须** | QQ 侧 OneBot 网关（本项目只探测、不代启） |
| DeepSeek Harness (DSH) | **必须** | 模型（端口每次重启会变，用自动探测） |
| yt-dlp | 按功能 | 群里说「发视频」时下载抖音/B站视频 |
| ffmpeg | 按功能 | 高清合流 / 音频转码 |
| 抖音 cookies（登录态） | 按功能 | 抖音链接解析、视频下载、评论/私信接口；几天就过期 |
| Python 3（可选） | 按功能 | `tools/export-cookies.py` 导出 cookies |

完整安装方式、各工具对应哪项能力、以及「工具没配好」的表现表：
**[tools/README.md](tools/README.md)**

```

## 抖音能力（0.5.64 起）

群里贴抖音链接不再只是"能识别"：

| 能力 | 行为 |
| --- | --- |
| 链接识别 | 短链 / `video/` / `note/` / `discover?modal_id` / `iesdouyin` 分享页 / 合集页 / 「复制打开抖音」文案里夹的链接，七种形态都能认 |
| 自动附信息 | 作者（含作者号）、时长、赞/评/转/藏、视频 id，一次性附进对话，**不下载** |
| 按需下载 | 群友说「发视频」才把上一条链接交给下载通道（30 分钟内有效），下载后以 `video` 段发到群里 |
| 图文图片 | 图文帖（`aweme_type=2`）单独标出图片张数；群友说「把图片给我」时把原图以 `image` 段发到群里（多图分批） |
| 防重复 | 同一条视频 10 分钟内只解析一次；同一个 SnowLuma 不会被重复拉起（单飞 + 已有进程就等 + 5 分钟冷却） |
| 登录 | 控制台「抖音登录」：独立浏览器出二维码 → 扫码 → 同步 cookies，验证码用截图点击过 |

开关在 `config.json`：`socialV2.media.video.links.{autoMeta,sendVideo,sendImages,maxSeconds,ytdlpPath,cookiesPath}`。

## 仓库里有两套栈

| 目录 | 语言 | 干什么 |
| --- | --- | --- |
| `src/` + `scripts/` | Node.js | QQ 侧桥接（OneBot / 官方 Bot）、控制台、记忆、插件 |
| `room-pet/` | Python | 抖音侧：自动回私信/评论、登录、导出 cookies；给看板提供状态 |

两边唯一的硬契约是**安全词语义**（`off / reset|skip / pause`）和看板接口，所以放同一个仓库维护。
抖音侧的说明见 [room-pet/INTEGRATION.md](room-pet/INTEGRATION.md)；
素材（Live2D/立绘）**不在仓库里**，见 [room-pet/NOTICE.md](room-pet/NOTICE.md)。

## 它现在能干什么

| 类别 | 能力 |
| --- | --- |
| **聊天与人格** | 多会话人格卡（身份存文件里的 `id`，改名不影响绑定）、首次使用引导、`/role` 热切换、按需小节注入 |
| **群聊拟人** | 分条发送 + 随机间隔、潜水/唤醒状态机（`wakeConfig`）、拍一拍、收藏表情/斗图、黑话学习、**静默时段**（夜里不主动搭话） |
| **认人** | **人物库**：身份只认 QQ 号（改名片不断档），关系升档要「消息数 + 活跃天数」同时达标；模型可用 `qq_people_note` **记事与纠错**（记错能删，不用 `/reset` 全清） |
| **可观测** | `/自检`（网关 / DSH / 队列 / cookies 一屏看完）与 **`/诊断`**（这条消息为什么没回：闸门→暂停→唤醒→投递，逐段给判定） |
| **媒体** | 识图看表情（长图自动切片 + OCR 取字）、语音（TTS 现场合成 / 语音库）、唱歌、点歌（网易云）、合并转发、表情包管理 —— 唱歌的四条链路与踩坑见 [SINGING.md](docs/guides/SINGING.md) |
| **视频** | **模型看不了视频，所以降维**：抽 9 帧拼成一张 3×3 故事板（每格烧时间戳）+ 音轨 ASR 转写；两种模式 `storyboard` / `transcript`。详见 [VIDEO.md](docs/guides/VIDEO.md) |
| **视频链接** | 贴个链接就能看：**B站 / 抖音 / 快手 / 小红书 / YouTube** 白名单（其他站点一律拒）。yt-dlp 只下前 180 秒；抖音三档：`meta`（只取作者/标题/文案，**不下载**、秒回）/ `transcript`（转写）/ `storyboard`（抽帧看画面）；消息里出现抖音链接会**自动附元数据**；cookie 有体检与剩余天数 |
| **控制台** | `127.0.0.1:3100`，**19 个页面**（`overview` 运行总览 · `sessions` 会话与审批 · `people` 人物库 · `slang` 黑话词库 · `space` 空间动态 · `social-v2` 二代仿真 · `social-v1` 一代仿真 · `persona` 人格与角色 · `song` 点歌/唱歌 · `memory-graph` 记忆星图 · `diagnostics` 诊断与健康 · `scheduler` 定时任务 · `usage` 令牌与花费 · `reference` 工具参考 · `access` 访问与安全 · `operations` 调试与运维 · `supervisor` 守护进程 · `official` 官方通道 · `report` 运行报告），按能力域分五组：**总览**（仪表盘 9 格 / `/api/overview` 单端点）· **群聊**（会话与审批、人物库、黑话词库、**空间动态**）· **对话**（二代仿真、一代仿真、人格与角色、**点歌**）· **记忆**（**记忆星图**：人物层 / 权重可改 / 遗忘时间轴）· **运维**（诊断与健康、定时任务、令牌与花费、工具参考、访问与安全、调试与运维、**守护进程**、**官方通道**、**运行报告**）。深链接 `#page`，记住上次停留页 |
| **异常监测** | **活动热力图 + 静默时段建议**（按真实消息算，一键采用且带护栏，可取消）；**断电/非正常关机检测**（心跳 + clean 标记 + `incidents.jsonl`，报告里直接写"上次没正常退出"） |
| **运维** | **排错程序（GUI）**：12 个按钮各管一条命令（体检/拉起/控制台/扫码/日志/自检/检查更新/停止/快捷方式…），输出实时显示 + 桌面与开始菜单快捷方式；**安全自更新**（备份 → 覆盖 → 由计划任务重启 → 健康检查 → 失败自动回滚）；守护进程（崩溃自动拉起、单实例、退避重启）、一键安装/体检、登录自启、换机器迁移清单 |
| **排查** | **运行报告**（`GET /api/report`）：版本/运行时长/8 项判定/三条通道/内存磁盘，**自动脱敏**，可一键复制或下载 `.md` 贴给别人 |
| **安全** | 自带 OneBot 客户端（不依赖第三方 SDK）、SSRF 五道闸、出站脱敏、控制台令牌、`state/` ACL |
| **官方机器人** | 收群 @ / 单聊、被动回复、**主动消息**（手动 + cron 定时播报）、**互动召回**（30 天 4 周期）、意向识别（"明天见"只开窗不发，真约定才召回）—— [OFFICIAL-QQ.md](docs/guides/OFFICIAL-QQ.md) |
| **外部触发** | `POST /api/inject`：webhook / CI / 监控推机器人（独立令牌，只能注入消息；`prompt` 交给 AI、`say` 直发）—— [INJECT.md](docs/guides/INJECT.md) |
| **可靠性** | 队列落盘 + 重启恢复 + 失败重投；**死信**（丢弃必留原文，可查看/重放）；state **schema 版本与迁移**（迁移前自动备份）；官方通道**实例互斥**（宿主机与容器不互相踢线） |
| **部署** | Windows 一键脚本；**Docker**（`docker compose up -d`，容器内可跑官方通道）—— [DOCKER.md](docs/guides/DOCKER.md) |
| **模型** | `deepseek-official`（✅ 已测试）｜`openai` / GPT 等兼容 provider（⚠️ **已接入、未测试**，见 [MODELS.md](docs/guides/MODELS.md)） |

### 能力全景（按模块：代码在哪 / 干什么 / 文档在哪）

上表是按"用户感知"分的；这张表按"**代码模块**"分，方便你确认某个功能到底有没有、在哪。

| 模块 | 代码 | 干什么 | 文档 |
| --- | --- | --- | --- |
| **定时任务 / 调度** | `src/scheduler/`（engine / schedule / commands / instance / time / notes）· `/api/scheduler` | 让机器人按时间做事的引擎（控制台「定时任务」页就是它的界面） | [COMMANDS.md](COMMANDS.md) |
| **token 账本 + 计价** | `src/token-ledger.js` · `src/model-prices.js` | 按模型单价算花费、按会话记账（控制台「令牌与花费」页） | [CHANGELOG](CHANGELOG.md) |
| **唤醒漏斗 / 唤醒配置** | `src/wake-funnel.js` · `src/domains/wake-config.js` · `wake-trigger.js` · `wake-schedule.js` | 决定"这条消息该不该叫醒它"，漏斗逐段给判定 | 控制台「会话与审批」 |
| **决策追踪** | `src/decision-trace.js` | 记录"为什么回/不回某条消息"，环缓冲 80 条 | [COMMANDS.md](COMMANDS.md)（`/诊断`） |
| **Prompt 模拟器** | `/api/preset/sim-prompt` · `/backups` · `/restore` | 在控制台试 prompt 效果，改坏了能回滚 | 控制台「人格与角色」 |
| **控制台直推 AI** | `/api/console/notify-ai` | 从控制台直接给 AI 发一条（不用绕 QQ） | — |
| **黑话 / 俚语学习** | `src/slang-learner.js` · `/api/slang/*`（7 个端点） | 从群聊里学新词，人工批量确认/删除 | 控制台「黑话词库」 |
| **角色卡系统** | `src/role-card.js` · `/api/roles/*`（10 个端点）· `roles/` | 人格卡 CRUD + 热切换；内置 4 个：傲娇助手 / **小鲸鱼** / 樱羽艾玛 / 派蒙 | [roles/README.md](roles/README.md) |
| **红包处理** | `src/domains/red-packet.js` | 群里红包事件的识别与响应 | [CHANGELOG](CHANGELOG.md) |
| **睡眠定时器** | `src/domains/sleep-timer.js` | 到点自己"睡"（停止主动说话），到点自己醒 | [CHANGELOG](CHANGELOG.md) |
| **频道模式** | `src/domains/channel-mode.js` · `channel-mode-store.js` | 不同频道/群用不同运行模式，可切换可持久化 | [PLUGIN-MODE.md](docs/guides/PLUGIN-MODE.md) |
| **记忆交接** | `src/domains/memory-handoff.js` | 换会话/换通道时把上下文摘要交接过去（≤4KB） | [PLUGIN-MODE.md](docs/guides/PLUGIN-MODE.md) |
| **社交规则 v1 / v2** | `src/domains/social-v2-rules.js` · `social-v2-store.js` | 一代（规则引擎）/ 二代（工具化）两套说话策略 | 控制台「二代仿真 / 一代仿真」 |
| **插件 sidecar** | `src/domains/plugin-bridge-wiring.js` · `plugin-sidecar-io.js` | 插件模式与常驻 sidecar 的通信层（通道互斥、状态共享） | [PLUGIN-MODE.md](docs/guides/PLUGIN-MODE.md) |
| **QQ 空间动态** | `src/qzone-draft.js` · `qzone-styles.js` · `qzone-uploads.js` · `qzone-post-ops.js` · `/api/qzone/draft` `/uploads` `/delete` | 四子页（写 / 我的 / 好友动态 / 配图库）：AI 起草（5 种风格可多选）→ 配图上传（内容寻址）→ AI 挑图（≤2 张）→ 发布 → 删除；点赞与评论在「好友动态」子页 | 控制台「空间动态」 |
| **Web 搜索** | `src/web-search.js` · `src/mcp-web-search-safe.js` | 联网搜索（与 DSH 同源，Bing 仅兜底）；MCP 侧的安全子集 | [COMMANDS.md](COMMANDS.md) |
| **网关自动选择 / 降级** | `src/gateway-select.js` | 默认 SnowLuma；连续 3 次探测失败才降级到 NapCat，连续 5 次成功才回切，切换后有 60 秒冷却——防止两个网关之间反复横跳（每次切换都要重连、丢消息、甚至触发 QQ 互踢）。探测只打 `get_login_info`，一次同时证明"端口通 + 令牌对 + 账号已登录" | [QUICKSTART.md](QUICKSTART.md) |
| **系统资源可观测** | `src/system-metrics.js` | `eventLoopLagMs` / `cpuPercent` / `freeMemMb`：回答"是我们卡了，还是服务器被别的进程吃满了"。由来很具体——有人的服务器上跑了抖音自动化把 CPU 吃满，QQ 侧表现为"回得慢/不回"，当时拿不出任何资源证据只能猜 | 控制台「诊断与健康」· `/health/detail` |
| **运行时构建指纹** | `src/build-id.js` · `src/build-info.js` | `buildId` = 运行时清单的内容哈希。为什么不用 `commit`：我们用 rsync/复制同步文件、不 commit，旧 `commit` 同步后不变等于失效；内容哈希能证明"两个部署是同一份" | 运行报告抬头 |
| **总量可观测** | `/api/overview`（9 格）· `/api/report`（运行报告）· `/api/supervisor` | 一眼看状态、出事能导出可贴文本、看守护链 | [RUN-REPORT.md](docs/guides/RUN-REPORT.md) |

> 找不到某个能力时：先 `node scripts\find-symbol.mjs <关键词>` 查符号，再看上表对应的模块。

> **第一次用？** 别看 README，先看 [docs/guides/BEGINNER.md](docs/guides/BEGINNER.md)
> —— 零基础八步，每步都写了「你应该看到什么 / 没看到怎么办」。

## 版本怎么看

> 📌 **文档版本：0.5.64**（与 `package.json` 一同发布；改版本用 `node scripts/bump-version.mjs <版本>`，
> 有守卫 `check-readme-version.mjs` 校验它和代码是否一致。）


> **三处口径，别混**：`package.json` 的 `version` 是**代码版本**；`git tag` 是**发布点**；
> [CHANGELOG.md](CHANGELOG.md) 是**改了什么**。三者以 `package.json` + `git tag` 为准。
>
> 想知道自己跑的是哪版：`node -e "console.log(require('./package.json').version)"`，或看控制台
> 「运维 → 运行报告」抬头里的版本（它直接读 `package.json`）。
> 想知道两个版本之间改了什么：`git log v0.4.26..v0.4.84 --oneline`（换成你想比的两端）。

## 最近更新

### 2026-11-02（晚）：三颗顶栏灯 + 音乐账号 + 上下文面板（0.4.122 → 0.5.42）

这一轮的主线是**「坏了要看得见」** —— 今天修的四个问题，共同点是**全都没有报错**：

- **顶栏三颗胶囊**：`DSH 已连接 · 网关正常 · 官方通道正常`，每 30 秒刷新，点一下跳到对应页面。
  判据分通道给：官方通道用「多久没数据」判假连接；网关**不能**这么判（凌晨几小时没消息是安静不是故障），
  改成「端口在听 + WS 已连 + OneBot `online:true`」三条硬信号，连「进程活着但 QQ 掉登录」都能看出来。
- **网关一键启停**：控制台点「启动网关 / 停止（清理重复进程）」。
  顺手修了个坑：**SnowLuma 不做单例**，端口被占也照起、旧的不退出 ——
  实测堆到 8 套 / 16 个 node.exe / 1 GB 内存。现在启动前先清残留，识别按命令行**或**可执行路径。
  拉起来也不再"自杀"（`stdio:'ignore'` 会让它初始化完就静默退出，改成重定向到 `logs/gateway.log`）。
- **音乐账号**：网易云 / QQ 音乐扫码登录 + 登录态检测（显示昵称与会员等级）。
  登录后 cookie 直接写进 `netmusic-cookie.txt`，点歌能拿 VIP 高音质。
  踩到的坑都写进 CHANGELOG：`8821` = 风控行为验证（出口在境外必现）、`803` 成功后凭据只在
  `Set-Cookie` 头里、轮询结果被浏览器缓存导致"扫了没反应"。备选路径两条：手机号+密码、直接粘贴 cookie。
- **上下文用量面板**：环形看余量 + 分段条看构成（系统提示词 / 工具定义 / 对话消息 / 未分类）。
  数据来自 DSH 快照里的 `contextPressure` + `contextBreakdown`，**不估算**；容量未知就显示绝对值，不编百分比。
- **记忆护栏**：落盘前比一次磁盘 —— 内存里空的、磁盘上有内容的 `memberImpressions / activeTopics /
  pendingThoughts` 会被救回来并记日志。起因是 10-29 写成功的两条人物印象，到 11-02 变成空，全程无报错。
  星图也不再隐藏"没记忆"的会话，页头直接点名。
- **版本号规则改了**：patch 只到 99，满 100 进一位 minor（`0.4.142` → `0.5.42`）。
  `scripts/bump-version.mjs` 内建归一化，手滑写三位也不会写坏仓库。
- **质量**：审计从 174 涨到 **181 个脚本**，全绿。

### 2026-11-02：官方通道打通 + 手机端 + 长文本转图（0.4.85 → 0.4.121）

- **官方通道**：扫码绑定（AES-256-GCM 解密）、markdown 渲染（按 err_code 自动降级纯文本）、
  429 退避重试（重试换 `msg_seq` 防去重）、单聊被动配额修正为 4 条/60 分钟、错误码表订正
- **手机端**：手机版页面（六个大按钮）+ 可安装 PWA、二维码改编局域网地址、窄屏排版折叠
- **安全**：设备配对 + HMAC 请求签名、控制台限流（12 次/分钟 → 429）、访问审计 JSONL
- **渲染**：长文本转图片（Edge headless + CDP 侧车，约 0.75 秒/张，失败自动回退纯文本）
- **人格**：通道能力提示（让模型知道当前通道支不支持 markdown）、示例对话 few-shot
- **分发**：绿色整合包（免装 Node）、下载页生成器、README 国内加速链接
- **质量**：审计从 163 涨到 174 个脚本，全绿

### 2026-11-01：从"能跑"到"能自己起来、能自己说清状态"（0.4.27 → 0.4.84）

这一轮的主线不是加功能，是**把可靠性做实**：

- **入口不折腾了**：`排错程序.exe`（12 个按钮：体检 / 拉起 / 控制台 / 扫码 / 日志 / 自检 /
  检查更新 / 停止 / 快捷方式…）+ 桌面与开始菜单快捷方式；命令行等价物 `node scripts\launcher.mjs`
- **能自己更新**：`scripts/update.mjs` —— 备份 → 覆盖 → 由计划任务重启 → 健康检查 → **失败自动回滚**；
  `--dry-run` 预演、`--no-restart` 给非计划任务部署用
- **能自己说清状态**：控制台「运维 → 运行报告」（`GET /api/report`）一键生成**已脱敏**的报告文本，
  8 项判定 + 三条通道 + 内存磁盘；贴给别人排查不用再翻日志
- **断电也能认出来**：心跳 + clean 标记 + `incidents.jsonl` —— 断电时 runner 和看门狗一起没了，
  报告不会再显示"重启 0 次所以没事"
- **控制台成体系**：总览仪表盘（9 格，`/api/overview` 单端点）、记忆星图（人物层 / 权重 / 遗忘时间轴）、
  活动热力图 + 静默时段建议（一键采用，带护栏）、守护进程页、令牌与花费、官方通道接入闸门
- **QQ 空间整轮升级**：AI 起草（风格多选 / 让它自己定）→ 配图上传（内容寻址、文件头嗅探）→
  AI 挑图（最多 2 张）→ 发布 → **后悔了能删**（`delete_qzone_msg`，实测可用）
- **导航按能力域重组**：总览 / 群聊 / 对话 / 记忆 / 运维，路由与旧书签零改动
- **升级不再靠记忆**：`scripts/snapshot-env.mjs` 拍环境快照（DSH 升级前后各一次，`--compare` 出差异）
  + [DSH 升级适配清单](docs/guides/DSH-UPGRADE-ADAPTATION.md)

工程加固（CHANGELOG 里有，这里只列名字）：外部安全审查三批次（锁租约 TOCTOU / 日志脱敏 /
OS 端口互斥实例锁）、watchdog v3、双轨 epoch、运行时指纹（buildId / commit）、
DSH 契约测试、资源可观测性。

### 2026-10-31：插件模式可用 + 一次越权事故的加固（0.4.16 → 0.4.26）

- **插件模式真的能用了**：群里 @ 它 → 回话（11 个静默 bug 逐个修掉，清单在
  [docs/reports/2026-10-31-session.md](docs/reports/2026-10-31-session.md)）
- **安全修复（0.4.19）**：插件模式早期没挂 `agentPreset`，群友可以命令 agent 操作本机；
  现在有三层边界（注册期白名单 / 执行期 guard / 插件侧 allowlist）+ **2 秒熔断**
- **两条路可切换**：`switch-mode.mjs`（bridge / plugin），切错顺序会空窗或双回复
- **僵尸认领修复（0.4.24）**：进程被杀后新实例不再"静默不收消息"
- **干净/脏环境各测一遍**：抓出 pnpm 锁文件误判、僵尸认领两个真问题



| 日期 | 内容 | 看这里 |
| --- | --- | --- |
| 2026-11-01 | **排错程序（GUI）+ 桌面快捷方式**：12 个按钮各管一条命令，输出实时显示；`启动器.cmd` 作后备（四级查找 node，含 DSH 自带运行时） | [QUICKSTART.md](QUICKSTART.md) |
| 2026-11-01 | **安全自更新**：`update.mjs --check / --download / --apply`，备份 + 健康检查 + **失败自动回滚**；`--dry-run` 预演 | [AUTO-UPDATE.md](docs/guides/AUTO-UPDATE.md) |
| 2026-11-01 | **运行报告 + 断电检测**：`/api/report` 一键可贴文本（自动脱敏）；心跳 + clean 标记识别非正常关闭 | [RUN-REPORT.md](docs/guides/RUN-REPORT.md) |
| 2026-11-01 | **QQ 空间整轮**：AI 起草（5 种风格可多选）→ 配图上传 → AI 挑图 → 发布 → 删除；四子页切换 | [CHANGELOG](CHANGELOG.md) |
| 2026-11-01 | **控制台成体系**：总览仪表盘 / 记忆星图 / 活动热力图 + 静默时段建议 / 守护进程页 / 官方通道闸门 | [docs/README.md](docs/README.md) |
| 2026-11-01 | **DSH 升级适配**：环境快照 `snapshot-env.mjs`（前后对比）+ 六步适配清单 | [DSH-UPGRADE-ADAPTATION.md](docs/guides/DSH-UPGRADE-ADAPTATION.md) |
| 2026-10-31 | **波次 4 收官**：`bridge.js` 11,236 → **10,050** 行，内联路由 **41 → 1 条**（棘轮只许减），审计 88 → **115** 个脚本；新增路由总表 [docs/ROUTES.md](docs/ROUTES.md) 与**隐私守卫** `check-privacy.mjs`；真机实测 8 条"真发"端点（发消息/语音/点歌），脏环境七场景全过 | [docs/sessions/2026-10-31.md](docs/sessions/2026-10-31.md) |
| 2026-10-30 | **可维护性大修**：bridge.js 11,236 → **10,771** 行（硬上限压到 10,800，由棘轮守住），拆出 15 个模块，审计 73 → **87** 个脚本；新增 [ARCHITECTURE.md](docs/ARCHITECTURE.md) 与 `find-symbol`（查符号不用读整文件） | [ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| 2026-10-30 | **`/诊断`**：回答「这条消息为什么没回我」——闸门 / 暂停 / 唤醒 / 投递逐段给判定，环形缓冲 80 条，只记截断文本 | [COMMANDS.md](COMMANDS.md) |
| 2026-10-30 | **`qq_people_note`**：模型能记事也能纠错（人物库以前只读，记错只能 `/reset`）；档位低时笔记不注入会明确告知 | [CHANGELOG](CHANGELOG.md) |
| 2026-10-30 | **`/自检`**：一条指令看清 DSH / 网关 / 队列 / 会话 / 最近错误 / 网关重连次数 / 抖音 cookies 剩余（不花 token） | [COMMANDS.md](COMMANDS.md) |
| 2026-10-30 | **抖音轻量档 + 自动附元数据**：只取作者 / 标题 / 文案、不下载；消息里出现链接自动拼进上下文（10 秒冷却，可关） | [VIDEO.md](docs/guides/VIDEO.md) |
| 2026-10-30 | **版本 0.3.0 + 升级指南**：按版本看「升级要做什么」，含备份 / 三种部署形态 / 回滚 / 故障对照 | [UPGRADE.md](docs/UPGRADE.md) |
| 2026-10-29 | **装机不再折腾**：`npm run doctor` 逐条诊断四大卡点并给修法；`scripts/setup.ps1` 一键装（含便携 Node、官方凭证当场验证、自动打开扫码页） | [README](#装起来) |
| 2026-10-29 | **Docker 真机跑通**：镜像构建 + 容器 `healthy`；容器内必须对齐 `consoleHost/consolePort`（已内置环境变量） | [DOCKER.md](docs/guides/DOCKER.md) |
| 2026-10-29 | **外部触发入口** `POST /api/inject`：独立令牌，webhook/CI 可推机器人说话 | [INJECT.md](docs/guides/INJECT.md) |
| 2026-10-29 | **实例互斥**：同一 bot 只允许一个进程连官方 gateway，宿主机与容器不再互相踢线 | [DOCKER.md](docs/guides/DOCKER.md) |
| 2026-10-29 | **丢消息兜底**：队列满/白名单变更导致丢弃时写死信（原文保留，可重放） | [CHANGELOG](CHANGELOG.md) |
| 2026-10-29 | **state schema 迁移**：升级前自动备份旧 JSON，版本不符自动迁移，失败不写版本号 | [CHANGELOG](CHANGELOG.md) |
| 2026-10-28 | **视频理解**：故事板 + 转写；五站链接识别；抖音专用解析器；cookie 体检 | [CHANGELOG](CHANGELOG.md) / [VIDEO.md](docs/guides/VIDEO.md) |
| 2026-10-28 | **技能**：引入 `caveman`（只压日志和输出，代码逐字）；`scripts/install-skills.ps1` 可装可卸 | [SKILLS.md](docs/guides/SKILLS.md) |
| 2026-10-29 | **两套实现方案**：本地注入（个人号）与官方机器人是**两条独立轨道**——官方渠道注册难，注册不下来时本地照常可用 → [TWO-TRACKS.md](docs/guides/TWO-TRACKS.md) | [TWO-TRACKS.md](docs/guides/TWO-TRACKS.md) |
| 2026-10-28 | **长期记忆**：LivingMemory 式原子（权重/衰减/命中强化/打分检索/合并/归档），老数据自动迁移 → [MEMORY.md](docs/guides/MEMORY.md) | [MEMORY.md](docs/guides/MEMORY.md) |
| 2026-10-28 | **官方通道可用**：QQ 官方机器人（q.qq.com）已实测通过 —— 收群 @ 消息 + 被动回复成功；协议层 + 11 项离线测试 → [OFFICIAL-QQ.md](docs/guides/OFFICIAL-QQ.md) | [OFFICIAL-QQ.md](docs/guides/OFFICIAL-QQ.md) |
| 2026-10-28 | **稳定性**：DSH 端口漂移自愈（自动发现并写回配置）；排队消息落盘，重启不再丢消息 | [CHANGELOG](CHANGELOG.md) |
| 2026-10-28 | 修复 `package.json` 的 postinstall（少引号 + 乱码，曾让 `npm install` 必失败） | [CHANGELOG](CHANGELOG.md) |

## 装起来

**先选路线** —— 大多数人卡住，是因为一开始就选了最难的那条：

| 路线 | 适合谁 | 要做的事 | 需要 Node？ |
| --- | --- | --- | --- |
| **Docker**（最省事） | 只想跑起来、机器上已有 Docker | `docker compose up -d` | ❌ 不需要 |
| **一键脚本**（推荐 Windows） | 想用个人号 + 官方通道，能装 Node | `powershell -File scripts\setup.ps1` | ✅ 脚本能帮你装便携版 |
| **手动** | 要改代码 / 别的系统 | 照下面步骤来 | ✅ 自己装 |

不确定缺什么？先跑体检，它会**逐条告诉你缺什么、怎么修**：

```powershell
npm run doctor          # 或 node src/doctor.js
```

```
✓ Node 24.21.0 —— ≥ 22 满足要求
✓ DSH 目录：C:\Users\<你>\.dsh
✓ SnowLuma 在线（端口 5099） —— 扫码页：http://127.0.0.1:5099
⚠ 官方通道未就绪 —— 未启用；缺 AppID / AppSecret
   → 跑 scripts/setup.ps1 按提示粘贴 AppID/AppSecret（会当场验证），或手动填 config.official
```

### 四个常见卡点（以及怎么绕过）

| 卡点 | 症状 | 一键脚本怎么处理 | 手动怎么办 |
| --- | --- | --- | --- |
| **Node 版本** | `npm` 报 `EBADENGINE` / 启动就崩 | 检测到 <22 时**下载便携 Node 到 `tools\node`**（不动系统环境） | `winget install OpenJS.NodeJS.LTS` |
| **DSH 路径** | 装 preset 找不到 `.dsh` | 自动在 `DSH_HOME` / 家目录 / 常见安装目录里找 | 设 `DSH_HOME=<你的 .dsh>` |
| **SnowLuma 扫码** | 个人号通道永远连不上 | 探到 5099 就**自动打开扫码页** | 起 SnowLuma → 打开 `127.0.0.1:5099` 扫码 |
| **官方 AppID/Secret** | 官方通道 `100016 invalid appid or secret` | 粘贴后**当场调 `getAppAccessToken` 验证**，通过才写盘 | 填 `config.official.appid/secret` |

> 官方通道完全可选：没有 AppID 也能只跑个人号（`setup.ps1 -SkipOfficial`）。

前提：**DSH 已安装并登录**、**SnowLuma 已启动并扫码登录 QQ 小号**。这两个都是外部程序，仓库里不含，
本项目**不会代为安装或启动**（设计不变量 L6）。

```powershell
# Windows
git clone https://github.com/juju114514/qq-bridge.git
cd qq-bridge
.\scripts\first-run.ps1          # 体检 → 装依赖 → 生成 config → 装 DSH preset →（可选）启动
```

```bash
# Linux / macOS
git clone https://github.com/juju114514/qq-bridge.git
cd qq-bridge
./deploy/first-run.sh            # 同样的五步
```

先看会做什么、什么都不改：`.\scripts\first-run.ps1 -DryRun` / `./deploy/first-run.sh --dry-run`。
只想体检（不装任何东西）：`node scripts/preflight.mjs`。

> `install.ps1`（老的一键安装，带 DSH 端口/SnowLuma token 自动探测）仍然可用；
> 两者的区别：`first-run` 只编排权威工具、每一步都可单独重跑，失败会直接给出文档锚点。

## 出问题了先看哪

**出大事要立刻停**：双击 `熔断-停插件.bat`（写 `state/plugin-kill`，插件 2 秒内断开 QQ 通道并释放认领；
恢复用 `恢复-插件.bat`）。桥接模式不受影响。

| 现象 | 先看 |
| --- | --- |
| 插件不干活 | `state/plugin.log`（每条日志都落盘） |
| 工具被挡 | `state/tool-restrict.log` 里的 `allow-restrict ok 保留=N/M` |
| 通道被谁占 | `state/channel-mode.json` |
| 桥接活着吗 | `GET http://127.0.0.1:3100/health` |
| 换 SnowLuma token | `node scripts/sync-snowluma-token.mjs`（WS/HTTP 分别写对） |
| 桥接自启/守护 | 计划任务 `qq-bridge` + `scripts/run-bridge.ps1`（找 node、崩溃 5 秒重启） |



| 症状 | 去哪 |
| --- | --- |
| 不知道从哪下手 / 全新机器 | [docs/guides/FRESH-INSTALL.md](docs/guides/FRESH-INSTALL.md)（按阶段列全所有坑） |
| 具体报错 | [TROUBLESHOOTING.md](TROUBLESHOOTING.md)（96 条，按 A~S 分段） |
| 能连上但不回话 | 先查 `GET /api/socialV2/activity` 的 `paused`（[E.0](TROUBLESHOOTING.md)） |
| 守护/启动 | [docs/guides/LAUNCHER.md](docs/guides/LAUNCHER.md)（退出码契约） |
| 换机器 | [docs/guides/MIGRATION.md](docs/guides/MIGRATION.md)（DPAPI 备份跨机不可解密等） |
| 换模型 / GPT | [docs/guides/MODELS.md](docs/guides/MODELS.md) |
| 让 AI 帮你装/修 | [AGENTS.md](AGENTS.md)（AI 入口）→ [AGENT-INSTALL.md](AGENT-INSTALL.md) → [COMPAT.md](COMPAT.md)（硬契约） |

常用命令速查：[COMMANDS.md](COMMANDS.md)　文档总索引：[docs/README.md](docs/README.md)　目录/脚本命名：[docs/FOLDER_MAP.md](docs/FOLDER_MAP.md)

## 自测：三层，职责不同

| 层 | 命令 | 说明 |
| --- | --- | --- |
| 离线回归 | `node scripts/test-audit.mjs` | **50 套**，不需要 SnowLuma / QQ / DSH；CI 也跑其中一部分 |
| 活体自测 | `powershell -File scripts/live-full-test.ps1` | **54 项**，对着活的桥接跑，**会真的发 QQ 消息**（只发你自己私聊，`-MaxSends` 限流） |
| 控制台冒烟 | `node scripts/test-console.mjs` | 打 `127.0.0.1:3100` 的真机冒烟 |

## 诚实声明（别把"能跑"当"验证过"）

- **GPT / OpenAI 兼容 provider**：代码路径是透传，**功能已接入但未测试**。计价表只有 DeepSeek 的，
  其他模型按 `deepseek-flash` 兜底估算；工具调用/多模态/人格表现未验证 → [MODELS.md](docs/guides/MODELS.md)
- **Linux**：有完整的 `deploy/` 脚本与 `bash -n` 回归，但**没有真机端到端验证过**（只在 Windows 上跑通的）
- **字符集**：抓网页只按 UTF-8 解码，GBK/Big5 页面会乱码（不做编码嗅探）
- **SnowLuma**：第三方程序，本项目不依赖、不修改、不分发它的代码，只按公开的 OneBot v11 协议通信
- **QQ 账号风险**：用的是非官方协议，风控/封号风险由使用者自负

---


---

## 附：上游 README（原样保留）

> 下面是上游 `Derpyu520/qq-bridge` 的 README 正文，保留在这里是为了**与上游逐项对照**
> （版本适配历史、协议代次、安全守卫对账等细节都在里面）。本分支的改动清单见 [FORK.md](FORK.md)。

**English**: [README.en.md](README.en.md) | **中文**: [README.md](README.md)

> 🗂️ 文档索引（全部文档一句话说明 + 是否仍然有效）见 **[docs/README.md](docs/README.md)**；仓库目录/脚本命名约定见 **[docs/FOLDER_MAP.md](docs/FOLDER_MAP.md)**。
>
> 🔒 QQ 会话的权限边界与安全承诺见 **[RULES.md](RULES.md)**。
>
> 🎤 独立的「发语音」工具已拆到仓库上一级的 **`../voice-tool/`**（命令行 `voice-cli.mjs` / 图形界面 `voice-gui.mjs`），不再依赖 qq-bridge 运行。

把 QQ 消息接入 DSH agent：QQ 好友/群发来的消息会变成 DSH 会话里的用户消息，agent 的回复（含提问、工具审批）会发回 QQ。

<details>
<summary>版本与 DSH 适配历史（点开看；本 fork 当前版本以 <code>package.json</code> 为准 / DSH <code>0.2.1-rc.2</code>）</summary>

> ⚠️ **本 fork 当前版本以 `package.json` 为准**（下方是历史段落），适配 **DSH `0.2.1-rc.2`**。
> 下面这段是 **fork 之前**（上游 `Derpyu520/qq-bridge` 的 `v0.2.x` 线）的适配历史，保留作背景；
> 本 fork 的改动看 [CHANGELOG.md](CHANGELOG.md) 与 [FORK.md](FORK.md)。
> 鉴权用 `~/.dsh` 里持久化的浏览器会话签名密钥**离线铸造 Cookie** —— DSH 0.1.7 起进程启动 token
> 只存在于内存、不再落盘，旧版「从 guard 日志里读 token」的方式已失效。agent preset 是 DSH 0.1.7 起的
> `@deepseek-ai/dsh-agent-preset` Cordis 行（`~/.dsh/.agent-presets/` 目录机制已废）。协议代次
> （Cookie 鉴权 / 斜杠 RPC / `/api/remote.mux` 事件流）自 DSH `0.1.2-alpha.1` 起引入，与更早的点号
> endpoint 协议不兼容 —— **DSH `0.1.1-rc.2` 及更早**请改用 tag
> [`v0.1.0`](https://github.com/Derpyu520/qq-bridge/releases/tag/v0.1.0)；**DSH 0.1.5-rc.1** 用
> [`v0.1.5`](https://github.com/Derpyu520/qq-bridge/releases/tag/v0.1.5)；**DSH 0.1.7-rc.2** 用
> [`v0.1.7`](https://github.com/Derpyu520/qq-bridge/releases/tag/v0.1.7)。
>
> v0.2.0 修的主要是**会话待处理队列读不出来**：桥接退役/重置 QQ 会话时要先清掉 DSH 侧没跑的队列，
> 而那段解析认的是一个**从来不存在的字段**（`session/control` baseline 的 `value.queues[<id>]`）——
> 于是**每一次**退役都抛 `invalid session/control baseline`，队列清不掉、旧任务继续在 DSH 里跑，
> 而日志里只有一行警告。**注意：这不是 0.2.0 引入的**——该代码随 v0.1.7 发布，报错日志早于
> 0.2.0-rc.2 的发布，0.2.0 只是把它翻了出来。现在读队列以一元 RPC `session/projections` 为主路径、
> 以 `projections[<id>].values.inbox` 为回退形状，并补了两条回归网。
> 同一轮还按 0.2.0 的真实工具清单重新对账了 QQ 安全守卫（新增 15 个必须隐藏的工具名，
> 含全局层默认启用的 `read_mcp_resource`、`plugin_manager`、`subagent_codex` 等）。
>
> 逐条改动说明见 [docs/guides/DSH_020_ADAPTATION.md](docs/guides/DSH_020_ADAPTATION.md)（0.2.0）
> 与 [docs/guides/DSH_021_ADAPTATION.md](docs/guides/DSH_021_ADAPTATION.md)（0.2.1）。
>
> **r4 主要改动**：QQ 表情包/动图链路（表情 CDN 优先、`emoji_id` 兜底、DNS 多地址故障切换）、
> 联网搜索改用与 DSH 同源的 DeepSeek 搜索（Bing 仅兜底）、`qq_wait_for_messages` 改 5 分钟长轮询、
> 控制台切模式被 5 秒轮询改回去、回合永久「繁忙」、机器人身份未注入等 issue 修复，外加一轮整体体检。
> 逐条见 [**Release v0.2.0-r4**](https://github.com/Derpyu520/qq-bridge/releases/tag/v0.2.0-r4)。
>
> **v0.2.1-r1 主要改动**：适配 DSH 0.2.1-rc.2。修掉一处 **P0**——persona 里的 `{{cwd}}`
> 提示词变量在 0.2.1 被删除，导致**每个回合在系统提示词装配阶段直接 error、模型一次都不跑**
> （QQ 侧表现为「发消息完全没反应」）；同时把 0.2.1 新进全局层的 `working_directory`
> 与 terminal / session-query / plugin_market 一族补进安全守卫名单。
> 逐条见 [docs/guides/DSH_021_ADAPTATION.md](docs/guides/DSH_021_ADAPTATION.md)。
>
> 默认分支 `main` **就是**本版本，`git clone` 直接拿到，无需切换分支。

</details>

```
QQ 消息 ──► SnowLuma（OneBot v11 WS）──► 本桥接进程 ──► DSH Web API (127.0.0.1:3080/api)
                                                ▲                      │
                                                └── agent 回复/提问/审批 ┘
```

## 一键安装（推荐）

前提：**DSH 已安装并登录**、**SnowLuma 已扫码登录 QQ 小号**。这两个是外部程序，仓库里不含。

```powershell
git clone https://github.com/juju114514/qq-bridge.git
cd qq-bridge
powershell -ExecutionPolicy Bypass -File .\install.ps1 -OwnerQQ 你的QQ号
```

脚本会自动：

| 步骤 | 说明 |
| --- | --- |
| 检查 Node | 需要 >= 22.13（找不到就去常见安装路径和 DSH 自带运行时里找） |
| 探测 DSH | 找 DeepSeek Harness 进程监听的端口，不用手填 |
| 探测 SnowLuma | 找进程安装目录 → 读 `config/onebot_*.json` → 拿 HTTP/WS token 和端口 |
| 写配置 | 从 `config.example.json` 生成 `config.json`（已存在则备份后更新） |
| 装依赖 | `npm install`（失败自动换镜像重试） |
| 启动 + 验收 | 起桥接，轮询 `/api/status`，打印 `dshReady` / `snowluma.good` |

常用参数：

```powershell
# 也放行这几个群
.\install.ps1 -OwnerQQ 123456789 -Groups "111,222"
# 只写配置，不启动
.\install.ps1 -OwnerQQ 123456789 -NoStart
# 自动探测失败时手动指定
.\install.ps1 -OwnerQQ 123456789 -DshUrl http://127.0.0.1:54694 -SnowlumaHome "D:\SnowLuma"
```

**让 AI 帮你装**：把仓库交给任意能执行命令的 AI agent，让它按 [`AGENT-INSTALL.md`](AGENT-INSTALL.md)
一步步做——里面有期望输出、失败分支、必须停下来问人的点（登录 DSH、扫码 QQ）和验收标准。

### 日常启动（一键 + 守护）

Windows 下**只需要这一个命令**：

```powershell
.\start-bridge.ps1            # 起守护 → 守护起桥接；崩了自动拉起
.\start-bridge.ps1 -Status    # 看谁在跑、端口、SnowLuma、DSH
.\start-bridge.ps1 -Stop      # 优雅停止
.\start-bridge.ps1 -InstallStartup   # 登录自动起（计划任务）
```

三层关系：`start-bridge.ps1` → `scripts\bridge-supervisor.ps1` → `node src\bridge.js`。
**SnowLuma 不在这条链上**（第三方程序，你自己启动并登录；守护只探测 `:3000/:3001`，
不会代启）。退出码契约、重启退避、排障速查见 [docs/guides/LAUNCHER.md](docs/guides/LAUNCHER.md)。

Linux 用 systemd，不用这个：见 [docs/guides/SERVER.md](docs/guides/SERVER.md)。

### 日常维护

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\maintain.ps1          # 只报告
powershell -ExecutionPolicy Bypass -File .\scripts\maintain.ps1 -Apply   # 加密备份 + 裁日志 + 清用量
```

备份/隐私/凭据轮换/账号风控/孤儿会话/跨机灾备/非 Windows —— 见 **[docs/OPERATIONS.md](docs/OPERATIONS.md)**。

### 出问题先看排错手册

**[TROUBLESHOOTING.md](TROUBLESHOOTING.md)** —— 按「卡在哪一步」索引，覆盖安装/启动/DSH/SnowLuma/不回话/人设/媒体/控制台/兼容性/性能，
共 96 条具体错误，每条都是「现象 → 原因 → 排查 → 解决」。

### 版本对了才能跑

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\check-versions.ps1
```

比对 `compat.json`（被验证过的 DSH / SnowLuma / @snowluma/sdk / Node 组合）与你的实际环境。
别人能用你不能、或你 clone 的版本较旧时，先跑这个。

### 装完/出问题时体检

```powershell
powershell -ExecutionPolicy Bypass -File .\verify.ps1
```

会逐项检查 Node、依赖、config、DSH 端口、SnowLuma 端口与 token、白名单、角色卡、
桥接进程、`/api/status`（dshReady / QQ 在线 / AI 是否被暂停）、日志目录是否可写。

退出码：`0` 全通过、`2` 有警告仍可用、`1` 有致命问题。
`-Restart` 可在桥接没跑时顺手把它拉起来。

手装流程见 [SETUP.md](SETUP.md)。

## 全新机器：一条命令走完准备

```powershell
.\scripts\first-run.ps1            # Windows：体检 → 装依赖 → 生成 config → 装 DSH preset →（可选）启动
.\scripts\first-run.ps1 -DryRun    # 只看会做什么，不装不改不启动

./deploy/first-run.sh               # Linux/macOS：同样的五步（见 docs/guides/FRESH-INSTALL.md）
./deploy/first-run.sh --dry-run
```

它**只调用权威工具**（`preflight.mjs` / `npm install` / `setup-dsh.mjs` / `start-bridge.ps1`），
任一步失败就停，并打印「下一步看哪一节」。两条硬边界写进了测试：

- **绝不覆盖已存在的 `config.json`**（你的配置永远是你的）
- **不启动、不安装 SnowLuma**（第三方程序，设计不变量 L6）

只想单独体检（不装任何东西）：

```bash
node scripts/preflight.mjs
```

它不依赖 `npm install`（只用 Node 内置模块），逐项检查：Node 版本、仓库完整性、
依赖、`config.json` 与关键字段、`state/` 可写、端口占用、DSH 与 SnowLuma 可达性、
人格卡元数据。每条结论都带「下一步看哪一节」。

会踩的坑与对应排查的完整清单（按阶段组织）：**[docs/guides/FRESH-INSTALL.md](docs/guides/FRESH-INSTALL.md)**。

## 模型接入（DeepSeek 已测 / GPT 等未测）

桥接**不直连任何模型厂商**：它把 `config.json` 里的 `dsh.provider` / `dsh.model` /
`dsh.reasoningEffort` 原样交给 DSH，并从 DSH 的模型目录读可用档位。

| provider | 状态 |
| --- | --- |
| `deepseek-official`（默认） | ✅ 已测试（本仓库所有回归与自测都在这个组合下跑） |
| `openai`（GPT 及其他 OpenAI 兼容 provider） | ⚠️ **功能已接入，但未测试** |

```jsonc
// config.json —— 换成 GPT 时只动这三行
"dsh": { "provider": "openai", "model": "gpt-4o", "reasoningEffort": "off" }
```

**"未测试"具体指什么**（不要当成"已支持"）：

- 计价表只有 DeepSeek 的模型价 → 其他模型按 `deepseek-flash` **兜底估算**（控制台会标 estimated，金额别当真）；
- 思考强度档位词表来自 DSH 模型目录，换 provider 可能没有对应档；
- 工具调用协议、多模态（识图/表情）、人格卡与分条节奏**都没有在非 DeepSeek 模型上验证**；
- 启动日志会主动打一条醒目提示，提醒这三件事。

接入步骤（在 DSH 侧配 provider + 三行 config）、已知缺口表、验证清单：
见 **[docs/guides/MODELS.md](docs/guides/MODELS.md)**。接新模型前先跑
`node scripts/probe-dsh-providers.mjs` 看清 DSH 认识哪些 provider。

> 不要把 API Key 写进仓库：DSH 走 `apiKeyEnv`（环境变量名）而不是明文 key。

## 安全

| 面 | 文档 |
| --- | --- |
| 提示词注入 / 花费熔断 / 远程暴露 / 最小权限 / 告警 | **[docs/guides/SECURITY.md](docs/guides/SECURITY.md)** |
| 花费熔断脚本 | `scripts/guard.ps1`（超限自动停 AI + 私聊告警） |
| 备份 / 隐私 / 账号风控 | **[docs/OPERATIONS.md](docs/OPERATIONS.md)** |
| 杀软干扰 | **[docs/guides/KASPERSKY.md](docs/guides/KASPERSKY.md)** |

## 服务器 / Linux 部署

```bash
sudo ./deploy/install-server.sh --owner-qq 你的QQ号
sudo ./deploy/verify-server.sh
```

systemd 托管、崩了自动重启、日志进 journald；维护与熔断脚本见
> 先确认该不该上服务器：**[docs/guides/TOPOLOGY.md](docs/guides/TOPOLOGY.md)**（桥接是最轻的组件；DSH/SnowLuma 留在桌面时，搬桥接只会多一段链路）

**[docs/guides/SERVER.md](docs/guides/SERVER.md)**（`deploy/maintain-server.sh` / `guard-server.sh`）。

## 项目展示

📽️ [AI 仿真群友 - 项目介绍视频](https://github.com/Derpyu520/qq-bridge/releases/download/v0.1.5/project-intro.mp4)（约 11 MB）

> 视频改由 **Release 附件**托管，不在仓库里——只想安装桥接的人不必再下载这 11 MB（它此前占整个仓库体积的 88%）。
>
> **来源说明**：这段视频是上游原作者 [Derpyu520](https://github.com/Derpyu520/qq-bridge) 制作并托管在他自己仓库 Release 里的，不是本仓库生成或托管的文件。本仓库只保留链接。

## 代码结构

`src/bridge.js` 目前约 1.34 万行（`main()` 占 1.1 万行、147 处路由分派）。
**分阶段拆法与进度工具**见 **[docs/REFACTOR-BRIDGE.md](docs/REFACTOR-BRIDGE.md)**：

```powershell
node scripts/route-inventory.mjs   # 导出全部路由（115 条唯一路径）
node scripts/test-router.mjs       # 路由表单测
```

## 架构

- **QQ 侧**：`@snowluma/sdk` 的 `SnowLumaWebSocketClient`（OneBot v11 WebSocket 客户端，自动重连）
- **DSH 侧**：适配 DSH 0.1.2 起引入、**0.2.1-rc.2 上逐项复核**的协议——用本机持久化签名密钥铸造会话 Cookie 鉴权、`/api/<namespace>/<method>` 斜杠 RPC、`/api/remote.mux` + `session/follow` 事件流（`session/control` 的队列读 `value.projections[<id>].values.inbox`，另有一元 `session/projections` 主路径）；复用 `AbstractApiClient` 传输层但不再依赖旧版 zod value schema。会话模型由桥接按 `config.json` 的 `dsh.model` 逐会话 `session.selectModel` 固定（默认 `deepseek-flash` = DeepSeek-V41-Flash，多模态）
- **agent 自主收发 QQ**：DSH 的 MCP 客户端（`~/.dsh/profiles/web/cordis.patch.yml` 配置）接入三个 MCP server：
  - `snowluma`（桥接自带 `src/mcp-snowluma-safe.js`）：QQ 动作**安全子集**（查状态/查群/查消息/发消息，发送强制白名单；发送工具支持可选 `replyToMessageId` 引用回复）
  - `snowluma-host`（桥接自带 `src/mcp-host-server.js`）：**只有** `snowluma_status`（只读探活 `get_login_info`）。
    ⚠️ **v0.1.5 起移除了 `start_snowluma` / `stop_snowluma`**（以及 `snowluma.allowProcessControl` 配置项）——
    原因是 **SnowLuma EULA §5.4** 规定「将其并入第三方安装包或 Docker 镜像、**通过自动化脚本部署**」
    须事先取得书面授权，而原生组件属专有组件。本程序**只探测、不部署**：SnowLuma 的安装、启动与扫码
    始终由你自己完成（详见 [LICENSE](LICENSE) 与 [RULES.md](RULES.md)）。
  - `web-search-safe`（桥接自带 `src/mcp-web-search-safe.js`）：只读 `web_search` / `web_fetch`（带 SSRF 防护），供 agent 查网络用语/资料。
    **搜索优先复用 DSH 原本的联网搜索**（同一个 DeepSeek Anthropic 兼容端点 + `web_search` 服务端工具，凭据按 `config.webSearch.apiKey` → 环境变量 `DEEPSEEK_API_KEY` → DSH 的 `.credentials.yaml` 顺序解析），
    因而结果质量与 DSH 内的搜索一致、且**不再默认把群聊关键词发给 Bing**（Bing RSS 只在 DeepSeek 不可用时兜底）。
    抓取仍由桥接自己做 SSRF 校验并限制正文大小；**黑话学习默认开启**，会把群聊里提取的词条交给所选的搜索后端。
    数据出机清单见 [NOTICE.md](NOTICE.md) 的「数据出机清单」，不需要就关掉黑话自动研究（`slang.autoResearch`）或把 `webSearch.provider` 设为 `bing`。
- **会话模型**：每个 QQ 会话（私聊/群）对应一个独立的 DSH 会话，统一归组到「QQ 聊天」工作区（不再散落未分组）；映射持久化在 `state/sessions.json`
- **性格定制**：QQ 会话默认使用 `qq-chat` agent preset，`reserved2` 使用 `qq-chat-v2`。DSH 0.1.7 起 preset 不再是 `~/.dsh/.agent-presets/<名>/` 目录，而是 `plugins/qq-agent-presets/` bundle 生成并插入 profile 的一条 `@deepseek-ai/dsh-agent-preset` 行（重启 DSH 后生效）；人格与默认 DSH 一致（coding agent），仅附加 QQ 场景规则；**角色扮演**是可选机制——由控制台或管理端设置 `state/current-role.json` 注入（群友无法更改）
- **本地控制台**：桥接自带 Web 控制台 `http://127.0.0.1:3100`——左侧按操作任务分为「运行总览 / 会话与审批 / 人格与角色 / 二代仿真 / 一代仿真 / 黑话词库 / 令牌与花费 / 访问与安全 / 调试与运维 / 工具参考」十个页面，右上角搜索框可跨页定位任意功能项；支持**浅色 / 深色双主题**（顶栏一键切换，未选择时跟随系统）；切换运行模式（chat / closed-agent / reserved / reserved2）、设置角色、静默开关、查看活动日志、修改管理员/控制台令牌，全部即时生效；访问需要令牌（`config.json` 的 `consoleToken`，未配置时自动生成并打印在启动日志；控制台内可手动修改或重新生成）
  - **令牌与花费看板**：实时显示 AI 的 token 消耗与折算金额（元），可下钻到**每个群 / 每个好友 / 每一轮对话**（轮次、步数、缓存命中/未命中输入、输出、命中率、花费、峰谷时段），并有**按时间的消耗走势图**（24 小时 / 3 天 / 7 天 / 30 天，柱子按高峰/空闲着色，一眼看出什么时候烧得凶、哪几个小时是 2 倍价）。累计总量取自 DSH 的 `tokenUsage` 投影（精确，含桥接启动前的历史），逐轮明细由 `assistant/message` 的 `usage` 折叠而来；金额按 DeepSeek 官方价目表折算并区分**高峰 / 空闲时段**（高峰单价为空闲的 2 倍，已内置中国法定节假日）。详见 [docs/guides/TOKEN_USAGE_CONSOLE.md](docs/guides/TOKEN_USAGE_CONSOLE.md)
  - **人格（角色扮演）管理**：列表点选即可载入查看/编辑提示词，支持新建、保存修改、改名（自动重命名文件）、另存为副本、删除；超过注入上限或含一代专用指令会实时提示
  - **两层提示词可分别查看与修改**：「仿真提示词」（预设内置，管行为与协议，保存后同步到 DSH，需重启生效）与「人格提示词」（`roles/*.md`，管人设与语气，保存即生效）；仿真层保存前做安全不变量校验与自动备份，可一键还原
  - **会话初始提示词**（二代仿真）：「二代仿真 → 初始提示词」里可以给某个群/私聊预写一段环境说明（圈子主题、群内氛围、常见话题、忌讳），AI **只在该会话第一次唤醒时收到一次**（之后已在会话上下文里，不再重复注入）。可在群还没说过话时提前写；AI 既读不到也改不了这份设置（仅控制台接口）。会话被重置（「会话映射」里的重置或「重置二代状态」）后，下一次首次唤醒会重新带上它。字数上限见 `socialV2.initialPromptMaxChars`
  - **DSH 思考强度**：默认 `max`，可选 `high` / `low`，档位从 DSH 实际公布的能力读取，保存后下一条消息生效；控制台会明示该设置同时写入 DSH 全局默认（`~/.dsh/settings.yaml`）
- **运行模式**：
  - `chat`：白名单群 + 白名单私聊 → qq-chat 安全聊天
  - `closed-agent`：仅私聊 owner（config.json 的 ownerQQ，可在控制台设置）→ 完整工具（默认用 DSH 自己声明的默认 preset，即 `standard`；可在控制台「closed-agent preset」下拉改为任意 DSH preset），可在 QQ 上操控 DSH
  - `reserved`（一代仿真）：仿真群友，观望/活跃/试探/退场状态机，选择性参与、按空格分句发送、主动收尾
  - `reserved2`（二代仿真，运行 `setup-dsh.mjs` 后 DSH 默认）：文本不自动转发，AI 通过 `qq_get_unread_messages` / `qq_send_message` 等工具自主看消息、发言、等待、设置唤醒/潜水；DSH 端使用 `qq-chat-v2` preset
- **交互增强**：
  - agent 通过 `ask_user_question` 提问时，问题会转发到 QQ，回复即自动应答
  - agent 请求工具审批时，转发到 QQ，回复「通过」/「拒绝」即可决策
  - 支持 DSH 斜杠命令（如 `/model`）与 `/reset`（重置会话上下文）
  - 群聊引用/回复会解析成「被引用人 + 原文」注入 DSH（如 `[引用 Derp：El Psy Kongroo是啥]机关的走狗`），让 AI 判断这句话是对谁说的，不会把群友之间引用第三方的对话误当成指向自己；引用机器人自己时会被视为必回
  - **图片/表情（含动图 GIF）**：表情包优先走 QQ 的 CDN 直链，`get_image` 失败时用 `emoji_id` 推出 CDN 地址兜底；媒体元数据保留 `emoji_id`/`summary`/`sub_type` 等字段。下载走同一套 SSRF 防护传输，并修掉了「DNS 先返回 IPv6、本机没有 IPv6 出口 → 每次白等 20 秒」的根因（改为 **IPv4 优先 + 逐地址故障切换**），动图表情不再时好时坏。单条消息上限默认 8MB / 64MP / 5 张（`socialV2.media`）
  - MCP 发送工具支持可选 `replyToMessageId`，并新增专用 `qq_reply` 工具：AI 可以先用 `qq_get_group_history` 拿到真实消息 id，再引用/回复某条消息（是否允许 AI 主动使用由人格/策略决定；桥接会检测发送类工具调用并自动跳过该回合的重复自动转发）
  - 一代仿真模式（`reserved`）下，AI 可以只输出 `[SILENT]` 表示“潜水/不接话”，桥接会静默不发送
  - 一代仿真模式（`reserved`）按空格分句：AI 用空格表示拆成多条消息；中英文/数字之间的空格也会被当成分条信号，不想分条就不要加空格（`reserved2` 不适用，分条请用 `qq_send_message` 数组）

## 前置条件

1. 运行中的 DeepSeek Harness Web（默认 `http://127.0.0.1:3080`）
2. 运行中的 SnowLuma，且配置好 OneBot WebSocket 与 HTTP API（默认 `ws://127.0.0.1:3001` / `http://127.0.0.1:3000`，`accessToken` 视配置填写）
3. Node.js ≥ 22.13

## 安装与配置

```bash
npm install        # 安装依赖（postinstall 会自动修补 @snowluma/sdk 的 ESM 打包 bug）
```

复制 `config.example.json` 为 `config.json` 后编辑：

> Windows CMD 用户请用：`copy config.example.json config.json`

> ⚠️ 真实 `config.json` 与 `state/` 不会进入公开仓库，仓库只提供脱敏的 `config.example.json` 模板。

| 字段 | 说明 |
| --- | --- |
| `dsh.baseUrl` | DSH Web 地址，默认 `http://127.0.0.1:3080` |
| `dsh.provider` / `dsh.model` / `dsh.reasoningEffort` | DSH 会话使用的模型/推理强度；若你的 DSH 没有示例中的模型，改成 DSH 设置页里可用的模型即可（选择失败只打日志，不阻塞启动） |
| `dsh.authToken` | DSH launch token（进程启动凭据）。**通常应留空**：留空时桥接用 `~/.dsh/.credentials.yaml` 里持久化的签名密钥**离线铸造**会话 Cookie，不依赖任何进程期状态（DSH 0.1.7 起启动 token 只存在于内存、日志里那条是上一个进程的陈旧值，换 Cookie 只会 401）。只有显式填了才会优先走 token 交换 |
| `dsh.authHeader` / `dsh.authPrefix` | 保留字段，当前新版 DSH 链路使用 Cookie 交换，不再直接发送该鉴权头 |
| `snowluma.wsUrl` | SnowLuma OneBot **WebSocket** 地址（如 `ws://127.0.0.1:3001`） |
| `snowluma.httpUrl` | OneBot **HTTP API** 地址（如 `http://127.0.0.1:3000`）；不要填 WebSocket 端口，否则会报 HTTP 426 |
| `snowluma.accessToken` | OneBot accessToken，未配置留空 |
| `snowluma.followDiscoveredEndpoint` | 默认 `true`。换 QQ 账号后 token 与端口都会变，桥接会自愈：重新发现并**跟随** SnowLuma 的端点（同时写回 `config.json`）。**想跑第二个实例 / 指向另一份 SnowLuma 安装（多账号、测试）时设为 `false`** —— 那时只自愈 token，绝不动 URL，也不写回 URL。详见「已知行为」 |
| `snowluma.silenceWarnMs` | 上游静默告警阈值（毫秒），默认 `600000`（10 分钟）。已连接但这么久没收到任何事件包（含心跳）时打警告；这只是**提示**，不确定性的判断交给 `good` |
| `snowluma.launcherPath` / `homeDir` | SnowLuma 安装目录（用于 token/端点自发现）。⚠️ 桥接**不会**启动或停止 SnowLuma（见 `LICENSE`） |
| `agentPreset` | QQ 会话使用的 DSH agent preset，默认 `qq-chat`（改性格见下文） |
| `socialV2.agentPreset` | `reserved2` 模式使用的 DSH agent preset，默认 `qq-chat-v2` |
| `socialV2.initialPromptMaxChars` | 会话「初始提示词」（控制台为某个群/私聊预写的环境说明）的字数上限，默认 2000，允许 100~8000。越界值会在启动时收敛并保持原文件不动 |
| `socialV2.media` | 图片/表情的上限：`maxBytes`（单条消息总字节，默认 8MB）、`maxPixels`（单张像素，默认 64MP）、`maxCount`（单条最多处理几张，默认 5）。越界值启动时收敛 |
| `webSearch.provider` | 联网搜索后端：`auto`（默认，优先 DeepSeek、失败回退 Bing）/ `deepseek`（仅 DeepSeek，无凭据时报错）/ `bing` |
| `webSearch.apiKeyEnv` / `apiKey` | 搜索凭据的环境变量名（默认 `DEEPSEEK_API_KEY`）/ 直接写死 key（不推荐）。都不设置时读 DSH 的 `$DSH_HOME/.credentials.yaml` 里同名 ref |
| `webSearch.baseURL` / `model` / `maxUses` / `maxResults` | 搜索端点（默认 `https://api.deepseek.com/anthropic/v1`，必须 https 且解析到公网）、模型（默认 `deepseek-v4-flash`）、单次搜索最多用几次工具、返回条数上限 |
| `workspaceTitle` | QQ 会话在 DSH 界面中的归组名称，默认「QQ 聊天」 |
| `allow.private` / `allow.groups` | 白名单（QQ 号/群号数组）；留空且 `allowAllWhenEmpty: true` 时放行全部 |
| `deny.*` | 黑名单，优先于白名单 |
| `ackMessage` | 消息投递后的立即回复，空字符串关闭 |
| `sendDelayMs` | QQ 连续发送间隔，防止触发频率限制 |
| `consolePort` | 本地控制台端口，默认 `3100` |
| `consoleToken` | 控制台访问令牌；留空时启动自动生成并保存到 `state/console-token` |

> ⚠️ `allowAllWhenEmpty: true` 表示「白名单没填就全部放行」——把 agent 接入 QQ 等于把账号控制权交给了模型，建议先填白名单。

### DSH 端安装（必做：装 preset + 挂 MCP）

桥接和控制台能跑起来还不够，DSH 端还需要安装两个聊天 preset（`qq-chat` / `qq-chat-v2`）并挂载 MCP。**单机新装同样必须执行这一步**（不是只有「另一台设备」才需要），装完还要**重启 DSH**：

```bash
node scripts/setup-dsh.mjs
```

> 全新环境下脚本会把 DSH 默认模式设为 **`reserved2`（二代仿真）**，并创建本地 `state/mode.json` 兜底；这样 AI 使用 `qq_send_message` 等工具收发消息时，DSH 会自动使用 `qq-chat-v2` 模式。如果本机已存在旧的 `state/mode.json` 或 DSH 设置值，脚本会保留不覆盖。之后可在**桥接控制台**（默认 `http://127.0.0.1:3100`）顶部按钮切换模式，控制台会同时写入 DSH 设置与本地兜底文件。

详细步骤见 **[docs/guides/DSH_SETUP.md](docs/guides/DSH_SETUP.md)**。

## 完整启动流程（从零开始）

共 6 步。DSH 已安装并运行，缺的是 SnowLuma 本体 + 桥接侧的 DSH 端安装（**第 2、3 步最容易漏，漏了 QQ 上会毫无反应**）：

1. **DSH**（已运行，无需操作）
   确认 `http://127.0.0.1:3080` 能打开即可。

2. **装桥接并复制配置**
   ```bash
   git clone https://github.com/Derpyu520/qq-bridge.git
   cd qq-bridge
   npm install
   ```
   Windows CMD 用 `copy config.example.json config.json`，其他平台用 `cp config.example.json config.json`。
   **示例模板里 `allow.private` / `allow.groups` 是空数组**——空白名单 + `allowAllWhenEmpty: false` 时桥接不响应任何消息（这是刻意的 fail-closed 默认值）。白名单在第 5 步填。

3. **装 DSH 端（preset + MCP），然后重启 DSH**
   ```bash
   node scripts/setup-dsh.mjs
   ```
   装完**必须重启 DSH**——preset 与 MCP 只在 DSH 启动时加载。
   跳过这步桥接不会崩，但群聊会话拿不到 `qq-chat` preset，桥接会**拒绝建会话**（有意的安全设计：绝不回退到带 bash/文件工具的默认 preset），表现同样是 QQ 上没反应。

4. **下载并解压 SnowLuma**
   - 下载：<https://github.com/SnowLuma/SnowLuma/releases/latest> 选 `SnowLuma-v<版本>-win-x64.zip`（完整版，自带 Node 运行时；Lite 版需本机 Node 22.13+）
   - 解压到任意目录（例如 `C:\SnowLuma`），双击 `launcher.bat`

5. **首次引导（WebUI）+ 填写桥接配置**
   - 打开启动日志里的 WebUI 地址（README 写的是 `http://localhost:5099`，以你启动日志里实际打印的为准）
   - 用**启动日志中的初始密码**登录，按引导：同意条款 → 设置密码 → 接入 QQ 进程（扫码登录）
   - 在 WebUI 里配置 OneBot 连接：开启 **WebSocket 服务端** 和 **HTTP API**，分别记下**端口**（默认 WS `3001`、HTTP `3000`）和 **accessToken**（若配置了）
   - 回到 `config.json` 填好 `snowluma` 段，并把 `allow.private` / `allow.groups` 换成**你自己的 QQ 号 / 群号**：

     ```json
     "snowluma": {
       "wsUrl": "ws://127.0.0.1:3001",
       "httpUrl": "http://127.0.0.1:3000",
       "accessToken": "你在 WebUI 里配置的 token（没配置就留空）"
     }
     ```

   `wsUrl` 是 OneBot **WebSocket** 端口，`httpUrl` 是 OneBot **HTTP API** 端口（不要填成同一个 WS 端口，否则 MCP 工具会报 HTTP 426）。

6. **启动桥接**

   Windows（推荐，带守护）：
   ```powershell
   .\start-bridge.ps1          # 起守护 → 守护起桥接；崩了自动拉起
   ```

   任意平台（前台裸跑，没有守护，只适合调试）：
   ```bash
   npm start
   ```

   看到 `SnowLuma 已连接` 即成功；然后 QQ 上给机器人账号发条消息测试。
   Linux 上生产请用 systemd（见 [docs/guides/SERVER.md](docs/guides/SERVER.md)）。

## 运行与运维

```powershell
.\start-bridge.ps1            # 一键启动（守护托管：崩溃自动拉起、单实例、退避重启）
.\start-bridge.ps1 -Status    # 看谁在跑、端口、SnowLuma、DSH
.\start-bridge.ps1 -Stop      # 优雅停止
.\start-bridge.ps1 -InstallStartup   # 登录自动起（计划任务，失败则退到启动文件夹）
```

**⚠️ 重要**：
- **桥接只能运行一个实例**（有单实例锁，重复启动会被拒绝并提示"已有实例在运行"）
- **用 `start-bridge.ps1` 启动**：它起的是 `scripts/bridge-supervisor.ps1`（守护），
  崩溃后按 5/10/20/40/60 秒退避重启，连败 5 次才放弃。入口契约见
  [docs/guides/LAUNCHER.md](docs/guides/LAUNCHER.md)
- 桥接异常/消息无反应时：`.\start-bridge.ps1 -Stop` 然后重新 `-Start`；
  或直接看 `state\logs\supervisor.log` 与 `state\bridge.log`
- **SnowLuma 不在守护范围内**：它是第三方程序，必须你自己启动并登录；守护只探测
  `:3000/:3001`，不会代启（设计不变量 L6）
- **重启 DSH 通常不需要动桥接**：每 5 秒探活，DSH 不可用期间收到的 QQ 消息在桥接进程内排队（最多 96 条/会话，满后丢最旧项），恢复后尝试补投。桥接进程退出会丢失内存队列；断线期间已经结束的回复暂不保证补发。
- 修改 `config.json` / `roles/` / `state/current-role.json` 后重启桥接生效；修改 `dsh/agent-presets/`（改完要跑 `node scripts/build-agent-preset-patches.mjs` 重新生成 bundle patch）或 MCP 配置后重启 DSH 生效

日志示例：

```
12:00:01 [bridge] SnowLuma 已连接：ws://127.0.0.1:3001
12:00:02 [bridge] 新会话 private:12345678 -> sess_xxxx
12:00:02 [bridge] 已投递 private:12345678: 你好
12:00:20 [bridge] agent 回复 (private:12345678) 42 字
```

## 自测（不需要 SnowLuma / QQ）

> 想连**真的**桥接/QQ 一起测，用 `scripts/live-full-test.ps1`（54 项，只发你自己私聊，
> 有 `-MaxSends` 限流）。下面这些是不需要任何外部依赖的离线回归。

离线回归（使用临时目录和模拟服务，不读取真实配置、不发 QQ 消息）：

```bash
npm run test:audit
```

reserved2 的 token 开销优化、消息水位协议、升级及回退说明（该专项分析为本地文档，未随仓库发布。）专项离线回归可运行 `npm run test:token`，已包含在上面的完整回归中。

控制台「令牌与花费」看板的账本与价目表回归（峰谷分时、幂等折叠、基线合并、压缩与容错）：

```bash
npm run test:tokens        # 单元测试
npm run test:console-ui    # 离线浏览器回归（含看板渲染与逐轮下钻）
```

本轮审查与修复明细为本地审计文档，未随仓库发布。升级后会为没有权限元数据的历史映射重建一次 QQ 会话；模式或 preset 变化也会自动重建，避免保留旧权限。旧历史仍在 DSH 中。

验证 DSH 侧链路是否打通（会创建一个独立测试会话，不影响现有会话）：

```bash
npm run self-test
```

预期输出：连接成功 → 测试会话创建 → prompt 被接受 → 打印 agent 回复。

## 目录结构

```
qq-bridge/
  config.example.json   # 配置模板（脱敏占位符；真实 config.json 不入库）
  README.md / README.en.md / RULES.md   # 根目录只留这三个文档，其余全在 docs/
  docs/
    README.md           # 文档索引（每篇一句话 + 是否仍然有效）
    FOLDER_MAP.md       # 目录结构与 scripts/ 命名约定
    guides/             # 面向使用者/运维：PROJECT_GUIDE / DSH_SETUP / VOICE / TOKEN_USAGE_CONSOLE / CONSOLE-UI-TESTING
    design/             # 设计与规划：GEN2_SIMULATION_PLAN / SOCIAL_MODE_PLAN / DSH_QQ_TOOLS_PLAN / 真人语感策略
    research/           # 调研：SnowLuma功能调研 / QQ消息免打扰 / 表情包能力 / 本地模型选型
    audits/             # 审查与优化报告（体检、控制台、token）
    legacy/             # 历史归档（已被取代或问题已全部修复的旧报告）
  audio/                # 语音库：把准备好的音频放这里，可作 QQ 语音发出（用法见 docs/README.md 文档索引）
  dsh/agent-presets/    # qq-chat / qq-chat-v2 的 DSH agent preset 模板
  plugins/qq-mode-console  # DSH 插件：注册 qq-mode 设置命名空间（仅 host 半，UI 卡片未实现）
  src/
    bridge.js           # 主程序
    dsh-client.js       # Node 版 DSH API 客户端（WS 下行）
    md-to-plain.js      # Markdown → QQ 纯文本
    self-test.js        # DSH 侧自测
  scripts/              # 测试/运维脚本
    onebot-ws.js 的测试见 scripts/test-onebot-ws.mjs（自带客户端，不依赖 @snowluma/sdk）
  state/                # 运行时数据（不入库）
```

> 🎤 **独立的「发语音」工具不在这里**：它是仓库上一级的 `../voice-tool/`（`voice-cli.mjs` /
> `voice-gui.mjs` / `public/voice.html` / `发语音.cmd`）。图形界面双击上一级的「发语音-图形界面.cmd」。
> 它只依赖 SnowLuma，共享内核仍由本仓库 `src/voice-core.js` / `src/snowluma-conn.js` 提供（单一实现）。
>
> ```bash
> cd ../voice-tool
> node voice-cli.mjs status     # 账号/token 自动发现 + 连通性
> node voice-cli.mjs list       # 可发的群聊/私聊 + 语音库
> node voice-cli.mjs            # 交互菜单
> node voice-gui.mjs            # 图形界面（本地小服务 + 浏览器 UI）
> ```

## SnowLuma 版本与上游健康（「连上了但收不到消息」）

「注入」在这个技术栈里只发生在一处：**SnowLuma 用原生组件挂进 QQ 客户端进程**（它自己日志里叫
`[Hook]`，载体是安装目录的 `native/snowluma-win32-x64.{dll,node}`）。**本桥接没有任何原生/注入面**
（依赖全为纯 JS，源码里没有 `.dll` / `.node` / FFI / 进程注入），也不启动、不控制 SnowLuma 或 QQ ——
所以「QQ 注入失败」不可能是本桥接造成的。但**桥接过去无法把这个失败讲清楚**，于是它经常被误报成
「qq-bridge 的问题」。现在桥接会主动把上游健康报出来。

### 已知行为：连上了 ≠ 收得到

SnowLuma 的 `[Hook]` 会退化：它的进程和 OneBot WebSocket **都还活着**，但收不到 QQ 侧的数据。
它自己的日志长这样：

```
WARN [Hook] receive path stale: PID=… UIN=… silentFor=136193ms; reporting good=false
WARN [Hook] process enumeration timed out after 4000ms (worker abandoned)
```

这时桥接这边**一切正常**：WebSocket 通、日志打过 `SnowLuma 已连接`、控制台没有异常，但群里一条消息都不来。
桥接现在对此做两件事：

1. **主信号**：每 30 秒一次的 `meta_event/heartbeat` 载荷里的 `status.good`（SnowLuma 对「QQ → 原生 hook → 我」这条**接收链路**的自评，静默约 105 秒后翻 `false`）。心跳是 SnowLuma 自己的定时器无条件发的，所以这条信号免费且及时，且不需要较新的运行时。
   兜底：每 60 秒问一次 `get_status`（`{online, good}`）。加分项：`bot_status`（账号会话上下线，**SnowLuma 1.14.20 才真的有**）+「距最近一个事件包的时长」（只能证明进程/WS 还活着，**不能**证明收得到 QQ 数据 —— 心跳会一直来）。
   > ⚠️ **不要用 `get_login_info` 取 `good`**：它只返回 `{user_id, nickname}`，而 SDK 不校验 data 载荷 ⇒ 不会报错、`good` 永远是 `null`、这条判断变成永不触发的死代码。（本功能的第一版实现正是这么写错的，回归里已加反面断言钉住。）
2. 判定退化时：日志打**明确指向 SnowLuma `[Hook]`** 的警告、控制台「运行总览」出现 `SnowLuma 上游` 卡片、
   「访问与安全」页出现告警条，`GET /api/status` 的 `snowluma` 字段给出 `degraded` / `good` / `hint`。

排查顺序：控制台看 `SnowLuma 上游` 卡片 → 看 SnowLuma 的 `logs/snowluma-*.log` 里的 `[Hook]` 行 → 再考虑升级 SnowLuma（**升级不换原生组件，见下**）。

### 版本要求

| 组件 | 要求 | 说明 |
| --- | --- | --- |
| SnowLuma **运行时**（QQ 网关本体） | **1.14.20 已实测**（1.14.9 亦兼容） | **实测记录（2026-10-03，SnowLuma 1.14.20 + QQ 在线）**：包 SHA256 与官方发布摘要一致；心跳 `status.good=true`／`interval=30000`；桥接走完「首次 1006 → 自愈 WS token → 已连接」；收到群消息（`lastPacketKind: message/group`）；完整往返成功（唤醒 → DSH 建会话挂 `qq-chat-v2` → 工具发送 1/1 条 → 实际发出两条回复）。 ⚠️ **升级运行时不会更换注入用的原生组件**：实测 `native/snowluma-win32-x64.{dll,node}` 与 `websocket-win32-x64.node` 在 **1.14.9 与 1.14.20 之间逐字节完全相同**（三方对比：官方 1.14.9 包 == 本机安装 == 官方 1.14.20 包），变的只有 `index.mjs`（+414 KB）等 JS 层。所以**升级能带来 OneBot 事件流水线、收发与新区块链路上的修复（`bot_status`、markdown 带 text、事件种类订阅更全），但不会修「原生 hook 挂不上 QQ」这类问题** —— 那种要走 SnowLuma 自己的排查。**升级 SnowLuma 是使用者自己的事**：本桥接只探测、不部署（见 [NOTICE.md](NOTICE.md) 与 [RULES.md](RULES.md)） |
| `@snowluma/sdk` / `@snowluma/mcp`（本仓库依赖） | 已钉 `^1.14.20` | 客户端库；OneBot v11 是稳定契约，新库可连旧运行时（本项目实测：库 1.14.20 + 运行时 1.14.9 可正常收发） |
| `bot_status`（账号上下线） | **1.14.20 有；1.14.9 没有** | 逐一核对的只有这两个版本：`bot_status` 在 1.14.9 的 `index.mjs` 里出现 **0** 次、1.14.20 里 **3** 次（带 `sub_type`/`user_id`）。**具体从哪个版本引入未逐版核对**。桥接对老运行时**优雅降级**：订阅不到就只靠心跳 `good` 与 `get_status` |

### 已知行为：HTTP token 与 WS token 是**两个不同的值**

SnowLuma 同一个账号的 **HTTP token（默认 3000 端口）与 WebSocket token（默认 3001 端口）并不相同**
（实测；`snowluma.accessToken` 里通常只能存一个 —— 存的是 HTTP 那个）。因此：

- **桥接每次启动的首次 WS 连接几乎必然失败一次**（日志里 `SnowLuma 连接断开（code=1006）` →
  `SnowLuma 首次连接未成功（将在后台自动重连并尝试自愈 WS token）`），随后自愈重新发现 WS token、
  重连成功，才打出 `SnowLuma 已连接`。**这条序列是正常的，不是故障。**
- 真正会一直连不上的情况：**自愈无从下手** —— `snowluma.homeDir` 没配 / 被移动 / 读不到
  SnowLuma 的 `config/onebot_<QQ号>.json`，或权限不足。这时日志里会有 `token 自愈失败`，
  而 QQ 侧表现为**完全收不到消息**。先确认 `homeDir` 指向真正的 SnowLuma 安装目录。

### 已知行为：端点自愈会覆盖你写的 `wsUrl`

换 QQ 账号后 OneBot 端口与 token 都会变，所以桥接在连不上时会自愈：重新发现 SnowLuma 的端点并
**写回 `config.json`**。这在主场景下是对的，但它不区分「配置里是个过期值」和「你就是要指向别处」——
想跑第二个实例或指向另一份 SnowLuma 安装时会连错账号。要关掉：

```json
"snowluma": { "followDiscoveredEndpoint": false }
```

关掉后**只自愈 token**（换账号仍能恢复），绝不动 URL、也不写回 URL。

## 已知限制

- agent 回复在回合结束时一次性发送（不做流式逐字转发）；回复超过 `socialV2.send.maxMessageChars`（默认 500 字，可用 `social.maxReplyChars` 调整）自动按句读/URL 边界分段
- 图片及部分表情可以通过安全下载接入多模态模型；语音/视频以及无法取得图片字节的消息仍使用占位文本
- **发**语音是支持的（独立工具的图形界面 / 命令行 / AI 工具，见 `docs/README.md` 的文档索引）；但**收**到的语音目前只显示占位文本，不做语音转写入上下文
- **AI 发语音默认关闭**（`socialV2.voice.enabled` 与 `tools.sendVoice` 默认 `false`）：先把音频放进 `audio/`，再到控制台打开开关；你自己发语音不受这个开关影响
- agent 的 Markdown 回复会转成纯文本（链接保留 `文字 (url)` 形式）
- **不再依赖 `@snowluma/*`**：QQ 侧的 OneBot 客户端是本仓库自带的 `src/onebot-ws.js`（公开 OneBot v11 协议 + Node 内置 WebSocket）。之前为了绕开 `@snowluma/sdk` 的 ESM 打包 bug 需要 `postinstall` 去修改它的 `dist`，那条链路已一并删除——**本仓库不再修改任何第三方包**

## 合规提醒

SnowLuma 是独立第三方项目，与腾讯/QQ 无隶属关系，仅供学习与技术研究；使用前请阅读其 EULA 与《QQ 用户协议》。