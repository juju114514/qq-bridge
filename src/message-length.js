// 发送字数上限：URL 不占额度。
//
// 场景：抖音签名图片链接动辄 300+ 字，而 socialV2.send.maxMessageChars 往往 200/500。
// 把 URL 的字符也算进上限，模型只能把一条链接拆成两条发；群里看到的就是「长链接被切成两半」。
// 所以这里按「去掉 URL 之后的正文长度」判定；总长度另设 4000 的硬上限，防整段糊墙。
//
// 另提供 findUrlSplitWarning：已经拆开时给模型一条软提醒（不拦截、不改写已发消息）。

/** 只吃 URL 合法字符，碰到中文/空格/引号就停，避免把后面的正文一起吞掉。 */
const URL_RE = /https?:\/\/[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+/g;

export function stripUrls(text) {
  return String(text ?? '').replace(URL_RE, '');
}

export function fitsMessageLimit(text, maxChars) {
  const s = String(text ?? '');
  const max = Math.max(1, Number(maxChars) || 500);
  if (s.length <= max) return true;
  if (s.length > 4000) return false;
  return stripUrls(s).length <= max;
}

/**
 * 检测消息之间是否把一条 URL 拆开了（给模型的软提醒）。
 * 判据：前一条最后一段以 http(s) 开头、且不含空白（说明 URL 还没结束）；下一条以 URL 续串开头。
 */
export function findUrlSplitWarning(messages) {
  if (!Array.isArray(messages) || messages.length <= 1) return null;
  const bad = [];
  for (let i = 0; i < messages.length - 1; i++) {
    const prev = String(messages[i] ?? '').trimEnd();
    const next = String(messages[i + 1] ?? '').trimStart();
    if (!next) continue;
    const sp = Math.max(prev.lastIndexOf(' '), prev.lastIndexOf('\n'), prev.lastIndexOf('\t'), prev.lastIndexOf('，'), prev.lastIndexOf('。'));
    const tail = prev.slice(sp + 1);
    if (!/^https?:\/\/\S+$/i.test(tail)) continue;
    if (/^(?:[A-Za-z0-9_%-]+=|&|%|[A-Za-z0-9_-]+\/)/.test(next)) bad.push(`${i + 1}、${i + 2}`);
  }
  if (!bad.length) return null;
  return `第 ${bad.join('，')} 条把一条长链接拆开了；链接必须整条留在同一条消息里（URL 不计入字数上限）。`;
}
