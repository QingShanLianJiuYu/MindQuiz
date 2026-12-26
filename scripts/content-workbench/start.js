import { mountPreview } from './runtime.js';
import { parseDraft, verifyVersions } from './contract.js';

// Reload always starts a fresh introduction. Let it position its heading
// without the browser later restoring the discarded report's scroll offset.
history.scrollRestoration = 'manual';

const player = document.getElementById('player');
try {
  const draft = parseDraft(document.getElementById('snapshot').textContent);
  if (!await verifyVersions(draft)) throw new Error('版本摘要不匹配。');
  mountPreview(player, draft);
} catch {
  player.textContent = '无法核对内部候选。请停止本机服务，重新校验后再试。';
}
