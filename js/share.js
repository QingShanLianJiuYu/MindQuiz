/**
 * 分享卡片模块 - 使用 Canvas API 生成精美分享图片
 */

/**
 * 生成分享卡片
 * @param {Object} result - 测试结果对象
 * @param {string} testName - 测试名称
 * @returns {HTMLCanvasElement} 生成的 Canvas 元素
 */
export function generateShareCard(result, testName) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const width = 400;
  const height = 560;
  const dpr = window.devicePixelRatio || 2;

  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';
  ctx.scale(dpr, dpr);

  // 绘制渐变背景
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#7c3aed');
  bgGrad.addColorStop(0.5, '#a855f7');
  bgGrad.addColorStop(1, '#ec4899');
  ctx.fillStyle = bgGrad;
  roundRect(ctx, 0, 0, width, height, 20);
  ctx.fill();

  // 绘制装饰圆
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(50, 80, 100, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(350, 450, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // 绘制白色内容卡片
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  roundRect(ctx, 24, 24, width - 48, height - 48, 16);
  ctx.fill();

  // 绘制测试名称
  ctx.fillStyle = '#7c3aed';
  ctx.font = '600 13px -apple-system, "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(testName, width / 2, 60);

  // 绘制分隔线
  const lineGrad = ctx.createLinearGradient(80, 72, width - 80, 72);
  lineGrad.addColorStop(0, 'rgba(124, 58, 237, 0)');
  lineGrad.addColorStop(0.5, 'rgba(124, 58, 237, 0.2)');
  lineGrad.addColorStop(1, 'rgba(124, 58, 237, 0)');
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(80, 72);
  ctx.lineTo(width - 80, 72);
  ctx.stroke();

  // 绘制 emoji
  ctx.font = '72px serif';
  ctx.textAlign = 'center';
  ctx.fillText(result.emoji, width / 2, 155);

  // 绘制结果名称
  ctx.fillStyle = '#1f2937';
  ctx.font = '800 22px -apple-system, "PingFang SC", sans-serif';
  ctx.fillText(result.name, width / 2, 195);

  // 绘制象征意义标签
  ctx.fillStyle = '#f5f3ff';
  const symbolText = `✨ ${result.symbol}`;
  ctx.font = '600 13px -apple-system, "PingFang SC", sans-serif';
  const symbolWidth = ctx.measureText(symbolText).width + 24;
  roundRect(ctx, (width - symbolWidth) / 2, 208, symbolWidth, 28, 14);
  ctx.fill();
  ctx.fillStyle = '#7c3aed';
  ctx.fillText(symbolText, width / 2, 227);

  // 绘制描述文字（自动换行）
  ctx.fillStyle = '#6b7280';
  ctx.font = '400 12px -apple-system, "PingFang SC", sans-serif';
  ctx.textAlign = 'left';
  const descLines = wrapText(ctx, result.description, width - 96, 12);
  const maxDescLines = Math.min(descLines.length, 5);
  let descY = 260;
  for (let i = 0; i < maxDescLines; i++) {
    ctx.fillText(descLines[i], 48, descY);
    descY += 20;
  }
  if (descLines.length > 5) {
    ctx.fillText(descLines[4].slice(0, -3) + '...', 48, descY - 20);
  }

  // 绘制性格标签
  ctx.textAlign = 'center';
  const tagColors = [
    { bg: '#ede9fe', text: '#7c3aed' },
    { bg: '#fce7f3', text: '#ec4899' },
    { bg: '#dbeafe', text: '#3b82f6' },
    { bg: '#fef3c7', text: '#d97706' },
    { bg: '#d1fae5', text: '#059669' }
  ];

  const tagY = descY + 15;
  const tags = result.traits || [];
  ctx.font = '600 11px -apple-system, "PingFang SC", sans-serif';

  // 计算标签布局
  let tagX = 48;
  let currentRow = 0;
  const tagPadding = 16;
  const tagHeight = 26;
  const tagGap = 8;
  const maxWidth = width - 96;

  tags.forEach((tag, idx) => {
    const tagW = ctx.measureText(tag).width + tagPadding * 2;
    if (tagX + tagW > 48 + maxWidth && tagX > 48) {
      tagX = 48;
      currentRow++;
    }
    const ty = tagY + currentRow * (tagHeight + tagGap);
    const color = tagColors[idx % tagColors.length];

    ctx.fillStyle = color.bg;
    roundRect(ctx, tagX, ty, tagW, tagHeight, 13);
    ctx.fill();

    ctx.fillStyle = color.text;
    ctx.textAlign = 'left';
    ctx.fillText(tag, tagX + tagPadding, ty + 17);

    tagX += tagW + tagGap;
  });

  // 绘制底部品牌区域
  const brandY = height - 80;

  // 品牌分隔线
  const brandLineGrad = ctx.createLinearGradient(48, brandY, width - 48, brandY);
  brandLineGrad.addColorStop(0, 'rgba(124, 58, 237, 0)');
  brandLineGrad.addColorStop(0.5, 'rgba(124, 58, 237, 0.15)');
  brandLineGrad.addColorStop(1, 'rgba(124, 58, 237, 0)');
  ctx.strokeStyle = brandLineGrad;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(48, brandY);
  ctx.lineTo(width - 48, brandY);
  ctx.stroke();

  // 品牌名称
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7c3aed';
  ctx.font = '700 14px -apple-system, "PingFang SC", sans-serif';
  ctx.fillText('🧠 趣味心理测试站', width / 2, brandY + 28);

  // 引导文案
  ctx.fillStyle = '#9ca3af';
  ctx.font = '400 11px -apple-system, "PingFang SC", sans-serif';
  ctx.fillText('快来测测你的结果吧！', width / 2, brandY + 46);

  // 网站域名
  ctx.fillStyle = '#c4b5fd';
  ctx.font = '400 10px -apple-system, "PingFang SC", sans-serif';
  ctx.fillText('fun.yaoxing.store', width / 2, brandY + 62);

  return canvas;
}

/**
 * 下载分享卡片
 * @param {HTMLCanvasElement} canvas
 */
export function downloadShareCard(canvas) {
  const link = document.createElement('a');
  link.download = '我的测试结果.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}

/**
 * 绘制圆角矩形
 */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * 文本自动换行
 */
function wrapText(ctx, text, maxWidth, fontSize) {
  const lines = [];
  let currentLine = '';
  for (let i = 0; i < text.length; i++) {
    const testLine = currentLine + text[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && currentLine.length > 0) {
      lines.push(currentLine);
      currentLine = text[i];
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}
