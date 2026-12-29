# 提交到 awesome-dsh-plugin（已收录，PR #10986 已合并）

> 目标清单：<https://github.com/awesome-dsh-plugin/awesome-dsh-plugin>（CC0，7000+ 条目）
> 状态：PR [#10986](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/10986) 已于 2026-12-30 合并进 main。
> 已合并的条目文件：data/plugins/juju114514__qq-bridge--plugin.yml（内容与清单 main 中的条目一致）：

```yaml
url: https://github.com/juju114514/qq-bridge/tree/main/plugin
name: juju114514/qq-bridge#plugin
category: notify
description:
  zh: "把 QQ 接进 DSH 的通道薄插件（从仓库 plugin/ 子目录安装，默认关闭，需在配置里把 enabled 设为 true）：OneBot v11 双向通路（群/私聊各成一个会话）、进程内 qqb_* 工具（发消息、引用回复、读最近/未读、等新消息），同一份 state 只允许一个通道收消息（通道互斥）。需自备 SnowLuma 或 NapCat 等 OneBot v11 网关；群聊只响应 allowGroups 里列出的群（留空则一个都不响应），私聊则对任何能给该账号发消息的人都会响应；群记忆交接、人物印象、控制台与守护进程视图属于同仓库里另行运行的 bridge（sidecar），不是本插件自带。基于 Derpyu520/qq-bridge 的分支，不要与上游 bridge 在同一 QQ 账号上同时运行。"
  en: "QQ channel for DSH as a thin plugin installed from the repo's plugin/ subdirectory (off until enabled is set to true in its config): a bidirectional OneBot v11 link (one session per group/private chat), in-process qqb_* tools (send, quoted reply, recent/unread reads, wait-for-message) and a channel mutex so only one channel receives messages per state directory. Needs a OneBot v11 gateway such as SnowLuma or NapCat; group chats are answered only for groups listed in allowGroups (empty = none), while private chats are answered for anyone who can message the account. Handoff memory, people notes, the console and the supervisor view belong to the separate bridge (sidecar) in the same repository and are not part of the plugin. A fork of Derpyu520/qq-bridge: do not run it together with the upstream bridge on the same QQ account."
```

> 2026-12-30 更新：PR #10986 已合并（UTC 2026-12-29T19:49Z）；复验评论（8198448361，UTC 2026-12-29T20:11:37Z）确认按路径 ② 规范文件名与条目描述并摘除 `held: author`，文件名/name 已修正，CI 通过；上方 zh/en 文案与清单 main 中的条目逐字一致。
> DSH **Plugins → Discover** 读取的 `dsh-plugin-catalog` 索引包最后发布于 2026-12-29T16:22:39Z（早于本次合并）；合并后的条目需等该目录包下次刷新才会出现在 Discover。

## 门槛核对（逐条）

| 规则 | 我们 | 结论 |
| --- | --- | --- |
| 仓库里有任意 package.json 声明 dsh.bundle | plugin/package.json 有 | ✅ |
| 仓库存在、未归档 | 存在、未归档 | ✅ |
| 仓库年龄 ≥ 1 天 | 创建于 2026-10-25 | ✅（5 天） |
| 不是 DSH 本身 | 不是 | ✅ |
| 一个 PR 只加 1 条 | 只加这一条 | ✅ |

## 为什么用 tree/main/plugin 这种 URL

清单里已经有很多 monorepo 子目录条目。市场生成安装命令的规则是：

```
dsh plugin --profile web add github:<owner>/<repo>#path:/<subdir>
```

我们这条会变成：github:juju114514/qq-bridge#path:/plugin —— 已实测可用。

> ⚠️ 注意：直接 pnpm add https://github.com/.../tree/main/plugin **不行**
> （pnpm 会忽略子目录、装成仓库根 = 桥接应用本身）。真正能装的是带 #path:/plugin 的写法，
> 市场会自动这样拼。

## 怎么提交

1. Fork 清单仓库
2. 新建 data/plugins/juju114514__qq-bridge--plugin.yml，内容用上面那段（文件名必须按 URL 子目录带 `--plugin`，`name` 用 `owner/repo#子目录`）
3. 开 PR，标题例如 Add juju114514/qq-bridge (QQ channel for DSH)
4. CI 会跑 check-submission.mjs：核对 dsh.bundle、仓库年龄、是否 DSH 本身

## 影响

- 别人的 **Plugins → Discover → Index sources** 添加 `https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json` 后，等目录包刷新即可搜到并一键安装（截至 2026-12-30 该索引尚未包含本条目）
- docs/guides/PLUGIN-MODE.md 与 README 已标注「已列入 awesome-dsh-plugin 清单；Discover 待索引刷新」（PR #10986 已合并）