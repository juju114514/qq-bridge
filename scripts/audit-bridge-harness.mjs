// Execute the real bridge initialization/functions against temporary files and fake peers.
// No production config, QQ connection, DSH process, or persistent home is accessed.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadApiModules, stripExports, stripImports } from './lib/api-module-loader.mjs';
import * as markdown from '../src/md-to-plain.js';
import * as sensitive from '../src/sensitive.js';
import * as wait from '../src/v2-wait.js';
import * as safeFetch from '../src/safe-fetch.js';
import * as mediaNormalize from '../src/media-normalize.js';
import * as forward from '../src/forward.js';
import * as slang from '../src/slang-learner.js';
import * as sticker from '../src/sticker-lib.js';
import * as modelPrices from '../src/model-prices.js';
import * as tokenLedger from '../src/token-ledger.js';
import * as voiceLib from '../src/send-voice-lib.js';
import * as presetPrompt from '../src/preset-prompt.js';
import * as stateAcl from '../src/state-acl.mjs';
import * as bootReportMod from '../src/boot-report.js';
import * as healthStateMod from '../src/health-state.js';
// 官方通道适配层：bridge.js 会调用 isOfficialId / stripOfficialId / segmentsToOfficialText /
// createOfficialTransport。VM 里必须按名字注入 —— 否则它们不是 import 报错，
// 而是运行到发送/白名单时才抛 ReferenceError（真实踩过：三套审计同时红）。
import * as officialTransport from '../src/official-transport.js';
// 待判表情队列：VM 里按名字注入，否则 bridge 里 createPendingQueue 未定义。
import * as stickerPending from '../src/sticker-pending.js';
import * as privateAccess from '../src/private-access.js';
// 抖音 cookies 体检：bridge 里 cookieHealth/describeRemaining 现在在启动时就引用（不再是懒调用），
// 不注入会直接 ReferenceError（真实踩过：五套审计一起红）。
import * as douyinResolve from '../src/douyin-resolve.js';
import * as douyinLink from '../src/douyin-link.js';
import * as douyinPending from '../src/douyin-pending.js';
import * as videoSend from '../src/video-send.js';
import * as douyinNoteImages from '../src/douyin-note-images.js';
import * as messageLength from '../src/message-length.js';
import * as roleDraft from '../src/role-draft.js';
import * as personaPolicy from '../src/persona-policy.js';
import * as pixivCommand from '../src/pixiv-command.js';
import * as pixivWeb from '../src/pixiv-web.js';
// 控制台新拆的模块：bridge 在 startConsoleServer 里**立即**调用工厂，必须注入。
import { createConsoleDshHandlers } from '../src/api/console-dsh.js';
import { createSocialV2VideoHandlers } from '../src/api/socialV2-video.js';
import { createIncomingCommands } from '../src/incoming-commands.js';
import { createIncomingStatusCommands } from '../src/incoming-status-commands.js';
import { buildSelfCheckReport } from '../src/selfcheck.js';
import { createSessionResetter } from '../src/session-reset.js';
import { createIncomingGuards } from '../src/incoming-guards.js';
import { createGroupMembersHandler } from '../src/api/group-members.js';
import { createSlangSubmitHandler } from '../src/api/slang-submit.js';
import { createLearnerFrameHandler } from '../src/mux-learner.js';
import { createMuxToolTracker } from '../src/mux-tools.js';
import { createDecisionTrace } from '../src/decision-trace.js';
import { createPeopleNoteHandler } from '../src/api/people-note.js';
import { createRuntime } from '../src/runtime.js';
import { atomicWriteJson, atomicWriteText, renameWithRetry } from '../src/atomic-write.js';
import { capturePendingStickers, rememberMessageMedia } from '../src/incoming-media.js';
import { runSocialIncomingStage } from '../src/incoming-social.js';
import * as quietHours from '../src/quiet-hours.js';
import { decideNoAction } from '../src/turn-guard.js';
import { finalizeTurn } from '../src/turn-finalize.js';
import { decideReplyAction } from '../src/turn-reply.js';
import { decideWakeReminder } from '../src/turn-wake.js';
import { createSessionRegistry } from '../src/session-registry.js';
import * as stickerCurator from '../src/sticker-curator.js';
// 配置加载已抽成模块：VM 里必须注入 createConfigLoader，否则 bridge 启动即 ReferenceError。
import * as configModule from '../src/config.js';
// 会话 key 解析：API 处理器里用到 CONV_KEY_RE / convId，VM 里同样要按名字注入。
import * as convKey from '../src/conv-key.js';
// bridge 启动时会调 ensureStateSchema（schema 迁移），VM 里同样要按名字注入。
import * as stateSchema from '../src/state-schema.js';
import { unwrap, createTurnCollector } from '../src/dsh-client.js';

const root = fileURLToPath(new URL('..', import.meta.url));
export async function bridgeHarness({ config = {}, savedState, files = {}, globals = {} } = {}) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'qq-audit-bridge-'));
  fs.mkdirSync(path.join(temp, 'src'));
  fs.mkdirSync(path.join(temp, 'state'));
  fs.writeFileSync(path.join(temp, 'config.json'), JSON.stringify({
    dsh: { authToken: 'fixture-only' }, ownerQQ: 123,
    allow: { private: ['123'], groups: ['456'] }, consolePort: 0,
    consoleToken: 'fixture-console-token', slang: { enabled: false }, ...config,
  }));
  if (savedState) fs.writeFileSync(path.join(temp, 'state/sessions.json'), JSON.stringify(savedState));
  // 额外状态文件（用于测试"启动时读到损坏/旧版文件"这类路径）。
  for (const [rel, content] of Object.entries(files)) {
    const target = path.join(temp, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, typeof content === 'string' ? content : JSON.stringify(content));
  }
  const calls = { created: [], archived: [], sent: [], prompts: [], follows: [], cancelled: [], images: [], faces: [], http: [] };
  // 语音发送在桥接里是**直接 fetch 网关**（与文本/表情共用 sendChain，但要自己带 record 段），
  // 所以这里给 VM 注入一个记录型 fetch：既不让测试真的发 QQ 消息，又能断言发出的段内容。
  const fakeFetch = async (url, init = {}) => {
    const body = (() => { try { return JSON.parse(init.body ?? '{}'); } catch { return init.body; } })();
    calls.http.push({ url: String(url), body });
    const action = String(url).split('/').pop();
    // fetch_custom_face_detail：同步收藏表情的 HTTP 兜底路径要拿到**数组**（WS 失败时用）。
    if (action === 'fetch_custom_face_detail') {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          status: 'ok',
          retcode: 0,
          data: [{ emoji_id: 'http-fixture-sticker', resId: 'http-fixture-sticker', url: 'https://public.invalid/http-sticker', md5: 'AABBCCDDEEFF00112233445566778899', desc: 'HTTP 兜底表情' }]
        })
      };
    }
    if (action === 'fetch_ptt_text') {
      return { ok: true, status: 200, json: async () => ({ status: 'ok', retcode: 0, data: { text: 'fixture-transcript' } }) };
    }
    // get_msg：语音落地校验用 —— 回一个带 record 段的消息，模拟真实网关
    if (action === 'get_msg') {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          status: 'ok',
          retcode: 0,
          data: { message_id: 9001, message: [{ type: 'record', data: { file: 'fixture-record.amr', duration: 3 } }] }
        })
      };
    }
    return { ok: true, status: 200, json: async () => ({ status: 'ok', retcode: 0, data: { message_id: 9001 } }) };
  };
  const success = (value) => ({ result: { ok: true, value } });
  // ── 假 mux 事件流：让测试能"喂帧"给 bridge 的 pumpMux ──────────────────
  // 之前 harness 的 events 只有 follow，pumpMux 完全没被测过 —— 它又是最危险的
  // 时序逻辑（快照/回合/去重都在这），所以先补上这个能力，再谈搬它。
  const muxQueue = [];
  let muxStopped = false;
  const pushMuxFrame = (frame) => { muxQueue.push(frame); };
  const stopMux = () => { muxStopped = true; };
  const muxDrainCount = () => muxQueue.length;
  const api = {
    events: {
    follow: (id) => calls.follows.push(id),
    mux: async function* () {
      for (;;) {
        if (muxStopped) return;
        const frame = muxQueue.shift();
        if (frame) { yield { payload: frame }; continue; }
        await new Promise((r) => setTimeout(r, 2));
      }
    }
  },
    // settings.describe 的默认桩：没有 qq-mode 命名空间 ⇒ refreshMode() 回退到本地 mode.json。
    // 测试可覆盖它来验证「DSH 设置里的空 ownerQQ 不得覆盖 config.json」等契约。
    settings: {
      describe: async () => success({ namespaces: [] }),
      update: async () => success({ updated: true })
    },
    workspace: {
      create: async () => success({ created: false, workspace: { workspaceId: 'fixture-workspace' } }),
      archiveSession: async ({ sessionId }) => { calls.archived.push(sessionId); return success({}); },
    },
    sessions: {
      create: async (params) => { calls.created.push(params); return success({ sessionId: `fixture-${calls.created.length}` }); },
      selectModel: async () => success({ selected: { provider: 'fixture', model: 'fixture' } }),
      prompt: async (params) => { calls.prompts.push(params); return success({}); },
    },
    respond: async () => success({}),
    stopSessionWork: async (sessionId) => { calls.cancelled.push(sessionId); return { removed: 0 }; },
    callUnary: async (method, params) => { calls.cancelled.push({ method, params }); return success({ accepted: true }); },
  };
  class FakeBot {
    async sendPrivateMessage(id, text) { calls.sent.push({ kind: 'private', id, text }); }
    async sendGroupMessage(id, text) { calls.sent.push({ kind: 'group', id, text }); }
    async getImage({ file }) {
      calls.images.push(file);
      // Valid 1 × 1 PNG, supplied entirely in memory by the fixture gateway.
      return { base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+k3ioAAAAASUVORK5CYII=' };
    }
    async fetchFaceEntity(id) { calls.faces.push(id); return null; }
    async request(action, params = {}) {
      // 群成员列表：v2 读工具 qq_get_group_members 会用到（含 WS 不可用时的 HTTP 兜底路径）。
      if (action === 'get_group_member_list') {
        return {
          status: 'ok', retcode: 0,
          data: [
            { user_id: 111, nickname: '小明', card: '小明', role: 'member' },
            { user_id: 222, nickname: '路人', card: '' },
            { user_id: 123, nickname: '管理员', card: '群主', role: 'owner' }
          ]
        };
      }
      return { status: 'ok', retcode: 0, data: [{ emoji_id: 'fixture-sticker', url: 'https://public.invalid/sticker' }] };
    }
  }
  // 测试需要拿到 bridge 内部创建的 registry（epoch 在里面），
// 注入的工厂顺手把它记下来。
let registryRef = null;
let source = fs.readFileSync(path.join(root, 'src/bridge.js'), 'utf8');
  // 去掉顶层 import（VM 里靠 context 注入提供这些绑定）。
  // 必须按行处理：这些 import 有**多行**写法，用单行正则（/^import[\s\S]*?;/gm）会在
  // 第一个分号处停下，把紧跟其后的正常代码一起删掉（曾把 `cfg.socialV2.voice = {…}`
  // 整段吞掉，导致语音相关断言在虚拟环境里悄悄失真）。
  source = source.split(/\r?\n/).reduce((acc, line) => {
    if (acc.droppingImport) {
      if (/;\s*$/.test(line)) acc.droppingImport = false;
      return acc;
    }
    if (/^import[\s{*]/.test(line) || /^import\s+['"]/.test(line)) {
      if (!/;\s*$/.test(line)) acc.droppingImport = true;
      return acc;
    }
    acc.out.push(line);
    return acc;
  }, { out: [], droppingImport: false }).out.join('\n');
  source = source.replaceAll('import.meta.url', JSON.stringify(pathToFileURL(path.join(temp, 'src/bridge.js')).href));
  source = source.slice(0, source.indexOf("process.on('SIGINT'"));
  source = source.replace('  bot.onPrivateMessage(async (event) => {', `
  return {
    ensureSession, ensureSlangLearnerSession, resolvePresetName, deliverPrompt, drainPromptQueue,
  pumpMux,
    sendToQQ, sendStickerV2, handleIncoming, startConsoleServer, cfg, state, api, promptQueues,
    getSocialV2State, appendSocialV2Message, recordSentMessagesV2,
    buildWakePromptV2, buildWakeSnapshotV2, sendWakePromptV2, socialV2,
    syncStickerLibrary, listStickersForV2, getStickerImageData,
    refreshMode, modeAllowed, trackTurnEvent, replayPendingWakeReasonsV2,
    collectors, setupSleepTimerV2,
    getInitialPrompt, setInitialPrompt, loadInitialPrompts, formatInitialPromptV2,
    initialPrompts, initialPromptMaxChars,
    extractMediaFromSegments, segmentsToText, fetchOneBotImage, fetchMediaData, resolveMediaList,
    emojiCdnCandidates, getImageDimensions, acceptImageBuffer, MAX_MEDIA_BYTES, bot,
    isConversationBusyV2, v2TurnStartAt, turnLeaseNoted, TURN_BUSY_LEASE_MS,
    settingFromDshNamespace, selfIdentityTextV2, buildWakeReminderPromptV2,
    getMode() { return currentMode; },
    setSelfIdentity(display, id) {
      selfDisplayName = String(display ?? '');
      selfUserId = String(id ?? '');
      selfNickname = selfDisplayName.toLowerCase() || 'deepseek';
    },
    flushQueue, retireSession,
    voiceCfg, voiceLibrary, resolveVoicePathForV2, resolveVoicePathForOperator,
    voiceBudgetCheck, sendVoiceV2, sendVoiceForV2, assertOutboundAuditOk,
    setMode(value) { currentMode = value; },
    setReady(value) { dshReady = value; },
    setPresets(value) { dshPresetIds = value; dshDefaultPreset = 'standard'; },
    resetEpoch() { if (registryRef) registryRef.bumpEpoch(); else sessionEpoch++; },
    // 0.4.40：注入通道 store / epoch，验证「发送前 fencing」在真实路径上生效
    setChannelGuard({ store, epoch }) {
      channelStore = store ?? null;
      channelEpoch = epoch == null ? null : Number(epoch);
    },
  };
  bot.onPrivateMessage(async (event) => {`);
  const timers = new Set();
  const context = vm.createContext({
    fs, os, path, http, crypto, fileURLToPath, URL, Buffer, AbortSignal, console: { log() {}, error() {} },
    fetch: fakeFetch,
    // 锁文件探测用（bridge.js 顶层的 consolePortInUse）；
    // 固定桩掉：测试不应该真去 netstat 宿主机。
    execFileSync: () => '',
    // 点歌/语音会 spawn powershell —— 测试里绝不该真起进程；给一个只负责"不报错"的桩。
    // 缺了它，VM 里 `spawnFn: spawn` 会抛 ReferenceError，**每个控制台请求都 500**（真实踩过）。
    spawn: () => ({ on() {}, once() {}, unref() {}, kill() {} }),
    spawnSync: () => ({ status: 0, stdout: '', stderr: '' }),
    // process 桩要带 env：voice-core / bridge 会读 process.env.FFMPEG_PATH、FFPROBE_PATH 等。
    // 之前只给 pid/platform/kill/exit，导致 `process.env.FFMPEG_PATH` 直接抛 TypeError。
    process: { pid: process.pid, cwd: () => process.cwd(), platform: process.platform, kill: process.kill, uptime: () => process.uptime(), env: {}, exit: (code) => { throw new Error('unexpected exit ' + code); } },
    setTimeout: (fn, ms) => { const timer = setTimeout(fn, ms); timers.add(timer); return timer; },
    clearTimeout, setInterval: () => ({ unref() {} }), clearInterval: () => {},
    NodeApiClient: class { constructor() { return api; } },
    // bridge.js 顶层 import 会被剥掉，这里按名字注入。
    // 注意：QQ 侧客户端已从 `@snowluma/sdk` 换成自带的 `src/onebot-ws.js`
    // （见 docs/design/decisions 与 scripts/test-onebot-ws.mjs），但 VM 里仍然是同一个
    // FakeBot 桩，所以断言面不变；`text()` 桩保持"原样返回字符串"，行为与旧桩一致。
    OneBotWsClient: FakeBot, text: (s) => s,
    discoverDshLaunchToken: () => '', unwrap, createTurnCollector,
    ...markdown, ...sensitive, ...wait, ...safeFetch, ...forward, ...slang, ...sticker,
    ...modelPrices, ...tokenLedger, ...voiceLib, ...stateAcl, ...presetPrompt, ...bootReportMod, ...healthStateMod, ...stickerPending, ...privateAccess,
  ...douyinResolve, ...douyinLink, ...douyinPending, ...videoSend, ...douyinNoteImages, ...messageLength, ...roleDraft, ...personaPolicy, ...pixivCommand, ...pixivWeb, ...quietHours, createConsoleDshHandlers, createSocialV2VideoHandlers, createIncomingCommands,  ...stickerCurator, ...configModule, ...officialTransport, ...convKey, ...stateSchema,
  createIncomingStatusCommands, buildSelfCheckReport, createGroupMembersHandler, createSlangSubmitHandler, createLearnerFrameHandler, createMuxToolTracker, createDecisionTrace, createPeopleNoteHandler, createSessionResetter, createIncomingGuards,
    decideNoAction, finalizeTurn, decideReplyAction, decideWakeReminder,
    createRuntime,
    // 环境感知（0.4.104）：bridge 顶层会建这个工厂，VM 里必须能拿到名字
    createEnvironment: () => ({ getEnvironmentLine: async () => '', refreshWeather: async () => null, searchCity: async () => [], config: () => ({}), setConfig: () => ({}) }),
    // 行政区三级树（0.4.105）：bridge 顶层会建这个工厂
    createAreaTree: () => ({ children: async () => [], findPath: async () => [] }),
    // 设备配对（0.4.107）：bridge 顶层会建这两个工厂
    createDeviceStore: () => ({ list: () => [], find: () => null, add: () => ({ id: 'x', secret: 'y' }), touch: () => true, revoke: () => true }),
    createPairingCodes: () => ({ issue: () => ({ code: '000000', expiresAt: 0 }), consume: () => ({ ok: true }), peek: () => null }),
    // 访问守卫（0.4.110）
    createRateLimiter: () => ({ hit: () => ({ ok: true, count: 0, retryAfterMs: 0 }), peek: () => ({ ok: true, count: 0, retryAfterMs: 0 }), clear: () => {}, size: () => 0 }),
    createAccessLog: () => ({ record: () => ({}), tail: () => [] }),
    sha256Hex: (x) => String(x ?? ''),
    isLoopback: () => true,
    signRequest: () => 'sign',
    verifyRequest: () => ({ ok: true }),
    createNonceCache: () => ({ claim: () => true, size: () => 0 }),
    // 官方扫码绑定（0.4.114）
    createBindSession: () => ({ start: async () => ({ taskId: 't', qrUrl: 'u', interval: 2 }), poll: async () => ({ status: 'pending' }), peek: () => null }),
    // 版本更新检查（0.4.114）
    createUpdateChecker: () => ({ check: async () => ({ ok: true, hasUpdate: false }) }),
    atomicWriteJson, atomicWriteText, renameWithRetry,
    capturePendingStickers, rememberMessageMedia,
    runSocialIncomingStage,
  createSessionRegistry: (...args) => { registryRef = createSessionRegistry(...args); return registryRef; },
    // 桥接的出图出口会调归一化（体积/动图抽帧）：VM 里必须能拿到这几个函数。
    normalizeImageForModel: mediaNormalize.normalizeImageForModel,
    sniffImage: mediaNormalize.sniffImage,
    planNormalization: mediaNormalize.planNormalization,
    planAnimation: mediaNormalize.planAnimation,
    // ACL 收紧会 spawn icacls 去改**真实**文件系统；测试不该做这件事（同理见下面的
    // cleanupTemp / processAudioVolume 桩）。桩成成功，让 hardenStateDirAcl 走正常分支。
    hardenDir: () => ({ ok: true, detail: 'stub' }),
    // 音量靠 ffmpeg；测试环境不该真跑 ffmpeg（也不该在沙箱里 spawn）。
    // 默认桩成"按倍数记账但不转码"，调用方可用 globals 覆盖来断言真实行为。
    processAudioVolume: async (file, { volume = 1, normalize = false, loudness = 'normal' } = {}) => {
      const v = Number(volume);
      const changed = normalize === true || Math.abs(v - 1) > 1e-9;
      return {
        path: changed ? `${file}.vol` : file,
        converted: changed,
        applied: changed,
        volume: normalize ? 1 : v,
        loudness: normalize ? -16 : null,
        mode: normalize ? 'loudnorm' : (changed ? 'volume' : 'original'),
        detail: normalize ? `智能音量（响度归一 ${loudness === 'loud' ? -13 : loudness === 'quiet' ? -20 : -16} LUFS）`
          : (changed ? `音量 ${Math.round(v * 100)}%` : '原始音量')
      };
    },
    cleanupTemp: () => {},
    ...globals,
  });
  // Execute the pure model view in the bridge realm. Its plain-object checks
  // should see the same prototypes as real bridge messages, just as in Node.
  const modelViewSource = fs.readFileSync(path.join(root, 'src/qq-model-view.js'), 'utf8').replace(/^export /gm, '');
  vm.runInContext(`Object.assign(globalThis, (() => { ${modelViewSource}\nreturn { compactModelMessage, compactModelData, serializeModelData, describeAge }; })());`, context);
    // 按域拆出去的 handler 模块（src/api/*.js）：VM 里没有 import，这里逐个注入。
  // 目录不存在时是 no-op，所以迁移前后都能跑。
  loadApiModules(context, { root, vm, fs, path });
  // HTTP 层（src/http/*.js）：响应/请求体/前导关/路由表。同样是"顶层 import 被剥掉，
  // 这里按导出名注入"，和 src/api 用同一个 loader（只是换个目录）。
  loadApiModules(context, { root, vm, fs, path, apiDir: 'src/http' });
  // 领域层 src/domains/*.js（波次 1 起）：同样按导出名注入。
  loadApiModules(context, { root, vm, fs, path, apiDir: 'src/domains' });
  // 纯函数模块 src/role-card.js：bridge.js 从它 import 了 parseRoleSections / roleCharStats /
  // parseRoleFrontMatter 等。之前这套 harness 一直没注入它 —— 只是没有测试走到「构造 roles
  // 分派器」那条路径，所以缺口是隐形的。一旦某条测试请求走到那里就会
  // `roleCharStats is not defined`。这里显式注入，缺口补上。
  {
    // 实现在 P0-β 之后搬到了 src/core/prompt.js（src/role-card.js 变成 re-export 壳）。
// 这里读的是**实现文件**的文本 —— 读壳会拿到 `export * from ...`，eval 出来一个函数都没有。
const roleCardRaw = fs.readFileSync(path.join(root, 'src/core/prompt.js'), 'utf8');
    const body = stripExports(stripImports(roleCardRaw));
    vm.runInContext(
      `Object.assign(globalThis, (() => {\n${body}\nreturn { parseRoleFrontMatter, buildRoleFrontMatter, slugifyRoleId, hashRoleId, parseRoleSections, selectRoleText, roleSectionReport, roleCharStats, GEN1_ROLE_LINE_RE }; })())`,
      context,
      { filename: 'src/core/prompt.js' },
    );
  }

  // src/context-usage.js：bridge.js 从它 import 了 createContextUsageStore（0.4.140）。
  // 和 role-card 一样，顶层 import 在 VM 里被剥掉，必须显式注入 —— 否则整份 harness 起不来。
  {
    const raw = fs.readFileSync(path.join(root, 'src/context-usage.js'), 'utf8');
    const body = stripExports(stripImports(raw));
    vm.runInContext(
      `Object.assign(globalThis, (() => {\n${body}\nreturn { createContextUsageStore };\n})());`,
      context,
      { filename: 'src/context-usage.js' },
    );
  }

  // src/log-throttle.js：bridge.js 从它 import 了 createThrottledLogger（0.5.43）。
  {
    const raw = fs.readFileSync(path.join(root, 'src/log-throttle.js'), 'utf8');
    const body = stripExports(stripImports(raw));
    vm.runInContext(
      `Object.assign(globalThis, (() => {\n${body}\nreturn { createThrottledLogger };\n})());`,
      context,
      { filename: 'src/log-throttle.js' },
    );
  }

  // src/gateway-config.js：config.js 从它 import 了 normalizeGateway / toLegacySnowlumaShape（0.5.45）。
  {
    const raw = fs.readFileSync(path.join(root, 'src/gateway-config.js'), 'utf8');
    const body = stripExports(stripImports(raw));
    vm.runInContext(
      `Object.assign(globalThis, (() => {\n${body}\nreturn { normalizeGateway, toLegacySnowlumaShape, GATEWAY_PRESETS, describeGatewayLimits };\n})());`,
      context,
      { filename: 'src/gateway-config.js' },
    );
  }

  vm.runInContext(source + '\nglobalThis.auditReady = main();', context);
  const bridge = await context.auditReady;
  bridge.setPresets(['standard', 'qq-chat', 'qq-chat-v2']);
  bridge.setReady(true);
  // pushMuxFrame / stopMux / muxDrainCount 定义在 harness 作用域（不在 VM 里），
  // 必须在这里合并进返回对象，测试才拿得到。
  return { ...bridge, pushMuxFrame, stopMux, muxDrainCount, calls, temp, async close() {
    for (const timer of timers) clearTimeout(timer);
    fs.rmSync(temp, { recursive: true, force: true });
  } };
}
