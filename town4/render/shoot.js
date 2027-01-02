// Driver: render bake.json frames via headless Chromium (SwiftShader) + puppeteer-core.
// Usage: node shoot.js <bake.json> <outdir> [--seg N] [--frames A-B] [--w 540] [--h 960] [--stride 1]
// Env: LD_LIBRARY_PATH must include sparti libs (see run commands).
const fs = require('fs');
const path = require('path');
const chromium = require('@sparticuz/chromium').default;
const puppeteer = require('puppeteer-core');

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 ? process.argv[i + 1] : def;
}
(async () => {
  const bakePath = path.resolve(process.argv[2]);
  const outdir = path.resolve(process.argv[3]);
  const seg = arg('seg', '0');
  const w = arg('w', '540'), h = arg('h', '960');
  const framesArg = arg('frames', null);
  const stride = parseInt(arg('stride', '1'), 10);
  fs.mkdirSync(outdir, { recursive: true });
  const bake = JSON.parse(fs.readFileSync(bakePath, 'utf8'));
  const total = bake.frames.length;
  let a = 0, b = total - 1;
  if (framesArg && framesArg.includes('-')) { const [x, y] = framesArg.split('-').map(Number); a = x; b = y; }
  const exe = await chromium.executablePath();
  const browser = await puppeteer.launch({
    executablePath: exe, headless: true,
    args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--no-sandbox', '--disable-gpu-sandbox', '--hide-scrollbars', '--allow-file-access-from-files',
      '--force-device-scale-factor=1', '--mute-audio'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: +w, height: +h, deviceScaleFactor: 1 });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  const url = 'file:///home/user/Arena-ai/town4/render/renderer.html?bake=file://' + bakePath + '&seg=' + seg + '&w=' + w + '&h=' + h;
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction('window.__ready === true || (window.__errs && window.__errs.length)', { timeout: 180000 });
  const errs = await page.evaluate(() => window.__errs);
  if (errs.length) console.log('renderer errors:\n' + errs.join('\n'));
  const info = await page.evaluate(() => window.__info);
  console.log('ready:', JSON.stringify(info));
  const t0 = Date.now();
  let done = 0;
  for (let i = a; i <= b; i += stride) {
    await page.evaluate((idx) => window.renderFrame(idx), i);
    const out = path.join(outdir, 'f' + String(i).padStart(4, '0') + '.png');
    await page.screenshot({ path: out });
    done++;
    if (done % 24 === 0 || i === a) {
      const el = (Date.now() - t0) / 1000;
      console.log(`frame ${i} (${done}) elapsed ${el.toFixed(1)}s fps ${(done / el).toFixed(2)}`);
    }
  }
  const errs2 = await page.evaluate(() => window.__errs);
  if (errs2.length) console.log('late errors:\n' + errs2.join('\n'));
  await browser.close();
  console.log('DONE', done, 'frames in', ((Date.now() - t0) / 1000).toFixed(1) + 's ->', outdir);
})().catch(e => { console.error('FAIL:', e.stack || e.message || e); process.exit(1); });
