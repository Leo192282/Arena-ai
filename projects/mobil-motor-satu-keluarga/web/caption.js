// Caption besar 2D di atas frame akhir (hanya teks; dunia tetap 3D).
import { clamp, back, smooth } from './util.js';
const pecah = (g, S, W, text, max) => { let fs = max; g.font = `${fs * S}px Lalezar`; const w = text.split(' '); let L = [text]; if (g.measureText(text).width > W * 0.84 && w.length > 1) { let b = 1e9; for (let i = 1; i < w.length; i++) { const a = [w.slice(0, i).join(' '), w.slice(i).join(' ')], m = Math.max(...a.map((l) => g.measureText(l).width)); if (m <= b) { b = m; L = a; } } } while (Math.max(...L.map((l) => (g.font = `${fs * S}px Lalezar`, g.measureText(l).width))) > W * 0.84) fs -= 4; return [L, fs]; };
export function drawCaption(g, W, H, t, caps, y = 0.165) {
  const S = W / 1080;
  for (const c of caps) { if (t < c.t0 || t > c.t1) continue; const k = back(clamp((t - c.t0) / 0.28)), o = clamp((c.t1 - t) / 0.18); g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (c.judul) { judul(g, W, H, S, t - c.t0, c); g.restore(); continue; }
    const [lines, fs] = pecah(g, S, W, c.text, lines1(c.text) ? 210 : 150); g.translate(W / 2, H * y); g.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); g.globalAlpha = Math.min(1, k * 1.2) * o; const lh = fs * 0.92 * S;
    lines.forEach((l, i) => { const Y = (i - (lines.length - 1) / 2) * lh; g.font = `${fs * S}px Lalezar`; g.lineWidth = fs * 0.2 * S; g.strokeStyle = '#1c1218'; g.strokeText(l, 0, Y + 5 * S); g.strokeText(l, 0, Y); g.fillStyle = (i === lines.length - 1 && lines.length > 1) || lines1(c.text) ? '#ffc93c' : '#ffffff'; g.fillText(l, 0, Y); });
    if (c.sub) { const f2 = 62 * S; g.font = `${f2}px Lalezar`; const w = g.measureText(c.sub).width, Y = (lines.length / 2) * lh + f2 * 0.95, z = clamp((t - c.t0 - 0.12) / 0.2); g.globalAlpha *= z; g.fillStyle = '#1c1218'; g.beginPath(); g.roundRect(-w / 2 - 34 * S, Y - f2 * 0.72, w + 68 * S, f2 * 1.36, f2 * 0.5); g.fill(); g.fillStyle = '#fff3d6'; g.fillText(c.sub, 0, Y + f2 * 0.06); } g.restore(); }
}
const lines1 = (s) => /^\d{4}$/.test(s);
/** kartu judul penutup */
function judul(g, W, H, S, u, c) {
  const a = smooth(clamp(u / 0.5)), G = g.createLinearGradient(0, 0, 0, H * 0.46); G.addColorStop(0, `rgba(24,14,22,${0.78 * a})`); G.addColorStop(0.7, `rgba(24,14,22,${0.5 * a})`); G.addColorStop(1, 'rgba(24,14,22,0)'); g.fillStyle = G; g.fillRect(0, 0, W, H * 0.46);
  c.text.forEach(([l, fs, col], i) => { const k = back(clamp((u - 0.12 - i * 0.14) / 0.32)); if (k <= 0) return; g.save(); g.translate(W / 2, H * c.y[i]); g.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); g.globalAlpha = clamp(k * 1.2); g.font = `${fs * S}px Lalezar`; g.lineWidth = fs * 0.2 * S; g.strokeStyle = '#1c1218'; g.strokeText(l, 0, 5 * S); g.strokeText(l, 0, 0); g.fillStyle = col; g.fillText(l, 0, 0); g.restore(); });
}
