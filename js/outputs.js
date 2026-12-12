// 영수증, 탑승권, 이미지 저장, PDF
import {
  S, has, t, filled, firstOf, monthEmos, emoName, areaLabel, activeGoals, starGoals, goalSegments, freqText, amountText,
  periodText, dueText, whenText, departText, fmtDate, openDateText, escapeHTML as e,
} from './state.js';
import { QUARTER_LABEL, SEG_LABEL, EMO_GROUPS } from './data.js';
import { ICON } from './ui.js';

// ───── 바코드 (주문번호로 정해지는 막대) ─────
export function barcodeSVG(seed, w = 220, h = 44, color = '#23262b') {
  let x = 0;
  const bars = [];
  let n = 7;
  for (const ch of String(seed) + 'yeonmal') n = (n * 31 + ch.charCodeAt(0)) % 100003;
  const rnd = () => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648; };
  while (x < w) {
    const bw = 1 + Math.floor(rnd() * 3);
    bars.push(`<rect x="${x}" y="0" width="${bw}" height="${h}"/>`);
    x += bw + 1 + Math.floor(rnd() * 3);
  }
  return `<svg class="barcode" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="none" aria-hidden="true"><g fill="${color}">${bars.join('')}</g></svg>`;
}

function bestLearning() {
  const L = S.review.learn;
  const f = filled(L.items);
  if (f.length >= 2 && has((L.items[L.best] || {}).text)) return t(L.items[L.best].text);
  return firstOf(L.items);
}

// ───── 영수증 ─────
export function receiptHTML() {
  const date = fmtDate(S.receiptAt || new Date().toISOString());
  const lines = [0, 1, 2, 3].map((q) => {
    const ms = [0, 1, 2].map((k) => {
      const i = q * 3 + k;
      const m = S.months[i];
      const emos = monthEmos(m).map(emoName).join('·');
      return `<div class="r-line"><span class="r-m">${i + 1}월</span><span class="r-e">${e(emos)}</span><span class="r-t">${e(firstOf(m.events))}</span></div>`;
    }).join('');
    return `${ms}<div class="r-sub"><span>소계</span><span>${e(t(S.quarters[q].name))}</span></div>`;
  }).join('');
  const items = [
    ['뿌듯했던 것', firstOf(S.review.proud.items)],
    ['충전된 것', firstOf(S.review.charge.items)],
    ['방전된 것', firstOf(S.review.drain.items)],
    ['올해의 배움', bestLearning()],
    ['아쉬운 일', firstOf(S.review.regret.items)],
    ['고마운 사람', firstOf(S.review.thanks.items, 'name')],
  ].map(([k, v]) => `<div class="r-kv"><span>${k}</span><span>${e(v)}</span></div>`).join('');
  const word = t(S.finish.word);
  const wcls = word.length <= 2 ? 'w2' : word.length <= 4 ? 'w4' : word.length <= 6 ? 'w6' : 'w8';
  return `<div class="receipt">
    <div class="r-head"><p class="r-title">★ 2026 연말 정산소 ★</p><p>${e(t(S.nickname))} · ${date}</p><p>주문번호 ${e(S.orderNo)}</p></div>
    <div class="r-hr"></div>
    <div class="r-lines">${lines}</div>
    <div class="r-hr"></div>
    ${items}
    <div class="r-hr"></div>
    <div class="r-total"><span>합계</span><span>${e(t(S.finish.sentence))}</span></div>
    <div class="r-stamp-wrap"><div class="r-stamp ${wcls}"><span>${e(word)}</span><i>2026</i></div></div>
    <div class="r-hr"></div>
    <div class="r-note"><p class="r-small">올해 애쓴 나에게</p><p class="r-quote">“${e(t(S.finish.note))}”</p><p class="r-small">올 한 해 수고하셨습니다</p></div>
    <div class="r-bar">${barcodeSVG(S.orderNo)}<p>${e(S.orderNo.replace('-', ''))}</p></div>
  </div>`;
}

// ───── 탑승권 ─────
export function boardingHTML(o = {}) {
  const dest = t(S.plan.dest.word);
  const segs = [0, 1, 2, 3].map((k) => `<div class="p-seg"><span class="pl">구간 ${k + 1}</span><b>${e(t(S.plan.segments[k].name))}</b></div>`).join('');
  const areas = S.plan.areas.map(areaLabel).filter(Boolean).join(' · ');
  const stars = starGoals().map((g) => `<span>${e(t(g.text))}</span>`).join('');
  const dcls = dest.length <= 3 ? 'd3' : dest.length <= 5 ? 'd5' : 'd8';
  return `<div class="pass${o.layout ? ' ' + o.layout : ''}">
    <div class="pass-main">
      <div class="p-top"><span class="p-brand">${ICON.plane}2027 탑승권</span><span class="p-cls">BOARDING PASS</span></div>
      <div class="p-route">
        <div class="p-from"><span class="pl">FROM</span><b>2026 연말 정산소</b></div>
        <span class="p-arrow" aria-hidden="true"><i></i>${ICON.plane}</span>
        <div class="p-to"><span class="pl">TO</span><b class="${dcls}">${e(dest)}</b></div>
      </div>
      <div class="p-grid"><div><span class="pl">승객</span><b>${e(t(S.nickname))}</b></div><div><span class="pl">출발</span><b>${e(departText())}</b></div></div>
      <div class="p-segs">${segs}</div>
      <dl class="p-info">
        <div><dt>들를 지역</dt><dd>${e(areas)}</dd></div>
        ${stars ? `<div><dt>꼭 들를 곳</dt><dd class="p-stars">${stars}</dd></div>` : ''}
        <div><dt>게이트</dt><dd>${e(firstOf(S.plan.first))}</dd></div>
        <div><dt>수하물</dt><dd>${e(firstOf(S.plan.pack))}</dd></div>
      </dl>
    </div>
    <div class="pass-stub">
      <div><span class="pl">목적지</span><b class="stub-dest ${dcls}">${e(dest)}</b></div>
      <div><span class="pl">승객</span><b class="stub-name">${e(t(S.nickname))}</b></div>
      ${barcodeSVG(S.orderNo + dest, 150, 38, '#24323a')}
    </div>
  </div>`;
}

// ───── 캡처 공통 ─────
function stage() {
  let st = document.getElementById('capture-stage');
  if (!st) {
    st = document.createElement('div');
    st.id = 'capture-stage';
    document.body.appendChild(st);
  }
  st.innerHTML = '';
  return st;
}

async function fontsReady(el) {
  void el.offsetHeight;
  try { await document.fonts.ready; } catch (e) {}
  // 글꼴 조각이 늦게 붙는 경우를 위해 한 번 더
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  try { await document.fonts.ready; } catch (e) {}
}

// 복제된 문서의 스타일시트가 다 붙을 때까지 기다림(느린 망에서 표지·영수증이 맨 글자로 찍히던 문제)
function sheetLoaded(link) {
  if (link.sheet) return Promise.resolve();
  return new Promise((res) => {
    const done = () => res();
    link.addEventListener('load', done, { once: true });
    link.addEventListener('error', done, { once: true });
    setTimeout(done, 10000);
  });
}

async function snapOnce(el, bg, scale) {
  const w = el.offsetWidth, h = el.offsetHeight;
  let laidOut = true;
  const canvas = await window.html2canvas(el, {
    scale, backgroundColor: bg, useCORS: true, logging: false,
    onclone: async (doc, clone) => {
      await Promise.all([...doc.querySelectorAll('link[rel="stylesheet"]')].map(sheetLoaded));
      try { await doc.fonts.ready; } catch (e) {}
      const c = clone || doc.getElementById(el.id);
      if (c) laidOut = Math.abs(c.offsetWidth - w) < 3 && Math.abs(c.offsetHeight - h) < 3;
    },
  });
  return { canvas, laidOut };
}

async function snap(el, bg, scale) {
  if (!window.html2canvas) throw new Error('html2canvas 없음');
  let r;
  for (let i = 0; i < 3; i++) {
    r = await snapOnce(el, bg, scale);
    if (r.laidOut) return r.canvas;
    r.canvas.width = r.canvas.height = 0;
    await new Promise((res) => setTimeout(res, 400));
  }
  throw new Error('스타일이 적용되지 않은 채로 찍혔어요');
}

const toBlob = (canvas, type, q) => new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('blob 실패'))), type, q));

export async function receiptPNG() {
  const st = stage();
  st.innerHTML = `<div class="cap cap-night">${receiptHTML()}</div>`;
  const el = st.firstElementChild;
  await fontsReady(el);
  const c = await snap(el, '#151a21', 3);
  const blob = await toBlob(c, 'image/png');
  st.innerHTML = '';
  return blob;
}

export async function boardingPNG(tall) {
  const st = stage();
  st.innerHTML = `<div class="cap cap-day${tall ? ' tall' : ''}">${boardingHTML({ layout: tall ? 'tall' : 'wide' })}</div>`;
  const el = st.firstElementChild;
  await fontsReady(el);
  const c = await snap(el, '#eef3f2', 3);
  const blob = await toBlob(c, 'image/png');
  st.innerHTML = '';
  return blob;
}

// ───── PDF ─────
const R = 'retro', P = 'plan';

function pageShell(cls, label) {
  const pg = document.createElement('div');
  pg.className = `pg ${cls}`;
  pg.innerHTML = `<div class="pg-top"><span>2026 연말 정산소</span><span>${e(label || '')}</span></div><div class="pg-body"></div><div class="pg-foot"></div>`;
  return pg;
}

function flowPages(st, cls, label, head, blocks) {
  let pg = pageShell(cls, label);
  st.appendChild(pg);
  let body = pg.querySelector('.pg-body');
  body.insertAdjacentHTML('beforeend', head);
  for (const b of blocks) {
    body.insertAdjacentHTML('beforeend', b);
    if (body.scrollHeight > body.clientHeight + 2 && body.children.length > 1) {
      const moved = [body.lastElementChild];
      moved[0].remove();
      while (body.lastElementChild && body.lastElementChild.dataset.keep === 'next' && body.children.length > 1) {
        const h = body.lastElementChild; h.remove(); moved.unshift(h);
      }
      pg = pageShell(cls, label);
      st.appendChild(pg);
      body = pg.querySelector('.pg-body');
      body.insertAdjacentHTML('beforeend', `<p class="pg-cont">${e(label)} · 이어서</p>`);
      moved.forEach((m) => body.appendChild(m));
    }
  }
}

const H = (title, sub) => `<div class="pg-h"><h2>${e(title)}</h2>${sub ? `<p>${e(sub)}</p>` : ''}</div>`;
const sec = (title) => `<h3 class="pg-sec" data-keep="next">${e(title)}</h3>`;
const kv = (k, v) => (has(v) ? `<div class="pg-kv"><span>${e(k)}</span><p>${e(t(v))}</p></div>` : '');
const card = (inner, cls = '') => `<div class="pg-card ${cls}">${inner}</div>`;
const more = (v) => (has(v) ? `<div class="pg-more"><span>덧붙이는 말</span><p>${e(t(v))}</p></div>` : '');

function monthBlock(i) {
  const m = S.months[i];
  const emos = monthEmos(m).map((x) => `<span class="pg-chip">${e(emoName(x))}</span>`).join('');
  const sc = m.score === null ? '' : `${m.score > 0 ? '+' : ''}${m.score}`;
  return card(`<div class="pg-mh"><b>${i + 1}월</b>${emos}<span class="pg-score">${sc}</span></div><ul>${filled(m.events).map((x) => `<li>${e(t(x))}</li>`).join('')}</ul>`, 'month');
}

function goalCardPDF(g) {
  const typ = g.type === 'result' ? '끝이 있는 목표 · 도착지' : '계속 이어가는 목표 · 매일 걷는 코스';
  const rows = g.type === 'result'
    ? [['도착 기준', t(g.criterion)], ['마감', dueText(g)]]
    : [['주기', [freqText(g), amountText(g)].filter(Boolean).join(' ')], ['기간', periodText(g)]];
  return card(`<div class="pg-gh">${g.star ? '<span class="pg-star">★ 꼭 들를 곳</span>' : ''}<b>${e(t(g.text))}</b></div>
    <p class="pg-gmeta">${e(typ)} · ${e(g.nature)}</p>
    ${rows.map(([k, v]) => kv(k, v)).join('')}${kv('왜 가고 싶나요', g.reason)}${kv('메모', g.memo)}`, 'goal' + (g.star ? ' star' : ''));
}

export async function buildPDF(onProgress) {
  const { jsPDF } = window.jspdf || {};
  if (!jsPDF) throw new Error('jsPDF 없음');
  const { mountChart } = await import('./chart.js');
  const { routeHTML, chosenQuestions } = await import('./plan.js');
  const st = stage();
  st.classList.add('pdf');
  const written = fmtDate(S.doneAt || new Date().toISOString());
  const nick = t(S.nickname);

  // 1. 표지
  const cover = document.createElement('div');
  cover.className = 'pg cover';
  cover.innerHTML = `<div class="cv-night"><div class="cv-moon"></div><div class="cv-path"></div>
      <p class="cv-k">2026 연말 정산소</p><p class="cv-l">올해의 한 단어</p><p class="cv-w">${e(t(S.finish.word))}</p></div>
    <div class="cv-day"><div class="cv-glow"></div><div class="cv-cloud c1"></div><div class="cv-cloud c2"></div><div class="cv-cloud c3"></div><div class="cv-sun"></div><div class="cv-sea"></div><div class="cv-rglow"></div><div class="cv-rsun"></div><div class="cv-ripple"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="cv-haze"></div>
      <p class="cv-l">2027의 한 단어</p><p class="cv-w">${e(t(S.plan.dest.word))}</p>
      <div class="cv-meta"><p>${e(nick)}</p><p>작성일 ${written}</p></div></div>
    <div class="cv-arrow">${ICON.down}</div>`;
  st.appendChild(cover);

  // 2. 회고 편: 영수증
  const rp = pageShell(R, '회고 편');
  rp.querySelector('.pg-body').innerHTML = `${H('회고 편', '올해의 영수증')}<div class="pg-receipt">${receiptHTML()}</div>`;
  st.appendChild(rp);

  // 3. 올해의 지도
  const mp = pageShell(R, '회고 편');
  mp.querySelector('.pg-body').innerHTML = `${H('올해의 흐름', '월별 점수와 분기 이름')}<div class="pg-chart" id="pdf-year"></div>
    <div class="pg-legend">${EMO_GROUPS.map((g) => `<span><i class="gdot p-${g.id}"></i>${g.label}</span>`).join('')}</div>
    <div class="pg-qnames">${[0, 1, 2, 3].map((q) => `<div><span>${QUARTER_LABEL[q]}</span><b>${e(t(S.quarters[q].name))}</b><p>${e(t(S.quarters[q].line))}</p></div>`).join('')}</div>`;
  st.appendChild(mp);
  mountChart(mp.querySelector('#pdf-year'), { theme: 'paper', labels: true, height: 330, static: true, width: 674 });

  // 4~7. 분기별
  for (let q = 0; q < 4; q++) {
    const qq = S.quarters[q];
    const head = `${H(`${QUARTER_LABEL[q]} · ${t(qq.name)}`, '')}<div class="pg-chart small" data-q="${q}"></div>`;
    const blocks = [
      `<div class="pg-months">${[0, 1, 2].map((k) => monthBlock(q * 3 + k)).join('')}</div>`,
      card(kv('분기 한 줄', qq.line) + kv('분기 이름', qq.name) + kv('가장 크게 달라진 것', qq.change), 'q'),
    ];
    flowPages(st, R, '회고 편', head, blocks);
    const slot = st.querySelector(`.pg-chart[data-q="${q}"]`);
    mountChart(slot, { theme: 'paper', focusQ: q, height: 230, static: true, width: 674 });
  }

  // 돌아보기
  const rv = S.review;
  const itemsWithReason = (arr) => filled(arr).map((x) => card(`<b>${e(t(x.text))}</b>${has(x.reason) ? `<p class="pg-reason">${e(t(x.reason))}</p>` : ''}`, 'item'));
  const L = rv.learn;
  const lf = L.items.map((x, i) => ({ x, i })).filter((o) => has(o.x.text));
  const rvBlocks = [
    sec('뿌듯했던 것'), ...itemsWithReason(rv.proud.items), more(rv.proud.more),
    sec('나를 채워준 것'), ...itemsWithReason(rv.charge.items), more(rv.charge.more),
    sec('나를 닳게 한 것'), ...itemsWithReason(rv.drain.items), more(rv.drain.more),
    sec('올해의 배움'), ...lf.map((o) => card(`<b>${e(t(o.x.text))}</b>${lf.length >= 2 && L.best === o.i ? '<span class="pg-best">가장 큰 배움</span>' : ''}${has(o.x.where) ? `<p class="pg-reason">어디서: ${e(t(o.x.where))}</p>` : ''}`, 'item')), more(L.more),
    sec('아쉬운 일과 다음엔 이렇게'), ...filled(rv.regret.items).map((x) => card(`<div class="pg-pair"><div><span>아쉬웠던 일</span><p>${e(t(x.text))}</p>${has(x.feeling) ? `<p class="pg-reason">그때의 마음: ${e(t(x.feeling))}</p>` : ''}</div><div><span>다음엔 이렇게</span><p>${e(t(x.next))}</p></div></div>`, 'pair')), more(rv.regret.more),
    sec('고마운 사람'), ...filled(rv.thanks.items, 'name').map((x) => card(`<b>${e(t(x.name))}</b>${has(x.reason) ? `<p class="pg-reason">${e(t(x.reason))}</p>` : ''}`, 'item')), more(rv.thanks.more),
  ].filter(Boolean);
  flowPages(st, R, '회고 편', H('돌아보기', ''), rvBlocks);

  // 비우기 + 마무리
  const em = (arr) => filled(arr).map((x) => card(`<b>${e(t(x.text))}</b>${x.kind ? `<span class="pg-chip">${e(x.kind)}</span>` : ''}${has(x.reason) ? `<p class="pg-reason">${e(t(x.reason))}</p>` : ''}`, 'item'));
  const F = S.finish;
  flowPages(st, R, '회고 편', H('비우기', ''), [
    sec('버리고 간 것'), ...em(S.empty.drop), sec('챙겨갈 것'), ...em(S.empty.keep),
    sec('마무리'), card(kv('올해 한 문장', F.sentence) + kv('올해 한 단어', F.word) + kv('나에게 한마디', F.note), 'fin'),
  ]);

  // 계획 편: 탑승권
  const bp = pageShell(P, '계획 편');
  bp.querySelector('.pg-body').innerHTML = `${H('계획 편', '2027 탑승권')}<div class="pg-pass">${boardingHTML({ layout: 'wide' })}</div>`;
  st.appendChild(bp);

  // 목적지와 지역 + 여정
  const pl = S.plan;
  const areaBlocks = [
    sec('목적지'), card(`<b class="pg-dest">${e(t(pl.dest.word))}</b>${has(pl.dest.reason) ? `<p class="pg-reason">${e(t(pl.dest.reason))}</p>` : ''}`, 'item'),
    sec('들를 지역'), ...pl.areas.map((a, i) => card(`<b>${i + 1}. ${e(areaLabel(a))}</b>${has(a.reason) ? `<p class="pg-reason">${e(t(a.reason))}</p>` : ''}`, 'item')),
    sec('지나칠 지역'), ...pl.pass.map((a) => card(`<b>${e(areaLabel(a))}</b>${has(a.reason) ? `<p class="pg-reason">${e(t(a.reason))}</p>` : ''}`, 'item')),
  ];
  const journey = [];
  pl.areas.forEach((a) => {
    journey.push(sec(`여정 · ${areaLabel(a)}`));
    pl.goals.filter((g) => g.areaId === a.id && has(g.text)).forEach((g) => journey.push(goalCardPDF(g)));
  });
  flowPages(st, P, '계획 편', H('목적지와 여정', ''), [...areaBlocks, ...journey]);

  // 노선도
  const rtp = pageShell(P, '계획 편');
  rtp.querySelector('.pg-body').innerHTML = `${H('2027 노선도', '이 길을 따라 한 해를 걸어가요.')}${routeHTML({ cls: 'pg-route' })}`;
  st.appendChild(rtp);

  // 첫걸음, 막히면, 매일, 짐
  const goalName = (id) => { const g = pl.goals.find((x) => x.id === id); return g ? t(g.text) : ''; };
  const firsts = filled(pl.first).map((x) => card(`<b>${e(t(x.text))}</b>${x.when ? `<span class="pg-chip">${e(whenText(x.when))}</span>` : ''}${goalName(x.goalId) ? `<p class="pg-reason">${e(goalName(x.goalId))}의 첫걸음</p>` : ''}`, 'item'));
  const blocks2 = pl.blocks.filter((b) => b.chip && has(b.then)).map((b) => card(`<div class="pg-pair"><div><span>${e(b.chip === 'custom' ? t(b.custom) : b.chip)}</span><p>${e(t(b.text))}</p></div><div><span>그럴 땐 이렇게</span><p>${e(t(b.then))}</p></div></div>`, 'pair'));
  const daily = pl.daily.filter((r) => r.when && (r.goalId === 'custom' ? has(r.text) : goalName(r.goalId))).map((r) => card(`<b>${e(r.goalId === 'custom' ? t(r.text) : goalName(r.goalId))}</b><span class="pg-chip">${e(r.when === 'custom' ? t(r.whenCustom) : r.when)}</span>${has(r.after) ? `<p class="pg-reason">${e(t(r.after))}</p>` : ''}`, 'item'));
  const pack = pl.pack.filter((r) => r.kind && has(r.text)).map((r) => card(`<b>${e(t(r.text))}</b><span class="pg-chip">${e(r.kind === 'custom' ? t(r.custom) : r.kind)}</span>${has(r.when) ? `<p class="pg-reason">${e(t(r.when))}</p>` : ''}`, 'item'));
  flowPages(st, P, '계획 편', H('출발 준비', ''), [sec('출발 첫걸음'), ...firsts, sec('길이 막히면'), ...blocks2, sec('매일 걷는 길'), ...daily, sec('짐 챙기기'), ...pack]);

  // 엽서: 봉투 + 안쪽
  const env = document.createElement('div');
  env.className = 'pg letter env-page';
  env.innerHTML = `<div class="big-env"><svg class="be-flap" viewBox="0 0 600 210" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="bf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1ece1"/><stop offset="1" stop-color="#e8e0d0"/></linearGradient></defs><path d="M0 0H600L300 206Z" fill="url(#bf)" stroke="#dcd2bf" stroke-width="1"/></svg><div class="be-seal"><svg class="be-wax" viewBox="0 0 120 120" aria-hidden="true"><defs><filter id="wax" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feColorMatrix type="luminanceToAlpha" result="h0"/><feGaussianBlur in="h0" stdDeviation="1.1" result="h"/><feDiffuseLighting in="h" surfaceScale="5" diffuseConstant="1.15" lighting-color="#fff" result="d"><feDistantLight azimuth="235" elevation="52"/></feDiffuseLighting><feFlood flood-color="#7f1b16" result="c"/><feComposite in="c" in2="d" operator="arithmetic" k1=".72" k2=".34" result="s"/><feSpecularLighting in="h" surfaceScale="5" specularConstant=".75" specularExponent="26" lighting-color="#ffcdc2" result="sp"><feDistantLight azimuth="235" elevation="52"/></feSpecularLighting><feComposite in="s" in2="sp" operator="arithmetic" k2="1" k3=".55" result="t"/><feComposite in="t" in2="SourceAlpha" operator="in"/></filter><filter id="waxsh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter></defs><path d="M117.0 60.0C117.0 62.9 115.8 66.0 114.6 68.6C113.3 71.3 111.0 73.6 109.6 76.1C108.2 78.6 107.3 81.0 106.3 83.6C105.3 86.2 104.7 89.1 103.5 91.6C102.3 94.1 100.7 96.7 98.8 98.8C97.0 101.0 94.8 103.1 92.4 104.6C90.0 106.2 87.2 107.1 84.5 108.1C81.9 109.2 79.2 110.1 76.5 110.8C73.8 111.5 71.0 112.0 68.3 112.3C65.5 112.7 62.8 112.2 60.0 112.7C57.2 113.1 54.2 114.7 51.3 114.9C48.4 115.1 45.1 115.0 42.5 113.9C39.8 112.8 37.4 110.6 35.3 108.5C33.2 106.4 32.1 103.1 30.1 101.2C28.0 99.3 25.5 98.4 23.0 97.0C20.5 95.6 17.1 94.7 14.9 92.8C12.7 90.8 11.1 88.1 10.0 85.5C8.9 82.8 8.6 79.7 8.2 76.8C7.7 74.0 7.5 71.1 7.4 68.3C7.2 65.5 7.3 62.8 7.3 60.0C7.2 57.2 7.0 54.4 7.2 51.6C7.4 48.9 8.1 46.1 8.7 43.3C9.3 40.5 9.6 37.5 10.6 34.8C11.7 32.2 13.3 29.5 15.2 27.4C17.1 25.3 19.7 23.6 22.2 22.2C24.6 20.7 27.7 20.3 30.0 18.7C32.3 17.1 33.7 14.6 35.8 12.4C37.8 10.3 39.9 7.3 42.5 6.0C45.0 4.7 48.3 4.3 51.2 4.4C54.1 4.5 57.2 5.7 60.0 6.4C62.8 7.0 65.4 8.1 68.1 8.6C70.9 9.0 73.8 8.4 76.6 9.0C79.3 9.5 82.0 10.6 84.6 11.7C87.3 12.7 89.9 13.9 92.4 15.4C94.8 16.9 97.4 18.6 99.3 20.7C101.2 22.8 102.8 25.5 103.9 28.1C105.1 30.7 105.6 33.7 106.4 36.3C107.3 39.0 107.6 41.6 108.8 44.1C110.1 46.6 112.8 48.8 114.1 51.4C115.5 54.1 116.9 57.1 117.0 60.0Z" fill="#3a0d08" opacity=".26" transform="translate(1.5 3)" filter="url(#waxsh)"/><g filter="url(#wax)"><path d="M117.0 60.0C117.0 62.9 115.8 66.0 114.6 68.6C113.3 71.3 111.0 73.6 109.6 76.1C108.2 78.6 107.3 81.0 106.3 83.6C105.3 86.2 104.7 89.1 103.5 91.6C102.3 94.1 100.7 96.7 98.8 98.8C97.0 101.0 94.8 103.1 92.4 104.6C90.0 106.2 87.2 107.1 84.5 108.1C81.9 109.2 79.2 110.1 76.5 110.8C73.8 111.5 71.0 112.0 68.3 112.3C65.5 112.7 62.8 112.2 60.0 112.7C57.2 113.1 54.2 114.7 51.3 114.9C48.4 115.1 45.1 115.0 42.5 113.9C39.8 112.8 37.4 110.6 35.3 108.5C33.2 106.4 32.1 103.1 30.1 101.2C28.0 99.3 25.5 98.4 23.0 97.0C20.5 95.6 17.1 94.7 14.9 92.8C12.7 90.8 11.1 88.1 10.0 85.5C8.9 82.8 8.6 79.7 8.2 76.8C7.7 74.0 7.5 71.1 7.4 68.3C7.2 65.5 7.3 62.8 7.3 60.0C7.2 57.2 7.0 54.4 7.2 51.6C7.4 48.9 8.1 46.1 8.7 43.3C9.3 40.5 9.6 37.5 10.6 34.8C11.7 32.2 13.3 29.5 15.2 27.4C17.1 25.3 19.7 23.6 22.2 22.2C24.6 20.7 27.7 20.3 30.0 18.7C32.3 17.1 33.7 14.6 35.8 12.4C37.8 10.3 39.9 7.3 42.5 6.0C45.0 4.7 48.3 4.3 51.2 4.4C54.1 4.5 57.2 5.7 60.0 6.4C62.8 7.0 65.4 8.1 68.1 8.6C70.9 9.0 73.8 8.4 76.6 9.0C79.3 9.5 82.0 10.6 84.6 11.7C87.3 12.7 89.9 13.9 92.4 15.4C94.8 16.9 97.4 18.6 99.3 20.7C101.2 22.8 102.8 25.5 103.9 28.1C105.1 30.7 105.6 33.7 106.4 36.3C107.3 39.0 107.6 41.6 108.8 44.1C110.1 46.6 112.8 48.8 114.1 51.4C115.5 54.1 116.9 57.1 117.0 60.0Z" fill="#fff"/><path d="M84 10c6-2 11 2 10 7s-8 6-12 3-4-9 2-10z" fill="#fff"/><circle cx="60" cy="60" r="41" fill="#8a8a8a"/><circle cx="60" cy="60" r="41" fill="none" stroke="#e2e2e2" stroke-width="1.6"/><circle cx="60" cy="60" r="37.6" fill="none" stroke="#b5b5b5" stroke-width=".7"/><g fill="#b8b8b8"><circle cx="94.60" cy="60.00" r=".9"/><circle cx="94.17" cy="65.41" r=".9"/><circle cx="92.91" cy="70.69" r=".9"/><circle cx="90.83" cy="75.71" r=".9"/><circle cx="87.99" cy="80.34" r=".9"/><circle cx="84.47" cy="84.47" r=".9"/><circle cx="80.34" cy="87.99" r=".9"/><circle cx="75.71" cy="90.83" r=".9"/><circle cx="70.69" cy="92.91" r=".9"/><circle cx="65.41" cy="94.17" r=".9"/><circle cx="60.00" cy="94.60" r=".9"/><circle cx="54.59" cy="94.17" r=".9"/><circle cx="49.31" cy="92.91" r=".9"/><circle cx="44.29" cy="90.83" r=".9"/><circle cx="39.66" cy="87.99" r=".9"/><circle cx="35.53" cy="84.47" r=".9"/><circle cx="32.01" cy="80.34" r=".9"/><circle cx="29.17" cy="75.71" r=".9"/><circle cx="27.09" cy="70.69" r=".9"/><circle cx="25.83" cy="65.41" r=".9"/><circle cx="25.40" cy="60.00" r=".9"/><circle cx="25.83" cy="54.59" r=".9"/><circle cx="27.09" cy="49.31" r=".9"/><circle cx="29.17" cy="44.29" r=".9"/><circle cx="32.01" cy="39.66" r=".9"/><circle cx="35.53" cy="35.53" r=".9"/><circle cx="39.66" cy="32.01" r=".9"/><circle cx="44.29" cy="29.17" r=".9"/><circle cx="49.31" cy="27.09" r=".9"/><circle cx="54.59" cy="25.83" r=".9"/><circle cx="60.00" cy="25.40" r=".9"/><circle cx="65.41" cy="25.83" r=".9"/><circle cx="70.69" cy="27.09" r=".9"/><circle cx="75.71" cy="29.17" r=".9"/><circle cx="80.34" cy="32.01" r=".9"/><circle cx="84.47" cy="35.53" r=".9"/><circle cx="87.99" cy="39.66" r=".9"/><circle cx="90.83" cy="44.29" r=".9"/><circle cx="92.91" cy="49.31" r=".9"/><circle cx="94.17" cy="54.59" r=".9"/></g><circle cx="60" cy="60" r="31.6" fill="none" stroke="#b5b5b5" stroke-width=".7"/></g></svg><span>2027</span></div>
    <p class="be-to">${openDateText()}에 열어보세요</p><p class="be-from">보내는 사람 · 2026의 ${e(nick)}</p></div>`;
  st.appendChild(env);
  const qs = chosenQuestions();
  const lines = qs.length >= 3 ? 5 : qs.length === 2 ? 9 : 18;
  const inside = document.createElement('div');
  inside.className = 'pg letter inside';
  inside.innerHTML = `<div class="li-top"><span>${written} 작성</span><span>2027 · ${e(t(pl.dest.word))}</span></div>
    ${qs.map((x) => `<div class="li-q"><p>${e(x)}</p>${'<i></i>'.repeat(lines)}</div>`).join('')}
    <p class="li-foot">2027년 12월 31일의 내가 직접 써보세요.</p>`;
  st.appendChild(inside);

  // 쪽 번호
  const pages = [...st.querySelectorAll('.pg')];
  pages.forEach((p, i) => { const f = p.querySelector('.pg-foot'); if (f) f.textContent = String(i + 1); });
  // 모든 쪽 왼쪽 아래(쪽 번호보다 아래)에 저작권 표시
  pages.forEach((p) => { const c = document.createElement('p'); c.className = 'pg-cr'; c.innerHTML = '<span>© 김예인. All rights reserved.</span>' + '<b>Contact</b><span>yigim001@gmail.com</span>'; p.appendChild(c); });

  // 영수증·탑승권이 쪽보다 크면 줄이기
  for (const box of st.querySelectorAll('.pg-receipt, .pg-pass')) {
    const body = box.closest('.pg-body');
    const avail = body.clientHeight - (box.offsetTop - body.offsetTop) - 8;
    const inner = box.firstElementChild;
    const s1 = Math.min(1, avail / inner.offsetHeight, box.clientWidth / inner.offsetWidth);
    if (s1 < 1) { inner.style.transform = `scale(${s1})`; inner.style.transformOrigin = 'top center'; }
  }

  await fontsReady(st);
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
  for (let i = 0; i < pages.length; i++) {
    if (onProgress) onProgress(i, pages.length);
    const bg = getComputedStyle(pages[i]).backgroundColor || '#fbfaf7';
    const c = await snap(pages[i], bg, 2);
    const img = c.toDataURL('image/jpeg', 0.9);
    if (i) pdf.addPage();
    pdf.addImage(img, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    c.width = c.height = 0;
    await new Promise((r) => setTimeout(r, 0));
  }
  pdf.setProperties({ title: `2026 연말 정산소 · ${nick}`, creator: '2026 연말 정산소' });
  const blob = pdf.output('blob');
  st.innerHTML = '';
  st.classList.remove('pdf');
  return { blob, pages: pages.length };
}
