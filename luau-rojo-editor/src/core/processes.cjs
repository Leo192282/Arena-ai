const { spawn } = require('node:child_process');
const { StringDecoder } = require('node:string_decoder');
class Processes {
  constructor(emit) { this.emit = emit; this.children = new Map(); }
  start(kind, exe, args, cwd) {
    if (this.children.has(kind)) throw Error(kind + ' masih berjalan.');
    const child = spawn(exe, args, { cwd, windowsHide: true, shell: false, stdio: ['ignore', 'pipe', 'pipe'] });
    this.children.set(kind, child);
    this.emit({kind, type: 'started'});
    for (const stream of ['stdout', 'stderr']) {
      const decoder = new StringDecoder('utf8');
      child[stream].on('data', chunk => { const text = decoder.write(chunk); if (text) this.emit({kind, type: stream, text}); });
      child[stream].on('end', () => { const text = decoder.end(); if (text) this.emit({kind, type: stream, text}); });
    }
    child.on('error', e => this.emit({kind, type: 'error', text: e.message}));
    child.on('close', (code, signal) => {
      if (this.children.get(kind) === child) this.children.delete(kind);
      this.emit({kind, type: 'exit', code, signal});
    });
  }
  stop(kind) { const child = this.children.get(kind); if (child) child.kill(); }
  stopAll() { for (const kind of this.children.keys()) this.stop(kind); }
}
module.exports = { Processes };
