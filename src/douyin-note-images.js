// 把抖音图文帖里的图片发到 QQ（群聊/私聊）。
//
// 为什么单独一个模块：bridge.js 有 +50 行/次的体积闸门；图片是**多个 image 段**，
// 不能走 sendToQQ（那条只管文本，会 splitForQQ/脱敏）。这里沿用 video-send 的边界：
//   · 只接受调用方从分享页解析出的 http(s) 图片地址，且域名必须是抖音图片 CDN
//   · 在桥接内下载并限大小，不把 URL 交给网关重抓
//   · 官方通道暂不支持批量发图 → 明确返回错误，不装作成功
//
// 图文帖（note）的 images 数组才是原帖图片；封面只是其中第一张，不能当整帖交差。
// ⚠️ 这里不用 safeFetchBuffer：本机 TUN 代理会把 *.douyinpic.com 解析到 198.18.0.0/15
//    （fake-ip，safe-fetch 视为内网并拦截）。改用域名白名单 + 每跳重定向复查 + 大小限制。

import { looksLikeImageBuffer } from './safe-fetch.js';
import { matchImageRequest, buildImageHint } from './douyin-pending.js';

const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const DOUYIN_IMAGE_HOST_RE = /(^|\.)douyinpic\.com$/i;

/** 只放行抖音图片 CDN（头像/封面/图文都在这里）；其他域名一律拒。 */
export function isDouyinImageUrl(raw) {
  try {
    const u = new URL(String(raw ?? ''));
    return /^https?:$/.test(u.protocol) && DOUYIN_IMAGE_HOST_RE.test(u.hostname);
  } catch {
    return false;
  }
}

/** 下载一张抖音 CDN 图片（域名白名单 + 重定向每跳复查 + 体积上限 + 图片魔数校验）。 */
export async function fetchDouyinImage(rawUrl, maxBytes = 8 * 1024 * 1024) {
  let current = new URL(String(rawUrl ?? ''));
  for (let hop = 0; hop <= 5; hop++) {
    if (!isDouyinImageUrl(current.toString())) throw new Error('不是抖音图片域名，已拒绝');
    const res = await fetch(current, {
      redirect: 'manual',
      headers: { 'user-agent': UA_IPHONE, referer: 'https://www.douyin.com/' },
      signal: AbortSignal.timeout(20000)
    });
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const loc = res.headers.get('location');
      if (!loc) throw new Error('重定向缺少 Location');
      current = new URL(loc, current);
      continue;
    }
    if (!res.ok) throw new Error(`图片抓取失败：HTTP ${res.status}`);
    const chunks = [];
    let total = 0;
    if (res.body) {
      for await (const chunk of res.body) {
        const buf = Buffer.from(chunk);
        total += buf.length;
        if (total > maxBytes) throw new Error('图片过大');
        chunks.push(buf);
      }
    }
    const buffer = chunks.length ? Buffer.concat(chunks) : Buffer.from(await res.arrayBuffer());
    if (buffer.length > maxBytes) throw new Error('图片过大');
    if (!looksLikeImageBuffer(buffer)) throw new Error('抓取内容不是有效图片（PNG/JPEG/GIF/WebP）');
    return { buffer, url: current.toString(), statusCode: res.status };
  }
  throw new Error('重定向次数过多，已停止');
}

/** 官方通道 id 形如 official-XXXX（见 bridge 的 isOfficialId）。 */
const isOfficialId = (id) => /^official-/i.test(String(id ?? ''));

/**
 * @param {{bot: {sendGroupMessage: Function, sendPrivateMessage: Function},
 *          withTimeout?: Function, timeoutMs?: number, log?: Function,
 *          fetchBuffer?: Function, maxBytes?: number, maxImages?: number, perMessage?: number}} deps
 */
export function createDouyinNoteImageSender({
  bot,
  withTimeout = (p) => p,
  timeoutMs = 60000,
  log = () => {},
  fetchBuffer = fetchDouyinImage,
  maxBytes = 8 * 1024 * 1024,
  maxImages = 12,
  perMessage = 4
} = {}) {
  /**
   * @param {string} key group:<id> / private:<id>
   * @param {string[]} urls 图片地址（按帖子顺序）
   * @returns {Promise<{ok:boolean, sent?:number, failed?:number, bytes?:number, error?:string}>}
   */
  async function sendImages(key, urls) {
    const rawKey = String(key ?? '');
    const idx = rawKey.indexOf(':');
    if (idx < 0) return { ok: false, error: 'bad-key' };
    const kind = rawKey.slice(0, idx);
    const id = rawKey.slice(idx + 1);
    if (kind !== 'group' && kind !== 'private') return { ok: false, error: 'bad-key' };
    if (isOfficialId(id)) return { ok: false, error: '官方通道不支持批量发图，需要 OneBot 通道' };

    const list = [...new Set((Array.isArray(urls) ? urls : [])
      .map((u) => String(u ?? '').trim())
      .filter((u) => /^https?:\/\//i.test(u)))];
    if (!list.length) return { ok: false, error: '没有图片' };

    const limit = Math.max(1, Number(maxImages) || 12);
    const picked = list.slice(0, limit);
    const chunkSize = Math.max(1, Number(perMessage) || 4);
    let sent = 0;
    let failed = 0;
    let bytes = 0;
    let lastError = '';

    for (let i = 0; i < picked.length; i += chunkSize) {
      const batchUrls = picked.slice(i, i + chunkSize);
      const segments = [];
      for (const url of batchUrls) {
        try {
          const got = await fetchBuffer(url, maxBytes);
          if (!got?.buffer?.length) throw new Error('空响应');
          segments.push({ type: 'image', data: { file: 'base64://' + got.buffer.toString('base64') } });
          bytes += got.buffer.length;
        } catch (error) {
          failed += 1;
          lastError = String(error?.message ?? error);
          log(`[douyin-image] 图片下载失败：${lastError.slice(0, 80)}`);
        }
      }
      if (!segments.length) continue;
      try {
        if (kind === 'private') {
          await withTimeout(bot.sendPrivateMessage(Number(id), segments), timeoutMs, 'QQ发图文 私聊');
        } else {
          await withTimeout(bot.sendGroupMessage(Number(id), segments), timeoutMs, 'QQ发图文 群');
        }
        sent += segments.length;
      } catch (error) {
        failed += segments.length;
        lastError = String(error?.message ?? error);
        log(`[douyin-image] 发送失败 ${rawKey}：${lastError.slice(0, 120)}`);
      }
    }

    log(`[douyin-image] 图文发送 ${rawKey}：成功 ${sent}/${picked.length} 张（${(bytes / 1024).toFixed(0)}KB）`);
    return sent > 0
      ? { ok: true, sent, failed, bytes }
      : { ok: false, sent, failed, bytes, error: lastError || '图片发送失败' };
  }

  return { sendImages };
}

/**
 * 群友要图文图片时的整段流程：匹配请求 → 从 pending 取图片 → 后台发送，返回给模型看的 hint。
 * bridge.js 只留一行调用（该文件有 +50 行体积闸门）。
 *
 * @param {{plainContent?:string, key:string, pendingStore:{take:Function}, cfg?:object,
 *          bot:object, withTimeout?:Function, log?:Function, appendActivity?:Function}} deps
 * @returns {string} 空串表示这条消息不是在要图片 / 上一条不是图文
 */
export function handleDouyinNoteImageRequest({
  plainContent, key, pendingStore, cfg, bot, withTimeout, log = () => {}, appendActivity = () => {}
}) {
  if (/douyin\.com/i.test(String(plainContent ?? ''))) return '';
  if (!matchImageRequest(plainContent)) return '';
  const pendingLink = pendingStore?.take?.(key);
  if (!pendingLink || !Array.isArray(pendingLink.images) || !pendingLink.images.length) return '';
  if (cfg?.socialV2?.media?.video?.links?.sendImages === false) return '';
  log(`[douyin] 群友要图片（${key}）→ 发送图文 ${pendingLink.images.length} 张`);
  void (async () => {
    try {
      const sent = await createDouyinNoteImageSender({ bot, withTimeout, log }).sendImages(key, pendingLink.images);
      if (!sent.ok) log(`[douyin] 图文图片发送失败（${key}）：${String(sent.error || '').slice(0, 120)}`);
      else appendActivity(`${key} 抖音图文已发送（${sent.sent} 张）`);
    } catch (error) {
      log(`[douyin] 图文图片发送异常（${key}）：${String(error?.message ?? error).slice(0, 120)}`);
    }
  })();
  return buildImageHint(pendingLink);
}
