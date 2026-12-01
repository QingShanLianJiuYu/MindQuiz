/** Share only the small set of visible fields the candidate permits. */
export const candidateCoverUrl = new URL('../assets/p02-r01/clear-record.webp', import.meta.url).href;

export function candidatePublicUrl(testId) {
  return new URL(`/candidate/tests/${encodeURIComponent(testId)}`, location.origin).href;
}

export function candidateCardFields(test, report, includeResult = false) {
  const resultName = includeResult && test.reportKind === 'character'
    ? report.winners.map(winner => winner.name).join('、')
    : '';
  return {
    label: `MindQuiz 心测 · ${test.claimStatus}`,
    title: resultName || test.name,
    footer: resultName ? test.name : ''
  };
}

const font = 'system-ui, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';

function wrapLines(ctx, content, width) {
  const lines = [];
  let current = '';
  for (const char of content) {
    if (current && ctx.measureText(current + char).width > width) {
      lines.push(current.trimEnd());
      current = char.trimStart();
    } else {
      current += char;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawCover(ctx, image) {
  const left = 32;
  const top = 32;
  const width = 896;
  const height = 286;
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const cropWidth = width / scale;
  const cropHeight = height / scale;
  ctx.drawImage(image, (image.naturalWidth - cropWidth) / 2, (image.naturalHeight - cropHeight) / 2,
    cropWidth, cropHeight, left, top, width, height);
}

async function renderCard(test, report, includeResult) {
  const fields = candidateCardFields(test, report, includeResult);
  const image = new Image();
  image.src = candidateCoverUrl;
  await image.decode();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法开始生成图片');
  const width = 960;
  ctx.font = `700 56px ${font}`;
  const titleLines = wrapLines(ctx, fields.title, width - 96);
  ctx.font = `400 26px ${font}`;
  const footerLines = wrapLines(ctx, fields.footer, width - 96);
  canvas.width = width;
  canvas.height = 440 + 72 * titleLines.length + 40 * footerLines.length;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#173eb0';
  ctx.fillRect(0, 0, canvas.width, 8);
  drawCover(ctx, image);
  ctx.textBaseline = 'top';
  ctx.font = `500 29px ${font}`;
  ctx.fillStyle = '#48576f';
  ctx.fillText(fields.label, 48, 354);
  ctx.font = `700 56px ${font}`;
  ctx.fillStyle = '#142138';
  titleLines.forEach((line, i) => ctx.fillText(line, 48, 409 + i * 72));
  ctx.font = `400 26px ${font}`;
  ctx.fillStyle = '#48576f';
  footerLines.forEach((line, i) => ctx.fillText(line, 48, 417 + titleLines.length * 72 + i * 40));
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('无法生成图片')), 'image/png');
  });
}

/** Returns whether a PNG download was requested in the still-active view. */
export async function downloadCandidateCard(test, report, { includeResult = false, shouldDownload = () => true } = {}) {
  let url;
  let link;
  try {
    const png = await renderCard(test, report, includeResult);
    if (!shouldDownload()) return false;
    url = URL.createObjectURL(png);
    link = document.createElement('a');
    link.href = url;
    link.download = `mindquiz-${test.id}.png`;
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
