const esbuild = require('esbuild');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
fs.mkdirSync(dist, { recursive: true });
for (const file of ['index.html', 'style.css']) fs.copyFileSync(path.join(root, 'src/renderer', file), path.join(dist, file));
esbuild.buildSync({ entryPoints: [path.join(root, 'src/renderer/app.js')], bundle: true, outfile: path.join(dist, 'app.js'), platform: 'browser', target: 'chrome140', legalComments: 'none' });
console.log('Renderer built in dist/.');
