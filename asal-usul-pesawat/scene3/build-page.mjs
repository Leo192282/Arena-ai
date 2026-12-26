// Generates scene3/index.html with inlined WOFF2 fonts (for headless determinism)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = import.meta.dirname;
const ab = fs.readFileSync(path.join(ROOT, '../node_modules/@fontsource/archivo-black/files/archivo-black-latin-400-normal.woff2')).toString('base64');
const inter = fs.readFileSync(path.join(ROOT, '../node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2')).toString('base64');

const html = `<!doctype html><html><head><meta charset="utf-8">
<style>
@font-face{font-family:'Archivo Black';src:url(data:font/woff2;base64,${ab}) format('woff2');font-weight:400 900;}
@font-face{font-family:'Inter';src:url(data:font/woff2;base64,${inter}) format('woff2');font-weight:400 900;}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#000}
#c{position:absolute;inset:0;width:1080px;height:1920px}
#ui{position:absolute;inset:0;pointer-events:none;font-family:'Archivo Black',sans-serif}
#timer{position:absolute;top:110px;left:50%;transform:translateX(-50%);font-size:92px;color:#fff;-webkit-text-stroke:5px #16161a;text-shadow:0 6px 18px rgba(0,0,0,.35);display:none;letter-spacing:2px}
#cap{position:absolute;bottom:130px;left:50%;transform:translateX(-50%);font-size:76px;color:#fff;-webkit-text-stroke:5px #16161a;text-shadow:0 8px 22px rgba(0,0,0,.4);white-space:nowrap;opacity:0;letter-spacing:1px}
.label{position:absolute;display:none;font-size:38px;color:#fff;background:rgba(22,22,26,.78);padding:8px 20px;border-radius:12px;transform:translate(-50%,-140%);letter-spacing:1px}
#fade{position:absolute;inset:0;background:#000;opacity:1}
</style></head><body>
<canvas id="c"></canvas>
<div id="ui">
  <div id="timer">00:00</div>
  <div id="cap"></div>
  <div class="label" id="lab-orville">ORVILLE</div>
  <div class="label" id="lab-wilbur">WILBUR</div>
  <div id="fade"></div>
</div>
<script type="module" src="./scene.js"></script>
</body></html>`;

fs.writeFileSync(path.join(ROOT, 'index.html'), html);
console.log('index.html written,', (html.length / 1024).toFixed(0), 'KB');
