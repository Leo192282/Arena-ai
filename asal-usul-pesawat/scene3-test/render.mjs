// Headless renderer: chromium + WebGL (SwiftShader) -> jpeg frames -> ffmpeg pipe -> mp4
import { chromium as pw } from 'playwright-core';
import chromiumPkg from '@sparticuz/chromium';
import fs from 'node:fs';
import zlib from 'node:zlib';
import http from 'node:http';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';

const ROOT = import.meta.dirname;                 // scene3-test/
const PAGE = path.join(ROOT, '..', 'scene3');     // scene3/ (served)
const LIB = '/tmp/al2023/lib';
process.env.FONTCONFIG_PATH ??= '/tmp/fonts';
process.env.LD_LIBRARY_PATH = `${LIB}:${process.env.LD_LIBRARY_PATH ?? ''}`;

const chromium = chromiumPkg.default ?? chromiumPkg;
const W = 1080, H = 1920, FPS = 30, DUR = 28.5, TOTAL = Math.round(DUR * FPS);
const SMOKE = process.argv.includes('--smoke');

// Debian sandbox: extract AL2023 system libs manually
if (!fs.existsSync(path.join(LIB, 'libnspr4.so'))) {
  const tar = zlib.brotliDecompressSync(
    fs.readFileSync(path.join(ROOT, '../node_modules/@sparticuz/chromium/bin/al2023.tar.br')));
  fs.writeFileSync('/tmp/al2023.tar', tar);
  execSync('mkdir -p /tmp/al2023 && tar -xf /tmp/al2023.tar -C /tmp/al2023');
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p === '/') p = '/index.html';
  const fp = path.join(PAGE, p);
  if (!fp.startsWith(PAGE) || !fs.existsSync(fp)) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] ?? 'application/octet-stream' });
  fs.createReadStream(fp).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
console.log('serving on 127.0.0.1:' + server.address().port);

const browser = await pw.launch({
  executablePath: await chromium.executablePath(),
  args: [...chromium.args, '--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  headless: true,
});
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
page.on('console', m => console.log('[page]', m.text()));
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/index.html`, { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', null, { timeout: 60000 });
console.log('scene ready');

fs.mkdirSync(path.join(ROOT, 'frames'), { recursive: true });

if (SMOKE) {
  const shots = [0.2, 1.5, 5, 13.5, 16, 18.5, 21, 25, 28];
  for (const t of shots) {
    const t0 = Date.now();
    await page.evaluate(tt => window.renderAt(tt), t);
    await page.screenshot({ path: path.join(ROOT, 'frames', `smoke-${String(t).replace('.', '_')}.png`), type: 'png' });
    console.log(`smoke t=${t}s  ${Date.now() - t0}ms`);
  }
  console.log('SMOKE_DONE');
} else {
  const out = path.join(ROOT, 'scene3-silent.mp4');
  const ff = spawn('ffmpeg', ['-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', out],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = 0; i < TOTAL; i++) {
    const t = i / FPS;
    await page.evaluate(tt => window.renderAt(tt), t);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 60 === 0) console.log(`FRAME ${i}/${TOTAL} elapsed=${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  console.log('RENDER_DONE', out);
}
await browser.close();
server.close();
process.exit(0);
