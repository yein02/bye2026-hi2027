// 12개월 꺾은선 그래프 (SVG 도형 + HTML 글자)
// 글자는 HTML로 올려서, 이미지/PDF로 만들 때도 웹 글꼴이 그대로 쓰이게 함
import { S, scored, hiLo, monthEmos, emoGroup, escapeHTML, t } from './state.js';
import { EMO_COLORS } from './data.js';

let seq = 0;

const THEMES = {
  night: { line: '#e9e1d4', zero: 'rgba(233,225,212,.35)', grid: 'rgba(233,225,212,.08)', warm: '#f0c398', cool: '#6f86ad', dim: '#141920', dot: EMO_COLORS.night, dotStroke: '#141920', text: '#9aa1ab', strong: '#efe7da' },
  paper: { line: '#3a4652', zero: 'rgba(58,70,82,.35)', grid: 'rgba(58,70,82,.08)', warm: '#e6a46c', cool: '#7d9cc4', dim: '#fbfaf7', dot: EMO_COLORS.paper, dotStroke: '#fbfaf7', text: '#7d858c', strong: '#2c3640' },
};

export function yDomain() {
  const vals = scored().map((x) => x.v);
  if (!vals.length) return [-25, 25];
  let lo = Math.min(0, ...vals), hi = Math.max(0, ...vals);
  let span = hi - lo;
  if (span < 20) { const c = (hi + lo) / 2; lo = c - 10; hi = c + 10; span = 20; if (lo > 0) { hi -= lo; lo = 0; } if (hi < 0) { lo -= hi; hi = 0; } }
  const pad = span * 0.18;
  return [Math.max(-58, lo - pad), Math.min(58, hi + pad)];
}

export function quarterDomain(q) {
  return [Math.max(-0.5, q * 3 - 1.15), Math.min(11.5, q * 3 + 3.15)];
}

/**
 * el: 담을 요소
 * opts: { theme, height, focusQ, labels(분기 이름), marks(최고·최저), animate(true면 전체→분기 확대), months(점 강조할 달 목록) }
 */
export function mountChart(el, opts = {}) {
  const id = 'c' + (++seq);
  const th = THEMES[opts.theme || 'night'];
  const H = opts.height || 240;
  const [yMin, yMax] = opts.yDomain || yDomain();
  const full = [-0.5, 11.5];
  let domain = opts.focusQ != null && !opts.animate ? quarterDomain(opts.focusQ) : full;
  el.classList.add('chart');
  el.style.height = H + 'px';
  el.innerHTML = `<svg class="chart-svg" aria-hidden="true"></svg><div class="chart-labels"></div>`;
  const svg = el.querySelector('svg');
  const lab = el.querySelector('.chart-labels');
  const pts = S.months.map((m, i) => ({ i, v: m.score, emos: monthEmos(m) }));
  const { hi, lo } = opts.marks ? hiLo() : { hi: null, lo: null };
  const hasData = scored().length > 0;

  function draw(d) {
    const W = el.clientWidth || opts.width || 600;
    const padL = 26, padR = 14, padT = opts.labels ? 40 : 20, padB = 30;
    const x = (i) => padL + ((i - d[0]) / (d[1] - d[0])) * (W - padL - padR);
    const y = (v) => padT + ((yMax - v) / (yMax - yMin)) * (H - padT - padB);
    const y0 = y(0);
    const P = pts.filter((p) => p.v !== null && p.v !== undefined);
    let s = `<defs>
      <clipPath id="${id}a"><rect x="${padL - 8}" y="0" width="${W - padL - padR + 16}" height="${y0}"/></clipPath>
      <clipPath id="${id}b"><rect x="${padL - 8}" y="${y0}" width="${W - padL - padR + 16}" height="${H - y0}"/></clipPath>
      <clipPath id="${id}p"><rect x="${padL - 8}" y="0" width="${W - padL - padR + 16}" height="${H}"/></clipPath>
      <linearGradient id="${id}w" x1="0" y1="${y(yMax)}" x2="0" y2="${y0}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${th.warm}" stop-opacity=".55"/><stop offset="1" stop-color="${th.warm}" stop-opacity=".06"/></linearGradient>
      <linearGradient id="${id}c" x1="0" y1="${y0}" x2="0" y2="${y(yMin)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${th.cool}" stop-opacity=".06"/><stop offset="1" stop-color="${th.cool}" stop-opacity=".55"/></linearGradient>
    </defs><g clip-path="url(#${id}p)">`;
    // 분기 경계
    for (const b of [2.5, 5.5, 8.5]) s += `<line x1="${x(b)}" x2="${x(b)}" y1="${padT - 6}" y2="${H - padB + 4}" stroke="${th.grid}" stroke-width="1"/>`;
    // 면
    if (P.length >= 2) {
      const curve = smooth(P.map((p) => [x(p.i), y(p.v)]));
      const area = `M${x(P[0].i).toFixed(1)},${y0} L${curve.slice(1)} L${x(P[P.length - 1].i).toFixed(1)},${y0} Z`;
      s += `<path d="${area}" fill="url(#${id}w)" clip-path="url(#${id}a)"/>`;
      s += `<path d="${area}" fill="url(#${id}c)" clip-path="url(#${id}b)"/>`;
    }
    // 0선
    s += `<line x1="${padL - 6}" x2="${W - padR + 6}" y1="${y0}" y2="${y0}" stroke="${th.zero}" stroke-width="1" stroke-dasharray="3 4"/>`;
    if (P.length >= 2) s += `<path d="${smooth(P.map((p) => [x(p.i), y(p.v)]))}" fill="none" stroke="${th.line}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>`;
    // 점 (감정 그룹 색, 두 감정이면 바깥 고리)
    for (const p of P) {
      const g1 = emoGroup(p.emos[0]), g2 = p.emos[1] ? emoGroup(p.emos[1]) : null;
      const cx = x(p.i), cy = y(p.v);
      if (g2 && g2 !== g1) s += `<circle cx="${cx}" cy="${cy}" r="8.5" fill="${th.dot[g2]}"/>`;
      s += `<circle cx="${cx}" cy="${cy}" r="${g2 && g2 !== g1 ? 5.2 : 6}" fill="${th.dot[g1]}" stroke="${th.dotStroke}" stroke-width="${g2 && g2 !== g1 ? 1.4 : 2}"/>`;
    }
    // 분기 이름 괄호
    if (opts.labels) {
      for (let q = 0; q < 4; q++) {
        const a = x(q * 3 - 0.38), b = x(q * 3 + 2.38);
        s += `<path d="M${a},${padT - 12} L${a},${padT - 18} L${b},${padT - 18} L${b},${padT - 12}" fill="none" stroke="${th.zero}" stroke-width="1"/>`;
      }
    }
    s += '</g>';
    // 분기 흐리게
    if (opts.focusQ != null) {
      const a = x(opts.focusQ * 3 - 0.5), b = x(opts.focusQ * 3 + 2.5);
      s += `<rect x="0" y="0" width="${Math.max(0, a)}" height="${H}" fill="${th.dim}" opacity=".62"/>`;
      s += `<rect x="${b}" y="0" width="${Math.max(0, W - b)}" height="${H}" fill="${th.dim}" opacity=".62"/>`;
    }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    svg.innerHTML = s;

    // 글자
    let L = '';
    const stepW = (W - padL - padR) / (d[1] - d[0]);
    const inView = (i) => x(i) >= padL - 12 && x(i) <= W - padR + 12;
    for (let i = 0; i < 12; i++) {
      if (!inView(i)) continue;
      const dim = opts.focusQ != null && Math.floor(i / 3) !== opts.focusQ;
      L += `<span class="cl-m${dim ? ' dim' : ''}" style="left:${x(i)}px;top:${H - padB + 8}px;color:${th.text}">${stepW < 34 ? i + 1 : i + 1 + '월'}</span>`;
    }
    L += `<span class="cl-zero" style="left:${padL - 14}px;top:${y0}px;color:${th.text}">0</span>`;
    if (opts.labels) {
      for (let q = 0; q < 4; q++) {
        const name = t(S.quarters[q].name) || `${q + 1}분기`;
        L += `<span class="cl-q" style="left:${x(q * 3 + 1)}px;top:${padT - 22}px;color:${th.strong}">${escapeHTML(name)}</span>`;
      }
    }
    if (hi != null && inView(hi)) L += `<span class="cl-mark up" style="left:${x(hi)}px;top:${y(S.months[hi].score) - 12}px;color:${th.strong}">가장 좋았던 달</span>`;
    if (lo != null && inView(lo)) L += `<span class="cl-mark down" style="left:${x(lo)}px;top:${y(S.months[lo].score) + 12}px;color:${th.strong}">가장 힘들었던 달</span>`;
    if (!hasData) L += `<span class="cl-empty" style="color:${th.text}">점수를 적으면 여기에 그려져요</span>`;
    lab.innerHTML = L;
  }

  draw(domain);

  let raf = 0;
  function animateTo(target, ms = 1100) {
    cancelAnimationFrame(raf);
    const from = domain.slice();
    const t0 = performance.now();
    const ease = (k) => 1 - Math.pow(1 - k, 3);
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      const e = ease(k);
      domain = [from[0] + (target[0] - from[0]) * e, from[1] + (target[1] - from[1]) * e];
      draw(domain);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  if (opts.animate && opts.focusQ != null) {
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { domain = quarterDomain(opts.focusQ); draw(domain); }
    else setTimeout(() => animateTo(quarterDomain(opts.focusQ)), 450);
  }

  if (typeof ResizeObserver !== 'undefined' && !opts.static) {
    let lastW = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (!el.isConnected) { ro.disconnect(); return; }
      if (el.clientWidth !== lastW) { lastW = el.clientWidth; draw(domain); }
    });
    ro.observe(el);
  }
  return { draw: () => draw(domain), animateTo };
}

// 점을 지나는 부드러운 곡선(단조 3차 보간: 점 사이에서 위아래로 튀지 않음)
function smooth(pts) {
  const n = pts.length, f = (v) => v.toFixed(1);
  if (n < 3) return `M${pts.map((p) => `${f(p[0])},${f(p[1])}`).join(' L')}`;
  const d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
    if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  let s = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], dx = (x1 - x0) / 3;
    s += ` C${f(x0 + dx)},${f(y0 + m[i] * dx)} ${f(x1 - dx)},${f(y1 - m[i + 1] * dx)} ${f(x1)},${f(y1)}`;
  }
  return s;
}
