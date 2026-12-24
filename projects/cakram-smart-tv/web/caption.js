// Caption besar 2D di atas frame akhir (hanya teks; dunia tetap 3D).
import { clamp, back } from './util.js';
export function drawCaption(g, W, H, t, caps, y = 0.165) {
  for (const c of caps) { if (t < c.t0 || t > c.t1) continue; const k = back(clamp((t - c.t0) / 0.28)), o = clamp((c.t1 - t) / 0.18), words = c.text.split(' '); const S = W / 1080;
    g.save(); g.font = `${150 * S}px Lalezar`; let lines = [c.text]; if (g.measureText(c.text).width > W * 0.84) { const m = Math.ceil(words.length / 2); lines = [words.slice(0, m).join(' '), words.slice(m).join(' ')]; }
    let fs = 150; while (Math.max(...lines.map((l) => (g.font = `${fs * S}px Lalezar`, g.measureText(l).width))) > W * 0.84) fs -= 4;
    g.translate(W / 2, H * y); g.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); g.globalAlpha = Math.min(1, k * 1.2) * o; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    lines.forEach((l, i) => { const Y = (i - (lines.length - 1) / 2) * fs * 0.92 * S; g.lineWidth = fs * 0.2 * S; g.strokeStyle = '#1c1218'; g.strokeText(l, 0, Y + 5 * S); g.strokeText(l, 0, Y); g.fillStyle = i === lines.length - 1 && lines.length > 1 ? '#ffc93c' : '#ffffff'; g.fillText(l, 0, Y); }); g.restore(); }
}
