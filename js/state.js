// 상태, 저장, 공통 계산
import { AREA_CHIPS, emoGroupOf } from './data.js';

const KEY = 'yeonmal-2026-v1';

export const uid = () => Math.random().toString(36).slice(2, 9);
export const has = (s) => typeof s === 'string' && s.trim().length > 0;
export const t = (s) => (typeof s === 'string' ? s.trim() : '');

const item = () => ({ text: '', reason: '' });

export function blankGoal(areaId) {
  return {
    id: 'g' + uid(), areaId, text: '', type: '', nature: '', criterion: '', dueQ: 0, dueM: 0,
    freq: { kind: '', n: 3, etc: '' }, amount: { num: '', unit: '', custom: '' },
    period: { kind: '', qs: [], from: 1, to: 12 }, reason: '', memo: '', star: false, showMore: false,
  };
}

export function blank() {
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  return {
    v: 1,
    nickname: '',
    started: false,
    orderNo: `${ymd}-${String(Math.floor(Math.random() * 9000) + 1000)}`,
    createdAt: now.toISOString(),
    receiptAt: '',
    doneAt: '',
    step: 'start',
    months: Array.from({ length: 12 }, () => ({ events: [''], emotions: [], moreEmo: false, score: null })),
    quarters: Array.from({ length: 4 }, () => ({ line: '', name: '', change: '' })),
    review: {
      proud: { items: [item()], more: '' },
      charge: { items: [item()], more: '' },
      drain: { items: [item()], more: '' },
      learn: { items: [{ text: '', where: '' }], best: 0, more: '' },
      regret: { items: [{ text: '', feeling: '', next: '' }], more: '' },
      thanks: { items: [{ name: '', reason: '' }], more: '' },
    },
    empty: {
      drop: [{ text: '', reason: '', kind: '' }], dropped: false,
      keep: [{ text: '', reason: '', kind: '' }], kept: false,
    },
    finish: { sentence: '', word: '', note: '' },
    plan: {
      dest: { word: '', reason: '' },
      areas: [], // {id, label, custom, reason}
      pass: [], // {id, label, custom, reason}
      goals: [],
      segments: Array.from({ length: 4 }, () => ({ name: '', want: '' })),
      first: [{ text: '', goalId: '', when: null }],
      blocks: [{ chip: '', custom: '', text: '', then: '' }],
      daily: [{ goalId: '', text: '', when: '', whenCustom: '', after: '' }],
      pack: [{ kind: '', custom: '', text: '', when: '' }],
      post: { picked: [], custom: [''], openDate: '2027-12-31' },
    },
  };
}

export let S = null;
let saveTimer = null;
let saveFailed = false;
export const hooks = { onSaveError: null };

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) S = migrate(JSON.parse(raw));
  } catch (e) { S = null; }
  if (!S) S = blank();
  return S;
}

export function replaceState(data) {
  S = migrate(data);
  saveNow();
  return S;
}

export function reset() {
  S = blank();
  try { localStorage.removeItem(KEY); } catch (e) {}
  return S;
}

function migrate(d) {
  // 빠진 필드를 기본값으로 채움 (백업 파일 호환)
  const b = blank();
  const fill = (target, base) => {
    for (const k of Object.keys(base)) {
      if (target[k] === undefined || target[k] === null && base[k] !== null) target[k] = base[k];
      else if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && typeof target[k] === 'object') fill(target[k], base[k]);
    }
    return target;
  };
  return fill(d, b);
}

export function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 250);
}
export function saveNow() {
  clearTimeout(saveTimer);
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    saveFailed = false;
  } catch (e) {
    if (!saveFailed && hooks.onSaveError) hooks.onSaveError();
    saveFailed = true;
  }
}

// 경로로 읽고 쓰기: "months.0.events.1"
export function getPath(path) {
  return path.split('.').reduce((o, k) => (o == null ? o : o[k]), S);
}
export function setPath(path, val) {
  const ks = path.split('.');
  const last = ks.pop();
  const o = ks.reduce((o, k) => o[k], S);
  o[last] = val;
}

// ───── 계산 도우미 ─────
export const firstOf = (arr, key = 'text') => {
  for (const x of arr || []) {
    const v = typeof x === 'string' ? x : x && x[key];
    if (has(v)) return t(v);
  }
  return '';
};
export const filled = (arr, key = 'text') => (arr || []).filter((x) => has(typeof x === 'string' ? x : x && x[key]));

export function emoName(e) { return e ? t(e.name) : ''; }
export function emoGroup(e) {
  if (!e) return 'none';
  return e.custom ? e.group || 'none' : emoGroupOf(e.name) || 'none';
}
export function monthEmos(m) { return (m.emotions || []).filter((e) => has(e.name)); }

export function scored() {
  return S.months.map((m, i) => ({ i, v: m.score })).filter((x) => x.v !== null && x.v !== undefined);
}
export function hiLo() {
  const s = scored();
  if (s.length < 2) return { hi: null, lo: null };
  let hi = s[0], lo = s[0];
  for (const x of s) { if (x.v > hi.v) hi = x; if (x.v < lo.v) lo = x; }
  if (hi.v === lo.v) return { hi: null, lo: null };
  return { hi: hi.i, lo: lo.i };
}

export function areaLabel(a) { return a.custom ? t(a.label) : (AREA_CHIPS.find((c) => c.id === a.id) || {}).label || t(a.label); }

export function activeGoals() {
  const ids = new Set(S.plan.areas.map((a) => a.id));
  return S.plan.goals.filter((g) => ids.has(g.areaId));
}
export function goalsOfArea(areaId) { return S.plan.goals.filter((g) => g.areaId === areaId); }
export function habitGoals() { return activeGoals().filter((g) => g.type === 'habit' && has(g.text)); }
export function starGoals() { return activeGoals().filter((g) => g.star && has(g.text)); }

export function goalSegments(g) {
  if (g.type === 'result') return g.dueQ ? [g.dueQ - 1] : [];
  if (g.type === 'habit') {
    const p = g.period;
    if (p.kind === 'year') return [0, 1, 2, 3];
    if (p.kind === 'h1') return [0, 1];
    if (p.kind === 'h2') return [2, 3];
    if (p.kind === 'q') return [...p.qs].sort();
    if (p.kind === 'custom') {
      const a = Math.min(p.from, p.to), b = Math.max(p.from, p.to);
      const out = [];
      for (let q = 0; q < 4; q++) if (b >= q * 3 + 1 && a <= q * 3 + 3) out.push(q);
      return out;
    }
  }
  return [];
}

export function freqText(g) {
  const f = g.freq;
  if (f.kind === 'daily') return '매일';
  if (f.kind === 'week') return `주 ${f.n}회`;
  if (f.kind === 'month') return `월 ${f.n}회`;
  if (f.kind === 'etc') return t(f.etc);
  return '';
}
export function amountText(g) {
  const a = g.amount;
  if (!has(String(a.num || ''))) return '';
  const unit = a.unit === 'custom' ? t(a.custom) : a.unit;
  return `${t(String(a.num))}${unit || ''}`;
}
export function periodText(g) {
  const p = g.period;
  if (p.kind === 'year') return '연중';
  if (p.kind === 'h1') return '상반기';
  if (p.kind === 'h2') return '하반기';
  if (p.kind === 'q') return [...p.qs].sort().map((q) => q + 1).join('·') + '분기';
  if (p.kind === 'custom') return `${Math.min(p.from, p.to)}~${Math.max(p.from, p.to)}월`;
  return '';
}
export function dueText(g) {
  if (!g.dueQ) return '';
  return g.dueM ? `${g.dueM}월까지` : `${g.dueQ}분기까지`;
}
export function goalLine(g) {
  const parts = [t(g.text) || '무엇을'];
  if (g.type === 'result') {
    if (has(g.criterion)) parts.push(`도착: ${t(g.criterion)}`);
    if (g.dueQ) parts.push(dueText(g));
  } else if (g.type === 'habit') {
    const fa = [freqText(g), amountText(g)].filter(Boolean).join(' ');
    if (fa) parts.push(fa);
    const pt = periodText(g);
    if (pt) parts.push(pt);
  }
  return parts.join(' · ');
}

export function whenText(w) {
  if (!w) return '';
  if (w.type === 'day') return `1월 ${w.d}일`;
  if (w.type === 'week') return ['첫째 주', '둘째 주', '셋째 주', '넷째 주'][w.w - 1];
  return '';
}
export function departText() {
  const f = S.plan.first.find((x) => has(x.text));
  const w = f && f.when;
  if (!w) return '2027.01';
  if (w.type === 'day') return `2027.01.${String(w.d).padStart(2, '0')}`;
  return `2027.01 ${whenText(w)}`;
}

export function fmtDate(iso, sep = '.') {
  const d = iso ? new Date(iso) : new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join(sep);
}
export function openDateText() {
  const v = S.plan.post.openDate || '2027-12-31';
  return v.replaceAll('-', '.');
}

// 받침에 따라 조사 고르기
export function josa(word, a, b) {
  const w = t(word);
  const c = w.charCodeAt(w.length - 1);
  if (c >= 0xac00 && c <= 0xd7a3) return w + (((c - 0xac00) % 28) ? a : b);
  return `${w}${a}(${b})`;
}

export function escapeHTML(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
