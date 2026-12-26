// Test: launch @sparticuz/chromium via playwright-core, check WebGL + text rendering
import { chromium as pw } from 'playwright-core';
import chromiumPkg from '@sparticuz/chromium';

const chromium = chromiumPkg.default ?? chromiumPkg;

// Debian sandbox: extract AL2023 libs manually + point LD_LIBRARY_PATH there
import fs from 'node:fs';
import zlib from 'node:zlib';
import { execSync } from 'node:child_process';
const LIB = '/tmp/al2023/lib';
if (!fs.existsSync(`${LIB}/libnspr4.so`)) {
  const tar = zlib.brotliDecompressSync(fs.readFileSync(import.meta.dirname + '/../node_modules/@sparticuz/chromium/bin/al2023.tar.br'));
  fs.writeFileSync('/tmp/al2023.tar', tar);
  execSync('mkdir -p /tmp/al2023 && tar -xf /tmp/al2023.tar -C /tmp/al2023');
}
process.env.FONTCONFIG_PATH ??= '/tmp/fonts';
process.env.LD_LIBRARY_PATH = `${LIB}:${process.env.LD_LIBRARY_PATH ?? ''}`;

(async () => {
  const exePath = await chromium.executablePath();
  console.log('executable:', exePath);
  const browser = await pw.launch({
    executablePath: exePath,
    args: [...(chromium.args ?? []), '--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    headless: true,
  });
  const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
  await page.setContent(`<!doctype html><html><body style="margin:0">
    <div id="txt" style="font-family:'Arial Black',sans-serif;font-size:40px;color:#fff;background:#333">CAPTION TEST 1903</div>
    <canvas id="c" width="300" height="300"></canvas>
    <script>
      const gl = document.getElementById('c').getContext('webgl2') || document.getElementById('c').getContext('webgl');
      window.glInfo = gl ? gl.getParameter(gl.RENDERER) + ' | ' + gl.getParameter(gl.VENDOR) : 'NO_WEBGL';
      if (gl) {
        gl.clearColor(0.2, 0.5, 0.9, 1);
        gl.enable(gl.DEPTH_TEST);
        const vs = 'attribute vec3 p; void main(){ gl_Position = vec4(p, 1.0); }';
        const fs = 'void main(){ gl_FragColor = vec4(1.0, 0.6, 0.1, 1.0); }';
        function sh(t, s){ const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }
        const pr = gl.createProgram();
        gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs));
        gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
        gl.linkProgram(pr); gl.useProgram(pr);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,0.8,0, -0.8,-0.6,0, 0.8,-0.6,0]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(pr, 'p');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    <\/script>
  </body></html>`);
  await page.waitForTimeout(800);
  console.log('WebGL:', await page.evaluate(() => window.glInfo));
  await page.screenshot({ path: 'scene3-test/webgl-test.png' });
  console.log('screenshot saved');
  await browser.close();
  console.log('OK');
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
