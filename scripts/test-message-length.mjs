// 发送字数上限：URL 不占额度（src/message-length.js）。
//
// 真实事故：图文帖的签名图链 ~330 字，配置 maxMessageChars=200；模型为了发出去，
// 把一条 URL 拆成两条消息，群里看到的就是「长链接被切成两半」。
// 这里钉住：含长 URL 的消息能过、无 URL 的超长仍拦、拆开的 URL 会被软提醒。

import assert from 'node:assert/strict';
import { fitsMessageLimit, findUrlSplitWarning, stripUrls } from '../src/message-length.js';

let n = 0;
const check = (name, fn) => { fn(); n += 1; console.log('  ✓', name); };

const LONG_URL = 'https://p11-sign.douyinpic.com/tos-cn-i-dy/' + 'a'.repeat(120) + '~tplv-dy-resize.webp?lk3s=138a59ce&x-expires=1799193600&x-signature=' + 'b'.repeat(160);

check('长 URL 不计入字数上限（200 字配置下可整条发）', () => {
  const msg = '封面给你\n' + LONG_URL;
  assert.ok(msg.length > 350);
  assert.equal(fitsMessageLimit(msg, 200), true);
});

check('正文超长仍然拦；总长 4000 硬上限仍然拦', () => {
  assert.equal(fitsMessageLimit('字'.repeat(201), 200), false);
  assert.equal(fitsMessageLimit('字'.repeat(201) + LONG_URL, 200), false);
  assert.equal(fitsMessageLimit(LONG_URL + 'a'.repeat(4000), 500), false);
  assert.equal(fitsMessageLimit('正常聊天', 200), true);
  assert.equal(fitsMessageLimit('', 200), true);
});

check('stripUrls 只吃 URL 字符，不吞后面的中文', () => {
  assert.equal(stripUrls('看 ' + LONG_URL + ' 完').trim(), '看  完');
});

check('拆开的 URL 触发软提醒', () => {
  const w = findUrlSplitWarning(['封面给你\nhttps://p11-sign.douyinpic.com/a.webp?', 'lk3s=138a59ce&x-expires=1']);
  assert.match(String(w), /拆开了/);
  assert.match(String(w), /第 1、2 条/);
});

check('正常分条不误报', () => {
  assert.equal(findUrlSplitWarning(['正常一条', '正常另一条']), null);
  assert.equal(findUrlSplitWarning(['链接 https://x.com/a', '下一句']), null);
  assert.equal(findUrlSplitWarning(['只有一条']), null);
});

console.log(`\n消息长度：${n} 项通过`);
