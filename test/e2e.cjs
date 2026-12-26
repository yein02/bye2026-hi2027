// 사용: node test/e2e.cjs <chromium|webkit> <주소> <출력폴더> [iphone]
// 예시 기록을 넣고 모든 단계를 캡처한 뒤, 영수증·탑승권 PNG와 PDF를 실제로 만들어 저장합니다.
const pw = require('playwright');
const fs = require('fs');
const path = require('path');

const [, , browserName = 'chromium', base = 'http://localhost:8080/', out = 'test-out', device] = process.argv;
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.json'), 'utf8');
fs.mkdirSync(out, { recursive: true });
const errors = [];

async function blobToFile(page, expr, file) {
  const b64 = await page.evaluate(async (expr) => {
    const blob = await eval(expr);
    const buf = new Uint8Array(await (blob.blob || blob).arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(s);
  }, expr);
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  return fs.statSync(file).size;
}

(async () => {
  const browser = await pw[browserName].launch();
  const ctxOpts = device === 'iphone' ? { ...pw.devices['iPhone 13'] } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 };
  const results = {};
  for (const [label, opts] of [['mobile', ctxOpts], ['desktop', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }]]) {
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`[${label}] pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${label}] console: ${m.text()}`); });

    // 1) 처음 화면 + 직접 입력 흐름
    await page.goto(base);
    await page.waitForSelector('.start');
    await page.screenshot({ path: `${out}/${label}-00-start.png`, fullPage: true });
    await page.fill('[data-path="nickname"]', '테스트');
    await page.click('[data-act="begin"]');
    await page.waitForSelector('[data-path="months.0.events.0"]');
    await page.fill('[data-path="months.0.events.0"]', '처음으로 혼자 발표한 날');
    await page.click('[data-act="emo"][data-name="설렘"]');
    await page.click('[data-act="emo"][data-name="불안"]');
    await page.click('[data-act="emo"][data-name="기대"]');
    // 감정은 누르는 대로 두 개까지, 세 번째는 안 골라지고 알림만
    results[`${label}-emo-two-max`] = await page.$$eval('[data-act="emo"][aria-pressed="true"]', (els) => els.map((x) => x.dataset.name).sort().join(','));
    if (results[`${label}-emo-two-max`] !== '불안,설렘') errors.push(`${label}: 감정 두 개 제한이 이상함 (${results[`${label}-emo-two-max`]})`);
    results[`${label}-emo-limit-toast`] = await page.$eval('#toast', (t) => t.classList.contains('show') && t.textContent.includes('두 개까지'));
    if (!results[`${label}-emo-limit-toast`]) errors.push(`${label}: 감정 세 번째에 안내가 안 뜸`);
    await page.fill('.score-num', '-12');
    const nextOk = await page.$eval('.foot .next', (b) => !b.disabled);
    results[`${label}-manual-next-enabled`] = nextOk;
    await page.screenshot({ path: `${out}/${label}-01-month-typed.png`, fullPage: true });

    // 2) 예시 기록 넣기 (앞에서 입력한 내용의 자동 저장 타이머가 끝난 뒤에)
    await page.waitForTimeout(800);
    await page.evaluate((f) => { localStorage.setItem('yeonmal-2026-v1', f); }, fixture);
    await page.reload();
    await page.waitForSelector('#app');
    await page.evaluate(() => window.__yeonmal.go('boarding'));
    await page.waitForSelector('.pass');
    const ids = await page.evaluate(() => window.__yeonmal.steps());
    let n = 2;
    for (const id of ids) {
      await page.evaluate((id) => window.__yeonmal.go(id), id);
      await page.waitForTimeout(id === 'bridge' ? 4200 : id.startsWith('q') ? 1700 : id === 'receipt' ? 3300 : 350);
      const nm = `${String(n++).padStart(2, '0')}-${id}`;
      await page.screenshot({ path: `${out}/${label}-${nm}.png`, fullPage: true });
      const v = await page.evaluate(() => { const b = document.querySelector('.foot .next'); return b ? !b.disabled : null; });
      if (v === false) errors.push(`[${label}] ${id}: 다음 버튼이 막혀 있음 (예시 기록 기준)`);
    }

    // 2b) '다음' 버튼만 눌러 처음부터 끝까지 순서대로 가는지
    await page.evaluate(() => { const a = window.__yeonmal.steps(); window.__yeonmal.go(a[1]); });
    for (let i = 0; i < ids.length; i++) {
      const before = await page.evaluate(() => window.__yeonmal.S.step);
      if (before === 'boarding') break;
      const want = ids[ids.indexOf(before) + 1];
      await page.evaluate(() => { const b = document.querySelector('.foot .next') || document.querySelector('#app [data-act="next"]'); if (b) b.click(); });
      await page.waitForFunction((b) => window.__yeonmal.S.step !== b, before, { timeout: 8000 }).catch(() => {});
      const after = await page.evaluate(() => window.__yeonmal.S.step);
      if (after !== want) { errors.push(`[${label}] ${before}에서 다음 → ${after} (기대: ${want})`); break; }
    }

    // 3) 결과물
    await page.evaluate(() => window.__yeonmal.go('boarding'));
    await page.evaluate(() => document.fonts.ready);
    if (label === 'mobile') {
      results.receiptPNG = await blobToFile(page, 'window.__yeonmal.receiptPNG()', `${out}/receipt.png`);
      results.boardingPNG = await blobToFile(page, 'window.__yeonmal.boardingPNG(true)', `${out}/boarding-tall.png`);
      results.boardingPNGwide = await blobToFile(page, 'window.__yeonmal.boardingPNG(false)', `${out}/boarding-wide.png`);
      const t0 = Date.now();
      // 느린 망 흉내: PDF를 만드는 동안 처음 몇 번의 CSS 요청을 늦춤
      let cssN = 0;
      await page.route(/\.css$/, async (r) => { cssN++; if (cssN <= 4) await new Promise((x) => setTimeout(x, 2000)); r.continue(); });
      results.pdf = await blobToFile(page, 'window.__yeonmal.buildPDF()', `${out}/report.pdf`);
      await page.unroute(/\.css$/);
      results.pdfSeconds = (Date.now() - t0) / 1000;
      // 화면의 [PDF로 받기] 버튼도 실제로 눌러 봄
      await page.click('[data-act="savePDF"]');
      await page.waitForSelector('text=PDF가 준비됐어요', { timeout: 120000 });
      await page.screenshot({ path: `${out}/${label}-pdf-ready.png` });
    }
    await ctx.close();
  }
  await browser.close();
  results.errors = errors;
  fs.writeFileSync(`${out}/result.json`, JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
