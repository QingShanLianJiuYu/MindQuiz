/** The preview and export use the same private-by-default card model and renderer. */
import { candidateCharacterArt, candidateTopic } from './productArt.js';
import { candidateBrand } from './productBrand.js';
import { getCandidateTest } from './productContent.js';
import { candidateDetailPath, normalizeCandidatePublicOrigin } from './productRoutes.js';

const roleMarks = {
  lion: { symbol: 'M50 8l9 9 13-2 3 12 12 6-4 13 6 12-10 9-2 13-13 3-10 10-11-8-13-1-3-13-11-8 5-13-4-13 12-6 3-13 13 2zM37 47h3m20 0h3m-22 14q9 9 18 0', accent: '#873c29', tone: '#f2e1d6' },
  fox: { symbol: 'M14 23l28 13h16l28-13-8 34-28 22-28-22-8-34zM34 51l7 5m25-5-7 5M46 67l4 4 4-4', accent: '#88482d', tone: '#f7e5d2' },
  owl: { symbol: 'M20 33l11-8 19 5 19-5 11 8v25q-5 23-30 23T20 58zm11 12a9 9 0 1018 0 9 9 0 10-18 0zm20 0a9 9 0 1018 0 9 9 0 10-18 0zm-7 14l6 7 6-7', accent: '#3a4f64', tone: '#e0e8e8' },
  wolf: { symbol: 'M12 74L36 31l18 21 14-18 20 40H12Z', accent: '#455263', tone: '#e5e8e9' },
  eagle: { symbol: 'M10 34c16 0 30 11 40 26 10-15 24-26 40-26M18 66l17-4 15 11 15-11 17 4', accent: '#655336', tone: '#efead9' },
  bear: { symbol: 'M27 30a14 14 0 1128-2m-10 0a14 14 0 1128 2M21 57a29 26 0 1058 0 29 26 0 10-58 0zM42 65q8 7 16 0', accent: '#684f3c', tone: '#eee3d5' },
  deer: { symbol: 'M50 80V43M50 58Q22 48 22 20m11 29L16 41m34 17Q78 48 78 20M67 49l17-8', accent: '#675a36', tone: '#f1e8d3' },
  leopard: { symbol: 'M20 68q12-33 56-38M32 78q16-31 48-37M30 51h.1M52 40h.1M63 61h.1M75 56h.1', accent: '#784d26', tone: '#f5e6cc' },
  butterfly: { symbol: 'M50 54C32 14 6 21 17 47l14 14C8 83 44 86 50 58c6 28 42 25 19 3l14-14C94 21 68 14 50 54z', accent: '#70566e', tone: '#eee3ec' },
  turtle: { symbol: 'M19 55a30 20 0 1160 0 30 20 0 11-60 0zM49 36v38M23 50h52m-52 8h52M79 54h10', accent: '#49634e', tone: '#e4eadf' },
  dolphin: { symbol: 'M9 50c20 16 30-16 50-12 12 2 16 11 28 11M12 67c17 10 28-12 43-9 11 3 17 10 33 7', accent: '#275c67', tone: '#e1ece7' },
  snake: { symbol: 'M24 70c7 15 44 10 44-8 0-14-35-9-35-20 0-13 25-19 41-10m-8-11 11 12-13 8', accent: '#516227', tone: '#ede8cf' },
};

function roleArtwork(key) {
  return Object.hasOwn(roleMarks, key)
    ? { imageUrl: candidateCharacterArt(key), ...roleMarks[key] }
    : null;
}

export function candidatePublicUrl(testId) {
  if (typeof testId !== 'string' || !getCandidateTest(testId)) return null;
  const configured = document.querySelector('meta[name="mindquiz-candidate-public-origin"]')?.content;
  let origin;
  try {
    origin = normalizeCandidatePublicOrigin(configured);
  } catch {
    return null;
  }
  return origin && origin === location.origin ? origin + candidateDetailPath(testId) : null;
}

// Public conversation starters, identical for every answer sheet. The pair
// guesses out loud. Neither side of the picture is a recorded choice.
const conversations = {
  'spirit-animal': ['如果我们在森林里迷了路，', '你会先做什么？', '找地标', '喊齐同伴'],
  'communication-style': ['群里两张表的数字对不上，', '你会先问哪一句？', '哪版是新的？', '差在哪一笔？'],
  'happiness-source': ['今天凭空多出一小时，', '你想把它花在哪儿？', '逛陌生小店', '听一张老专辑'],
  'ei-person': ['聚会刚散，回家路上', '你更想怎样歇一歇？', '独自走一段', '和朋友聊两句'],
  'meeting-role': ['我们一起办旧书交换会，', '你更想接哪件事？', '画摊位图', '约大家排班'],
};

export function candidateConversation(id) {
  if (!Object.hasOwn(conversations, id)) return null;
  const [scene, question, left, right] = conversations[id];
  const options = [`A  ${left}`, `B  ${right}`];
  const rule = '先互猜，再揭晓。也可以自创答案。';
  return { lines: [scene, question], options, rule };
}

export function candidateCardFields(test, report, includeResult = false) {
  const topic = candidateTopic(test.id);
  let items = [];
  if (includeResult === true && test.id === 'spirit-animal' && test.reportKind === 'character' &&
      Array.isArray(report?.winners)) {
    const keys = new Set(report.winners.map(winner => winner?.key));
    items = [...keys].flatMap(key => {
      const art = roleArtwork(key);
      const result = art && Object.hasOwn(test.results, key) ? test.results[key] : null;
      return result ? [{ key, name: result.name, ...art }] : [];
    });
  }
  const variant = items.length > 1 ? 'tie' : items.length === 1 ? 'role' : 'invite';
  const prompt = variant === 'invite' ? candidateConversation(test.id) : null;
  return {
    theme: topic.theme,
    variant,
    label: `${candidateBrand.name} ${candidateBrand.zhName} · ${topic.label}`,
    title: variant === 'tie' ? '并列故事角色' : items[0]?.name ?? test.name,
    prompt,
    footer: prompt ? [prompt.lines.join(''), prompt.options.join('　'), prompt.rule].join('\n')
      : items.length ? `${topic.invitation}\n${test.name}` : topic.invitation,
    accent: topic.accent,
    tone: topic.tone,
    imageUrl: items.length ? null : topic.cover,
    items,
  };
}

const width = 960;
const inset = 58;
const textWidth = width - 2 * inset;
const { ink, paper } = candidateBrand;
const surface = '#fffdf7';
const secondary = '#575a53';
const fontFamily = '"Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';

function font(weight, size) {
  return `${weight} ${size}px ${fontFamily}`;
}

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let current = '';
  for (const char of text) {
    if (current && ctx.measureText(current + char).width > maxWidth) {
      if (current.length > 1 && '、，。？！；：）】》'.includes(char)) {
        lines.push(current.slice(0, -1));
        current = current.slice(-1) + char;
      } else {
        lines.push(current.trimEnd());
        current = char.trimStart();
      }
    } else {
      current += char;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function rectangle(ctx, x, y, w, h, radius, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
}

async function loadArtwork(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

function drawImage(ctx, image, x, y, w, h) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const sw = w / scale;
  const sh = h / scale;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.clip();
  ctx.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
  ctx.restore();
}

function drawSymbol(ctx, item, x, y, w, h) {
  rectangle(ctx, x, y, w, h, 16, item.tone);
  const size = Math.min(w * 0.55, h * 0.62);
  ctx.save();
  ctx.translate(x + (w - size) / 2, y + (h - size) / 2);
  ctx.scale(size / 100, size / 100);
  ctx.beginPath();
  ctx.arc(50, 50, 45, 0, 2 * Math.PI);
  ctx.fillStyle = surface;
  ctx.fill();
  ctx.strokeStyle = item.accent;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke(new Path2D(item.symbol));
  ctx.restore();
}

function drawLines(ctx, lines, x, y, lineHeight) {
  lines.forEach((line, index) => ctx.fillText(line, x, y + index * lineHeight));
}

function drawConversation(ctx, fields, top) {
  const { lines, options, rule } = fields.prompt;
  ctx.save();
  ctx.fillStyle = ink;
  ctx.font = font(720, 52);
  drawLines(ctx, lines, inset, top, 64);
  const gap = 20;
  const column = (textWidth - gap) / 2;
  ctx.textAlign = 'center';
  ctx.font = font(700, 46);
  options.forEach((option, i) => {
    const x = inset + (column + gap) * i;
    rectangle(ctx, x, top + 151, column, 94, 12, fields.tone);
    ctx.fillStyle = fields.accent;
    ctx.fillText(option, x + column / 2, top + 168);
  });
  ctx.fillStyle = secondary;
  ctx.font = font(530, 42);
  ctx.fillText(rule, width / 2, top + 280);
  ctx.restore();
}

function drawBrand(ctx, fields) {
  const factor = 44 / candidateBrand.size;
  ctx.save();
  ctx.translate(inset - 4, 46);
  ctx.scale(factor, factor);
  ctx.fillStyle = ink;
  ctx.fill(new Path2D(candidateBrand.path));
  ctx.restore();
  ctx.font = font(750, 32);
  ctx.fillStyle = ink;
  ctx.fillText(`${candidateBrand.name} ${candidateBrand.zhName}`, inset + 54, 50);
  ctx.font = font(650, 26);
  ctx.fillStyle = fields.accent;
  const category = fields.label.split(' · ')[1];
  const categoryWidth = ctx.measureText(category).width + 36;
  rectangle(ctx, width - inset - categoryWidth, 48, categoryWidth, 46, 20, fields.tone);
  ctx.fillStyle = fields.accent;
  ctx.fillText(category, width - inset - categoryWidth + 18, 52);
  ctx.fillStyle = fields.accent;
  ctx.fillRect(inset, 113, textWidth, 3);
}

function drawTiles(ctx, fields, images, top) {
  const columnCount = fields.items.length === 2 ? 2 : 3;
  const gap = 18;
  const tileWidth = (textWidth - (columnCount - 1) * gap) / columnCount;
  fields.items.forEach((item, index) => {
    const x = inset + (tileWidth + gap) * (index % columnCount);
    const y = top + 220 * Math.floor(index / columnCount);
    rectangle(ctx, x, y, tileWidth, 202, 16, surface);
    const image = images.get(item.imageUrl);
    if (image) drawImage(ctx, image, x + 8, y + 8, tileWidth - 16, 141);
    else drawSymbol(ctx, item, x + 8, y + 8, tileWidth - 16, 141);
    ctx.font = font(650, 30);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.fillText(item.name, x + tileWidth / 2, y + 154);
    ctx.textAlign = 'left';
  });
}

/** Produces the exact same card bitmap used for the downloadable PNG. */
export async function renderCandidateCardPreview(fields) {
  await document.fonts.ready;
  const cover = fields.imageUrl ? await loadArtwork(fields.imageUrl) : null;
  const images = new Map(await Promise.all(fields.items.filter(item => item.imageUrl).map(async ({ imageUrl }) =>
    [imageUrl, await loadArtwork(imageUrl).catch(() => null)]
  )));
  const unavailable = fields.items.filter(item => !images.get(item.imageUrl));
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法开始生成图片');
  const maxTitleSize = fields.variant === 'role' ? 90 : 61;
  ctx.font = font(740, maxTitleSize);
  const titleWidth = ctx.measureText(fields.title).width;
  const fittedSize = Math.floor(maxTitleSize * (textWidth - 2) / Math.max(1, titleWidth));
  // Keep moderately long invitation titles together without shrinking long titles into fine print.
  const titleSize = fields.variant === 'invite' && fittedSize >= 49
    ? Math.min(maxTitleSize, fittedSize)
    : maxTitleSize;
  const titleStep = titleSize + 20;
  const titleTop = 143;
  ctx.font = font(740, titleSize);
  const titleLines = wrapText(ctx, fields.title, textWidth);
  ctx.font = font(500, 31);
  const footerLines = fields.footer.split('\n').flatMap(line => wrapText(ctx, line, textWidth));
  const artTop = titleTop + titleStep * titleLines.length + 24;
  const columnCount = fields.items.length === 2 ? 2 : 3;
  const artHeight = fields.variant === 'tie' ? 220 * Math.ceil(fields.items.length / columnCount) - 18
    : fields.variant === 'role' ? 550 : fields.prompt ? 278 : 492;
  const footerTop = artTop + artHeight + (fields.prompt ? 25 : 46);
  canvas.width = width;
  canvas.height = footerTop + (fields.prompt ? 353 : 48 * footerLines.length + 70);
  canvas.dataset.cardTheme = fields.theme;
  canvas.dataset.cardVariant = fields.variant;
  if (unavailable.length) canvas.dataset.cardArtFallback = '';
  canvas.setAttribute('role', 'img');
  const label = [fields.label, fields.title, ...fields.items.map(item => item.name).filter(name => name !== fields.title), fields.footer];
  if (unavailable.length) label.push(`${unavailable.map(item => item.name).join('、')}的插画暂不可用，使用同名符号`);
  // Story and opt-in artwork keep their existing accessible names.
  canvas.setAttribute('aria-label', label.join(fields.prompt ? '\n' : '，'));

  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, canvas.height);
  ctx.textBaseline = 'top';
  drawBrand(ctx, fields);
  ctx.fillStyle = ink;
  ctx.font = font(740, titleSize);
  drawLines(ctx, titleLines, inset, titleTop, titleStep);
  if (fields.variant === 'tie') {
    drawTiles(ctx, fields, images, artTop);
  } else {
    const item = fields.items[0];
    const image = item ? images.get(item.imageUrl) : cover;
    if (image) drawImage(ctx, image, inset, artTop, textWidth, artHeight);
    else drawSymbol(ctx, item, inset, artTop, textWidth, artHeight);
  }
  if (fields.prompt) {
    drawConversation(ctx, fields, footerTop);
    return canvas;
  }
  ctx.fillStyle = fields.accent;
  ctx.fillRect(inset, footerTop - 18, 40, 3);
  ctx.fillStyle = secondary;
  ctx.font = font(500, 31);
  drawLines(ctx, footerLines, inset, footerTop, 48);
  return canvas;
}

// Tell apart the two exports without putting the result itself in a file name.
export function candidateCardLabel(test, variant) {
  if (test.id !== 'spirit-animal') return '卡片';
  return variant === 'invite' ? '邀请卡' : '角色卡';
}

/** Returns whether a PNG download was requested in the still-active view. */
export async function downloadCandidateCard(test, report, {
  includeResult = false, previewCanvas = null, shouldDownload = () => true,
} = {}) {
  let url;
  let link;
  try {
    const canvas = previewCanvas ?? await renderCandidateCardPreview(candidateCardFields(test, report, includeResult));
    const png = await new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('无法生成图片')), 'image/png');
    });
    if (!shouldDownload()) return false;
    url = URL.createObjectURL(png);
    link = document.createElement('a');
    link.href = url;
    link.download = test.id === 'spirit-animal'
      ? `心测-${candidateCardLabel(test, canvas.dataset.cardVariant)}-灵魂动物.png`
      : `mindquiz-${test.id}.png`;
    document.body.append(link);
    link.click();
    return true;
  } catch {
    return false;
  } finally {
    link?.remove();
    if (url) setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}
