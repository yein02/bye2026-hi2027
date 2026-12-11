// 시작 화면 + 회고 편 (밤)
import { S, has, t, filled, firstOf, monthEmos, emoName, hiLo, escapeHTML as e } from './state.js';
import { EMO_GROUPS, KIND_CHIPS, QUARTER_LABEL } from './data.js';
import { field, chip, chipSelect, rows, optional, q, needHint, list, refBlock } from './ui.js';
import { mountChart } from './chart.js';
import { receiptHTML } from './outputs.js';

const M = (i) => `${i + 1}월`;

// ───── 공통 참고 조각 ─────
function monthLine(i, o = {}) {
  const m = S.months[i];
  const emos = monthEmos(m).map((x) => `<span class="mini-chip">${e(emoName(x))}</span>`).join('');
  const sc = m.score === null ? '' : `<span class="sc">${m.score > 0 ? '+' : ''}${m.score}</span>`;
  const ev = filled(m.events).map((x) => `<li>${e(t(x))}</li>`).join('');
  return `<div class="mrec${o.cls ? ' ' + o.cls : ''}"><div class="mrec-h"><b>${M(i)}</b>${emos}${sc}</div>${ev ? `<ul>${ev}</ul>` : ''}</div>`;
}

function eventsByQuarter() {
  return [0, 1, 2, 3].map((qi) => {
    const name = t(S.quarters[qi].name);
    return `<div class="qgroup"><h5>${e(QUARTER_LABEL[qi])}${name ? ` · ${e(name)}` : ''}</h5>${[0, 1, 2].map((k) => monthLine(qi * 3 + k)).join('')}</div>`;
  }).join('');
}

function chartRef(opts = {}) {
  return `<div class="chart-slot" data-chart='${JSON.stringify(opts)}'></div>`;
}

function reviewRef() {
  return refBlock('올해의 흐름', chartRef({ marks: true, height: 200 })) + refBlock('월별 기록', eventsByQuarter());
}

function eventsOf(i) { return i == null ? [] : filled(S.months[i].events).map(t); }

// ───── 시작 ─────
const start = {
  id: 'start', chapter: 'start', title: '시작', theme: 'night', hideNav: true, wide: true,
  render() {
    const resume = S.started;
    return `<div class="start">
      <div class="sign" aria-label="2026 연말 정산소">
        <div class="sign-top"><span>OPEN</span><span>EST. 2026</span></div>
        <h1 class="sign-title"><span class="yr">2026</span>연말 정산소</h1>
        <div class="sign-bot"><span>RECEIPTS</span><span>·</span><span>DEPARTURES</span></div>
      </div>
      <p class="lead">올해를 정산하고, 2027로 출발하는 곳.</p>
      <label class="nick">
        <span class="lbl">영수증에 찍힐 이름</span>
        ${field('nickname', { single: true, placeholder: '닉네임', maxlength: 12, aria: '닉네임' })}
        <span class="hint">본명이 아니어도 괜찮아요.</span>
      </label>
      <ul class="guide">
        <li>앨범과 캘린더를 옆에 켜두고 시작하세요.</li>
        <li>입력한 내용은 자동으로 저장돼요. 닫았다가 다시 열면 이어서 할 수 있어요.</li>
        <li>회고부터 새해 계획까지 모두 마치면 PDF를 받을 수 있어요.</li>
      </ul>
      <div class="start-btns">
        ${resume
          ? `<button type="button" class="btn primary" data-act="resume">이어서 하기</button>
             <button type="button" class="btn ghost" data-act="restart">처음부터 다시 하기</button>`
          : `<button type="button" class="btn primary" data-act="begin">시작하기</button>`}
      </div>
      <button type="button" class="link small" data-act="openBackup">백업 파일로 이어하기</button>
    </div>`;
  },
  valid() { return has(S.nickname) || '닉네임을 적어주세요'; },
};

// ───── 월별 정리 ─────
function monthScreen(i) {
  return {
    id: 'm' + i, chapter: 'month', title: M(i), theme: 'night', group: '월별 정리',
    render() {
      const m = S.months[i];
      const sub = i === 11 ? '12월은 아직 지나는 중이에요. 지금까지 있었던 일을 적어보세요.' : '이 달에 있었던 일을 적어보세요.';
      const emos = m.emotions;
      const names = emos.filter((x) => !x.custom).map((x) => x.name);
      const custom = emos.findIndex((x) => x.custom);
      const emoChips = EMO_GROUPS.map((g) => `<div class="emo-group"><span class="emo-gl"><i class="gdot g-${g.id}"></i>${g.label}</span><div class="chips">${g.items.map((n) => chip(n, { on: names.includes(n), data: { act: 'emo', m: i, name: n } })).join('')}</div></div>`).join('');
      const customEd = custom >= 0 ? `<div class="custom-emo">
          ${field(`months.${i}.emotions.${custom}.name`, { single: true, placeholder: '감정을 직접 적어주세요', maxlength: 10 })}
          <p class="hint">그래프 점 색으로 쓸, 가장 가까운 느낌을 골라주세요.</p>
          ${chipSelect(`months.${i}.emotions.${custom}.group`, EMO_GROUPS.map((g) => ({ value: g.id, label: g.label })), { cls: 'group-pick' })}
        </div>` : '';
      let moreBtn = '';
      if (emos.length === 1 && !m.moreEmo) moreBtn = `<button type="button" class="add" data-act="moreEmo" data-m="${i}">＋ 하나 더 고르기</button>`;
      else if (m.moreEmo) moreBtn = `<button type="button" class="add" data-act="lessEmo" data-m="${i}">하나만 고르기</button>`;
      const sc = m.score;
      return `<header class="sh"><p class="eyebrow">회고 · 월별 정리</p><h1>${M(i)}</h1><p class="sub">${sub}</p>
        ${i === 0 ? `<p class="guide-note">앨범과 캘린더를 보면서 적어보세요. 맨 위 칸의 사건이 영수증에 찍혀요.</p>` : ''}</header>
      <section class="blk">
        ${q(i === 11 ? '지금까지 있었던 일' : '이 달에 있었던 일')}
        ${rows(`months.${i}.events`, m.events, (row, j, p) => `${j === 0 ? '<span class="tag">영수증에 찍혀요</span>' : ''}${field(p, { placeholder: j === 0 ? '예: 처음으로 혼자 발표한 날' : '또 있었던 일' })}`, { tpl: 'str' })}
      </section>
      <section class="blk">
        ${q('이 달의 감정은?')}
        <div class="emo">${emoChips}<div class="chips">${chip('직접 입력', { on: custom >= 0, cls: 'ghost-chip', data: { act: 'emoCustom', m: i } })}</div></div>
        ${customEd}
        <div class="emo-more">${moreBtn}</div>
      </section>
      <section class="blk">
        ${q('이 달을 한마디로 하면, 얼마나 좋았나요? 얼마나 힘들었나요?')}
        <div class="score${sc === null ? ' untouched' : ''}" data-scorebox="${i}">
          <div class="score-read">
            <button type="button" class="sign-btn" data-act="flipScore" data-m="${i}" aria-label="부호 바꾸기">±</button>
            <input class="score-num" type="text" inputmode="numeric" data-score="${i}" value="${sc === null ? '' : (sc > 0 ? '+' : '') + sc}" placeholder="—" aria-label="점수, -50부터 +50까지">
          </div>
          <input class="slider" type="range" min="-50" max="50" step="1" value="${sc ?? 0}" data-score="${i}" aria-label="점수 슬라이더">
          <div class="anchors"><span><b>-50</b>살면서 손꼽을 만큼 힘들었던 달</span><span><b>0</b>평소와 다름없던 보통의 달</span><span><b>+50</b>살면서 손꼽을 만큼 좋았던 달</span></div>
        </div>
      </section>
      ${needHint()}`;
    },
    ref() {
      if (i === 0) return '';
      return refBlock('지금까지의 흐름', chartRef({ height: 170 })) + refBlock('지난달', monthLine(i - 1));
    },
    valid() {
      const m = S.months[i];
      if (!filled(m.events).length) return '있었던 일을 한 칸 적어주세요';
      const em = m.emotions;
      if (!em.length) return '감정을 하나 골라주세요';
      const c = em.find((x) => x.custom);
      if (c && !has(c.name)) return '직접 입력한 감정을 적어주세요';
      if (c && !c.group) return '감정과 가장 가까운 느낌을 골라주세요';
      if (m.score === null) return '점수를 정해주세요';
      return true;
    },
  };
}

// ───── 올해의 흐름 ─────
const flow = {
  id: 'flow', chapter: 'flow', title: '올해의 흐름', theme: 'night', wide: true, nextLabel: '분기별로 보기',
  render() {
    return `<header class="sh"><p class="eyebrow">회고 · 올해의 흐름</p><h1>올해의 흐름이에요.</h1><p class="sub">이제 석 달씩 나눠서 살펴볼게요.</p></header>
      ${chartRef({ height: 300, big: true })}
      ${legend()}`;
  },
  valid: () => true,
};

function legend() {
  return `<div class="legend">${EMO_GROUPS.map((g) => `<span><i class="gdot g-${g.id}"></i>${g.label}</span>`).join('')}</div>`;
}

// ───── 분기별 정리 ─────
function quarterScreen(qi) {
  return {
    id: 'q' + qi, chapter: 'quarter', title: QUARTER_LABEL[qi], theme: 'night', group: '분기별 정리', refOpen: true, refFirst: true,
    render() {
      const p = `quarters.${qi}`;
      return `<header class="sh"><p class="eyebrow">회고 · 분기별 정리</p><h1>${QUARTER_LABEL[qi]}</h1></header>
        <section class="blk">${q('이 분기를 한 줄로 정리한다면?')}${field(p + '.line', { placeholder: '한 줄로 적어보세요' })}</section>
        <section class="blk">${q('이 분기의 이름을 붙여주세요.')}${field(p + '.name', { single: true, placeholder: '예: 버티던 봄', maxlength: 16 })}</section>
        <section class="blk">${q('이 분기에 가장 크게 달라진 것은?', '사람, 생각, 환경, 습관 중 무엇이든 괜찮아요.')}${field(p + '.change', { placeholder: '달라진 것' })}</section>
        ${needHint()}`;
    },
    ref() {
      const ms = [0, 1, 2].map((k) => qi * 3 + k);
      const vals = ms.map((i) => S.months[i].score).filter((v) => v !== null);
      const avg = vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : null;
      return `<div class="qread">${chartRef({ focusQ: qi, animate: true, height: 210 })}
        <div class="qmonths">${ms.map((i) => monthLine(i, { cls: 'card' })).join('')}</div>
        ${avg !== null ? `<p class="avg">석 달 평균 <b>${avg > 0 ? '+' : ''}${avg}</b></p>` : ''}</div>`;
    },
    valid() {
      const x = S.quarters[qi];
      if (!has(x.line)) return '분기를 한 줄로 정리해주세요';
      if (!has(x.name)) return '분기 이름을 붙여주세요';
      if (!has(x.change)) return '가장 크게 달라진 것을 적어주세요';
      return true;
    },
  };
}

const yearMap = {
  id: 'map', chapter: 'quarter', title: '올해의 지도', theme: 'night', wide: true, group: '분기별 정리',
  render() {
    return `<header class="sh"><p class="eyebrow">회고 · 올해의 지도</p><h1>올해의 지도예요.</h1><p class="sub">처음 본 그래프에 분기 이름이 붙었어요.</p></header>
      ${chartRef({ labels: true, height: 300, big: true })}
      <p class="hint center">고치고 싶은 곳이 있다면 그 분기로 돌아가서 고칠 수 있어요.</p>
      <div class="chips center">${[0, 1, 2, 3].map((qi) => chip(t(S.quarters[qi].name) || `${qi + 1}분기`, { data: { act: 'go', step: 'q' + qi } })).join('')}</div>`;
  },
  valid: () => true,
};

// ───── 돌아보기 ─────
function itemRows(path, arr, ph, o = {}) {
  return rows(path, arr, (row, j, p) => `${field(p + '.text', { placeholder: ph })}${optionalInline(p + '.reason', '이유', '왜 그렇게 생각했나요?')}`, { tpl: 'item', ...o });
}
function optionalInline(path, label, ph) {
  return `<div class="sub-in"><span class="sub-l">${label} <i>(선택)</i></span>${field(path, { placeholder: ph, cls: 'in-sub' })}</div>`;
}
function pickBtn(target, order, label = '목록에서 고르기') {
  return `<button type="button" class="pick" data-act="pick" data-target="${target}" data-order="${order || ''}">${label}</button>`;
}

const rvProud = {
  id: 'rv-proud', chapter: 'review', title: '뿌듯했던 것', theme: 'night', group: '돌아보기',
  render() {
    return `<header class="sh"><p class="eyebrow">회고 · 돌아보기</p><h1>뿌듯했던 것</h1></header>
      <section class="blk">${q('올해 가장 뿌듯했던 것은?', '월별 기록에서 최대 세 개 고르거나, 직접 써도 좋아요.')}
        ${pickBtn('review.proud.items')}
        ${itemRows('review.proud.items', S.review.proud.items, '뿌듯했던 것')}
        ${optional('review.proud.more', '더 적기', '더 하고 싶은 이야기')}</section>${needHint()}`;
  },
  ref: reviewRef,
  valid: () => filled(S.review.proud.items).length > 0 || '뿌듯했던 것을 한 칸 적어주세요',
};

const rvCharge = {
  id: 'rv-charge', chapter: 'review', title: '충전과 방전', theme: 'night', group: '돌아보기',
  render() {
    const { hi, lo } = hiLo();
    return `<header class="sh"><p class="eyebrow">회고 · 돌아보기</p><h1>충전과 방전</h1><p class="sub">사건, 사람, 장소, 습관 모두 괜찮아요.</p></header>
      <section class="blk">${q('올해 나를 채워준 것은?')}
        ${hi != null ? `<div class="spot"><span class="spot-l">가장 좋았던 달 · ${M(hi)}</span>${eventsOf(hi).map((x) => chip(x, { cls: 'ev', data: { act: 'pickOne', target: 'review.charge.items', text: x } })).join('')}</div>` : ''}
        ${pickBtn('review.charge.items', 'hi')}
        ${itemRows('review.charge.items', S.review.charge.items, '나를 채워준 것')}
        ${optional('review.charge.more', '더 적기', '더 하고 싶은 이야기')}</section>
      <section class="blk">${q('올해 나를 닳게 한 것은?')}
        ${lo != null ? `<div class="spot"><span class="spot-l">가장 힘들었던 달 · ${M(lo)}</span>${eventsOf(lo).map((x) => chip(x, { cls: 'ev', data: { act: 'pickOne', target: 'review.drain.items', text: x } })).join('')}</div>` : ''}
        ${pickBtn('review.drain.items', 'lo')}
        ${itemRows('review.drain.items', S.review.drain.items, '나를 닳게 한 것')}
        ${optional('review.drain.more', '더 적기', '더 하고 싶은 이야기')}</section>${needHint()}`;
  },
  ref: reviewRef,
  valid() {
    if (!filled(S.review.charge.items).length) return '나를 채워준 것을 한 칸 적어주세요';
    if (!filled(S.review.drain.items).length) return '나를 닳게 한 것을 한 칸 적어주세요';
    return true;
  },
};

const rvLearn = {
  id: 'rv-learn', chapter: 'review', title: '올해의 배움', theme: 'night', group: '돌아보기',
  render() {
    const L = S.review.learn;
    const f = L.items.map((x, i) => ({ x, i })).filter((o) => has(o.x.text));
    const best = f.length >= 2 ? `<div class="best">${q('그중 가장 큰 배움은?')}<div class="chips col">${f.map((o) => chip(t(o.x.text), { on: L.best === o.i, data: { act: 'set', path: 'review.learn.best', val: String(o.i) } })).join('')}</div></div>` : '';
    return `<header class="sh"><p class="eyebrow">회고 · 돌아보기</p><h1>올해의 배움</h1></header>
      <section class="blk">${q('올해 새로 알게 된 것은?')}
        ${rows('review.learn.items', L.items, (r, j, p) => `${field(p + '.text', { placeholder: '새로 알게 된 것' })}<div class="sub-in"><span class="sub-l">어디서 배웠나요?</span>${field(p + '.where', { placeholder: '책, 사람, 실수, 여행…', cls: 'in-sub' })}</div>`, { tpl: 'learn' })}
        ${best}
        ${optional('review.learn.more', '더 적기', '더 하고 싶은 이야기')}</section>${needHint()}`;
  },
  ref: reviewRef,
  valid() {
    const L = S.review.learn;
    const f = filled(L.items);
    if (!f.length) return '새로 알게 된 것을 한 칸 적어주세요';
    if (f.length >= 2 && !has((L.items[L.best] || {}).text)) return '가장 큰 배움을 하나 골라주세요';
    return true;
  },
};

const rvRegret = {
  id: 'rv-regret', chapter: 'review', title: '아쉬운 일', theme: 'night', group: '돌아보기',
  render() {
    return `<header class="sh"><p class="eyebrow">회고 · 돌아보기</p><h1>아쉬운 일</h1><p class="guide-note">2027 계획 전의 가벼운 워밍업이에요. 거창하지 않아도 돼요.</p></header>
      <section class="blk">
        ${rows('review.regret.items', S.review.regret.items, (r, j, p) => `<div class="pair">
          <span class="pair-l">아쉬웠던 일</span>${field(p + '.text', { placeholder: '올해 아쉬웠던 일은?' })}
          <div class="sub-in"><span class="sub-l">그때 어떤 마음이었나요? <i>(선택)</i></span>${field(p + '.feeling', { placeholder: '그때의 마음', cls: 'in-sub' })}</div>
          <span class="pair-l next">다음엔 이렇게</span>${field(p + '.next', { placeholder: '같은 상황이 다시 온다면?' })}
        </div>`, { tpl: 'regret', addLabel: '한 쌍 더 적기', rowCls: 'pair-row' })}
        ${optional('review.regret.more', '더 적기', '더 하고 싶은 이야기')}</section>${needHint()}`;
  },
  ref: reviewRef,
  valid() {
    const ok = S.review.regret.items.find((x) => has(x.text) && has(x.next));
    if (ok) return true;
    const half = S.review.regret.items.find((x) => has(x.text));
    return half ? '"다음엔 이렇게"도 함께 적어주세요' : '아쉬웠던 일을 한 쌍 적어주세요';
  },
};

const rvThanks = {
  id: 'rv-thanks', chapter: 'review', title: '고마운 사람', theme: 'night', group: '돌아보기',
  render() {
    return `<header class="sh"><p class="eyebrow">회고 · 돌아보기</p><h1>고마운 사람</h1><p class="guide-note">사람이 아니어도 괜찮아요. 올해를 지탱해준 장소, 음악, 습관도 좋아요.</p></header>
      <section class="blk">${q('올해 고마웠던 사람, 혹은 무언가는?')}
        ${rows('review.thanks.items', S.review.thanks.items, (r, j, p) => `${field(p + '.name', { single: true, placeholder: '이름 또는 대상', maxlength: 30 })}<div class="sub-in"><span class="sub-l">이유 한 줄</span>${field(p + '.reason', { placeholder: '왜 고마웠나요?', cls: 'in-sub' })}</div>`, { tpl: 'thanks', max: Infinity, addLabel: '한 명 더 추가' })}
        ${optional('review.thanks.more', '더 적기', '더 하고 싶은 이야기')}</section>${needHint()}`;
  },
  ref: reviewRef,
  valid: () => filled(S.review.thanks.items, 'name').length > 0 || '고마운 사람(혹은 무언가)을 한 칸 적어주세요',
};

// ───── 비우기 ─────
function emptyRows(path, arr, ph) {
  return rows(path, arr, (r, j, p) => `<div class="paper-row">${field(p + '.text', { placeholder: ph })}
    <div class="sub-in"><span class="sub-l">이유 한 줄 <i>(선택)</i></span>${field(p + '.reason', { placeholder: '이유', cls: 'in-sub' })}</div>
    <div class="kind"><span class="sub-l">종류 <i>(선택)</i></span>${chipSelect(p + '.kind', KIND_CHIPS, { toggle: true, cls: 'small' })}</div></div>`, { tpl: 'empty' });
}

const emDrop = {
  id: 'em-drop', chapter: 'empty', title: '버리고 갈 것', theme: 'night', group: '비우기',
  render() {
    const E = S.empty;
    if (E.dropped) {
      return `<header class="sh"><p class="eyebrow">회고 · 비우기</p><h1>버리고 갈 것</h1></header>
        <div class="done-msg"><p class="big">잘 버렸어요.<br>한결 가벼워졌길 바라요.</p>
        <button type="button" class="link small" data-act="undrop">버린 것 다시 고치기</button></div>`;
    }
    return `<header class="sh"><p class="eyebrow">회고 · 비우기</p><h1>올해에 버리고 가는 것은 무엇인가요?</h1>
        <p class="guide-note">올해 나를 무겁게 했던 것을 적어보세요. 습관도, 감정도, 사람도 괜찮아요.</p></header>
      <section class="blk drop-zone">${emptyRows('empty.drop', E.drop, '버리고 갈 것')}</section>
      <div class="act-row"><button type="button" class="btn primary" data-act="drop">버리기</button>${trashSVG()}</div>${needHint()}`;
  },
  ref() {
    const { lo } = hiLo();
    return refBlock('나를 닳게 한 것', list(filled(S.review.drain.items).map((x) => t(x.text))))
      + refBlock('아쉬운 일', list(filled(S.review.regret.items).map((x) => t(x.text))))
      + (lo != null ? refBlock(`점수가 낮았던 달 · ${M(lo)}`, list(eventsOf(lo))) : '');
  },
  valid() {
    if (!S.empty.dropped) return filled(S.empty.drop).length ? '[버리기]를 눌러주세요' : '버리고 갈 것을 한 칸 적어주세요';
    return true;
  },
};

const emKeep = {
  id: 'em-keep', chapter: 'empty', title: '챙겨갈 것', theme: 'night', group: '비우기',
  render() {
    const E = S.empty;
    if (E.kept) {
      return `<header class="sh"><p class="eyebrow">회고 · 비우기</p><h1>챙겨갈 것</h1></header>
        <div class="done-msg">${bagSVG()}<p class="big">가방에 잘 챙겼어요.</p>
        <ul class="tags">${filled(E.keep).map((x) => `<li>${e(t(x.text))}</li>`).join('')}</ul>
        <button type="button" class="link small" data-act="unkeep">챙긴 것 다시 고치기</button></div>`;
    }
    return `<header class="sh"><p class="eyebrow">회고 · 비우기</p><h1>내년에도 챙기고 싶은 것은 무엇인가요?</h1>
        <p class="guide-note">올해 나를 채워준 것 중, 내년에도 함께하고 싶은 것을 적어보세요.</p></header>
      <section class="blk keep-zone">${emptyRows('empty.keep', E.keep, '챙겨갈 것')}</section>
      <div class="act-row"><button type="button" class="btn primary" data-act="keep">챙기기</button>${bagSVG()}</div>${needHint()}`;
  },
  ref() {
    const { hi } = hiLo();
    return refBlock('나를 채워준 것', list(filled(S.review.charge.items).map((x) => t(x.text))))
      + refBlock('뿌듯했던 것', list(filled(S.review.proud.items).map((x) => t(x.text))))
      + refBlock('올해의 배움', list(filled(S.review.learn.items).map((x) => t(x.text))))
      + (hi != null ? refBlock(`점수가 높았던 달 · ${M(hi)}`, list(eventsOf(hi))) : '');
  },
  valid() {
    if (!S.empty.kept) return filled(S.empty.keep).length ? '[챙기기]를 눌러주세요' : '챙겨갈 것을 한 칸 적어주세요';
    return true;
  },
};

export function trashSVG() {
  return `<svg class="trash" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path class="lid" d="M10 13h28M20 13V9.5h8V13"/><path d="M13 13l2.2 26.5a2 2 0 0 0 2 1.8h13.6a2 2 0 0 0 2-1.8L35 13"/><path d="M20.5 19v16M27.5 19v16" opacity=".5"/></g></svg>`;
}
export function bagSVG() {
  return `<svg class="bag" viewBox="0 0 56 56" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><rect x="9" y="17" width="38" height="29" rx="4"/><path d="M21 17v-4.5a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3V17"/><path d="M9 27h38" opacity=".45"/><path d="M25 27v4h6v-4" opacity=".7"/></g></svg>`;
}

// ───── 마무리 ─────
const fin = {
  id: 'fin', chapter: 'finish', title: '마무리', theme: 'night', nextLabel: '영수증 받기',
  render() {
    const F = S.finish;
    return `<header class="sh"><p class="eyebrow">회고 · 마무리</p><h1>올해를 마무리해요</h1><p class="guide-note">분기 이름과 그래프를 보면서 써보세요. 길지 않아도 괜찮아요.</p></header>
      <section class="blk">${q('올해를 한 문장으로 정리한다면?', '"올해는 ___한 해였다"')}${field('finish.sentence', { placeholder: '올해는 …한 해였다', big: true })}</section>
      <section class="blk">${q('방금 쓴 문장을 한 단어로 줄인다면?', '이 단어가 영수증에 도장처럼 크게 찍혀요.')}
        <blockquote class="echo" data-echo="finish.sentence">${has(F.sentence) ? e(t(F.sentence)) : '<span class="muted">위에 문장을 먼저 써주세요</span>'}</blockquote>
        ${field('finish.word', { single: true, placeholder: '한 단어', maxlength: 8, big: true })}</section>
      <section class="blk">${q('올해 애쓴 나에게 해주고 싶은 말을 적어보세요.')}${field('finish.note', { placeholder: '나에게 한마디' })}</section>
      ${needHint()}`;
  },
  ref() {
    const L = S.review.learn;
    const f = filled(L.items);
    const best = f.length >= 2 ? t((L.items[L.best] || {}).text) : firstOf(L.items);
    return refBlock('올해의 지도', chartRef({ labels: true, height: 200 }))
      + refBlock('올해의 가장 큰 배움', list([best]))
      + refBlock('챙겨갈 것', list(filled(S.empty.keep).map((x) => t(x.text))));
  },
  valid() {
    const F = S.finish;
    if (!has(F.sentence)) return '올해 한 문장을 적어주세요';
    if (!has(F.word)) return '올해 한 단어를 적어주세요';
    if (!has(F.note)) return '나에게 한마디를 적어주세요';
    return true;
  },
};

// ───── 영수증 ─────
const receipt = {
  id: 'receipt', chapter: 'receipt', title: '영수증', theme: 'night', hideNav: true, wide: true,
  render() {
    return `<div class="result">
      <header class="sh center"><p class="eyebrow">정산 완료</p><h1>올해의 영수증이 나왔어요</h1></header>
      <div class="printer"><div class="slot"></div><div class="paper-out">${receiptHTML()}</div></div>
      <div class="result-btns">
        <button type="button" class="btn ghost" data-act="saveReceipt">영수증 이미지 저장</button>
        <button type="button" class="btn primary" data-act="next">2027로 출발하기</button>
      </div>
      <button type="button" class="link small" data-act="prev">마무리로 돌아가기</button>
    </div>`;
  },
  valid: () => true,
};

export const RETRO = [start, ...Array.from({ length: 12 }, (_, i) => monthScreen(i)), flow, ...[0, 1, 2, 3].map(quarterScreen), yearMap, rvProud, rvCharge, rvLearn, rvRegret, rvThanks, emDrop, emKeep, fin, receipt];
export { monthLine };
