import { blankDraft, fromTest, LIMITS, MAX_BYTES, parseDraft, parseProgress, serializeProgress, reachability, validateDraft,
  validateProgressDraft, validateSource, verifyVersions, versionDraft } from './contract.js';
import { mountPreview } from './runtime.js';
import { candidateTopic } from '../../js/productArt.js';

const $ = id => document.getElementById(id);
const { tests, reserved, digest } = JSON.parse($('data').textContent);
const themes = tests.map(({ id }) => [id, candidateTopic(id).label]);
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const text = (tag, value, cls = '') => {
  const node = document.createElement(tag);
  node.textContent = value;
  node.className = cls;
  return node;
};
function button(label, click, id = '') {
  const node = text('button', label);
  if (id) node.id = id;
  node.type = 'button';
  node.onclick = click;
  return node;
}
function feedback(value, error = false) {
  $('feedback').textContent = value;
  $('feedback').classList.toggle('error', error);
  if (error) $('feedback').focus();
}
const source = () => tests.find(test => test.id === $('source').value);
$('source').replaceChildren(...tests.map(test => new Option(test.name, test.id)));
$('source').onchange = () => {
  const test = source();
  $('sample').src = candidateTopic(test.id).cover;
  $('sample-name').textContent = test.name;
  $('sample-detail').textContent = test.summary + ' ' + test.questionCount + ' 题，' +
    Object.keys(test.results).length + ' 种结果。';
};
$('source').onchange();

let draft, initial, dirty = false, frozen, tab, qi, result, errors = [];
let validateFields = validateDraft;
let snapshots = [];
let partial = null;
let ids = new Set();
// A progress file and its completed draft can share a revision. Track the
// immutable object that was actually imported or downloaded, never its number.
const fileState = new WeakMap();
// Only remember checksums from validated imports or freshly serialized progress.
// Compare the full value. The short prefix is for matching files on screen.
const progressChecksums = new WeakMap();
const progressLabel = item => progressChecksums.get(item).slice(0, 10);
const unchecked = item => fileState.get(item) !== 'checked';
const selected = () => snapshots[Number($('history').value)];
const exportSnapshot = button('', null, 'export-snapshot');
const confirmSnapshot = button('', null, 'confirm-snapshot');
$('restore').before(exportSnapshot, confirmSnapshot);
const keys = () => Object.keys(draft.results);
const last = () => snapshots.at(-1) ?? initial;
const nextRevision = () => partial?.revision ?? (snapshots.at(-1)?.revision ?? 0) + 1;
function reserveIds(item) {
  for (const key of Object.keys(item.results)) ids.add(key);
  for (const q of item.questions) {
    ids.add(q.id);
    for (const option of q.options) ids.add(option.id);
  }
}
function allocate(prefix) {
  let n = 1;
  while (ids.has(prefix + n)) n++;
  ids.add(prefix + n);
  return prefix + n;
}
function snapshotControls() {
  const item = selected();
  exportSnapshot.hidden = !item;
  confirmSnapshot.hidden = !item || fileState.get(item) !== 'requested' ||
    (!dirty && item === (partial ?? last()));
  if (!item) return;
  exportSnapshot.textContent = '导出所选快照 v' + item.revision;
  confirmSnapshot.textContent = '已核对快照 v' + item.revision + ' 的下载文件';
}
function pendingVersions() {
  const pending = snapshots.filter(unchecked);
  const names = pending.slice(0, 5).map(item => 'v' + item.revision).join('、');
  return pending.length > 5 ? names + ' 等 ' + pending.length + ' 个版本' : names;
}
function status() {
  const state = fileState.get(partial ?? last());
  const pending = pendingVersions();
  $('title').textContent = draft.name || '未命名测试';
  $('status').textContent = draft.id + (partial ? '  /  未完成稿 v' : '  /  草稿 v') + (dirty ? nextRevision() : draft.revision) +
    (dirty ? ' · 有未保存修改' : state === 'requested' ? ' · 已请求导出，请检查下载' : state === 'checked' ? ' · 文件已核对' : ' · 仅在本页，尚未导出') +
    (partial && !dirty && progressChecksums.has(partial) ? ' · 进度标识 ' + progressLabel(partial) : '') +
    (pending ? ' · 待导出核对的快照 ' + pending : '');
  $('discard').disabled = !dirty;
  $('confirm-download').hidden = dirty || state !== 'requested';
  $('confirm-download').textContent = '已核对' + (partial ? '未完成稿' : '草稿') + ' v' + draft.revision + ' 的下载文件';
  snapshotControls();
  $('resume-preview').hidden = !frozen;
  if (frozen) $('resume-preview').textContent = '继续旧预览 · ' + frozen.name + ' v' + frozen.revision;
}
function setDirty() {
  dirty = !equal(draft, partial ?? last());
  errors = errors.length ? fieldErrors(validateFields(draft)) : [];
  $('checks').replaceChildren();
  feedback('');
  status();
}
function wouldLoseWork(keepSnapshots = false) {
  return dirty || (partial && unchecked(partial)) || (!keepSnapshots && snapshots.some(unchecked));
}
function canLeave(keepSnapshots = false, replacement = '') {
  const atRisk = wouldLoseWork(keepSnapshots);
  if (!atRisk && !replacement) return true;
  const pending = !keepSnapshots && pendingVersions();
  return confirm([
    replacement,
    atRisk && '切换草稿会丢弃本页尚未保存或核对的内容。',
    pending && '请先在版本记录中导出并核对快照 ' + pending + '。',
    '仍要继续吗？',
  ].filter(Boolean).join('\n'));
}
window.addEventListener('beforeunload', event => {
  if (!wouldLoseWork()) return;
  event.preventDefault();
  event.returnValue = true;
});

// Only the current page owns draft snapshots. The last validated snapshot is
// immutable to field handlers, even while a previous quiz is still mounted.
function openDraft(item, fromFile, resumeHistory = false) {
  if (!resumeHistory) {
    initial = structuredClone(item);
    snapshots = [];
    ids = new Set();
  }
  reserveIds(item);
  partial = validateDraft(item).errors.length ? item : null;
  if (!partial && !equal(item, snapshots.at(-1))) snapshots.push(item);
  draft = structuredClone(item);
  if (fromFile) fileState.set(item, 'checked');
  dirty = false;
  errors = [];
  validateFields = validateDraft;
  qi = 0;
  result = keys()[0];
  tab = 'basics';
  $('welcome').hidden = true;
  $('draft').hidden = false;
  $('checks').replaceChildren();
  $('source-info').textContent = draft.source
    ? '来源 ' + draft.source.versions.content
    : '新建测试 · 无上游版本';
  feedback(fromFile ? '文件已重新校验，已读入草稿 v' + item.revision + '。' : '');
  drawHistory();
  draw();
  focusAfter = 'title';
}

function inspectSource(item) {
  validateSource(item, tests);
  if (reserved.includes(item.id) && item.source?.id !== item.id) throw new Error('ID 已用于其他内容，请选择新 ID。');
}
async function create(kind) {
  const test = source();
  const id = kind === 'revise' ? test.id : $('new-id').value.trim();
  const item = kind === 'blank' ? blankDraft(id) : fromTest(test, id);
  const invalid = validateDraft(item).errors.find(row => row.path === 'id');
  if (invalid) throw new Error(invalid.message);
  if (kind !== 'revise' && (reserved.includes(id) || draft?.id === id)) throw new Error('请给新测试分配独立 ID。');
  inspectSource(item);
  if (!canLeave()) return;
  openDraft(kind === 'blank' ? item : await versionDraft(item), false);
}

function diff(old, now, path = '', rows = []) {
  if (old === now || path === 'versions' || path === 'revision') return rows;
  if (old && now && typeof old === 'object' && typeof now === 'object') {
    for (const key of new Set([...Object.keys(old), ...Object.keys(now)])) {
      diff(old[key], now[key], path ? path + '.' + key : key, rows);
    }
  } else if (!equal(old, now)) {
    const show = item => item == null ? '无' : typeof item === 'object' ? '整项' : String(item).slice(0, 80);
    rows.push(path + '  ' + show(old) + ' → ' + show(now));
  }
  return rows;
}
function describeVersion() {
  snapshotControls();
  const snapshot = selected();
  const area = $('difference');
  area.replaceChildren();
  if (!snapshot) return;
  for (const [label, versions] of [['快照', snapshot.versions], ['上游', snapshot.source?.versions]]) {
    if (versions) area.append(text('strong', label), ...Object.values(versions).map(id => text('code', id)));
  }
  const rows = diff(snapshot, draft);
  area.append(text('p', '与当前编辑相比，' + rows.length + ' 处变化。'), ...rows.map(row => text('p', row)));
  area.append(text('code', '来源制品 SHA-256 ' + digest));
}
function drawHistory() {
  $('revisions').hidden = false;
  $('history').replaceChildren(...snapshots.map((item, i) => new Option('v' + item.revision + '  ' + item.name, i)));
  $('history').selectedIndex = Math.max(0, snapshots.length - 2);
  $('history').disabled = !$('history').length;
  $('restore').disabled = !snapshots.length;
  describeVersion();
}
$('history').onchange = describeVersion;
$('difference').parentElement.ontoggle = describeVersion;
function restore() {
  const item = snapshots[Number($('history').value)];
  if (!item || !confirm('按 v' + item.revision + ' 恢复，替换当前修改并新建版本。保留已有快照。')) return;
  const restored = { ...item, revision: nextRevision() };
  if (!Number.isSafeInteger(restored.revision)) throw new Error('版本号超出范围。');
  openDraft(restored, false, true);
  feedback('已恢复 v' + item.revision + '，另存为本页 v' + restored.revision + '。');
}

async function readJson(file) {
  if (!file || file.size > MAX_BYTES || !/\.json$/iu.test(file.name)) throw new Error('请选择不超过 256 KiB 的 JSON 文件。');
  return new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
}

async function readDraft(file, progress = false) {
  const json = await readJson(file);
  const item = progress ? await parseProgress(json) : parseDraft(json);
  if (progress) progressChecksums.set(item, JSON.parse(json).sha256);
  inspectSource(item);
  if (!progress && !await verifyVersions(item)) throw new Error('内容与版本摘要不一致。请从原工作台重新导出。');
  return item;
}

// Only the editor can propose this migration. Ordinary import and candidate
// admission still require an exact current source. Never mix revision histories.
const reportUpgrades = new Map([
  ['spirit-animal-p02-r02-report-v1', 'spirit-animal-p02-r02-report-v4'],
  ['spirit-animal-p02-r02-report-v2', 'spirit-animal-p02-r02-report-v4'],
  ['spirit-animal-p02-r02-report-v3', 'spirit-animal-p02-r02-report-v4'],
  ['communication-style-p02-r02-report-v2', 'communication-style-p02-r02-report-v5'],
  ['communication-style-p02-r02-report-v3', 'communication-style-p02-r02-report-v5'],
  ['communication-style-p02-r02-report-v4', 'communication-style-p02-r02-report-v5'],
  ['happiness-source-p02-r02-report-v1', 'happiness-source-p02-r02-report-v5'],
  ['happiness-source-p02-r02-report-v2', 'happiness-source-p02-r02-report-v5'],
  ['happiness-source-p02-r02-report-v3', 'happiness-source-p02-r02-report-v5'],
  ['happiness-source-p02-r02-report-v4', 'happiness-source-p02-r02-report-v5'],
  ['ei-person-p03-r01-report-v1', 'ei-person-p03-r01-report-v2'],
  ['meeting-role-p03-r01-report-v1', 'meeting-role-p03-r01-report-v3'],
  ['meeting-role-p03-r01-report-v2', 'meeting-role-p03-r01-report-v3'],
]);
async function upgradeReport(file) {
  const json = await readJson(file);
  const progress = /\.progress\.json$/iu.test(file.name);
  const old = progress ? await parseProgress(json) : parseDraft(json);
  if (!progress && !await verifyVersions(old)) throw new Error('内容与版本摘要不一致，请检查旧文件。');
  const current = tests.find(test => test.id === old.source?.id);
  const previous = old.source?.versions;
  const counted = current?.id === 'meeting-role' || current?.id === 'ei-person';
  if (!current || previous.content !== current.id + (counted ? '-p03-r01-content-v1' : '-p02-r01-content-v1') ||
      previous.scoring !== (counted ? current.id + '-p03-r01-scoring-v1' : 'p02-r01-weighted-highest-ties-v1') ||
      reportUpgrades.get(previous.report) !== current.versions.report) {
    throw new Error('仅支持灵魂动物报告 v1、v2、v3，幸福来源报告 v1、v2、v3、v4，沟通风格报告 v2、v3、v4，社交恢复报告 v1，团队协作报告 v1、v2。当前版本请使用普通导入。');
  }
  if (old.id === draft?.id) throw new Error('这项测试已在编辑，请在独立标签页迁移。');
  const candidate = structuredClone(old);
  candidate.revision++;
  candidate.source.versions.report = current.versions.report;
  inspectSource(candidate);
  // Check the new envelope and size without minting executable versions.
  if (progress) progressChecksums.set(candidate, JSON.parse(await serializeProgress(candidate)).sha256);
  const next = progress ? candidate : await versionDraft(candidate);
  if (next.versions.report !== old.versions.report || next.versions.scoring !== old.versions.scoring) {
    throw new Error('迁移会改变草稿的报告或计分，已取消。');
  }
  const prompt = `将 ${old.id} 的${progress ? '未完成稿' : '草稿'} v${old.revision} 迁移为 v${next.revision}？\n` +
    `「${current.name}」的报告从 ${previous.report.split('-').at(-1)} 更新到 ${current.versions.report.split('-').at(-1)}。` +
    '草稿的文字、选项和计分保持原样。新版本仍待审核，需要另行导出。';
  if (!confirm(prompt) || !canLeave()) return;
  openDraft(next, false);
  const instruction = progress ? '请另存未完成稿。补齐并校验后才可预览。' : '请预览核对并另行导出。';
  feedback(`已将旧稿 v${old.revision} 迁移为 v${next.revision}。${instruction}旧文件未变。`);
}

async function importDrafts(files) {
  if (files.length > 12) throw new Error('一次最多导入 12 份草稿。请分批选择。');
  if (files.some(file => /\.progress\.json$/iu.test(file.name))) {
    if (files.length !== 1) throw new Error('请单独选择一份未完成稿。');
    const item = await readDraft(files[0], true);
    const same = draft?.id === item.id;
    if (same && (draft.source?.id !== item.source?.id ||
        (snapshots.length && item.revision <= last().revision) ||
        (partial && item.revision < partial.revision))) {
      throw new Error('此进度与当前版本或来源冲突，请在独立标签页恢复。');
    }
    const different = same && partial?.revision === item.revision && progressChecksums.has(partial) &&
      progressChecksums.get(partial) !== progressChecksums.get(item);
    const replacement = different
      ? `两份未完成稿都是 v${item.revision}，内容不同。\n将用文件中的进度 ${progressLabel(item)} 替换本页进度 ${progressLabel(partial)}。`
      : '';
    if (!canLeave(same, replacement)) {
      feedback('已取消导入，保留本页内容。');
      return;
    }
    openDraft(item, true, same);
    feedback('已恢复未完成稿。补齐内容、校验并存版后可以预览。');
    return;
  }
  // Stage the entire batch before changing history, reserved IDs or fields.
  const incoming = [];
  for (const file of files) incoming.push(await readDraft(file));
  const first = incoming[0];
  const same = first.id === draft?.id;
  const sourceId = same ? draft.source?.id : first.source?.id;
  const staged = new Map((same ? snapshots : []).map(item => [item.revision, item]));
  for (const item of incoming) {
    if (item.id !== first.id) throw new Error('文件属于不同测试，请分开导入。');
    if (item.source?.id !== sourceId) throw new Error('来源冲突，请在新标签页核对。');
    const old = staged.get(item.revision);
    if (old && Object.keys(item.versions).some(axis => old.versions[axis] !== item.versions[axis])) {
      throw new Error('版本冲突，同一版本有不同内容，整批导入已取消。请回到来源另存新版本。');
    }
    if (!old) staged.set(item.revision, item);
  }
  if (same && snapshots.length && files.length === 1 && first.revision < last().revision) {
    throw new Error('这是较早的版本。请与最新文件一同选择，或在新标签页独立打开。');
  }
  const ordered = [...staged.values()].sort((a, b) => a.revision - b.revision);
  const current = ordered.at(-1);
  const currentOnDisk = incoming.some(item => item.revision === current.revision);
  if (same && partial && current.revision <= partial.revision) {
    throw new Error('当前有尚未完成的同版或更新进度。请在独立标签页打开完整文件。');
  }
  if (!canLeave(same)) return;
  if (!same) {
    initial = structuredClone(current);
    ids = new Set();
  }
  snapshots = ordered;
  for (const item of incoming) {
    reserveIds(item);
    fileState.set(staged.get(item.revision), 'checked');
  }
  openDraft(current, currentOnDisk, true);
  feedback('文件已重新校验，共 ' + snapshots.length + ' 个版本，当前为草稿 v' + current.revision + '。');
}

// Clearing validation errors may move a receipt under the export button.
// Remember the original point, including across a burst of touch clicks
// that each report detail 1. Keyboard activation has no pointer location.
let exportPress;
function confirmDownload(event, item, target) {
  if (fileState.get(item) !== 'requested') return;
  if (event.detail && exportPress &&
      (event.detail > 1 || event.timeStamp - exportPress.at <= 500) &&
      Math.hypot(event.clientX - exportPress.x, event.clientY - exportPress.y) <= 6) {
    exportPress.at = performance.now();
    $('title').focus({ preventScroll: true });
    return;
  }
  exportPress = null;
  fileState.set(item, 'checked');
  status();
  target.focus();
}
$('confirm-download').onclick = event => confirmDownload(event, partial ?? last(), $(partial ? 'save-progress' : 'export'));
confirmSnapshot.onclick = event => confirmDownload(event, selected(), exportSnapshot);

async function saveProgress(event) {
  $('return-progress')?.remove();
  inspectSource(draft);
  const item = structuredClone(draft);
  item.revision = nextRevision();
  // Keep this check scoped to the supplied values, including while fixing them.
  // Serialization still validates the entire progress envelope independently.
  validateFields = validateProgressDraft;
  const report = validateFields(item);
  errors = fieldErrors(report);
  if (errors.length) return showChecks(report, true);
  indicate();
  const json = await serializeProgress(item);
  progressChecksums.set(item, JSON.parse(json).sha256);
  partial = item;
  draft.revision = item.revision;
  dirty = false;
  download(event, item, json);
  feedback('请核对下载的 .progress.json 文件。它只保存编辑进度，不能用于候选生成。');
}

function download(event, item, progressJson) {
  const blob = new Blob([progressJson ?? JSON.stringify(item)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = item.id + '-v' + item.revision + (progressJson ? '-' + progressLabel(item) + '.progress.json' : '.json');
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  exportPress = event.detail ? { x: event.clientX, y: event.clientY, at: performance.now() } : null;
  fileState.set(item, 'requested');
  status();
}

function fieldErrors(report) {
  return report.errors.flatMap(error => {
    const { path, message, invalidKeys } = error;
    if (!invalidKeys) return [error];
    const [, question, , option] = path.split('.');
    return invalidKeys.map(key => ({
      path: path + '.' + key,
      label: '第 ' + (Number(question) + 1) + ' 题 · 选项 ' + (Number(option) + 1) +
        ' · ' + (draft.results[key]?.name || key),
      message,
    }));
  });
}

function indicate() {
  for (const field of $('fields').querySelectorAll('[data-path]')) {
    const error = errors.find(({ path }) => field.dataset.path === path ||
      (path.endsWith('.scores') && field.dataset.path.startsWith(path + '.')));
    field.setAttribute('aria-invalid', String(Boolean(error)));
    field.nextElementSibling.textContent = error?.message ?? '';
  }
}
function field(path, label, type = 'textarea', choices) {
  const target = text('label', label);
  const input = document.createElement(choices ? 'select' : type === 'textarea' ? 'textarea' : 'input');
  if (choices) input.replaceChildren(...choices.map(([value, caption]) => new Option(caption, value)));
  else if (type === 'number') {
    input.type = 'number';
    input.min = 1;
    input.max = path === 'duration' ? 60 : LIMITS.weight;
    input.placeholder = '—';
  } else input.maxLength = path.endsWith('name') ? LIMITS.name : LIMITS.text;
  const parts = path.split('.');
  const key = parts.pop();
  const parent = parts.reduce((obj, part) => obj[part], draft);
  input.value = Number.isNaN(parent[key]) ? '' : parent[key] ?? '';
  input.dataset.path = path;
  input.oninput = () => {
    const clearingErrors = $('feedback').classList.contains('error') && input === document.activeElement;
    if (type === 'number' && input.validity.badInput) parent[key] = NaN;
    else if (type === 'number' && !input.value && path !== 'duration') delete parent[key];
    else parent[key] = type === 'number' || path === 'nearScoreGap' ? Number(input.value) : input.value;
    setDirty();
    indicate();
    // WebKit can scroll again for the caret after the input event.
    // Only reveal the correction if the author is still editing here.
    if (clearingErrors) requestAnimationFrame(() => {
      if (input !== document.activeElement) return;
      const target = input.closest('.progress-correction') ?? input;
      const rect = target.getBoundingClientRect();
      if (rect.top < 0 || rect.bottom > innerHeight) {
        (rect.height <= innerHeight ? target : input).scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    });
    if (path === 'theme' || path === 'results.' + result + '.asset') $('illustration').src = candidateTopic(input.value).cover;
    if (path === 'results.' + result + '.name') {
      $('fields').querySelector('[aria-pressed=true]').textContent = input.value || result;
    }
    if (!$('difference').parentElement.open) return;
    describeVersion();
  };
  const error = text('span', '', 'field-error');
  error.id = 'error-' + path;
  input.setAttribute('aria-describedby', error.id);
  target.append(input, error);
  return target;
}

function artwork(path, id) {
  const group = text('div', '', 'art');
  const image = document.createElement('img');
  image.id = 'illustration';
  image.src = candidateTopic(id).cover;
  image.alt = '所选本地插画';
  group.append(image, field(path, '主题插画', null, themes));
  return group;
}
function basics(area) {
  const grid = text('div', '', 'intro');
  const copy = text('div', '');
  copy.append(field('name', '测试名称', 'text'), field('summary', '简介'));
  grid.append(copy, artwork('theme', draft.theme));
  const pair = text('div', '', 'pair');
  pair.append(field('duration', '预计用时（分钟）', 'number'), field('nearScoreGap', '并列全部展示，近分提示', null,
    [[0, '关闭'], [1, '唯一最高时，展示相差 1 分的正分结果']]));
  area.append(grid, pair, field('purpose', '测试用途'), field('audience', '适合谁'),
    field('limitations', '使用限制'), field('authorNote', '内容来源与修订说明'));
}
function selection(entries, active, data, choose) {
  const list = text('div', '', 'picker');
  for (const [key, label] of entries) {
    const pick = button(label, () => { choose(key); draw(); });
    pick.dataset[data] = key;
    pick.setAttribute('aria-pressed', String(key === active));
    list.append(pick);
  }
  return list;
}
// Redraws and leaving the preview can move focus under a held Enter.
// The preview and editor are siblings. Track the initial button in either.
// Leave Enter (including repeat) alone when the press began in a text field.
let buttonEnter = false;
document.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.isComposing) return;
  if (!event.repeat) buttonEnter = event.target.matches('button');
  else if (buttonEnter) event.preventDefault();
});
function reveal(target) {
  target.focus({ preventScroll: true });
  const group = target.closest('.progress-correction');
  const area = group && group.offsetHeight <= innerHeight ? group : target;
  area.scrollIntoView({ block: 'center', inline: 'nearest' });
}
function mutate(change, focus, move) {
  change();
  setDirty();
  draw();
  const fields = $('fields');
  // Keep the same move available after rebuilding the form. At an end or after
  // deletion, focus the surviving text rather than another destructive action.
  const repeat = move && fields.querySelector(move + ':enabled');
  const field = focus && Array.from(fields.querySelectorAll('[data-path]')).find(node => node.dataset.path === focus);
  reveal(repeat ?? field ?? fields.querySelector('[aria-pressed=true]') ?? $('add-question'));
}
function results(area) {
  const list = selection(keys().map(key => [key, draft.results[key].name || key]), result, 'r', key => result = key);
  const add = button('＋ 新增结果', () => {
    const id = allocate('r');
    mutate(() => {
      draft.results[id] = { ...blankDraft(draft.id).results.r1, asset: draft.theme };
      result = id;
    }, 'results.' + id + '.name');
  }, 'add-result');
  add.disabled = keys().length >= LIMITS.results;
  list.append(add);
  const prefix = 'results.' + result + '.';
  const grid = text('div', '', 'intro');
  const copy = text('div', '');
  copy.append(field(prefix + 'name', '结果名称 · ' + result, 'text'), field(prefix + 'headline', '一句话提示'));
  grid.append(copy, artwork(prefix + 'asset', draft.results[result].asset));
  const remove = button('删除此结果', () => {
    if (!confirm('删除该结果及所有选项对它的加分？删除后请重新校验。')) return;
    mutate(() => {
      for (const q of draft.questions) for (const opt of q.options) delete opt.scores[result];
      const index = keys().indexOf(result);
      delete draft.results[result];
      result = keys()[index] ?? keys().at(-1);
    });
  }, 'delete-result');
  remove.disabled = keys().length <= 2;
  area.append(list, grid, field(prefix + 'rationale', '核心解释'), field(prefix + 'example', '典型情境'),
    field(prefix + 'action', '行动建议'), field(prefix + 'strength', '可能的帮助'), field(prefix + 'limitation', '使用限制'), remove);
}

function orderControls(rows, index, isQuestion) {
  const bar = text('div', '', 'row');
  const noun = isQuestion ? '题目' : '选项';
  for (const [key, label, step] of [['up', '上移', -1], ['down', '下移', 1], ['delete', '删除', 0]]) {
    const action = button(label, () => {
      if (!step && !confirm('确定删除' + noun + ' ' + rows[index].id + ' 吗？')) return;
      const next = step ? index + step : Math.max(0, Math.min(index, rows.length - 2));
      const path = isQuestion ? `questions.${next}.question` : `questions.${qi}.options.${next}.text`;
      const move = isQuestion ? '#question-' + key : `[data-option-${key}="${next}"]`;
      mutate(() => {
        const [item] = rows.splice(index, 1);
        if (step) rows.splice(next, 0, item);
        if (isQuestion) qi = next;
      }, path, step ? move : undefined);
    });
    if (isQuestion) action.id = key === 'delete' ? 'delete-question' : 'question-' + key;
    else action.dataset['option' + key[0].toUpperCase() + key.slice(1)] = index;
    action.setAttribute('aria-label', label + noun + (index + 1));
    action.disabled = step ? !rows[index + step] : !isQuestion && rows.length <= 2;
    bar.append(action);
  }
  return bar;
}
function questions(area) {
  const rows = draft.questions;
  const list = selection(rows.map((q, i) => [i, String(i + 1)]), qi, 'q', i => qi = i);
  const option = id => ({ id: allocate(id.length < 56 ? id + '-o' : 'o'), text: '', scores: {} });
  const add = button('＋ 新增题目', () => {
    const id = allocate('q');
    mutate(() => {
      qi = rows.length;
      rows.push({ id, question: '', options: [option(id), option(id)] });
    }, 'questions.' + rows.length + '.question');
  }, 'add-question');
  add.disabled = rows.length >= LIMITS.questions;
  list.append(add);
  area.append(list);
  const q = rows[qi];
  if (!q) return area.append(text('p', '新增第一道题，再分别给选项填写分数。'));
  const base = 'questions.' + qi;
  const bar = orderControls(rows, qi, true);
  bar.prepend(text('strong', '第 ' + (qi + 1) + ' 题 · ' + q.id));
  area.append(bar, field(base + '.question', '题目正文'),
    text('p', '权重填 1 至 9 的整数，留空表示不计分。多个方向中，辅分应低于主分。'));
  q.options.forEach((opt, i) => {
    const box = text('section', '', 'option');
    const bar = orderControls(q.options, i, false);
    bar.prepend(text('strong', '选项 ' + (i + 1) + ' · ' + opt.id));
    const grid = text('div', '', 'scores');
    const path = base + '.options.' + i;
    for (const key of keys()) grid.append(field(path + '.scores.' + key, draft.results[key].name || key, 'number'));
    box.append(bar, field(path + '.text', '选项文字'), grid);
    area.append(box);
  });
  const more = button('＋ 新增选项', () => mutate(() => q.options.push(option(q.id)),
    base + '.options.' + q.options.length + '.text'), 'add-option');
  more.disabled = q.options.length >= LIMITS.options;
  area.append(more);
}
const panels = { basics, questions, results };
function draw() {
  status();
  const focus = document.activeElement?.dataset;
  $('fields').replaceChildren();
  for (const key of Object.keys(panels)) $(key).setAttribute('aria-pressed', String(tab === key));
  $('questions').textContent = '题目与权重 (' + draft.questions.length + ')';
  $('results').textContent = '结果报告 (' + keys().length + ')';
  panels[tab]($('fields'));
  indicate();
  if (focus?.q || focus?.r) $('fields').querySelector('[aria-pressed=true]')?.focus();
}
for (const key of Object.keys(panels)) $(key).onclick = () => { tab = key; draw(); };

function locate(path, progress) {
  const [group, id] = path.split('.');
  tab = group === 'questions' || group === 'results' ? group : 'basics';
  if (tab === 'questions' && draft.questions[id]) qi = Number(id);
  if (tab === 'results' && keys().includes(id)) result = id;
  draw();
  const field = Array.from($('fields').querySelectorAll('[data-path]')).find(node =>
    node.dataset.path === path || node.dataset.path.startsWith(path + '.'));
  if (progress && field) {
    // Keep the return action in this grid cell, outside the input's label.
    const label = field.closest('label');
    const group = text('div', '', 'progress-correction');
    const back = button('返回「另存未完成稿」', () => {
      back.remove();
      reveal($('save-progress'));
    }, 'return-progress');
    label.replaceWith(group);
    group.append(label, back);
  }
  reveal(field ?? $('fields').querySelector('button') ?? $(tab));
}
function showChecks({ risks, warnings }, progress = false) {
  const area = $('checks');
  area.replaceChildren();
  if (errors.length) {
    feedback(progress
      ? '有 ' + errors.length + ' 处填写错误，未能另存进度。点下方问题去修改，空白项可以稍后再填。'
      : '还有 ' + errors.length + ' 处结构错误。选择下方问题定位字段。', true);
    for (const { path, label, message } of errors) {
      $('feedback').append(button((label || path || '草稿') + ' · ' + message, () => locate(path, progress)));
    }
    indicate();
    return;
  }
  const heading = text('h3', '最高分可达性（含并列）');
  heading.tabIndex = -1;
  heading.id = 'checks-title';
  area.append(heading);
  const proof = reachability(draft);
  for (const [id, { status, witness, sole }] of Object.entries(proof)) {
    const note = { reachable: '已证明可达', unreachable: '已证明不可达', unknown: '尚未充分验证' }[status];
    const vector = witness ? (sole ? ' · 独占最高，选项序号 ' : ' · 并列最高，选项序号 ') + witness.map(n => n + 1).join(' / ') : '';
    area.append(text('p', draft.results[id].name + ' · ' + note + vector));
  }
  for (const risk of risks) area.append(text('p', '内容复核 · ' + risk, 'risk'));
  for (const warning of warnings) area.append(text('p', '设计提示 · ' + warning));
  area.append(text('p', '结构通过仅允许预览与导出。内容、素材和使用范围须另行复核。'),
    button('返回校验与存版', () => $('validate').focus(), 'return-validation'));
}
function showSession(visible) {
  $('editor').hidden = visible;
  $('session').hidden = !visible;
  if (visible) $('player').querySelector('[data-quiz-heading]')?.focus();
  else {
    status();
    (frozen ? $('resume-preview') : $('preview')).focus();
  }
}
$('pause-preview').onclick = () => showSession(false);
$('resume-preview').onclick = () => showSession(true);
async function check(kind, event) {
  $('return-progress')?.remove();
  validateFields = validateDraft;
  const report = validateFields(draft);
  errors = fieldErrors(report);
  showChecks(report);
  if (errors.length) return;
  inspectSource(draft);
  if (dirty || partial || !snapshots.length) {
    const snapshot = await versionDraft({ ...draft, revision: nextRevision() });
    snapshots.push(snapshot);
    partial = null;
    draft.versions = { ...snapshot.versions };
    draft.revision = snapshot.revision;
    dirty = false;
    drawHistory();
  }
  feedback('结构校验通过 · 草稿 v' + draft.revision + '。');
  $('feedback').append(button('查看可达性与复核提示', () => {
    $('checks-title').focus({ preventScroll: true });
    $('checks-title').scrollIntoView({ block: 'start', behavior: 'instant' });
  }, 'jump-checks'));
  indicate();
  status();
  if (kind === 'export') return download(event, last());
  if (kind !== 'preview') return;
  if (frozen && !confirm('开始新预览将清除暂存的旧答卷。继续吗？')) return;
  frozen?.dispose();
  const item = last();
  showSession(true);
  const dispose = mountPreview($('player'), item, () => {
    frozen = null;
    showSession(false);
  });
  frozen = { name: item.name, revision: item.revision, dispose };
}

// Serialize file reads and hashing with editing. A late callback must never
// replace newer keystrokes, or export text under a stale version digest.
let focusAfter;
function bind(id, run, event = 'onclick') {
  $(id)[event] = async input => {
    if ($('editor').inert) return;
    focusAfter = id;
    $('editor').inert = true;
    try { await run(input); }
    catch (error) { feedback(error.message, true); }
    finally {
      $('editor').inert = false;
      if ($('feedback').classList.contains('error')) $('feedback').focus();
      else if (!$('editor').hidden) $(focusAfter).focus();
    }
  };
}
for (const action of ['blank', 'copy', 'revise']) bind(action, () => create(action));
for (const action of ['validate', 'export', 'preview']) bind(action, event => check(action, event));
bind('save-progress', saveProgress);
bind('export-snapshot', event => {
  const item = selected();
  if (!item) return;
  download(event, item);
  focusAfter = confirmSnapshot.hidden ? 'confirm-download' : 'confirm-snapshot';
});
bind('restore', restore);
bind('discard', () => {
  if (confirm('撤销未保存的修改，恢复到最近的进度或快照？')) {
    openDraft(partial ?? last(), false, true);
    feedback('已撤销未保存的修改。');
  }
});
bind('import-file', async () => {
  const files = [...$('import-file').files];
  $('import-file').value = '';
  if (files.length) await importDrafts(files);
}, 'onchange');
bind('upgrade-file', async () => {
  const [file] = $('upgrade-file').files;
  $('upgrade-file').value = '';
  if (file) await upgradeReport(file);
}, 'onchange');

// A file chosen before the change handlers exist would be silently ignored.
$('loading').hidden = true;
document.querySelector('main.desk').hidden = false;
