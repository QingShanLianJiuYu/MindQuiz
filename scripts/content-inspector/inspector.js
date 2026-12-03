import { snapshot } from './snapshot.js';

const profileNames = { v3: 'V3', v31: 'V3.1', v32: 'V3.2' };
const modeNames = {
  weighted: '加权探索', correctness: '逻辑题', memory: '顺序记忆', observation: '印样观察',
  recall: '学习回顾', branching: '分支故事', unscored: '无分数练习',
};
const scoringNames = {
  weighted: '按选项权重汇总', correctness: '按各题正确项核对', memory: '逐位核对',
  recall: '按学习回顾题得分', 'branch-routing': '选择决定后续场景和结局', unscored: '无分数',
};
const unitNames = { questions: '道题', rounds: '轮', scenes: '个场景', choices: '个选项' };
const versionNames = { content: '内容', scoring: '计分', report: '报告', routing: '路由', ending: '结局', interaction: '交互', presentation: '呈现' };
const statusNames = {
  pending: '待确认', implemented: '已实现', recorded: '已记录',
  'candidate-reviewed': '已完成内部候选评审',
  'internal-review-recorded': '已记录内部来源审核',
  'artifact-integrity-verified': '制品完整性已验证',
  'exact-suite-verified': '精确制品回归已验证',
  'exact-internal-flow-observed': '精确制品内部流程已有记录',
  'no-exact-flow-receipt': '暂无当前制品的内部流程记录',
};
const readinessNames = {
  implementation: '内容实现', engineering: '工程验证', experience: '内部体验', source: '来源记录',
  rights: '正式发行权', professional: '专业适用性', privacy: '隐私政策', release: '正式发行范围',
};
const node = id => document.getElementById(id);
const query = node('query');
const mode = node('mode');
const placement = node('placement');
const change = node('change');
const filters = [query, mode, placement, change];
const directory = node('entries');
const detail = node('detail');
const entries = snapshot.entries;
const byId = new Map(entries.map(entry => [entry.id, entry]));
let selected = entries[0];

function element(name, label, className) {
  const item = document.createElement(name);
  if (label !== undefined) item.textContent = label;
  if (className) item.className = className;
  return item;
}

function code(value) {
  return element('code', value);
}

function definition(pairs, className = 'facts') {
  const list = element('dl', undefined, className);
  for (const [term, value] of pairs) {
    const field = element('div');
    const description = element('dd');
    description.append(value);
    field.append(element('dt', term), description);
    list.append(field);
  }
  return list;
}

function bullet(items, short = false) {
  const list = element('ul', undefined, short ? 'inline-list' : 'plain-list');
  for (const value of items) {
    const row = element('li');
    row.append(value);
    list.append(row);
  }
  return list;
}

function block(title) {
  const panel = element('section', undefined, 'detail-block');
  panel.append(element('h3', title));
  return panel;
}

function disclosure(title, ...body) {
  const expander = element('details');
  expander.append(element('summary', title), ...body);
  return expander;
}

function listItemCount(items) {
  return `${items.count} ${unitNames[items.unit] ?? '项'}${items.endings ? `，${items.endings.length} 个结局` : ''}`;
}

function versionTable(versions) {
  return definition(Object.entries(versions).map(([axis, value]) => [versionNames[axis] ?? axis, code(value)]), 'version-list');
}

function detailHeader(entry) {
  const top = element('div', undefined, 'detail-top');
  const head = element('header', undefined, 'detail-title');
  const label = element('p', `${modeNames[entry.mode]} · ${entry.topic ?? '仅关联入口'}`, 'detail-category');
  const heading = element('h2', entry.name);
  heading.id = 'detail-title';
  heading.tabIndex = -1;
  head.append(label, heading, code(entry.id), element('p', entry.summary, 'entry-intro'));
  top.append(head);
  if (entry.cover) {
    const picture = element('img', undefined, 'cover');
    picture.src = entry.cover;
    picture.alt = `${entry.name}封面`;
    picture.addEventListener('error', () => picture.replaceWith(element('p', '封面加载失败', 'cover-missing')), { once: true });
    top.append(picture);
  }
  return top;
}

function renderGovernance(entry) {
  const panel = block('审核与发行状态');
  const flags = entry.readiness
    ? Object.entries(entry.readiness).filter(([, value]) => value.status)
      .map(([key, value]) => [readinessNames[key], statusNames[value.status] ?? value.status])
    : [['候选评审', statusNames[entry.admission] ?? entry.admission], ['正式发行范围', statusNames[entry.publication] ?? entry.publication]];
  panel.append(definition(flags, 'facts governance'));
  if (entry.readiness?.privacy.behavior === 'exact-session-only-observed') {
    panel.append(element('p', '当前制品的会话清除已有实际流程记录。', 'verified-note'));
  }
  return panel;
}

function renderMaterials(entry) {
  const panel = block('内容与版本');
  const material = bullet(entry.items.ids.map(code), true);
  const endingIds = entry.items.endings?.map(code) ?? [];
  const ids = endingIds.length ? [material, element('p', '结局 ID'), bullet(endingIds, true)] : [material];
  panel.append(versionTable(entry.versions), disclosure(`查看材料 ID（${listItemCount(entry.items)}）`, ...ids));
  for (const variant of entry.variants ?? []) {
    panel.append(disclosure(`${variant.id} · ${listItemCount(variant.items)}`, versionTable(variant.versions)));
  }
  if (entry.generation) {
    const generation = entry.generation;
    panel.append(disclosure('当前会话的续练策略', versionTable(generation.versions),
      element('p', `最多 ${generation.groupLimit} 组。每组各轮位数 ${generation.roundLengths.join('、')}。`)));
  }
  return panel;
}

function readinessEvidence(readiness) {
  const knownSections = ['implementation', 'engineering', 'experience', 'source'];
  const seen = new Map();
  for (const section of knownSections) {
    const ready = readiness?.[section] ?? {};
    for (const file of [ready.files, ready.evidence, ready.contentEvidence, ready.assetEvidence, ready.emittedAssets].flat().filter(Boolean)) {
      seen.set(file.path, file);
    }
  }
  return [...seen.values()].map(({ path, bytes, sha256 }) => {
    const row = element('span', undefined, 'evidence-file');
    row.append(code(path));
    if (sha256) row.append(element('small', `${bytes} 字节 · SHA-256`), code(sha256));
    return row;
  });
}

function renderEvidence(entry) {
  const panel = block('来源与素材');
  const proofs = Object.entries(entry.rights).map(([kind, proof]) => {
    const path = Array.isArray(proof.evidence) ? proof.evidence : [proof.evidence];
    return [kind === 'content' ? '内容来源' : '视觉来源', bullet(path.map(code))];
  });
  if (entry.assets.length) proofs.push(['制品内素材', disclosure(`查看 ${entry.assets.length} 项素材`, bullet(entry.assets.map(code)))]);
  const verified = readinessEvidence(entry.readiness);
  if (verified.length) proofs.push(['校验记录', disclosure(`查看 ${verified.length} 项文件摘要`, bullet(verified))]);
  panel.append(definition(proofs, 'version-list'));
  return panel;
}

function fieldNote(entry) {
  const storage = entry.storage === 'session-only' ? '仅当前页面会话'
    : entry.storage === 'opt-in-draft-and-summary' ? '主动选择后可在本机保存草稿及报告摘要' : entry.storage;
  return definition([
    ['所在范围', entry.placement === 'catalog' ? '候选目录' : '仅关联入口'],
    ['处理方式', scoringNames[entry.scoring] ?? entry.scoring],
    ['数据保存', storage],
    ['内容数量', listItemCount(entry.items)],
  ]);
}

function renderRelated(entry) {
  if (!entry.recommendations.length) return null;
  const panel = block('关联内容');
  panel.append(bullet(entry.recommendations.map(id => {
    const button = element('button', byId.get(id)?.name ?? id, 'text-button');
    button.type = 'button';
    button.addEventListener('click', () => revealById(id));
    return button;
  }), true));
  return panel;
}

function selectEntry(entry, focus = false) {
  selected = entry;
  for (const control of directory.querySelectorAll('button')) {
    control.setAttribute('aria-pressed', String(entry?.id === control.dataset.id));
  }
  if (!entry) {
    const heading = element('h2', '条目详情');
    heading.id = 'detail-title';
    detail.replaceChildren(heading, element('p', '选择条目后可查看材料、版本和来源。'));
    return;
  }
  detail.replaceChildren(detailHeader(entry), fieldNote(entry), renderGovernance(entry), renderMaterials(entry), renderEvidence(entry));
  const related = renderRelated(entry);
  if (related) detail.append(related);
  if (focus) node('detail-title').focus();
}

function matching() {
  const word = query.value.trim().toLowerCase();
  return entries.filter(entry =>
    (!word || `${entry.name} ${entry.id}`.toLowerCase().includes(word)) &&
    (!mode.value || mode.value === entry.mode) && (!placement.value || placement.value === entry.placement) &&
    (!change.value || (change.value === 'new' ? snapshot.comparison.added.includes(entry.id)
      : snapshot.comparison.changed.some(row => row.id === entry.id))));
}

function renderList() {
  const matches = matching();
  node('matches').textContent = `${matches.length} / ${entries.length} 个条目`;
  node('empty').hidden = matches.length > 0;
  directory.replaceChildren(...matches.map(entry => {
    const row = element('li');
    const button = element('button');
    button.type = 'button';
    button.dataset.id = entry.id;
    button.append(element('strong', entry.name),
      element('small', `${modeNames[entry.mode]} · ${listItemCount(entry.items)}`));
    button.addEventListener('click', () => selectEntry(entry, true));
    row.append(button);
    return row;
  }));
  selectEntry(matches.includes(selected) ? selected : matches[0]);
}

function clearFilters() {
  for (const input of filters) input.value = '';
  renderList();
}

function revealById(id) {
  const entry = byId.get(id);
  if (!entry) return;
  if (!matching().includes(entry)) clearFilters();
  selectEntry(entry, true);
}

function buildDiff(comparison) {
  const body = node('comparison-body');
  const counts = `新增 ${comparison.added.length} 项，变更 ${comparison.changed.length} 项，移除 ${comparison.removed.length} 项`;
  node('comparison-title').textContent = `版本对照 ${profileNames[comparison.from]} → ${profileNames[snapshot.profile]}`;
  body.append(element('p', counts, 'diff-totals'), element('p', '对照包括登记版本、练习材料及相关内容。'));
  for (const [label, rows] of [['新增', comparison.added], ['移除', comparison.removed]]) {
    if (rows.length) body.append(element('h3', label), bullet(rows.map(id => document.createTextNode(byId.get(id)?.name ?? id)), true));
  }
  if (comparison.changed.length) body.append(element('h3', '变更明细'));
  for (const { id, before, after } of comparison.changed) {
    const axes = new Set([...Object.keys(before.versions), ...Object.keys(after.versions)]);
    const delta = [...axes]
      .filter(key => before.versions[key] !== after.versions[key])
      .map(key => [versionNames[key] ?? key, `${before.versions[key] ?? '无'} → ${after.versions[key] ?? '无'}`]);
    if (JSON.stringify(before.variants) !== JSON.stringify(after.variants)) {
      const describe = value => value?.map(row => `${row.id}（${row.versions.content}）`).join('、') || '无';
      delta.push(['固定材料', `${describe(before.variants)} → ${describe(after.variants)}`]);
    }
    if (JSON.stringify(before.generation) !== JSON.stringify(after.generation)) {
      const describe = value => value ? `${value.versions.content}，上限 ${value.groupLimit} 组` : '无';
      delta.push(['续练策略', `${describe(before.generation)} → ${describe(after.generation)}`]);
    }
    if (JSON.stringify(before.recommendations) !== JSON.stringify(after.recommendations)) {
      const describe = value => value.map(id => byId.get(id)?.name ?? id).join('、') || '无';
      delta.push(['相关内容', `${describe(before.recommendations)} → ${describe(after.recommendations)}`]);
    }
    const row = element('section', undefined, 'diff-row');
    row.append(element('h4', byId.get(id)?.name ?? id), definition(delta, 'version-list'));
    body.append(row);
  }
  node('comparison').hidden = false;
  node('change-filter').hidden = false;
}

for (const [value, label] of Object.entries(modeNames)) {
  if (entries.some(entry => entry.mode === value)) mode.append(new Option(label, value));
}
for (const filter of filters) filter.addEventListener(filter === query ? 'input' : 'change', renderList);
node('reset').addEventListener('click', () => { clearFilters(); query.focus(); });
if (snapshot.comparison) buildDiff(snapshot.comparison);
const catalogCount = entries.filter(entry => entry.placement === 'catalog').length;
node('scope').textContent = `${profileNames[snapshot.profile]} · ${catalogCount} 个候选目录条目，${entries.length - catalogCount} 项关联练习`;
if (snapshot.manifestSha256) {
  node('artifact-label').replaceChildren(disclosure('制品清单摘要', code(snapshot.manifestSha256)));
}
node('verification').hidden = false;
node('workspace').hidden = false;
renderList();
