// Shared by the local editor, its product preview, and the isolated build.
// Inputs are data only. A draft carries neither permissions nor executable URLs.
export const MAX_BYTES = 256 * 1024;
export const LIMITS = Object.freeze({ questions: 32, options: 8, results: 12, weight: 9, text: 600, name: 80 });
const labels = {
  'spirit-animal': '趣味故事', 'communication-style': '沟通反思', 'happiness-source': '生活反思',
  'ei-person': '社交恢复', 'meeting-role': '团队协作',
};
export const THEMES = Object.freeze(Object.keys(labels));
const fixed = {
  format: 1, mode: 'weighted', ties: 'all-highest', storage: 'session-only',
  scope: 'draft-only', rights: 'pending', publication: 'pending', assetSource: 'mindquiz-local',
};
const axes = ['content', 'scoring', 'report'];
const intro = ['name', 'summary', 'purpose', 'audience', 'limitations', 'authorNote'];
const report = ['name', 'headline', 'rationale', 'example', 'strength', 'limitation', 'action'];
const forbidden = key => key === 'prototype' || Object.hasOwn(Object.prototype, key);
const plain = value => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const encode = text => new TextEncoder().encode(text);

export function blankDraft(id) {
  const theme = 'happiness-source';
  const empty = () => ({ ...Object.fromEntries(report.map(key => [key, ''])), asset: theme });
  return {
    ...fixed, id, name: '', summary: '', purpose: '', audience: '', limitations: '', duration: 2, theme,
    source: null, authorNote: '', revision: 1,
    versions: Object.fromEntries(axes.map(axis => [axis, `${id}-workbench-${axis}-v1`])),
    nearScoreGap: 0, questions: [], results: { r1: empty(), r2: empty() },
  };
}

export function fromTest(test, id = test.id) {
  if (!THEMES.includes(test.id)) throw new Error('只能从五项加权候选建立草稿。');
  const { name, summary, purpose, audience, limitations, duration, nearScoreGap = 0 } = test;
  return {
    ...blankDraft(id), name, summary, purpose, audience, limitations, duration, nearScoreGap,
    theme: test.id, source: { id: test.id, versions: { ...test.versions } },
    authorNote: `基于 MindQuiz「${name}」内部候选，来源与素材记录见项目内容台账。`,
    questions: test.questions.map(({ id, question, options }) => ({
      id, question, options: options.map(({ id, text, scores }) => ({ id, text, scores: { ...scores } })),
    })),
    results: Object.fromEntries(Object.entries(test.results).map(([key, result]) => [key, { ...result, asset: test.id }])),
  };
}

// Compare against the trusted local catalog, never a source list supplied in JSON.
export function validateSource({ id, source }, tests) {
  if (tests.some(test => test.id === id) && source?.id !== id) throw new Error('此 ID 已由候选使用，请从原测试修订。');
  if (source) {
    const original = tests.find(test => test.id === source.id);
    if (!original || !THEMES.includes(source.id) || axes.some(axis => source.versions?.[axis] !== original.versions[axis])) {
      throw new Error('来源版本与本机题库不一致，请检查原测试。');
    }
  }
  return true;
}

function checkBounds(value) {
  let fields = 0;
  function visit(item, depth) {
    if (depth > 6 || ++fields > 6000) throw new Error('草稿的层级或字段数量超过限制。');
    if (item === null || typeof item !== 'object') return;
    if (!Array.isArray(item) && !plain(item)) throw new Error('只能使用普通 JSON 对象。');
    for (const key of Object.keys(item)) {
      if (key.length > 64 || forbidden(key)) throw new Error('草稿含非法字段名。');
      visit(item[key], depth + 1);
    }
  }
  visit(value, 0);
  if (encode(JSON.stringify(value)).length > MAX_BYTES) throw new Error('草稿超过 256 KiB。');
}

// JSON.parse accepts duplicate keys with last-write-wins semantics. Refuse
// ambiguous identities, including different escape spellings of the same key.
// Run only after JSON.parse has established valid JSON syntax.
function checkUniqueKeys(json) {
  const stack = [];
  for (const [token, colon] of json.matchAll(/"(?:\\[\s\S]|[^"\\])*"(\s*:)?|[{}]/gu)) {
    if (token === '{') stack.push(new Set());
    else if (token === '}') stack.pop();
    else if (colon) {
      const key = JSON.parse(token.slice(0, -colon.length));
      const keys = stack.at(-1);
      if (keys.has(key)) throw new Error('JSON 含重复字段。');
      keys.add(key);
    }
  }
}

function readJson(json) {
  if (typeof json !== 'string' || json.length > MAX_BYTES || encode(json).length > MAX_BYTES) {
    throw new Error('请使用不超过 256 KiB 的 JSON 草稿。');
  }
  let value;
  try { value = JSON.parse(json); } catch { throw new Error('草稿不是有效的 JSON 文件。'); }
  checkUniqueKeys(json);
  return value;
}

export function parseDraft(json) {
  const value = readJson(json);
  if (plain(value) && value.progress === 1 && Object.hasOwn(value, 'draft') && Object.hasOwn(value, 'sha256')) {
    throw new Error('这是未完成稿。请将文件名末尾改回 .progress.json，再单独导入。');
  }
  requireValid(value);
  return value;
}

export function validateDraft(draft) {
  return inspectDraft(draft, false);
}

export function validateProgressDraft(draft) {
  return inspectDraft(draft, true);
}

// Progress files can omit work still to be authored, never a required key,
// identity, policy, or constraint on a value that has already been supplied.
function inspectDraft(draft, progress) {
  const errors = [], risks = [], warnings = [];
  const output = { errors, risks, warnings };
  const fail = (path, message) => errors.push({ path, message });
  try { checkBounds(draft); } catch (error) {
    fail('', error.message);
    return output;
  }

  function record(value, path, allowed) {
    if (!plain(value)) {
      fail(path, '应为一个 JSON 对象。');
      return false;
    }
    if (allowed && Object.keys(value).some(key => !allowed.includes(key))) fail(path, '含不支持的字段。');
    return true;
  }
  function copy(value, path, max = LIMITS.text) {
    if (progress && value === '') return;
    if (typeof value !== 'string' || !value.trim() || value.length > max || /[\x00-\x08\x0B\x0C\x0E-\x1F\u202A-\u202E\u2066-\u2069]/u.test(value)) {
      fail(path, `请填写 1 至 ${max} 个有效字符。`);
    } else if (/(?:确诊|治愈率|百分百|天生就是|权威认证|智商排名)/u.test(value)) {
      risks.push(`${path} 可能包含未经核实的专业或绝对化表述，请复核。`);
    }
  }
  function validId(id, path, seen) {
    if (typeof id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9-]{0,63}$/u.test(id) || forbidden(id)) fail(path, '标识仅限字母、数字和短横线。');
    else if (seen.has(id)) fail(path, '标识重复。');
    else seen.add(id);
  }
  function validVersions(versions, path) {
    if (!record(versions, path, axes)) return;
    for (const axis of axes) {
      const value = versions[axis];
      const prefix = `${draft.id}-workbench-${axis}-`;
      if (typeof value !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9-]{0,143}$/u.test(value) ||
          (path === 'versions' && (!value.startsWith(prefix) || !/^(?:v1|[a-f0-9]{64})$/u.test(value.slice(prefix.length))))) {
        fail(`${path}.${axis}`, '内容、计分和报告须有各自的版本标识。');
      }
    }
    if (new Set(Object.values(versions)).size !== axes.length) fail(path, '版本标识不可重复。');
  }
  if (!record(draft, '', [...Object.keys(fixed), ...intro, 'id', 'duration', 'theme', 'source',
    'revision', 'versions', 'nearScoreGap', 'questions', 'results'])) return output;
  for (const [key, expected] of Object.entries(fixed)) {
    if (draft[key] !== expected) fail(key, '不支持此格式、计分、素材来源、保存或发行策略。');
  }
  if (typeof draft.id !== 'string' || !/^[a-z][a-z0-9-]{0,47}$/u.test(draft.id) || forbidden(draft.id)) {
    fail('id', '测试 ID 须以小写字母开头，限 48 个小写字母、数字或短横线。');
  }
  if (!Number.isSafeInteger(draft.revision) || draft.revision < 1) fail('revision', '草稿版本应为正整数。');
  validVersions(draft.versions, 'versions');
  if (draft.source !== null && record(draft.source, 'source', ['id', 'versions'])) {
    if (!THEMES.includes(draft.source.id)) fail('source.id', '请选择现有五项加权候选。');
    validVersions(draft.source.versions, 'source.versions');
  }
  if (THEMES.includes(draft.id) && draft.source?.id !== draft.id) fail('id', '修订须保留原测试来源。');
  for (const key of intro) copy(draft[key], key, key === 'name' ? LIMITS.name : LIMITS.text);
  if (!Number.isInteger(draft.duration) || draft.duration < 1 || draft.duration > 60) fail('duration', '时长应为 1 至 60 的整数分钟。');
  if (!THEMES.includes(draft.theme)) fail('theme', '请选择本地主题素材。');
  if (![0, 1].includes(draft.nearScoreGap)) fail('nearScoreGap', '只支持关闭近分或相差 1 分。');

  if (!record(draft.results, 'results')) return output;
  const keys = Object.keys(draft.results);
  if (keys.length < 2 || keys.length > LIMITS.results) {
    fail('results', '请设置 2 至 12 个结果。');
    return output;
  }
  const names = new Set();
  for (const [key, item] of Object.entries(draft.results)) {
    const base = `results.${key}`;
    if (!/^[a-z][a-z0-9-]{0,47}$/u.test(key)) fail(base, '结果标识须以小写字母开头，仅限小写字母、数字和短横线。');
    if (!record(item, base, [...report, 'asset'])) continue;
    for (const field of report) copy(item[field], `${base}.${field}`, field === 'name' ? LIMITS.name : LIMITS.text);
    if (!THEMES.includes(item.asset)) fail(`${base}.asset`, '请选择本地结果素材。');
    if (item.name && names.has(item.name)) risks.push(`${base} 与另一结果同名，请核对区分度。`);
    names.add(item.name);
  }
  if (!Array.isArray(draft.questions) || (!progress && !draft.questions.length) || draft.questions.length > LIMITS.questions) {
    fail('questions', '请设置 1 至 32 道题。');
    return output;
  }
  const questions = new Set(), options = new Set(), used = new Set(), totals = new Set();
  for (const [i, question] of draft.questions.entries()) {
    const path = `questions.${i}`;
    if (!record(question, path, ['id', 'question', 'options'])) continue;
    validId(question.id, `${path}.id`, questions);
    copy(question.question, `${path}.question`);
    if (!Array.isArray(question.options) || question.options.length < 2 || question.options.length > LIMITS.options) {
      fail(`${path}.options`, '请设置 2 至 8 个选项。');
      continue;
    }
    const texts = new Set();
    for (const [j, option] of question.options.entries()) {
      const base = `${path}.options.${j}`;
      if (!record(option, base, ['id', 'text', 'scores'])) continue;
      validId(option.id, `${base}.id`, options);
      copy(option.text, `${base}.text`);
      if (option.text && texts.has(option.text)) risks.push(`第 ${i + 1} 题存在同文选项，请复核。`);
      texts.add(option.text);
      const scores = `${base}.scores`;
      if (!record(option.scores, scores)) continue;
      const weights = Object.values(option.scores);
      if (progress && !weights.length) continue;
      if (!weights.length) {
        fail(scores, '请至少给一个结果加分。');
        continue;
      }
      const invalidKeys = Object.keys(option.scores).filter(key => {
        const weight = option.scores[key];
        return !Number.isInteger(weight) || weight < 1 || weight > LIMITS.weight;
      });
      if (invalidKeys.length) {
        // Preserve the group path for import diagnostics. The editor can focus
        // individual cells without duplicating the validation rules.
        errors.push({ path: scores, invalidKeys, message: '权重须为 1 至 ' + LIMITS.weight + ' 的整数，无分请留空。' });
        continue;
      }
      for (const key of Object.keys(option.scores)) {
        if (!keys.includes(key)) fail(scores, '引用了不存在的结果。');
        else used.add(key);
      }
      // The highest weight is primary. Animal A-10 has three co-primary
      // directions (2 + 2 + 2) and two secondary directions (1 + 1).
      if (weights.length > 1 && new Set(weights).size === 1) fail(scores, '配置多个方向时，请让辅分低于主分。');
      totals.add(weights.reduce((a, b) => a + b, 0));
    }
  }
  for (const key of keys) {
    if (!progress && !used.has(key)) fail(`results.${key}`, '此结果没有任何选项计分。');
  }
  if (totals.size > 1) warnings.push('不同选项的加分总量不同，请确认符合设计意图。');
  if (draft.questions.length < 3) warnings.push('题量较少，个别选择会明显影响结果。');
  return output;
}

function requireValid(draft, progress = false) {
  const [error] = inspectDraft(draft, progress).errors;
  if (error) throw new Error(`${error.path || '草稿'}：${error.message}`);
  if (progress && !validateDraft(draft).errors.length) throw new Error('内容已完整，请导出校验通过的草稿。');
}

// Sort field names, not the rows. The order of questions, options and report
// entries is observable and must survive a save/import round trip.
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!plain(value)) return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
}

async function digest(value) {
  const bytes = await crypto.subtle.digest('SHA-256', encode(JSON.stringify(canonical(value))));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

// An unfinished revision has one file checksum, never an executable version.
// Bind the revision and the ordered result keys as well as all draft fields.
const progressHash = draft => digest({ progress: 1, draft, resultOrder: Object.keys(draft.results) });

export async function serializeProgress(draft) {
  requireValid(draft, true);
  const snapshot = structuredClone(draft);
  const json = JSON.stringify({ progress: 1, draft: snapshot, sha256: await progressHash(snapshot) });
  if (encode(json).length > MAX_BYTES) throw new Error('未完成草稿超过 256 KiB。');
  return json;
}

export async function parseProgress(json) {
  const file = readJson(json);
  if (!plain(file) || Object.keys(file).length !== 3 || file.progress !== 1 ||
      !Object.hasOwn(file, 'draft') || typeof file.sha256 !== 'string' || !/^[a-f0-9]{64}$/u.test(file.sha256)) {
    throw new Error('未完成草稿文件格式不受支持。');
  }
  requireValid(file.draft, true);
  if (file.sha256 !== await progressHash(file.draft)) throw new Error('未完成草稿摘要不一致。');
  return file.draft;
}

export async function versionDraft(draft) {
  requireValid(draft);
  const snapshot = structuredClone(draft);
  const { id, mode, questions, results, ties, nearScoreGap, versions, revision, ...metadata } = snapshot;
  const sections = {
    content: { ...metadata, questions: questions.map(({ id, question, options }) => ({
      id, question, options: options.map(({ id, text }) => ({ id, text })),
    })) },
    scoring: { ties, nearScoreGap, keys: Object.keys(results), questions: questions.map(({ id, options }) => ({
      id, options: options.map(({ id, scores }) => ({ id, scores })),
    })) },
    report: Object.entries(results),
  };
  for (const axis of axes) {
    const hash = await digest({ id, mode, axis, value: sections[axis] });
    versions[axis] = `${id}-workbench-${axis}-${hash}`;
  }
  requireValid(snapshot);
  return snapshot;
}

export async function verifyVersions(draft) {
  if (validateDraft(draft).errors.length) return false;
  const { versions } = await versionDraft(draft);
  return axes.every(axis => versions[axis] === draft.versions[axis]);
}

export function toTest(draft) {
  requireValid(draft);
  const { id, name, summary, purpose, audience, limitations, duration, theme, versions,
    nearScoreGap, questions, results } = structuredClone(draft);
  return {
    id, name, summary, purpose, audience, limitations, duration, theme, versions, nearScoreGap,
    questions, results, questionCount: questions.length, reportKind: 'workbench',
    // Cover art does not establish a topic. Only a same-ID revision inherits it.
    claimStatus: draft.source?.id === id ? labels[id] : '本次测试',
    method: '每题选择一项，按选项权重分别累计各方向的分数。最高分并列时全部展示。' +
      (nearScoreGap ? '只有一个最高分时，也列出相差 1 分且有得分的方向。' : ''),
  };
}

// Independent evidence only. Never used to issue a product result.
// A tie at the maximum counts as reachable because every tied report is shown.
export function reachability(draft) {
  requireValid(draft);
  const keys = Object.keys(draft.results);
  const rows = draft.questions.map(question => question.options.map(option =>
    keys.map(key => option.scores[key] ?? 0)));
  const exhaustive = rows.reduce((n, row) => n * row.length, 1) <= 32768;
  const outcomes = keys.map(() => ({ status: exhaustive ? 'unreachable' : 'unknown' }));
  function inspect(vector) {
    const sums = keys.map(() => 0);
    rows.forEach((row, i) => row[vector[i]].forEach((score, k) => { sums[k] += score; }));
    const max = Math.max(...sums);
    // Keep an earlier tie until a sole winner is actually witnessed. For a
    // bounded search a tie describes this vector only, not all possible runs.
    const sole = sums.indexOf(max) === sums.lastIndexOf(max);
    sums.forEach((sum, k) => {
      if (sum === max && (!outcomes[k].witness || (sole && !outcomes[k].sole))) {
        outcomes[k] = { status: 'reachable', sole, witness: [...vector] };
      }
    });
  }
  if (exhaustive) {
    const vector = [];
    function enumerate(i) {
      if (i === rows.length) return inspect(vector);
      for (let j = 0; j < rows[i].length; j++) {
        vector[i] = j;
        enumerate(i + 1);
      }
    }
    enumerate(0);
  } else {
    for (let k = 0; k < keys.length; k++) {
      if (outcomes[k].sole) continue;
      // If even the sum of the best per-row gaps is negative against one
      // competitor, that competitor wins on every valid answer vector.
      const dominated = keys.some((_, other) => other !== k && rows.reduce((sum, row) =>
        sum + Math.max(...row.map(scores => scores[k] - scores[other])), 0) < 0);
      if (dominated) {
        outcomes[k] = { status: 'unreachable' };
        continue;
      }
      // Target each direction, then try the best margins against each rival.
      // Failure to find a witness by this bounded search is inconclusive.
      for (let rival = -1; rival < keys.length && !outcomes[k].sole; rival++) {
        if (rival === k) continue;
        inspect(rows.map(row => {
          const gaps = row.map(scores => scores[k] - (scores[rival] ?? 0));
          return gaps.indexOf(Math.max(...gaps));
        }));
      }
    }
  }
  return Object.fromEntries(keys.map((key, index) => [key, outcomes[index]]));
}
