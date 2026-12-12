// 앱 뼈대: 단계 이동, 그리기, 입력 처리, 연출
import {
  S, load, save, saveNow, reset, replaceState, hooks, getPath, setPath, has, t, filled, uid, blankGoal, goalLine, areaLabel,
  goalsOfArea, starGoals, fmtDate, escapeHTML as e,
} from './state.js';
import { AREA_CHIPS } from './data.js';
import { ICON } from './ui.js';
import { RETRO } from './retro.js';
import { planSteps, pickedCount, postQuestions } from './plan.js';
import { mountChart } from './chart.js';
import { receiptPNG, boardingPNG, buildPDF } from './outputs.js';

load();

const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

// ───── 단계 ─────
function steps() { return [...RETRO, ...planSteps()]; }
function stepIndex(id) { return steps().findIndex((s) => s.id === id); }
function current() {
  const all = steps();
  return all.find((s) => s.id === S.step) || all[0];
}
// 앞 단계가 모두 채워졌는지
function reachable(id) {
  const all = steps();
  const k = all.findIndex((s) => s.id === id);
  if (k < 0) return false;
  for (let i = 0; i < k; i++) if (all[i].valid() !== true) return false;
  return true;
}
function furthest() {
  const all = steps();
  for (let i = 0; i < all.length; i++) if (all[i].valid() !== true) return all[i].id;
  return all[all.length - 1].id;
}

function go(id, push = true) {
  if (!reachable(id)) id = furthest();
  const prev = S.step;
  S.step = id;
  if (id === 'receipt' && !S.receiptAt) S.receiptAt = new Date().toISOString();
  if (id === 'boarding' && !S.doneAt) S.doneAt = new Date().toISOString();
  saveNow();
  if (push) history.pushState({ step: id }, '', '#' + id);
  render(prev !== id);
}

window.addEventListener('popstate', (ev) => {
  const id = (ev.state && ev.state.step) || location.hash.slice(1) || 'start';
  go(id, false);
});

// ───── 그리기 ─────
const CHAPTERS = [
  { id: 'month', label: '월별 정리', night: true },
  { id: 'flow', label: '흐름', night: true },
  { id: 'quarter', label: '분기', night: true },
  { id: 'review', label: '돌아보기', night: true },
  { id: 'empty', label: '비우기', night: true },
  { id: 'finish', label: '마무리', night: true },
  { id: 'receipt', label: '영수증', night: true },
  { id: 'dest', label: '목적지', night: false },
  { id: 'journey', label: '여정', night: false },
  { id: 'segment', label: '구간', night: false },
  { id: 'first', label: '출발 준비', night: false },
  { id: 'post', label: '엽서', night: false },
  { id: 'boarding', label: '탑승권', night: false },
];

function setTheme(theme) {
  const b = document.body;
  b.classList.toggle('night', theme === 'night');
  b.classList.toggle('day', theme === 'day' || theme === 'dawn');
  b.classList.toggle('dawn', theme === 'dawn');
}

function header(sc) {
  const top = $('#top');
  if (sc.id === 'start') { top.hidden = true; return; }
  top.hidden = false;
  const chIdx = CHAPTERS.findIndex((c) => c.id === sc.chapter);
  const segs = CHAPTERS.map((c, i) => `<span class="seg${i < chIdx ? ' done' : ''}${i === chIdx ? ' now' : ''}${c.night ? ' n' : ' d'}"></span>`).join('');
  const label = sc.title;
  top.innerHTML = `<a class="brand" href="#start" data-act="go" data-step="start" aria-label="처음 화면">연말 정산소</a>
    <button type="button" class="prog" data-act="steps" aria-label="진행 단계 보기"><span class="segs">${segs}</span><span class="prog-l">${e(label)}</span></button>
    <button type="button" class="menu-btn" data-act="menu" aria-label="메뉴"><i></i><i></i><i></i></button>`;
}

function render(changed = true) {
  const sc = current();
  setTheme(sc.theme);
  header(sc);
  const ref = sc.ref ? sc.ref() : '';
  const destPill = sc.theme === 'day' && !['p-dest', 'boarding'].includes(sc.id) && has(S.plan.dest.word)
    ? `<div class="dest-pill"><span>목적지</span><b>${e(t(S.plan.dest.word))}</b></div>` : '';
  const nav = sc.hideNav ? '' : `<nav class="foot">
      <p class="why" aria-live="polite"></p>
      <div class="foot-btns"><button type="button" class="btn ghost" data-act="prev">이전</button>
      <button type="button" class="btn primary next" data-act="next">${e(sc.nextLabel || '다음')}</button></div></nav>`;
  const refHTML = ref ? `<aside class="ref${sc.refOpen ? ' open always' : ''}"><button type="button" class="ref-toggle" data-act="refToggle" aria-expanded="false">앞에서 쓴 것 보기</button><div class="ref-body">${ref}</div></aside>` : '';
  app.className = `screen s-${sc.id.replace(/\d+$/, '')}${ref ? ' has-ref' : ''}${sc.refFirst ? ' ref-first' : ''}${sc.wide ? ' wide' : ''}`;
  app.innerHTML = `${destPill}<div class="cols"><div class="main">${sc.render()}</div>${refHTML}</div>${nav}`;
  app.querySelectorAll('.chart-slot').forEach((el) => {
    const o = JSON.parse(el.dataset.chart || '{}');
    const big = o.big && window.innerWidth >= 1024;
    mountChart(el, { ...o, height: big ? 380 : o.height, theme: sc.theme === 'night' ? 'night' : 'paper' });
  });
  app.querySelectorAll('textarea.in').forEach(autoGrow);
  setEnterHints();
  if (changed) {
    window.scrollTo(0, 0);
    app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter');
  }
  refreshNav();
  if (sc.id === 'receipt' && changed) playPrint();
  if (sc.id === 'bridge' && changed) playBridge();
  if (sc.id === 'p-areas') enableSort();
  document.title = sc.id === 'start' ? '2026 연말 정산소' : `${sc.title} · 2026 연말 정산소`;
}

function refreshNav() {
  const sc = current();
  const v = sc.valid();
  const nb = $('.foot .next', app);
  const why = $('.foot .why', app);
  if (nb) { nb.disabled = v !== true; nb.setAttribute('aria-disabled', v !== true); }
  if (why) why.textContent = v === true ? '' : v;
  const pv = app.querySelectorAll('[data-preview]');
  pv.forEach((el) => { const g = S.plan.goals.find((x) => x.id === el.dataset.preview); if (g) el.textContent = goalLine(g); });
  const echo = $('[data-echo]', app);
  if (echo) echo.innerHTML = has(S.finish.sentence) ? e(t(S.finish.sentence)) : '<span class="muted">위에 문장을 먼저 써주세요</span>';
  const startBtn = $('[data-act="begin"], [data-act="resume"]', app);
  if (startBtn) startBtn.disabled = !has(S.nickname);
}

function autoGrow(el) {
  el.style.height = 'auto';
  el.style.height = el.scrollHeight + 2 + 'px';
}

// ───── 입력 ─────
app.addEventListener('input', (ev) => {
  const el = ev.target;
  if (el.dataset.score !== undefined) return onScore(el);
  const path = el.dataset.path;
  if (!path) return;
  let v = el.value;
  if (el.dataset.num) v = Number(v);
  setPath(path, v);
  if (el.tagName === 'TEXTAREA') autoGrow(el);
  save();
  refreshNav();
  // 칩/목록이 값에 따라 바뀌는 화면은 다시 그림
  const sc = current();
  if ((sc.id === 'rv-learn' && /review\.learn\.items\.\d+\.text/.test(path))) softRerender(el);
});
app.addEventListener('change', (ev) => {
  const el = ev.target;
  if (el.tagName === 'SELECT' || el.type === 'date') { save(); refreshNav(); }
  if (el.dataset.path && el.dataset.path.startsWith('plan.post.custom')) softRerender(el);
});

function softRerender(focusEl) {
  // 입력 위치를 지키면서 다시 그리기
  clearTimeout(softRerender.tm);
  softRerender.tm = setTimeout(() => {
    const path = focusEl && focusEl.dataset.path;
    const pos = focusEl ? focusEl.selectionStart : null;
    const y = window.scrollY;
    render(false);
    window.scrollTo(0, y);
    if (path) {
      const n = app.querySelector(`[data-path="${CSS.escape(path)}"]`);
      if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(pos, pos); } catch (er) {} }
    }
  }, 600);
}

function onScore(el) {
  const i = Number(el.dataset.score);
  let raw = String(el.value).replace(/[^\d+-]/g, '');
  if (el.type === 'range') raw = el.value;
  const neg = raw.includes('-');
  const num = parseInt(raw.replace(/[+-]/g, ''), 10);
  let v = null;
  if (!isNaN(num)) v = Math.max(-50, Math.min(50, neg ? -num : num));
  else if (el.type !== 'range') { if (raw === '-' || raw === '+') return; v = null; }
  S.months[i].score = v;
  const box = app.querySelector(`[data-scorebox="${i}"]`);
  box.classList.toggle('untouched', v === null);
  const sl = box.querySelector('.slider');
  const nb = box.querySelector('.score-num');
  if (el !== sl && v !== null) sl.value = v;
  if (el !== nb) nb.value = v === null ? '' : (v > 0 ? '+' : '') + v;
  paintSlider(sl);
  save();
  refreshNav();
}
function paintSlider(sl) {
  const p = ((Number(sl.value) + 50) / 100) * 100;
  sl.style.setProperty('--p', p + '%');
}

app.addEventListener('focusout', (ev) => {
  const el = ev.target;
  if (el.classList && el.classList.contains('score-num')) {
    const i = Number(el.dataset.score);
    const v = S.months[i].score;
    el.value = v === null ? '' : (v > 0 ? '+' : '') + v;
  }
});

// ───── 클릭 ─────
const TPL = {
  str: () => '',
  item: () => ({ text: '', reason: '' }),
  learn: () => ({ text: '', where: '' }),
  regret: () => ({ text: '', feeling: '', next: '' }),
  thanks: () => ({ name: '', reason: '' }),
  empty: () => ({ text: '', reason: '', kind: '' }),
  first: () => ({ text: '', goalId: '', when: null }),
  block: () => ({ chip: '', custom: '', text: '', then: '' }),
  daily: () => ({ goalId: '', text: '', when: '', whenCustom: '', after: '' }),
  pack: () => ({ kind: '', custom: '', text: '', when: '' }),
};

function rerender(focusPath) {
  const y = window.scrollY;
  render(false);
  window.scrollTo(0, y);
  if (focusPath) {
    const n = app.querySelector(`[data-path="${CSS.escape(focusPath)}"]`);
    if (n) n.focus({ preventScroll: false });
  }
}

const ACT = {
  next() {
    const sc = current();
    if (sc.valid() !== true) return;
    const all = steps();
    const k = all.findIndex((x) => x.id === sc.id);
    if (k < all.length - 1) go(all[k + 1].id);
  },
  prev() {
    const all = steps();
    const k = all.findIndex((x) => x.id === current().id);
    if (k > 0) go(all[k - 1].id);
  },
  go(el) { go(el.dataset.step); },
  begin() { if (!has(S.nickname)) return; S.started = true; go('m0'); },
  resume() { if (!has(S.nickname)) return; const target = S.step && S.step !== 'start' ? S.step : furthest(); go(reachable(target) ? target : furthest()); },
  restart() {
    confirmBox('정말 지울까요?', '지금까지 적은 내용이 모두 지워져요.', '지우고 다시 하기', () => {
      reset(); history.replaceState({ step: 'start' }, '', '#start'); render(true);
    });
  },
  refToggle(el) {
    const a = el.closest('.ref');
    a.classList.toggle('open');
    el.setAttribute('aria-expanded', a.classList.contains('open'));
    el.textContent = a.classList.contains('open') ? '앞에서 쓴 것 접기' : '앞에서 쓴 것 보기';
  },
  set(el) {
    const path = el.dataset.path;
    let v = JSON.parse(el.dataset.val);
    if (el.dataset.toggle && getPath(path) === v) v = typeof v === 'number' ? 0 : '';
    setPath(path, v);
    // 마감 분기가 바뀌면 월 선택 초기화
    if (/\.dueQ$/.test(path)) setPath(path.replace(/dueQ$/, 'dueM'), 0);
    save(); rerender();
  },
  addRow(el) {
    const path = el.dataset.path;
    const arr = getPath(path);
    arr.push(TPL[el.dataset.tpl || 'str']());
    save();
    const idx = arr.length - 1;
    const sample = typeof arr[idx] === 'string' ? `${path}.${idx}` : `${path}.${idx}.${'text' in arr[idx] ? 'text' : 'name' in arr[idx] ? 'name' : ''}`;
    rerender(sample);
  },
  delRow(el) {
    const arr = getPath(el.dataset.path);
    arr.splice(Number(el.dataset.idx), 1);
    if (el.dataset.path === 'review.learn.items') S.review.learn.best = 0;
    save(); rerender();
  },
  emo(el) {
    const m = S.months[Number(el.dataset.m)];
    const name = el.dataset.name;
    const at = m.emotions.findIndex((x) => !x.custom && x.name === name);
    if (at >= 0) m.emotions.splice(at, 1);
    else if (!m.moreEmo) m.emotions = [{ name }];
    else if (m.emotions.length < 2) m.emotions.push({ name });
    else m.emotions[1] = { name };
    if (!m.emotions.length) m.moreEmo = false;
    save(); rerender();
  },
  emoCustom(el) {
    const m = S.months[Number(el.dataset.m)];
    const at = m.emotions.findIndex((x) => x.custom);
    const c = { name: '', group: '', custom: true };
    if (at >= 0) m.emotions.splice(at, 1);
    else if (!m.moreEmo) m.emotions = [c];
    else if (m.emotions.length < 2) m.emotions.push(c);
    else m.emotions[1] = c;
    save();
    const idx = m.emotions.findIndex((x) => x.custom);
    rerender(idx >= 0 ? `months.${el.dataset.m}.emotions.${idx}.name` : null);
  },
  moreEmo(el) { S.months[Number(el.dataset.m)].moreEmo = true; save(); rerender(); },
  lessEmo(el) { const m = S.months[Number(el.dataset.m)]; m.moreEmo = false; m.emotions = m.emotions.slice(0, 1); save(); rerender(); },
  flipScore(el) {
    const i = Number(el.dataset.m);
    const m = S.months[i];
    if (m.score === null || m.score === 0) { const nb = app.querySelector(`.score-num[data-score="${i}"]`); nb.focus(); return; }
    m.score = -m.score; save(); rerender();
  },
  pick(el) { openPicker(el.dataset.target, el.dataset.order); },
  pickOne(el) { addPicked(el.dataset.target, el.dataset.text); },
  drop() { if (!filled(S.empty.drop).length) return; playDrop(); },
  undrop() { S.empty.dropped = false; save(); rerender(); },
  keep() { if (!filled(S.empty.keep).length) return; playKeep(); },
  unkeep() { S.empty.kept = false; save(); rerender(); },
  // 계획
  area(el) {
    const id = el.dataset.id;
    const P = S.plan;
    const at = P.areas.findIndex((a) => a.id === id);
    if (at >= 0) P.areas.splice(at, 1);
    else {
      if (P.areas.length >= 4) return toast('들를 지역은 네 곳까지 고를 수 있어요');
      P.areas.push({ id, label: '', custom: false, reason: '' });
      P.pass = P.pass.filter((a) => a.id !== id);
    }
    save(); rerender();
  },
  pass(el) {
    const id = el.dataset.id;
    const P = S.plan;
    const at = P.pass.findIndex((a) => a.id === id);
    if (at >= 0) P.pass.splice(at, 1); else P.pass.push({ id, label: '', custom: false, reason: '' });
    save(); rerender();
  },
  areaCustom(el) {
    const list = el.dataset.list;
    const P = S.plan;
    if (list === 'areas' && P.areas.length >= 4) return toast('들를 지역은 네 곳까지 고를 수 있어요');
    const id = 'c' + uid();
    P[list].push({ id, label: '', custom: true, reason: '' });
    save(); rerender(`plan.${list}.${P[list].length - 1}.label`);
  },
  areaMove(el) {
    const i = Number(el.dataset.idx), d = Number(el.dataset.dir);
    const A = S.plan.areas;
    const j = i + d;
    if (j < 0 || j >= A.length) return;
    [A[i], A[j]] = [A[j], A[i]];
    save(); rerender();
  },
  areaDel(el) { S.plan[el.dataset.list].splice(Number(el.dataset.idx), 1); save(); rerender(); },
  addGoal(el) {
    if (goalsOfArea(el.dataset.area).length >= 3) return;
    const g = blankGoal(el.dataset.area);
    S.plan.goals.push(g); save(); rerender(`plan.goals.${S.plan.goals.length - 1}.text`);
  },
  delGoal(el) { S.plan.goals = S.plan.goals.filter((g) => g.id !== el.dataset.id); save(); rerender(); },
  star(el) {
    const g = S.plan.goals.find((x) => x.id === el.dataset.id);
    if (!g.star && starGoals().length >= 3) return toast('꼭 들를 곳은 세 개까지 표시할 수 있어요');
    g.star = !g.star;
    if (!g.star) S.plan.post.picked = S.plan.post.picked.filter((k) => k !== 'star:' + g.id);
    save(); rerender();
  },
  freqN(el) {
    const v = Math.max(1, Math.min(31, Number(getPath(el.dataset.path)) + Number(el.dataset.d)));
    setPath(el.dataset.path, v); save(); rerender();
  },
  periodQ(el) {
    const arr = getPath(el.dataset.path);
    const qn = Number(el.dataset.q);
    const at = arr.indexOf(qn);
    if (at >= 0) arr.splice(at, 1); else arr.push(qn);
    save(); rerender();
  },
  importKeep(el) { openKeepImport(el.dataset.area); },
  when(el) {
    const path = el.dataset.path;
    const v = el.dataset.type === 'day' ? { type: 'day', d: Number(el.dataset.v) } : { type: 'week', w: Number(el.dataset.v) };
    const cur = getPath(path);
    setPath(path, cur && cur.type === v.type && (cur.d === v.d && cur.w === v.w) ? null : v);
    save(); rerender();
  },
  importNext() { openNextImport(); },
  postPick(el) {
    const key = el.dataset.key;
    const P = S.plan.post;
    const at = P.picked.indexOf(key);
    if (at >= 0) P.picked.splice(at, 1);
    else {
      if (pickedCount() + filled(P.custom).length >= 3) return toast('질문은 세 개까지 고를 수 있어요');
      const keys = new Set(postQuestions().map((x) => x.key));
      P.picked = P.picked.filter((k) => keys.has(k));
      P.picked.push(key);
    }
    save(); rerender();
  },
  // 결과물
  saveReceipt() { makeImage('receipt'); },
  saveBoarding() { makeImage('boarding'); },
  savePDF() { makePDF(); },
  // 메뉴
  menu() { openMenu(); },
  steps() { openSteps(); },
  openBackup() { openBackupLoad(); },
};

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act];
  if (!fn) return;
  if (el.tagName === 'A') ev.preventDefault();
  fn(el, ev);
});

// 엔터로 다음 칸: 키보드에 '다음'을 띄우고, 누르면 다음 입력 칸으로 넘어감
const TEXT_FIELDS = 'input.in[type="text"], textarea.in';
function visibleFields() {
  return [...app.querySelectorAll(TEXT_FIELDS)].filter((f) => f.offsetParent !== null && !f.disabled && !f.readOnly);
}
function setEnterHints() {
  const fs = visibleFields();
  fs.forEach((f, i) => { if (!f.dataset.multi) f.setAttribute('enterkeyhint', i < fs.length - 1 ? 'next' : 'done'); });
}
let lastMove = 0;
function moveNext(from) {
  const now = Date.now();
  if (now - lastMove < 150) return;
  lastMove = now;
  const fs = visibleFields();
  const nx = fs[fs.indexOf(from) + 1];
  if (nx) {
    nx.focus({ preventScroll: true });
    nx.scrollIntoView({ block: 'center', behavior: reduce() ? 'auto' : 'smooth' });
    const n = nx.value.length;
    try { nx.setSelectionRange(n, n); } catch (e) {}
  } else from.blur();
}
const isLineField = (el) => el && el.matches && el.matches(TEXT_FIELDS) && !el.dataset.multi;
app.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Enter' || ev.shiftKey || ev.isComposing || !isLineField(ev.target)) return;
  ev.preventDefault();
  moveNext(ev.target);
});
// 안드로이드 한글 자판은 엔터를 keydown 대신 줄바꿈 입력으로 보내기도 함
app.addEventListener('beforeinput', (ev) => {
  if ((ev.inputType === 'insertLineBreak' || ev.inputType === 'insertParagraph') && isLineField(ev.target)) {
    ev.preventDefault();
    moveNext(ev.target);
  }
});
app.addEventListener('toggle', setEnterHints, true);

// ───── 시트(아래에서 올라오는 창) ─────
const sheet = $('#sheet');
function openSheet(html, o = {}) {
  sheet.innerHTML = `<div class="sheet-bg" data-close></div><div class="sheet-card${o.cls ? ' ' + o.cls : ''}" role="dialog" aria-modal="true">
    <button type="button" class="sheet-x" data-close aria-label="닫기">${ICON.x}</button>${html}</div>`;
  sheet.hidden = false;
  document.body.classList.add('locked');
  requestAnimationFrame(() => sheet.classList.add('show'));
  const f = sheet.querySelector('button:not([data-close]), input, textarea');
  if (f) setTimeout(() => f.focus({ preventScroll: true }), 50);
}
function closeSheet() {
  sheet.classList.remove('show');
  document.body.classList.remove('locked');
  setTimeout(() => { sheet.hidden = true; sheet.innerHTML = ''; }, 220);
}
sheet.addEventListener('click', (ev) => {
  if (ev.target.closest('[data-close]')) return closeSheet();
  const b = ev.target.closest('[data-sheet]');
  if (b && sheetHandlers[b.dataset.sheet]) sheetHandlers[b.dataset.sheet](b);
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !sheet.hidden) closeSheet(); });
let sheetHandlers = {};

function confirmBox(title, body, okLabel, onOk) {
  sheetHandlers = { ok: () => { closeSheet(); onOk(); } };
  openSheet(`<h3>${e(title)}</h3><p class="sheet-p">${e(body)}</p><div class="sheet-btns"><button type="button" class="btn ghost" data-close>그대로 두기</button><button type="button" class="btn danger" data-sheet="ok">${e(okLabel)}</button></div>`, { cls: 'small' });
}

function openPicker(target, order) {
  const arr = getPath(target);
  const months = S.months.map((m, i) => ({ i, evs: filled(m.events).map(t), score: m.score }));
  const { hi, lo } = (() => { const sc = months.filter((m) => m.score !== null); if (sc.length < 2) return {}; return { hi: sc.reduce((a, b) => (b.score > a.score ? b : a)).i, lo: sc.reduce((a, b) => (b.score < a.score ? b : a)).i }; })();
  let ordered = months;
  const first = order === 'hi' ? hi : order === 'lo' ? lo : null;
  if (first != null) ordered = [months[first], ...months.filter((m) => m.i !== first)];
  const used = new Set(arr.map((x) => t(x.text)).filter(Boolean));
  sheetHandlers = {
    pick: (b) => {
      const ok = addPicked(target, b.dataset.text, true);
      if (ok) b.classList.add('on');
      const left = 3 - filled(getPath(target)).length;
      const n = sheet.querySelector('.pick-left');
      if (n) n.textContent = left > 0 ? `${left}개 더 고를 수 있어요` : '세 개를 모두 골랐어요';
    },
  };
  const left = 3 - filled(arr).length;
  openSheet(`<h3>월별 기록에서 고르기</h3><p class="sheet-p pick-left">${left > 0 ? `${left}개 더 고를 수 있어요` : '세 개를 모두 골랐어요'}</p>
    <div class="pick-list">${ordered.filter((m) => m.evs.length).map((m) => `<div class="pick-m"><b>${m.i + 1}월${m.i === first ? (order === 'hi' ? ' · 가장 좋았던 달' : ' · 가장 힘들었던 달') : ''}</b>
      ${m.evs.map((x) => `<button type="button" class="pick-ev${used.has(x) ? ' on' : ''}" data-sheet="pick" data-text="${e(x)}">${e(x)}</button>`).join('')}</div>`).join('')}</div>
    <div class="sheet-btns"><button type="button" class="btn primary" data-close>다 골랐어요</button></div>`, { cls: 'tall' });
  sheet.addEventListener('transitionend', () => {}, { once: true });
  // 시트가 닫히면 화면 갱신
  const obs = new MutationObserver(() => { if (sheet.hidden) { obs.disconnect(); rerender(); } });
  obs.observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
}

function addPicked(target, text, quiet) {
  const arr = getPath(target);
  if (arr.some((x) => t(x.text) === t(text))) { if (!quiet) toast('이미 담았어요'); return true; }
  const empty = arr.find((x) => !has(x.text));
  if (empty) empty.text = text;
  else if (arr.length < 3) arr.push({ text, reason: '' });
  else { toast('세 개까지 적을 수 있어요'); return false; }
  save();
  if (!quiet) rerender();
  return true;
}

function openKeepImport(areaId) {
  const keep = filled(S.empty.keep).map((x) => t(x.text));
  const existing = new Set(S.plan.goals.map((g) => t(g.text)));
  sheetHandlers = {
    imp: (b) => {
      const gs = goalsOfArea(areaId);
      if (gs.length >= 3 && !gs.some((g) => !has(g.text))) { toast('한 지역에 세 개까지 적을 수 있어요'); return; }
      const emptyG = gs.find((g) => !has(g.text));
      const g = emptyG || blankGoal(areaId);
      g.text = b.dataset.text; g.nature = '계속 가는 길';
      if (!emptyG) S.plan.goals.push(g);
      b.classList.add('on'); b.disabled = true;
      save();
    },
  };
  openSheet(`<h3>올해 챙겨가기로 한 것</h3><p class="sheet-p">고른 것은 "계속 가는 길" 목표로 들어가요.</p>
    <div class="pick-list">${keep.map((x) => `<button type="button" class="pick-ev${existing.has(x) ? ' on' : ''}" data-sheet="imp" data-text="${e(x)}"${existing.has(x) ? ' disabled' : ''}>${e(x)}</button>`).join('')}</div>
    <div class="sheet-btns"><button type="button" class="btn primary" data-close>닫기</button></div>`);
  const obs = new MutationObserver(() => { if (sheet.hidden) { obs.disconnect(); rerender(); } });
  obs.observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
}

function openNextImport() {
  const nexts = filled(S.review.regret.items, 'next').map((x) => t(x.next));
  sheetHandlers = {
    imp: (b) => {
      const B = S.plan.blocks;
      const emptyB = B.find((x) => !has(x.then));
      if (emptyB) emptyB.then = b.dataset.text;
      else if (B.length < 3) B.push({ chip: '', custom: '', text: '', then: b.dataset.text });
      else { toast('세 쌍까지 적을 수 있어요'); return; }
      b.classList.add('on'); b.disabled = true; save();
    },
  };
  openSheet(`<h3>올해 적은 "다음엔 이렇게"</h3><p class="sheet-p">고른 것은 "그럴 땐 이렇게" 칸에 들어가요. 상황은 직접 골라주세요.</p>
    <div class="pick-list">${nexts.map((x) => `<button type="button" class="pick-ev" data-sheet="imp" data-text="${e(x)}">${e(x)}</button>`).join('')}</div>
    <div class="sheet-btns"><button type="button" class="btn primary" data-close>닫기</button></div>`);
  const obs = new MutationObserver(() => { if (sheet.hidden) { obs.disconnect(); rerender(); } });
  obs.observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
}

function openSteps() {
  const all = steps();
  const cur = current().id;
  let lastGroup = null;
  const items = all.filter((s) => s.id !== 'start').map((s) => {
    const ok = reachable(s.id);
    const g = s.group || '';
    const gh = g && g !== lastGroup ? `<li class="st-g">${e(g)}</li>` : '';
    lastGroup = g;
    return `${gh}<li><button type="button" class="st${s.id === cur ? ' now' : ''}${s.group ? ' in' : ''}" data-sheet="go" data-step="${s.id}"${ok ? '' : ' disabled'}>${e(s.title)}${s.valid() === true && ok ? '<i>✓</i>' : ''}</button></li>`;
  }).join('');
  sheetHandlers = { go: (b) => { closeSheet(); go(b.dataset.step); } };
  openSheet(`<h3>단계 이동</h3><p class="sheet-p">앞 단계를 채우면 다음 단계가 열려요.</p><ol class="step-list">${items}</ol>`, { cls: 'tall' });
  const now = sheet.querySelector('.st.now');
  if (now) now.scrollIntoView({ block: 'center' });
}

function openMenu() {
  sheetHandlers = {
    backup: () => { closeSheet(); downloadBackup(); },
    steps: () => { closeSheet(); setTimeout(openSteps, 240); },
    home: () => { closeSheet(); go('start'); },
  };
  openSheet(`<h3>메뉴</h3><div class="menu-list">
    <button type="button" class="menu-i" data-sheet="steps">단계 이동<span>원하는 단계로 돌아가서 고칠 수 있어요</span></button>
    <button type="button" class="menu-i" data-sheet="backup">백업 저장<span>지금까지 적은 내용을 작은 파일로 받아둬요</span></button>
    <button type="button" class="menu-i" data-sheet="home">처음 화면으로</button></div>`, { cls: 'small' });
}

// ───── 백업 ─────
function backupBlob() {
  saveNow();
  return new Blob([JSON.stringify({ app: 'yeonmal-2026', v: 1, savedAt: new Date().toISOString(), data: S }, null, 1)], { type: 'application/json' });
}
async function downloadBackup() {
  const name = `연말정산소_백업_${t(S.nickname) || '나'}_${fmtDate(null, '')}.json`;
  try {
    triggerDownload(backupBlob(), name);
    toast('백업 파일을 저장했어요', { label: '저장이 안 됐나요?', fn: showBackupText });
  } catch (er) { showBackupText(); }
}
function showBackupText() {
  const txt = JSON.stringify({ app: 'yeonmal-2026', v: 1, data: S });
  sheetHandlers = {
    copy: async (b) => {
      const ta = sheet.querySelector('textarea');
      try { await navigator.clipboard.writeText(ta.value); b.textContent = '복사했어요'; } catch (er) { ta.select(); document.execCommand && document.execCommand('copy'); b.textContent = '복사했어요'; }
    },
  };
  openSheet(`<h3>백업 파일을 바로 저장하지 못했어요</h3><p class="sheet-p">아래 글자를 모두 복사해서 메모장에 붙여두세요. 나중에 시작 화면의 [백업 파일로 이어하기]에 붙여넣으면 이어서 할 수 있어요.</p>
    <textarea class="backup-txt" readonly>${e(txt)}</textarea>
    <div class="sheet-btns"><button type="button" class="btn primary" data-sheet="copy">모두 복사하기</button></div>`);
}
function openBackupLoad() {
  sheetHandlers = {
    file: () => sheet.querySelector('input[type=file]').click(),
    paste: () => {
      const v = sheet.querySelector('textarea').value;
      restoreFrom(v);
    },
  };
  openSheet(`<h3>백업 파일로 이어하기</h3><p class="sheet-p">전에 받아둔 백업 파일을 고르면, 그때까지 적은 내용으로 이어서 할 수 있어요.</p>
    <input type="file" accept=".json,application/json,text/plain" hidden>
    <div class="sheet-btns"><button type="button" class="btn primary" data-sheet="file">백업 파일 고르기</button></div>
    <details class="opt"><summary>글자로 붙여넣기</summary><textarea class="backup-txt" placeholder="복사해둔 백업 글자를 붙여넣어 주세요"></textarea>
    <div class="sheet-btns"><button type="button" class="btn ghost" data-sheet="paste">붙여넣은 글자로 이어하기</button></div></details>`);
  sheet.querySelector('input[type=file]').addEventListener('change', async (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    try { restoreFrom(await f.text()); } catch (er) { toast('파일을 읽지 못했어요. 다른 파일을 골라주세요'); }
  });
}
function restoreFrom(text) {
  try {
    const j = JSON.parse(text);
    const data = j && j.app === 'yeonmal-2026' ? j.data : j && j.months ? j : null;
    if (!data || !Array.isArray(data.months)) throw new Error('형식');
    replaceState(data);
    S.started = true;
    saveNow();
    closeSheet();
    toast(`${t(S.nickname) || ''}님의 기록을 불러왔어요`);
    setTimeout(() => go(reachable(S.step) ? S.step : furthest()), 250);
  } catch (er) {
    toast('이 파일은 연말 정산소 백업이 아닌 것 같아요');
  }
}

// ───── 결과물 저장 ─────
function triggerDownload(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
const isMobile = () => /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));

function busy(msg) {
  openSheet(`<div class="busy"><div class="spinner" aria-hidden="true"></div><p>${e(msg)}</p></div>`, { cls: 'small busy-card' });
  sheet.querySelector('.sheet-x').hidden = true;
}

async function deliver(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  if (isMobile() && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (er) { if (er && er.name === 'AbortError') return true; }
  }
  triggerDownload(blob, name);
  return true;
}

async function makeImage(kind) {
  busy(kind === 'receipt' ? '영수증을 이미지로 만들고 있어요' : '탑승권을 이미지로 만들고 있어요');
  let blob;
  try {
    blob = kind === 'receipt' ? await receiptPNG() : await boardingPNG(window.innerWidth < 720);
  } catch (er) {
    console.error(er);
    closeSheet();
    setTimeout(() => openSheet(`<h3>이미지를 만들지 못했어요</h3><p class="sheet-p">이 브라우저에서는 이미지 만들기가 막혀 있는 것 같아요. 화면을 캡처해서 저장하거나, 사파리·크롬 같은 다른 브라우저에서 백업 파일로 이어서 다시 시도해 주세요.</p><div class="sheet-btns"><button type="button" class="btn primary" data-close>알겠어요</button></div>`, { cls: 'small' }), 240);
    return;
  }
  const name = kind === 'receipt' ? `2026_연말정산소_영수증_${t(S.nickname)}.png` : `2027_탑승권_${t(S.nickname)}.png`;
  const url = URL.createObjectURL(blob);
  sheetHandlers = { save: async () => { await deliver(blob, name); } };
  closeSheet();
  setTimeout(() => {
    openSheet(`<h3>${kind === 'receipt' ? '영수증' : '탑승권'} 이미지가 준비됐어요</h3>
      <div class="img-prev"><img src="${url}" alt="${kind === 'receipt' ? '영수증' : '탑승권'} 이미지"></div>
      <div class="sheet-btns"><button type="button" class="btn primary" data-sheet="save">이미지 저장하기</button></div>
      <p class="sheet-p small center">저장이 안 되면 위 이미지를 길게 눌러(컴퓨터는 오른쪽 클릭) 저장해 주세요.</p>`, { cls: 'tall' });
  }, 240);
}

async function makePDF() {
  busy('PDF를 만들고 있어요. 조금만 기다려 주세요.');
  let out;
  try {
    out = await buildPDF((i, n) => { const p = sheet.querySelector('.busy p'); if (p) p.textContent = `PDF를 만들고 있어요 (${i + 1}/${n}쪽)`; });
  } catch (er) {
    console.error(er);
    closeSheet();
    setTimeout(() => openSheet(`<h3>PDF를 만들지 못했어요</h3><p class="sheet-p">이 브라우저에서는 PDF 만들기가 막혀 있는 것 같아요. 메뉴의 [백업 저장]으로 파일을 받아, 사파리·크롬 같은 다른 브라우저에서 [백업 파일로 이어하기]로 열고 다시 받아보세요.</p><div class="sheet-btns"><button type="button" class="btn primary" data-close>알겠어요</button></div>`, { cls: 'small' }), 240);
    return;
  }
  const name = `2026_연말정산소_${t(S.nickname)}.pdf`;
  window.__lastPDF = out.blob;
  const url = URL.createObjectURL(out.blob);
  sheetHandlers = {
    save: async () => { await deliver(out.blob, name); },
    open: () => { window.open(url, '_blank'); },
  };
  closeSheet();
  setTimeout(() => openSheet(`<h3>PDF가 준비됐어요</h3><p class="sheet-p">회고와 계획이 모두 담긴 ${out.pages}쪽짜리 기록이에요. 마지막 장의 봉투는 ${e(S.plan.post.openDate.replaceAll('-', '.'))}에 열어보세요.</p>
    <div class="sheet-btns"><button type="button" class="btn primary" data-sheet="save">PDF 저장하기</button></div>
    <p class="sheet-p small center">저장이 안 되면 <button type="button" class="link" data-sheet="open">새 창에서 열기</button>를 눌러 그 화면에서 저장해 주세요.</p>`, { cls: 'small' }), 240);
}

// ───── 알림 ─────
function toast(msg, action) {
  const tEl = $('#toast');
  tEl.innerHTML = `<span>${e(msg)}</span>${action ? `<button type="button" class="link">${e(action.label)}</button>` : ''}`;
  if (action) tEl.querySelector('button').onclick = () => { tEl.classList.remove('show'); action.fn(); };
  tEl.classList.add('show');
  clearTimeout(toast.tm);
  toast.tm = setTimeout(() => tEl.classList.remove('show'), action ? 7000 : 2600);
}
hooks.onSaveError = () => toast('브라우저에 저장하지 못했어요. 메뉴의 [백업 저장]으로 파일을 받아두세요', { label: '백업 저장', fn: downloadBackup });

// ───── 연출 ─────
function playPrint() {
  const out = $('.paper-out', app);
  if (!out || reduce()) return;
  out.classList.add('printing');
  setTimeout(() => out.classList.remove('printing'), 3200);
}

function playDrop() {
  const zone = $('.drop-zone', app);
  const trash = $('.trash', app);
  const btn = $('[data-act="drop"]', app);
  const finish = () => { S.empty.dropped = true; save(); rerender(); };
  if (!zone || !trash || reduce()) return finish();
  btn.disabled = true;
  const zr = zone.getBoundingClientRect();
  const tr = trash.getBoundingClientRect();
  const texts = filled(S.empty.drop).map((x) => t(x.text));
  const paper = document.createElement('div');
  paper.className = 'crumple';
  paper.innerHTML = texts.map((x) => `<p>${e(x)}</p>`).join('');
  const w = Math.min(zr.width, 420);
  Object.assign(paper.style, { left: zr.left + (zr.width - w) / 2 + 'px', top: Math.max(16, zr.top) + 'px', width: w + 'px' });
  document.body.appendChild(paper);
  zone.style.transition = 'opacity .3s'; zone.style.opacity = '0';
  const pr = paper.getBoundingClientRect();
  const dx = tr.left + tr.width / 2 - (pr.left + pr.width / 2);
  const dy = tr.top + tr.height / 2 - (pr.top + pr.height / 2);
  // 종이 크기와 상관없이 둥글게 우그러진 공이 되도록 픽셀 단위로 모양을 잡음
  const W = pr.width, H = pr.height, cx = W / 2, cy = H / 2;
  const N = 18, R = Math.min(W, H) * 0.47;
  const jag = [1, .84, .97, .8, .95, .88, 1, .82, .93, .86, .99, .8, .92, .87, 1, .83, .95, .86];
  const edge = (k) => { // 사각형 둘레를 따라 N등분한 점
    const ang = (k / N) * Math.PI * 2 - Math.PI / 2;
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const t = Math.min(cx / Math.abs(dx || 1e-6), cy / Math.abs(dy || 1e-6));
    return [cx + dx * t, cy + dy * t, ang];
  };
  const px = (pts) => `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;
  const rectPts = [], midPts = [], ballPts = [];
  for (let k = 0; k < N; k++) {
    const [ex, ey, ang] = edge(k);
    const r = R * jag[k];
    const bx = cx + Math.cos(ang) * r, by = cy + Math.sin(ang) * r;
    rectPts.push([ex, ey]);
    const m = 0.45 + (k % 2) * 0.12;
    midPts.push([ex + (bx - ex) * m, ey + (by - ey) * m]);
    ballPts.push([bx, by]);
  }
  const rect = px(rectPts), mid = px(midPts), ball = px(ballPts);
  const s0 = Math.min(0.7, 74 / (R * 2)); // 공 지름 약 74px
  const crease = document.createElement('i');
  crease.className = 'crease';
  Object.assign(crease.style, { left: cx - R + 'px', top: cy - R + 'px', width: R * 2 + 'px', height: R * 2 + 'px' });
  paper.appendChild(crease);
  crease.animate([{ opacity: 0 }, { opacity: 0, offset: .35 }, { opacity: 1 }], { duration: 900, fill: 'forwards' });
  const crumple = paper.animate([
    { clipPath: rect, transform: 'scale(1) rotate(0deg)', filter: 'brightness(1)' },
    { clipPath: mid, transform: `scale(${(1 + s0) / 2}) rotate(-5deg)`, filter: 'brightness(.94)', offset: 0.4 },
    { clipPath: ball, transform: `scale(${s0}) rotate(14deg)`, filter: 'brightness(.88)' },
  ], { duration: 900, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
  crumple.onfinish = () => {
    const fly = paper.animate([
      { transform: `translate(0,0) scale(${s0}) rotate(14deg)` },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 140}px) scale(${s0 * 0.75}) rotate(220deg)`, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(${s0 * 0.45}) rotate(400deg)`, opacity: 1, offset: 0.92 },
      { transform: `translate(${dx}px, ${dy + 10}px) scale(${s0 * 0.3}) rotate(420deg)`, opacity: 0 },
    ], { duration: 950, easing: 'cubic-bezier(.35,.1,.5,1)', fill: 'forwards' });
    paper.style.clipPath = ball;
    fly.onfinish = () => {
      paper.remove();
      trash.classList.add('gulp');
      setTimeout(finish, 450);
    };
  };
}

function playKeep() {
  const zone = $('.keep-zone', app);
  const bag = $('.act-row .bag', app);
  const btn = $('[data-act="keep"]', app);
  const finish = () => { S.empty.kept = true; save(); rerender(); };
  if (!zone || !bag || reduce()) return finish();
  btn.disabled = true;
  const br = bag.getBoundingClientRect();
  const fields = [...zone.querySelectorAll('.row')].filter((r) => has((r.querySelector('textarea') || {}).value));
  let done = 0;
  fields.forEach((r, i) => {
    const ta = r.querySelector('textarea');
    const rr = ta.getBoundingClientRect();
    const tag = document.createElement('div');
    tag.className = 'fly-tag';
    tag.textContent = ta.value.trim();
    Object.assign(tag.style, { left: rr.left + 'px', top: rr.top + 'px' });
    document.body.appendChild(tag);
    const tr = tag.getBoundingClientRect();
    const dx = br.left + br.width / 2 - (tr.left + tr.width / 2);
    const dy = br.top + br.height / 2 - (tr.top + tr.height / 2);
    const a = tag.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.6}px, ${dy * 0.6 - 60}px) scale(.7)`, opacity: 1, offset: 0.6 },
      { transform: `translate(${dx}px, ${dy}px) scale(.2)`, opacity: 0 },
    ], { duration: 900, delay: i * 180, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'forwards' });
    a.onfinish = () => { tag.remove(); bag.classList.remove('bump'); void bag.getBoundingClientRect(); bag.classList.add('bump'); if (++done === fields.length) setTimeout(finish, 500); };
  });
  zone.style.transition = 'opacity .4s'; zone.style.opacity = '.25';
  if (!fields.length) finish();
}

function playBridge() {
  const root = $('.bridge', app);
  if (!root) return;
  const flaps = root.querySelectorAll('.flap');
  const CH = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789가나다라마바사아자차카타파하';
  const settle = (el, delay) => {
    const target = el.dataset.text;
    el.innerHTML = [...target].map(() => '<i></i>').join('');
    const cells = el.querySelectorAll('i');
    if (reduce()) { cells.forEach((c, k) => (c.textContent = target[k])); return; }
    cells.forEach((c, k) => {
      let n = 0;
      const max = 8 + k * 4;
      setTimeout(function tick() {
        if (n++ < max) { c.textContent = CH[Math.floor(Math.random() * CH.length)]; c.classList.remove('flip'); void c.offsetWidth; c.classList.add('flip'); setTimeout(tick, 70); }
        else { c.textContent = target[k]; }
      }, delay);
    });
  };
  if (reduce()) { root.classList.add('lit', 'folded', 'dawned'); flaps.forEach((f) => settle(f, 0)); return; }
  document.body.classList.add('pre-dawn');
  setTimeout(() => root.classList.add('folded'), 300);
  setTimeout(() => { root.classList.add('lit'); settle(flaps[0], 0); settle(flaps[1], 350); }, 1500);
  setTimeout(() => { document.body.classList.remove('pre-dawn'); root.classList.add('dawned'); }, 2800);
}

// 들를 지역 끌어서 순서 바꾸기
function enableSort() {
  const list = $('[data-sortable="areas"]', app);
  if (!list) return;
  list.addEventListener('pointerdown', (ev) => {
    const h = ev.target.closest('.handle');
    if (!h) return;
    ev.preventDefault();
    const li = h.closest('.area-item');
    const items = () => [...list.querySelectorAll('.area-item')];
    let from = items().indexOf(li);
    li.classList.add('dragging');
    h.setPointerCapture(ev.pointerId);
    const startY = ev.clientY;
    let offset = 0;
    const move = (e2) => {
      offset = e2.clientY - startY;
      li.style.transform = `translateY(${offset}px)`;
      const mid = li.getBoundingClientRect().top + li.offsetHeight / 2;
      const its = items();
      const idx = its.indexOf(li);
      const nb = offset > 0 ? its[idx + 1] : its[idx - 1];
      if (nb) {
        const r = nb.getBoundingClientRect();
        const nmid = r.top + r.height / 2;
        if ((offset > 0 && mid > nmid) || (offset < 0 && mid < nmid)) {
          const before = li.getBoundingClientRect().top;
          if (offset > 0) nb.after(li); else nb.before(li);
          const after = li.getBoundingClientRect().top;
          const shift = after - before;
          offset -= shift;
          li.style.transform = `translateY(${offset}px)`;
        }
      }
    };
    const up = () => {
      h.removeEventListener('pointermove', move);
      li.classList.remove('dragging');
      li.style.transform = '';
      const to = items().indexOf(li);
      if (to !== from) {
        const A = S.plan.areas;
        const [x] = A.splice(from, 1);
        A.splice(to, 0, x);
        save();
      }
      rerender();
    };
    h.addEventListener('pointermove', move);
    h.addEventListener('pointerup', up, { once: true });
    h.addEventListener('pointercancel', up, { once: true });
  });
}

// ───── 시작 ─────
const initial = location.hash.slice(1);
S.step = initial && initial !== 'start' && S.started && reachable(initial) ? initial : 'start';
history.replaceState({ step: S.step }, '', '#' + S.step);
render(true);
document.querySelectorAll('.slider').forEach(paintSlider);
const mo = new MutationObserver(() => app.querySelectorAll('.slider').forEach(paintSlider));
mo.observe(app, { childList: true });

// 테스트용 접근
window.__yeonmal = { get S() { return S; }, go, check: () => steps().map((s) => [s.id, s.valid()]).filter((x) => x[1] !== true), steps: () => steps().map((s) => s.id), replaceState: (d) => { replaceState(d); render(true); }, buildPDF, receiptPNG, boardingPNG };

// 바닥글 메일 주소: 누르면 복사(메일 앱이 없는 기기에서 mailto가 빈 창만 띄우던 문제)
document.getElementById('site-foot')?.addEventListener('click', async (ev) => {
  const btn = ev.target.closest('[data-copy]');
  if (!btn) return;
  const text = btn.dataset.copy;
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
    const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select(); try { ok = document.execCommand('copy'); } catch (e2) {} ta.remove();
  }
  const msg = btn.querySelector('.copied');
  msg.textContent = ok ? '복사했어요' : text;
  btn.classList.add('done');
  clearTimeout(btn._t); btn._t = setTimeout(() => btn.classList.remove('done'), 1800);
});
