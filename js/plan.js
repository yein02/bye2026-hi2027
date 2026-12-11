// 연결 화면 + 계획 편 (낮) + 탑승권
import {
  S, has, t, filled, firstOf, monthEmos, emoName, areaLabel, activeGoals, goalsOfArea, habitGoals, starGoals,
  goalSegments, goalLine, freqText, amountText, periodText, dueText, whenText, openDateText, escapeHTML as e,
} from './state.js';
import { AREA_CHIPS, NATURE_CHIPS, UNIT_CHIPS, BLOCK_CHIPS, WHEN_CHIPS, PACK_CHIPS, POST_FIXED, SEG_LABEL, QUARTER_LABEL, WEEK_LABEL } from './data.js';
import { field, chip, chipSelect, rows, optional, q, needHint, list, refBlock, ICON } from './ui.js';
import { boardingHTML } from './outputs.js';
import { bagSVG } from './retro.js';

// 받침 따라 조사
export function pp(word, a, b) {
  const w = t(word);
  const c = w.charCodeAt(w.length - 1);
  if (c >= 0xac00 && c <= 0xd7a3) {
    const jong = (c - 0xac00) % 28;
    if (a === '으로') return jong && jong !== 8 ? '으로' : '로';
    return jong ? a : b;
  }
  return a === '으로' ? '(으)로' : `${a}(${b})`;
}
const cut = (s, n = 28) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

// ───── 연결 화면 ─────
const bridge = {
  id: 'bridge', chapter: 'bridge', title: '2027로 출발', theme: 'dawn', hideNav: true, wide: true,
  render() {
    const keep = filled(S.empty.keep).map((x) => t(x.text));
    return `<div class="bridge">
      <div class="bridge-stage" aria-hidden="true">
        <div class="mini-receipt"><i></i><i></i><i></i><i></i><i></i></div>
        <svg class="wallet" viewBox="0 0 120 104">
          <ellipse cx="60" cy="99" rx="50" ry="4" fill="#000" opacity=".12"/>
          <rect x="15" y="26" width="96" height="66" rx="9" fill="#5b4132"/>
          <g transform="rotate(-7 52 28)"><rect x="24" y="12" width="56" height="34" rx="3" fill="#f3f2ee"/><rect x="24" y="19" width="56" height="5" fill="#3a93a8" opacity=".75"/><rect x="30" y="31" width="18" height="3" rx="1" fill="#b8afa2"/></g>
          <rect x="7" y="34" width="98" height="62" rx="9" fill="#7a5843"/>
          <path d="M16 34h80a9 9 0 0 1 9 9v2H7v-2a9 9 0 0 1 9-9z" fill="#fff" opacity=".08"/>
          <rect x="12" y="39" width="88" height="52" rx="6" fill="none" stroke="#e9d5c0" stroke-opacity=".55" stroke-width="1" stroke-dasharray="2.5 2.5"/>
          <rect x="66" y="53" width="46" height="24" rx="12" fill="#5b4132"/>
          <rect x="69" y="56" width="40" height="18" rx="9" fill="none" stroke="#e9d5c0" stroke-opacity=".45" stroke-width=".9" stroke-dasharray="2 2"/>
          <circle cx="78" cy="65" r="4.2" fill="#c9a57e"/><circle cx="78" cy="65" r="1.8" fill="#8a6a4c"/>
          <path d="M7 86v1a9 9 0 0 0 9 9h80a9 9 0 0 0 9-9v-1" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="2"/>
        </svg>
      </div>
      <div class="board" role="img" aria-label="출발 전광판: 2027, 목적지 미정">
        <div class="board-row"><span class="bl">DEPARTURE</span><span class="flap" data-text="2027"></span></div>
        <div class="board-row"><span class="bl">목적지</span><span class="flap" data-text="미정"></span></div>
      </div>
      <div class="bridge-text">
        <h1>정산 끝. 이제 2027로 출발해요.</h1>
        <div class="bag-preview">${bagSVG()}<ul class="tags">${keep.map((x) => `<li>${e(x)}</li>`).join('')}</ul></div>
        <p>올해의 영수증은 잘 보관할게요.<br>챙겨가기로 한 것들은 가방에 넣어뒀어요.<br>이제 내년 여행을 계획해볼까요?</p>
        <p class="hint">입력한 내용은 자동으로 저장돼요.</p>
        <button type="button" class="btn primary" data-act="next">출발하기</button>
      </div>
    </div>`;
  },
  valid: () => true,
};

// ───── 계획-1 목적지 ─────
const pDest = {
  id: 'p-dest', chapter: 'dest', title: '목적지 정하기', theme: 'day', group: '목적지·지역',
  render() {
    return `<header class="sh"><h1>2027의 목적지를<br>한 단어로 정한다면?</h1>
        <p class="guide-note">내년에 나는 어떤 사람이고 싶나요? 어떤 느낌의 한 해이길 바라나요?</p></header>
      <section class="blk">${field('plan.dest.word', { single: true, placeholder: '한 단어', maxlength: 8, big: true, aria: '목적지 한 단어' })}<p class="hint">여덟 글자까지 적을 수 있어요.</p></section>
      <section class="blk">${optional('plan.dest.reason', '이유 한 줄', '이 단어를 고른 이유')}</section>${needHint()}`;
  },
  ref() {
    return refBlock('올해 한 문장', list([t(S.finish.sentence)])) + refBlock('올해 한 단어', list([t(S.finish.word)]))
      + refBlock('챙겨갈 것', list(filled(S.empty.keep).map((x) => t(x.text))))
      + refBlock('버리고 갈 것', list(filled(S.empty.drop).map((x) => t(x.text))));
  },
  valid: () => has(S.plan.dest.word) || '목적지를 한 단어로 적어주세요',
};

// ───── 계획-2 들를 지역 / 지나칠 지역 ─────
const pAreas = {
  id: 'p-areas', chapter: 'dest', title: '들를 지역과 지나칠 지역', theme: 'day', group: '목적지·지역',
  render() {
    const P = S.plan;
    const sel = new Set(P.areas.map((a) => a.id));
    const pas = new Set(P.pass.map((a) => a.id));
    const visit = AREA_CHIPS.map((c) => chip(c.label, { on: sel.has(c.id), data: { act: 'area', id: c.id } })).join('');
    const ordered = P.areas.map((a, i) => `<li class="area-item" data-idx="${i}">
        <span class="handle" data-drag="${i}" aria-hidden="true">${ICON.grip}</span>
        <div class="area-body"><b>${e(areaLabel(a) || '직접 추가')}</b>
          ${a.custom ? field(`plan.areas.${i}.label`, { single: true, placeholder: '지역 이름', maxlength: 10, cls: 'in-sub' }) : ''}
          ${field(`plan.areas.${i}.reason`, { placeholder: '고른 이유 (선택)', cls: 'in-sub' })}</div>
        <div class="area-ctl">
          <button type="button" class="mini" data-act="areaMove" data-idx="${i}" data-dir="-1" aria-label="위로"${i === 0 ? ' disabled' : ''}>${ICON.up}</button>
          <button type="button" class="mini" data-act="areaMove" data-idx="${i}" data-dir="1" aria-label="아래로"${i === P.areas.length - 1 ? ' disabled' : ''}>${ICON.down}</button>
          <button type="button" class="mini" data-act="areaDel" data-list="areas" data-idx="${i}" aria-label="빼기">${ICON.x}</button>
        </div></li>`).join('');
    const passChips = AREA_CHIPS.filter((c) => !sel.has(c.id)).map((c) => chip(c.label, { on: pas.has(c.id), data: { act: 'pass', id: c.id } })).join('');
    const passList = P.pass.map((a, i) => `<li class="area-item">
        <div class="area-body"><b>${e(areaLabel(a) || '직접 추가')}</b>
          ${a.custom ? field(`plan.pass.${i}.label`, { single: true, placeholder: '지역 이름', maxlength: 10, cls: 'in-sub' }) : ''}
          ${field(`plan.pass.${i}.reason`, { placeholder: '이유 한 줄 (선택)', cls: 'in-sub' })}</div>
        <div class="area-ctl"><button type="button" class="mini" data-act="areaDel" data-list="pass" data-idx="${i}" aria-label="빼기">${ICON.x}</button></div></li>`).join('');
    return `<header class="sh"><h1>들를 지역, 지나칠 지역</h1></header>
      <section class="blk">${q('내년에 들를 지역을 3~4곳 골라주세요.', '고른 뒤 끌어서 먼저 들를 곳을 위로 올려보세요.')}
        <div class="chips">${visit}${chip('직접 추가', { cls: 'ghost-chip', data: { act: 'areaCustom', list: 'areas' } })}</div>
        ${P.areas.length ? `<ol class="area-list" data-sortable="areas">${ordered}</ol>` : ''}</section>
      <section class="blk">${q('고르지 않은 지역 중, 내년엔 일부러 힘을 빼고 지나칠 곳은?')}
        <div class="chips">${passChips}${chip('직접 추가', { cls: 'ghost-chip', data: { act: 'areaCustom', list: 'pass' } })}</div>
        ${P.pass.length ? `<ul class="area-list">${passList}</ul>` : ''}</section>${needHint()}`;
  },
  ref() {
    const kinds = [...new Set([...S.empty.drop, ...S.empty.keep].map((x) => x.kind).filter(Boolean))];
    return refBlock('나를 채워준 것', list(filled(S.review.charge.items).map((x) => t(x.text))))
      + refBlock('나를 닳게 한 것', list(filled(S.review.drain.items).map((x) => t(x.text))))
      + refBlock('올해의 배움', list(filled(S.review.learn.items).map((x) => t(x.text))))
      + (kinds.length ? refBlock('비우기에서 고른 종류', `<div class="chips small">${kinds.map((k) => `<span class="mini-chip">${e(k)}</span>`).join('')}</div>`) : '');
  },
  valid() {
    const P = S.plan;
    if (P.areas.length < 3) return '들를 지역을 세 곳 이상 골라주세요';
    if (P.areas.some((a) => a.custom && !has(a.label))) return '직접 추가한 지역 이름을 적어주세요';
    if (!P.pass.length) return '지나칠 지역을 한 곳 골라주세요';
    if (P.pass.some((a) => a.custom && !has(a.label))) return '직접 추가한 지역 이름을 적어주세요';
    return true;
  },
};

// ───── 계획-3 여정 짜기 (지역마다) ─────
export function goalValid(g) {
  if (!has(g.text)) return '무엇을 할지 적어주세요';
  if (!g.type) return '목표의 형태를 골라주세요';
  if (!g.nature) return '길의 성격을 골라주세요';
  if (g.type === 'result') {
    if (!has(g.criterion)) return '도착 기준을 적어주세요';
    if (!g.dueQ) return '마감 분기를 골라주세요';
  } else {
    if (!g.freq.kind) return '주기를 골라주세요';
    if (g.freq.kind === 'etc' && !has(g.freq.etc)) return '주기를 직접 적어주세요';
    if (!g.period.kind) return '기간을 골라주세요';
    if (g.period.kind === 'q' && !g.period.qs.length) return '기간에 들어갈 분기를 골라주세요';
  }
  return true;
}

function goalCard(g, n, canDel) {
  const gi = S.plan.goals.indexOf(g);
  const p = `plan.goals.${gi}`;
  const starCount = starGoals().length;
  let body = '';
  if (g.type === 'result') {
    const months = g.dueQ ? [0, 1, 2].map((k) => (g.dueQ - 1) * 3 + k + 1) : [];
    body = `<div class="gf"><span class="gl">이렇게 되면 도착이에요</span>${field(p + '.criterion', { placeholder: '예: 토익 800점' })}</div>
      <div class="gf"><span class="gl">마감</span>${chipSelect(p + '.dueQ', [1, 2, 3, 4].map((x) => ({ value: x, label: `${x}분기` })), { cls: 'small' })}
      ${months.length ? `<div class="chips small sub-chips"><span class="sub-l">필요하면 월도 골라요</span>${months.map((m) => chip(`${m}월`, { on: g.dueM === m, data: { act: 'set', path: p + '.dueM', val: String(m), toggle: '1' } })).join('')}</div>` : ''}</div>`;
  } else if (g.type === 'habit') {
    const f = g.freq;
    const per = g.period;
    body = `<div class="gf"><span class="gl">주기</span>${chipSelect(p + '.freq.kind', [{ value: 'daily', label: '매일' }, { value: 'week', label: '주 n회' }, { value: 'month', label: '월 n회' }, { value: 'etc', label: '기타' }], { cls: 'small' })}
        ${f.kind === 'week' || f.kind === 'month' ? `<div class="stepper"><button type="button" class="mini" data-act="freqN" data-path="${p}.freq.n" data-d="-1" aria-label="줄이기">${ICON.minus}</button><span>${f.kind === 'week' ? '주' : '월'} <b>${f.n}</b>회</span><button type="button" class="mini" data-act="freqN" data-path="${p}.freq.n" data-d="1" aria-label="늘리기">${ICON.plus}</button></div>` : ''}
        ${f.kind === 'etc' ? field(p + '.freq.etc', { single: true, placeholder: '예: 격주, 평일만', cls: 'in-sub' }) : ''}</div>
      <div class="gf"><span class="gl">한 번에 얼마나 <i>(선택)</i></span><div class="amount">
        <input class="in in-num" type="text" inputmode="decimal" data-path="${p}.amount.num" value="${e(g.amount.num)}" placeholder="숫자" aria-label="양">
        ${chipSelect(p + '.amount.unit', [...UNIT_CHIPS, { value: 'custom', label: '직접 입력' }], { cls: 'small', toggle: true })}
        ${g.amount.unit === 'custom' ? field(p + '.amount.custom', { single: true, placeholder: '단위', maxlength: 6, cls: 'in-sub in-unit' }) : ''}</div></div>
      <div class="gf"><span class="gl">기간</span>${chipSelect(p + '.period.kind', [{ value: 'year', label: '연중' }, { value: 'h1', label: '상반기' }, { value: 'h2', label: '하반기' }, { value: 'q', label: '분기 고르기' }, { value: 'custom', label: '직접 설정' }], { cls: 'small' })}
        ${per.kind === 'q' ? `<div class="chips small sub-chips">${[0, 1, 2, 3].map((x) => chip(`${x + 1}분기`, { on: per.qs.includes(x), data: { act: 'periodQ', path: p + '.period.qs', q: x } })).join('')}</div>` : ''}
        ${per.kind === 'custom' ? `<div class="range">${monthSel(p + '.period.from', per.from)}<span>월부터</span>${monthSel(p + '.period.to', per.to)}<span>월까지</span></div>` : ''}</div>`;
  }
  const v = goalValid(g);
  return `<article class="goal${g.star ? ' starred' : ''}">
    <div class="goal-h"><span class="goal-n">목표 ${n}</span>
      <button type="button" class="star${g.star ? ' on' : ''}" data-act="star" data-id="${g.id}" aria-pressed="${g.star}"${!g.star && starCount >= 3 ? ' data-full="1"' : ''}>★ 꼭 들를 곳</button>
      ${canDel ? `<button type="button" class="row-del" data-act="delGoal" data-id="${g.id}" aria-label="목표 지우기">${ICON.x}</button>` : ''}</div>
    <div class="gf"><span class="gl">무엇을</span>${field(p + '.text', { placeholder: '예: 영어 회화' })}</div>
    <div class="gf"><span class="gl">형태</span><div class="type-btns">
      <button type="button" class="type${g.type === 'result' ? ' on' : ''}" data-act="set" data-path="${p}.type" data-val='"result"'><b>끝이 있는 목표</b><span>도착지</span></button>
      <button type="button" class="type${g.type === 'habit' ? ' on' : ''}" data-act="set" data-path="${p}.type" data-val='"habit"'><b>계속 이어가는 목표</b><span>매일 걷는 코스</span></button></div></div>
    <div class="gf"><span class="gl">성격</span>${chipSelect(p + '.nature', NATURE_CHIPS, { cls: 'small' })}</div>
    ${body}
    <details class="opt"${g.reason || g.memo ? ' open' : ''}><summary>왜 가고 싶나요? · 메모 <span class="muted">(선택)</span></summary>
      ${field(p + '.reason', { placeholder: '이유 한 줄' })}${field(p + '.memo', { placeholder: '메모', multi: true })}</details>
    <p class="preview"><span>이렇게 기록돼요</span><b data-preview="${g.id}">${e(goalLine(g))}</b></p>
    ${v !== true ? '' : ''}
  </article>`;
}
function monthSel(path, val) {
  return `<select class="sel" data-path="${path}" data-num="1" aria-label="월">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}"${val === i + 1 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select>`;
}

function goalScreen(ai) {
  return {
    id: 'p-goal-' + ai, chapter: 'journey', theme: 'day', group: '여정 짜기',
    get title() { const a = S.plan.areas[ai]; return a ? `${areaLabel(a)} 여정` : '여정 짜기'; },
    render() {
      const a = S.plan.areas[ai];
      const gs = goalsOfArea(a.id);
      return `<header class="sh"><h1>${e(areaLabel(a))}</h1><p class="sub">${['첫', '두', '세', '네'][ai]} 번째로 들를 지역이에요. 이곳에서 가고 싶은 길을 세 개까지 적어보세요.</p></header>
        <div class="goals">${gs.map((g, i) => goalCard(g, i + 1, gs.length > 1)).join('')}</div>
        <div class="goal-add">
          ${gs.length < 3 ? `<button type="button" class="add" data-act="addGoal" data-area="${a.id}">${ICON.plus}목표 하나 더</button>` : ''}
          ${filled(S.empty.keep).length && gs.length < 3 ? `<button type="button" class="pick" data-act="importKeep" data-area="${a.id}">올해 챙겨가기로 한 것에서 가져오기</button>` : ''}
        </div>${needHint()}`;
    },
    ref() {
      const a = S.plan.areas[ai];
      return (has(a.reason) ? refBlock('이 지역을 고른 이유', list([t(a.reason)])) : '')
        + refBlock('챙겨갈 것', list(filled(S.empty.keep).map((x) => t(x.text))))
        + refBlock('나를 채워준 것', list(filled(S.review.charge.items).map((x) => t(x.text))))
        + refBlock('올해의 배움', list(filled(S.review.learn.items).map((x) => t(x.text))));
    },
    valid() {
      const a = S.plan.areas[ai];
      const gs = goalsOfArea(a.id);
      if (!gs.length) return '목표를 하나 적어주세요';
      for (const g of gs) { const v = goalValid(g); if (v !== true) return v; }
      return true;
    },
  };
}

// ───── 계획-4 구간 나누기 ─────
function placed(k) { return activeGoals().filter((g) => has(g.text) && goalSegments(g).includes(k)); }
function goalMeta(g) {
  if (g.type === 'result') return [has(g.criterion) ? `도착: ${t(g.criterion)}` : '', dueText(g)].filter(Boolean).join(' · ');
  return [[freqText(g), amountText(g)].filter(Boolean).join(' '), periodText(g)].filter(Boolean).join(' · ');
}
function goalItem(g) {
  return `<li class="gitem${g.star ? ' gstar' : ''}">${g.star ? '<i class="st">★</i>' : ''}<b>${e(t(g.text))}</b><span>${e(goalMeta(g))}</span></li>`;
}

function segScreen(k) {
  return {
    id: 'p-seg' + k, chapter: 'segment', title: SEG_LABEL[k], theme: 'day', group: '구간 나누기', refOpen: true, refFirst: true,
    render() {
      const p = `plan.segments.${k}`;
      return `<header class="sh"><h1>${SEG_LABEL[k]}</h1></header>
        <section class="blk">${q('이 구간의 이름을 붙여주세요.')}${field(p + '.name', { single: true, placeholder: '예: 시동 거는 봄', maxlength: 16 })}</section>
        <section class="blk">${q('이 구간에서 가장 해내고 싶은 것은?')}${field(p + '.want', { placeholder: '가장 해내고 싶은 것' })}</section>${needHint()}`;
    },
    ref() {
      const gs = placed(k);
      const lastQ = S.quarters[k];
      const emos = [0, 1, 2].flatMap((x) => monthEmos(S.months[k * 3 + x]).map(emoName));
      return `<div class="segread">
        <h4>이 구간에 놓인 길</h4>
        ${gs.length ? `<ul class="glist">${gs.map(goalItem).join('')}</ul>` : '<p class="muted small">이 구간에 놓인 목표는 없어요.</p>'}
        <div class="lastyear"><span class="ly-l">올해 같은 때 · ${QUARTER_LABEL[k]}</span><b>${e(t(lastQ.name))}</b>
          <div class="chips small">${emos.map((x) => `<span class="mini-chip">${e(x)}</span>`).join('')}</div></div></div>`;
    },
    valid() {
      const x = S.plan.segments[k];
      if (!has(x.name)) return '구간 이름을 붙여주세요';
      if (!has(x.want)) return '가장 해내고 싶은 것을 적어주세요';
      return true;
    },
  };
}

export function routeHTML(o = {}) {
  return `<div class="route${o.cls ? ' ' + o.cls : ''}">${[0, 1, 2, 3].map((k) => {
    const sg = S.plan.segments[k];
    return `<div class="stop"><div class="stop-dot"></div><span class="stop-l">${SEG_LABEL[k]}</span>
      <h4>${e(t(sg.name))}</h4><p class="stop-w">${e(t(sg.want))}</p>
      <ul class="glist">${placed(k).map(goalItem).join('')}</ul></div>`;
  }).join('')}</div>`;
}

const pRoute = {
  id: 'p-route', chapter: 'segment', title: '2027 노선도', theme: 'day', wide: true, group: '구간 나누기',
  render() {
    return `<header class="sh center"><h1>이 길을 따라 한 해를 걸어가요.</h1></header>${routeHTML()}`;
  },
  valid: () => true,
};

// ───── 계획-5 출발 첫걸음 ─────
function whenPicker(p, w) {
  // 2027년 1월 1일은 금요일
  const offset = 5; // 일=0 기준
  const days = Array.from({ length: offset }, () => '<span></span>').join('') + Array.from({ length: 31 }, (_, i) => {
    const d = i + 1;
    const on = w && w.type === 'day' && w.d === d;
    return `<button type="button" class="cal-day${on ? ' on' : ''}" data-act="when" data-path="${p}" data-type="day" data-v="${d}" aria-pressed="${on}">${d}</button>`;
  }).join('');
  return `<div class="when">
    <div class="chips small">${WEEK_LABEL.map((l, i) => chip(l, { on: w && w.type === 'week' && w.w === i + 1, data: { act: 'when', path: p, type: 'week', v: i + 1 } })).join('')}</div>
    <details class="cal"${w && w.type === 'day' ? ' open' : ''}><summary>날짜로 고르기</summary>
      <div class="cal-grid"><b>일</b><b>월</b><b>화</b><b>수</b><b>목</b><b>금</b><b>토</b>${days}</div></details></div>`;
}

const pFirst = {
  id: 'p-first', chapter: 'first', title: '출발 첫걸음', theme: 'day', group: '첫걸음·대비',
  render() {
    const goals = activeGoals().filter((g) => has(g.text));
    return `<header class="sh"><h1>1월에 할 가장 작은 첫걸음은?</h1><p class="guide-note">10분 안에 시작할 수 있을 만큼 작게 적어보세요.</p></header>
      <section class="blk">${rows('plan.first', S.plan.first, (r, j, p) => `${field(p + '.text', { placeholder: '예: 영어 앱 설치하고 1강 듣기' })}
        <div class="sub-in"><span class="sub-l">언제</span>${whenPicker(p + '.when', r.when)}</div>
        ${goals.length ? `<div class="sub-in"><span class="sub-l">어떤 목표의 첫걸음인가요? <i>(선택)</i></span><div class="chips small">${goals.map((g) => chip(cut(t(g.text), 18), { on: r.goalId === g.id, data: { act: 'set', path: p + '.goalId', val: JSON.stringify(g.id), toggle: '1' } })).join('')}</div></div>` : ''}`, { tpl: 'first' })}</section>${needHint()}`;
  },
  ref() {
    return refBlock('1구간에 놓인 길', placed(0).length ? `<ul class="glist">${placed(0).map(goalItem).join('')}</ul>` : list([]))
      + refBlock('꼭 들를 곳', list(starGoals().map((g) => t(g.text))))
      + refBlock('올해 적은 "다음엔 이렇게"', list(filled(S.review.regret.items, 'next').map((x) => t(x.next))));
  },
  valid() {
    const f = S.plan.first.find((x) => has(x.text));
    if (!f) return '첫걸음을 한 칸 적어주세요';
    if (!f.when) return '첫걸음을 언제 할지 골라주세요';
    return true;
  },
};

// ───── 계획-6 길이 막히면 ─────
const pBlock = {
  id: 'p-block', chapter: 'first', title: '길이 막히면', theme: 'day', group: '첫걸음·대비',
  render() {
    const nexts = filled(S.review.regret.items, 'next');
    return `<header class="sh"><h1>내년에도 찾아올 것 같은<br>힘든 순간은?</h1></header>
      ${nexts.length ? `<button type="button" class="pick" data-act="importNext">올해 "다음엔 이렇게"에서 가져오기</button>` : ''}
      <section class="blk">${rows('plan.blocks', S.plan.blocks, (r, j, p) => `<div class="pair">
        <span class="pair-l">상황</span>${chipSelect(p + '.chip', [...BLOCK_CHIPS, { value: 'custom', label: '직접 입력' }], { cls: 'small' })}
        ${r.chip === 'custom' ? field(p + '.custom', { single: true, placeholder: '어떤 상황인가요?', maxlength: 14, cls: 'in-sub' }) : ''}
        ${field(p + '.text', { placeholder: '한 줄로 (예: 마감이 몰리는 3월)', cls: 'in-sub' })}
        <span class="pair-l next">그럴 땐 이렇게</span>${field(p + '.then', { placeholder: '~할 때는 ~한다' })}</div>`, { tpl: 'block', addLabel: '한 쌍 더 적기', rowCls: 'pair-row' })}</section>${needHint()}`;
  },
  ref() {
    const { lo } = (function () { const m = S.months.map((x, i) => ({ i, v: x.score })).filter((x) => x.v !== null); if (!m.length) return { lo: null }; return { lo: m.reduce((a, b) => (b.v < a.v ? b : a)).i }; })();
    return refBlock('나를 닳게 한 것', list(filled(S.review.drain.items).map((x) => t(x.text))))
      + refBlock('아쉬운 일', list(filled(S.review.regret.items).map((x) => t(x.text))))
      + (lo != null ? refBlock(`점수가 낮았던 달 · ${lo + 1}월`, list(filled(S.months[lo].events).map(t))) : '')
      + refBlock('올해 적은 "다음엔 이렇게"', list(filled(S.review.regret.items, 'next').map((x) => t(x.next))));
  },
  valid() {
    const ok = S.plan.blocks.find((b) => b.chip && (b.chip !== 'custom' || has(b.custom)) && has(b.then));
    if (ok) return true;
    const b = S.plan.blocks[0];
    if (!b.chip) return '상황을 하나 골라주세요';
    if (b.chip === 'custom' && !has(b.custom)) return '상황을 직접 적어주세요';
    return '"그럴 땐 이렇게"를 적어주세요';
  },
};

// ───── 계획-7 매일 걷는 길 ─────
const pDaily = {
  id: 'p-daily', chapter: 'first', title: '매일 걷는 길', theme: 'day', group: '첫걸음·대비',
  render() {
    const hs = habitGoals();
    return `<header class="sh"><h1>매일 걷는 길을<br>일상에 끼워 넣어요</h1><p class="guide-note">${hs.length ? '이어가는 목표를 하나 고르고, 하루 중 언제 할지 정해보세요.' : '이어가는 목표가 없다면, 일상에 넣고 싶은 습관을 직접 적어보세요.'}</p></header>
      <section class="blk">${rows('plan.daily', S.plan.daily, (r, j, p) => `
        <div class="sub-in"><span class="sub-l">어떤 길인가요?</span><div class="chips small">${hs.map((g) => chip(cut(t(g.text), 18), { on: r.goalId === g.id, data: { act: 'set', path: p + '.goalId', val: JSON.stringify(g.id) } })).join('')}${chip('직접 추가', { on: r.goalId === 'custom', cls: 'ghost-chip', data: { act: 'set', path: p + '.goalId', val: '"custom"' } })}</div>
        ${r.goalId === 'custom' ? field(p + '.text', { placeholder: '예: 자기 전 스트레칭' }) : ''}</div>
        <div class="sub-in"><span class="sub-l">언제</span>${chipSelect(p + '.when', [...WHEN_CHIPS, { value: 'custom', label: '직접 입력' }], { cls: 'small' })}
        ${r.when === 'custom' ? field(p + '.whenCustom', { single: true, placeholder: '예: 출근길 지하철에서', maxlength: 20, cls: 'in-sub' }) : ''}</div>
        <div class="sub-in"><span class="sub-l">무엇 뒤에 <i>(선택)</i></span>${field(p + '.after', { placeholder: '예: 커피를 내린 뒤에', cls: 'in-sub' })}</div>`, { tpl: 'daily', addLabel: '하나 더 적기' })}</section>${needHint()}`;
  },
  ref() {
    return refBlock('챙겨갈 것', list(filled(S.empty.keep).map((x) => t(x.text))))
      + refBlock('이어가는 목표', habitGoals().length ? `<ul class="glist">${habitGoals().map(goalItem).join('')}</ul>` : list([]));
  },
  valid() {
    const hs = new Set(habitGoals().map((g) => g.id));
    const ok = S.plan.daily.find((r) => ((r.goalId === 'custom' && has(r.text)) || hs.has(r.goalId)) && r.when && (r.when !== 'custom' || has(r.whenCustom)));
    if (ok) return true;
    const r = S.plan.daily[0];
    if (!r.goalId || (r.goalId !== 'custom' && !hs.has(r.goalId))) return '어떤 길인지 골라주세요';
    if (r.goalId === 'custom' && !has(r.text)) return '습관을 적어주세요';
    if (!r.when) return '언제 할지 골라주세요';
    return '언제 할지 직접 적어주세요';
  },
};

// ───── 계획-8 짐 챙기기 ─────
const pPack = {
  id: 'p-pack', chapter: 'first', title: '짐 챙기기', theme: 'day', group: '첫걸음·대비',
  render() {
    return `<header class="sh"><h1>내년에 나를 지탱해줄 것은<br>무엇인가요?</h1></header>
      <section class="blk">${rows('plan.pack', S.plan.pack, (r, j, p) => `
        ${chipSelect(p + '.kind', [...PACK_CHIPS, { value: 'custom', label: '직접 입력' }], { cls: 'small' })}
        ${r.kind === 'custom' ? field(p + '.custom', { single: true, placeholder: '종류', maxlength: 10, cls: 'in-sub' }) : ''}
        ${r.kind === '사람' ? '<p class="guide-note small">부탁하지 않아도 괜찮아요. 내 목표를 알려두기만 해도 충분해요.</p>' : ''}
        ${field(p + '.text', { placeholder: '나를 지탱해줄 것' })}
        <div class="sub-in"><span class="sub-l">어떤 때 필요한가요? <i>(선택)</i></span>${field(p + '.when', { placeholder: '예: 의욕이 바닥날 때', cls: 'in-sub' })}</div>`, { tpl: 'pack' })}</section>${needHint()}`;
  },
  ref() {
    return refBlock('나를 채워준 것', list(filled(S.review.charge.items).map((x) => t(x.text))))
      + refBlock('올해의 배움', list(filled(S.review.learn.items).map((x) => t(x.text))))
      + refBlock('올해 고마운 것', list(filled(S.review.thanks.items, 'name').map((x) => t(x.name))));
  },
  valid() {
    const ok = S.plan.pack.find((r) => r.kind && (r.kind !== 'custom' || has(r.custom)) && has(r.text));
    if (ok) return true;
    const r = S.plan.pack[0];
    if (!r.kind) return '종류를 골라주세요';
    if (r.kind === 'custom' && !has(r.custom)) return '종류를 직접 적어주세요';
    return '나를 지탱해줄 것을 적어주세요';
  },
};

// ───── 계획-9 엽서 ─────
export function postQuestions() {
  const out = [];
  POST_FIXED.forEach((g) => g.items.forEach((x) => out.push({ key: 'f:' + x, text: x, group: g.group })));
  const C = '앞에서 적은 말';
  const w = t(S.plan.dest.word);
  if (w) out.push({ key: 'dest', text: `목적지를 '${w}'${pp(w, '으로', '로')} 정했는데, 지금도 어울려?`, group: C });
  const d = firstOf(S.empty.drop);
  if (d) out.push({ key: 'drop', text: `'${cut(d)}'${pp(d, '을', '를')} 버리기로 했는데, 정말 버렸어?`, group: C });
  for (const g of starGoals()) out.push({ key: 'star:' + g.id, text: `꼭 들를 곳 '${cut(t(g.text))}'${pp(t(g.text), '은', '는')} 어떻게 됐어?`, group: C });
  const f = firstOf(S.plan.first);
  if (f) out.push({ key: 'first', text: `1월의 첫걸음 '${cut(f)}'${pp(f, '은', '는')} 해봤어?`, group: C });
  const k = firstOf(S.plan.pack);
  if (k) out.push({ key: 'pack', text: `짐으로 챙긴 '${cut(k)}'${pp(k, '은', '는')} 잘 챙겼어?`, group: C });
  return out;
}
export function chosenQuestions() {
  const qs = postQuestions();
  const picked = S.plan.post.picked.map((k) => qs.find((x) => x.key === k)).filter(Boolean).map((x) => x.text);
  return [...picked, ...filled(S.plan.post.custom).map(t)].slice(0, 3);
}
export function pickedCount() {
  const keys = new Set(postQuestions().map((x) => x.key));
  return S.plan.post.picked.filter((k) => keys.has(k)).length;
}

const pPost = {
  id: 'p-post', chapter: 'post', title: '엽서', theme: 'day', group: '엽서', nextLabel: '탑승권 받기',
  render() {
    const qs = postQuestions();
    const groups = [...new Set(qs.map((x) => x.group))];
    const picked = new Set(S.plan.post.picked);
    const total = pickedCount() + filled(S.plan.post.custom).length;
    const P = S.plan.post;
    const maxCustom = Math.max(1, 3 - pickedCount());
    while (P.custom.length > maxCustom && !has(P.custom[P.custom.length - 1])) P.custom.pop();
    return `<header class="sh"><h1>2027년 12월 31일의 나에게<br>묻고 싶은 질문을 골라보세요</h1>
        <p class="guide-note">답은 지금 쓰지 않아요. PDF 마지막 장에 질문이 봉투에 담겨 있고, 그날 열어보면 돼요.</p></header>
      <section class="blk"><p class="hint">한 개에서 세 개까지 골라주세요.${total ? ` 지금 ${total}개 골랐어요.` : ''}</p>
        ${groups.map((g) => `<div class="qgrp"><span class="sub-l">${e(g)}</span><div class="chips col">${qs.filter((x) => x.group === g).map((x) => chip(x.text, { on: picked.has(x.key), cls: 'qchip', data: { act: 'postPick', key: x.key } })).join('')}</div></div>`).join('')}</section>
      <section class="blk">${q('고르고 싶은 게 없다면 직접 써보세요')}
        ${rows('plan.post.custom', P.custom, (r, j, p) => field(p, { placeholder: '내년의 나에게 묻고 싶은 것' }), { tpl: 'str', max: maxCustom })}</section>
      <section class="blk"><div class="envelope"><svg class="env-flap" viewBox="0 0 100 50" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H100L50 46Z" fill="#e6efef" stroke="#d3e0e2" stroke-width=".4" vector-effect="non-scaling-stroke"/></svg><p class="env-to">${openDateText()}에 열어보세요</p><p class="env-from">2026의 ${e(t(S.nickname))}</p></div>
        <details class="opt"><summary>다른 날짜로 정하기</summary><input class="in" type="date" data-path="plan.post.openDate" value="${e(P.openDate)}" min="2027-01-01" max="2028-12-31" aria-label="열어볼 날짜"></details></section>${needHint()}`;
  },
  valid() {
    const n = pickedCount() + filled(S.plan.post.custom).length;
    if (n < 1) return '질문을 하나 골라주세요';
    if (n > 3) return '질문은 세 개까지 고를 수 있어요';
    return true;
  },
};

// ───── 탑승권 ─────
const boarding = {
  id: 'boarding', chapter: 'boarding', title: '탑승권', theme: 'day', hideNav: true, wide: true,
  render() {
    return `<div class="result">
      <header class="sh center"><h1>탑승권이 나왔어요.</h1></header>
      <div class="pass-wrap">${boardingHTML()}</div>
      <div class="result-btns">
        <button type="button" class="btn ghost" data-act="saveBoarding">탑승권 이미지 저장</button>
        <button type="button" class="btn primary" data-act="savePDF">더 자세한 결과물 PDF로 받기</button>
      </div>
      <button type="button" class="link small" data-act="prev">엽서로 돌아가기</button>
    </div>`;
  },
  valid: () => true,
};

export function planSteps() {
  const n = Math.max(1, S.plan.areas.length);
  return [bridge, pDest, pAreas, ...Array.from({ length: n }, (_, i) => goalScreen(i)), ...[0, 1, 2, 3].map(segScreen), pRoute, pFirst, pBlock, pDaily, pPack, pPost, boarding];
}
