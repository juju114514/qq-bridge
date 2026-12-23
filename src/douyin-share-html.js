// 抖音分享页 HTML 里的主帖解析辅助（纯函数）。
//
// 为什么单独一个模块：douyin-resolve.js 有 +50 行/次的体积闸门；
// 图文支持要新增 item_list/images 解析，把「括号配对 / 主 item / 图片列表」这三块拆出来，
// 下载解析器只留一行 import。

/** 按括号配对取出一个 JSON 数组（跳过字符串里的括号）。解析失败返回空串。 */
export function sliceBracketedArray(text, start) {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '[') depth += 1;
    else if (ch === ']') {
      depth -= 1;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return '';
}

/** 分享页里的主 item（item_list[0]）。页面不是标准 JSON 或结构变了时返回 null，调用方退回正则。 */
export function parseShareItem(body) {
  const marker = /"item_list"\s*:\s*\[/.exec(body);
  if (!marker) return null;
  const start = body.indexOf('[', marker.index);
  if (start < 0) return null;
  try {
    const arr = JSON.parse(sliceBracketedArray(body, start));
    return Array.isArray(arr) && arr[0] && typeof arr[0] === 'object' ? arr[0] : null;
  } catch {
    return null;
  }
}

/** 图文帖的图片列表：每张取 url_list 第一条。 */
export function imagesFromItem(item) {
  if (!Array.isArray(item?.images)) return [];
  return item.images
    .map((im) => (Array.isArray(im?.url_list) ? String(im.url_list[0] ?? '').trim() : ''))
    .filter((u) => /^https?:\/\//i.test(u));
}
