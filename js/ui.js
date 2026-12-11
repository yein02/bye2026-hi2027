// 화면 조각을 만드는 작은 도우미들
import { getPath, escapeHTML as e } from './state.js';

export const esc = e;

// 자동으로 늘어나는 입력 칸
export function field(path, o = {}) {
  const v = getPath(path) ?? '';
  const ml = o.maxlength ? ` maxlength="${o.maxlength}"` : '';
  const cls = ['in', o.cls || '', o.big ? 'in-big' : ''].join(' ').trim();
  const lab = o.aria || o.placeholder || '';
  if (o.single) {
    return `<input class="${cls}" type="text" data-path="${path}" value="${e(v)}" placeholder="${e(o.placeholder || '')}"${ml} aria-label="${e(lab)}" autocomplete="off" enterkeyhint="next">`;
  }
  const multi = o.multi ? ' data-multi="1" enterkeyhint="enter"' : ' enterkeyhint="next"';
  return `<textarea class="${cls}" data-path="${path}" rows="1" placeholder="${e(o.placeholder || '')}"${ml} aria-label="${e(lab)}"${multi}>${e(v)}</textarea>`;
}

// 칩 하나
export function chip(label, o = {}) {
  const attrs = Object.entries(o.data || {}).map(([k, v]) => ` data-${k}="${e(v)}"`).join('');
  return `<button type="button" class="chip${o.on ? ' on' : ''}${o.cls ? ' ' + o.cls : ''}" aria-pressed="${o.on ? 'true' : 'false'}"${o.disabled ? ' disabled' : ''}${attrs}>${e(label)}</button>`;
}

// 하나만 고르는 칩 줄 (값을 path에 저장)
export function chipSelect(path, options, o = {}) {
  const cur = getPath(path);
  return `<div class="chips${o.cls ? ' ' + o.cls : ''}" role="group"${o.aria ? ` aria-label="${e(o.aria)}"` : ''}>${options
    .map((opt) => {
      const val = typeof opt === 'object' ? opt.value : opt;
      const label = typeof opt === 'object' ? opt.label : opt;
      return chip(label, { on: cur === val, data: { act: 'set', path, val: JSON.stringify(val), toggle: o.toggle ? '1' : '' } });
    })
    .join('')}</div>`;
}

// 여러 줄 입력 묶음 (기본 한 칸, 최대 max 칸)
export function rows(path, arr, renderRow, o = {}) {
  const max = o.max ?? 3;
  const out = arr.map((row, i) => `<div class="row${o.rowCls ? ' ' + o.rowCls : ''}" data-row="${i}">
      <div class="row-body">${renderRow(row, i, `${path}.${i}`)}</div>
      ${arr.length > 1 ? `<button type="button" class="row-del" data-act="delRow" data-path="${path}" data-idx="${i}" aria-label="이 칸 지우기">${ICON.x}</button>` : ''}
    </div>`);
  const canAdd = max === Infinity || arr.length < max;
  return `<div class="rows" data-rows="${path}">${out.join('')}</div>${canAdd ? `<button type="button" class="add" data-act="addRow" data-path="${path}" data-tpl="${o.tpl || ''}">${ICON.plus}${e(o.addLabel || '하나 더 적기')}</button>` : ''}`;
}

// 선택 보조 입력 (접어둠)
export function optional(path, label, placeholder, cls = '') {
  const v = getPath(path) || '';
  return `<details class="opt${cls ? ' ' + cls : ''}"${v ? ' open' : ''}><summary>${e(label)} <span class="muted">(선택)</span></summary>${field(path, { placeholder, multi: cls === 'note' })}</details>`;
}

export function q(title, hint) {
  return `<h3 class="q">${e(title)}</h3>${hint ? `<p class="hint">${e(hint)}</p>` : ''}`;
}

export function needHint(show = true) {
  return show ? `<p class="need">한 칸만 채워도 넘어갈 수 있어요</p>` : '';
}

export function list(items) {
  const f = items.filter(Boolean);
  if (!f.length) return `<p class="muted small">아직 적은 게 없어요</p>`;
  return `<ul class="ref-list">${f.map((x) => `<li>${e(x)}</li>`).join('')}</ul>`;
}

export function refBlock(title, inner) {
  return `<section class="ref-sec"><h4>${e(title)}</h4>${inner}</section>`;
}

// 선 아이콘 (한 가지 굵기로 직접 그림)
const svg = (d, vb = '0 0 16 16') => `<svg class="ic" viewBox="${vb}" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
export const ICON = {
  x: svg('<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/>'),
  up: svg('<path d="M8 12.5v-9M4.5 7L8 3.5 11.5 7"/>'),
  down: svg('<path d="M8 3.5v9M4.5 9L8 12.5 11.5 9"/>'),
  grip: svg('<path d="M3 5.5h10M3 8h10M3 10.5h10"/>'),
  plus: svg('<path d="M8 3.5v9M3.5 8h9"/>'),
  minus: svg('<path d="M3.5 8h9"/>'),
  plane: svg('<path d="M2 9.2l12-5.4-3.2 9.4-3-3.2-2.3 2.5.3-3.6z"/><path d="M7.8 10l6.2-6.2"/>'),
  list: svg('<path d="M5.5 4.5h8M5.5 8h8M5.5 11.5h8"/><path d="M2.5 4.5h.01M2.5 8h.01M2.5 11.5h.01" stroke-width="2"/>'),
};
