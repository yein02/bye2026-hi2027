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
    return `<input class="${cls}" type="text" data-path="${path}" value="${e(v)}" placeholder="${e(o.placeholder || '')}"${ml} aria-label="${e(lab)}" autocomplete="off" enterkeyhint="done">`;
  }
  return `<textarea class="${cls}" data-path="${path}" rows="1" placeholder="${e(o.placeholder || '')}"${ml} aria-label="${e(lab)}">${e(v)}</textarea>`;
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
      ${arr.length > 1 ? `<button type="button" class="row-del" data-act="delRow" data-path="${path}" data-idx="${i}" aria-label="이 칸 지우기">×</button>` : ''}
    </div>`);
  const canAdd = max === Infinity || arr.length < max;
  return `<div class="rows" data-rows="${path}">${out.join('')}</div>${canAdd ? `<button type="button" class="add" data-act="addRow" data-path="${path}" data-tpl="${o.tpl || ''}">＋ ${e(o.addLabel || '하나 더 적기')}</button>` : ''}`;
}

// 선택 보조 입력 (접어둠)
export function optional(path, label, placeholder) {
  const v = getPath(path) || '';
  return `<details class="opt"${v ? ' open' : ''}><summary>${e(label)} <span class="muted">(선택)</span></summary>${field(path, { placeholder })}</details>`;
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
