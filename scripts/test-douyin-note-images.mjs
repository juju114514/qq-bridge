// 抖音图文发图（src/douyin-note-images.js）的离线测试：用假 bot，不连真 QQ。
//
// 钉住边界：
//   · 官方通道明确拒绝
//   · key 不对 / 没有图片 → 拒绝
//   · 群聊/私聊分别走 sendGroupMessage / sendPrivateMessage，image 段是 base64://
//   · 多图按 perMessage 分批，maxImages 截断

import assert from 'node:assert/strict';
import { createDouyinNoteImageSender, isDouyinImageUrl, fetchDouyinImage } from '../src/douyin-note-images.js';

let n = 0;
const check = async (name, fn) => { await fn(); n += 1; console.log('  ✓', name); };

function fakeBot() {
  const calls = [];
  return {
    calls,
    sendGroupMessage: async (id, msg) => { calls.push({ m: 'group', id, msg }); return { message_id: 1 }; },
    sendPrivateMessage: async (id, msg) => { calls.push({ m: 'private', id, msg }); return { message_id: 2 }; }
  };
}
const fetchBuffer = async (url) => ({ buffer: Buffer.from(String(url).slice(-6)) });
const urls = ['https://p1/a.webp', 'https://p2/b.webp', 'https://p3/c.webp', 'https://p4/d.webp', 'https://p5/e.webp'];

await check('群里发图：image 段 + base64', async () => {
  const bot = fakeBot();
  const s = createDouyinNoteImageSender({ bot, fetchBuffer });
  const r = await s.sendImages('group:630679184', urls.slice(0, 2));
  assert.equal(r.ok, true);
  assert.equal(r.sent, 2);
  assert.equal(bot.calls.length, 1);
  assert.equal(bot.calls[0].m, 'group');
  assert.equal(bot.calls[0].id, 630679184);
  assert.equal(bot.calls[0].msg.length, 2);
  assert.equal(bot.calls[0].msg[0].type, 'image');
  assert.ok(String(bot.calls[0].msg[0].data.file).startsWith('base64://'));
});

await check('私聊发图：走 sendPrivateMessage', async () => {
  const bot = fakeBot();
  const s = createDouyinNoteImageSender({ bot, fetchBuffer });
  const r = await s.sendImages('private:123456', urls.slice(0, 1));
  assert.equal(r.ok, true);
  assert.equal(bot.calls[0].m, 'private');
});

await check('官方通道：明确拒绝，不发', async () => {
  const bot = fakeBot();
  const s = createDouyinNoteImageSender({ bot, fetchBuffer });
  const r = await s.sendImages('group:official-ABC', urls);
  assert.equal(r.ok, false);
  assert.match(r.error, /官方通道/);
  assert.equal(bot.calls.length, 0);
});

await check('key / 图片列表不对：拒绝', async () => {
  const bot = fakeBot();
  const s = createDouyinNoteImageSender({ bot, fetchBuffer });
  for (const k of ['', 'group', 'abc:1', 'channel:1']) {
    assert.equal((await s.sendImages(k, urls)).ok, false, k);
  }
  assert.equal((await s.sendImages('group:1', [])).ok, false);
  assert.equal((await s.sendImages('group:1', ['not-a-url'])).ok, false);
  assert.equal(bot.calls.length, 0);
});

await check('多图分批 + 截断 + 重复地址去重', async () => {
  const bot = fakeBot();
  const s = createDouyinNoteImageSender({ bot, fetchBuffer, perMessage: 2, maxImages: 4 });
  const r = await s.sendImages('group:1', [...urls, urls[0]]);
  assert.equal(r.ok, true);
  assert.equal(r.sent, 4);
  assert.equal(bot.calls.length, 2, '5 张里取前 4 张（去重后），每批 2 张');
  assert.equal(bot.calls[0].msg.length, 2);
  assert.equal(bot.calls[1].msg.length, 2);
});

await check('单张下载失败时跳过，其余照发', async () => {
  const bot = fakeBot();
  const s = createDouyinNoteImageSender({
    bot, maxImages: 2,
    fetchBuffer: async (u) => { if (u.endsWith('/a.webp')) throw new Error('网络断'); return { buffer: Buffer.from('ok') }; }
  });
  const r = await s.sendImages('group:1', urls.slice(0, 2));
  assert.equal(r.ok, true);
  assert.equal(r.sent, 1);
  assert.equal(r.failed, 1);
});

await check('全部下载失败：返回 ok:false，不发送', async () => {
  const bot = fakeBot();
  const s = createDouyinNoteImageSender({ bot, fetchBuffer: async () => { throw new Error('全挂'); } });
  const r = await s.sendImages('group:1', urls.slice(0, 2));
  assert.equal(r.ok, false);
  assert.equal(bot.calls.length, 0);
});

await check('图片域名白名单：只放行 douyinpic.com', async () => {
  assert.equal(isDouyinImageUrl('https://p5-ex-gddgtc-sign.douyinpic.com/a.webp'), true);
  assert.equal(isDouyinImageUrl('https://evil.com/a.webp'), false);
  assert.equal(isDouyinImageUrl('https://douyinpic.com.evil.com/a.webp'), false);
  assert.equal(isDouyinImageUrl('ftp://p1.douyinpic.com/a.webp'), false);
});

await check('图片重定向到非抖音域名：拒绝', async () => {
  const oldFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(null, { status: 302, headers: { location: 'https://evil.example/x' } });
  try {
    await assert.rejects(() => fetchDouyinImage('https://p1.douyinpic.com/a.webp'), /不是抖音图片域名/);
  } finally {
    globalThis.fetch = oldFetch;
  }
});

console.log(`\n抖音图文发图：${n} 项通过`);
