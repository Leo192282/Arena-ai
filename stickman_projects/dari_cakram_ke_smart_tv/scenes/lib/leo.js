// Set kamar Leo + properti kunci: Buku Waktu, HP, laptop.
import { FONT, textCanvas, blit } from './common.js';

/** Gaya LEO sesuai referensi: kepala putih, outline tebal, rambut bervolume, kacamata bulat besar,
 *  hoodie oranye dengan kerah + tali putih, tas selempang biru dengan tutup & gesper. */
export const LEO_STYLE = {
  // TERKUNCI sesuai naskah "DARI CAKRAM KE SMART TV"
  skin: '#ffffff', line: '#141414', lineW: 0.024, outlineW: 0.014,
  body: 'shirt', shirt: '#f08a2e', shirtShade: true,
  hair: 'short', hairColor: '#141414',      // rambut hitam pendek, jambul ke kanan
  glasses: true,                                 // kacamata bulat hitam (satu pasang)
  hood: '#e8791c', strings: '#f4f6fa',           // kerah + tali hoodie oranye
  badge: '#ffffff', badgeText: 'L', badgeTextColor: '#f08a2e',   // huruf "L" di dada kiri
  shorts: '#141414',                             // celana pendek hitam di atas lutut
  feet: '#ffffff', sole: '#cfd4da',              // sneakers putih, sol abu-abu muda
  strap: '#2f6fb5', bag: '#2f6fb5', bagFlap: '#4189d8', bagBuckle: '#eef3f9',  // tas selempang biru
  hands: 'ball', handColor: '#141414',
};

export function leoRoom(W, P, { w = 5.6, d = 5.2, h = 2.85, night = true, modern = false, chair = true } = {}) {
  const wall = night ? '#2a3550' : '#c8d6e6';
  const floor = night ? '#3a3350' : '#8a6a4a';
  const r = P.room(W, { w, d, h, wall, floor, floorStyle: 'wood', ceiling: night ? '#1d2437' : '#e6eef7' });
  // jendela malam
  P.windowOn(W, r.back, { x: -0.9, y: 1.55, size: [1.5, 1.15], sky: night ? ['#0a1330', '#1c3a63'] : ['#7ec4ff', '#d6efff'], moon: night });
  // poster
  // poster abstrak (tanpa teks — aturan: teks di layar hanya tahun, label, caption, title card)
  P.wallDecal(W, r.back, { x: 1.25, y: 1.7, size: [0.86, 1.06], draw: (ctx, W2, H2) => {
    ctx.fillStyle = night ? '#1b2a4a' : '#e9f2ff'; ctx.fillRect(0, 0, W2, H2);
    ctx.strokeStyle = '#5ad1ff'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, W2 - 16, H2 - 16);
    ctx.strokeStyle = 'rgba(90,209,255,0.85)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(W2 * 0.5, H2 * 0.46, W2 * 0.26, H2 * 0.2, 0, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(W2 * 0.5, H2 * 0.46, W2 * 0.12, H2 * 0.09, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(159,182,216,0.7)'; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const y = H2 * (0.76 + i * 0.06);
      ctx.beginPath(); ctx.moveTo(W2 * 0.22, y); ctx.lineTo(W2 * (0.5 + 0.12 * Math.sin(i)), y); ctx.stroke();
    }
  } });
  // meja kerja (prefab: tinggi meja 0,72 m)
  P.table(W, { pos: [0.55, 0, -1.35], size: [1.55, 0.75, 0.72], color: night ? '#8a6640' : '#b08050' });
  W.light({ pos: [0.5, 1.35, -1.2], color: '#ffd9a0', radius: 1.8, intensity: 0.5 });
  // kursi
  if (chair) {
    W.box({ pos: [0.55, 0, -0.95], size: [0.5, 0.06, 0.5], color: night ? '#3d4a6b' : '#5b7fa8' });
    W.box({ pos: [0.55, 0.42, -0.72], size: [0.5, 0.52, 0.06], color: night ? '#3d4a6b' : '#5b7fa8' });
  }
  // lampu meja hangat
  if (night) { W.light({ pos: [1.25, 1.5, -1.2], color: '#ffcf8a', radius: 2.8, intensity: 0.8 }); W.light({ pos: [-1.4, 1.4, 1.2], color: '#9ec8ff', radius: 2.4, intensity: 0.35 }); }
  else W.light({ pos: [0.4, 2.2, 0.6], color: '#dff0ff', radius: 4.0, intensity: 0.55 });
  // rak buku
  W.box({ pos: [-2.05, 0, -1.9], size: [0.9, 1.5, 0.34], color: night ? '#4b3a2b' : '#7d5d3f', mat: 'wood' });
  for (let i = 0; i < 7; i++) {
    W.box({ pos: [-2.36 + i * 0.1, 0.62, -1.9], size: [0.055, 0.28, 0.26], color: ['#c05a4a', '#3f7f9e', '#c9a24a', '#4f8a5b'][i % 4] });
  }
  return r;
}

/** Buku Waktu: sampul cokelat + halaman bercahaya biru. st.open 0..1, st.glow 0..1 */
export function bukuWaktu(W, { id = 'buku', pos = [0.55, 0.72, -1.2], size = 0.62, st = null } = {}) {
  const state = st || { open: 0, glow: 0, rot: 0 };
  const o = W.sprite({
    id, pos, size: [size, size * 0.8], anchor: 'center', layer: 2,
    draw: (ctx, t) => {
      const s = size, w = s * 1.0, h = s * 0.78, open = Math.max(0, Math.min(1, state.open));
      ctx.save(); ctx.rotate(state.rot);
      // cahaya
      if (state.glow > 0.01) {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 1.9);
        g.addColorStop(0, `rgba(120,215,255,${0.55 * state.glow})`);
        g.addColorStop(1, 'rgba(120,215,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, s * 1.9, 0, 7); ctx.fill();
      }
      const ww = w * (1 + 0.55 * open);
      // sampul belakang
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-ww / 2, -h / 2, ww, h * (1 - 0.12 * open), h * 0.1);
      else ctx.rect(-ww / 2, -h / 2, ww, h * (1 - 0.12 * open));
      ctx.fillStyle = open > 0.15 ? '#eaf6ff' : '#6b4227';
      ctx.fill();
      ctx.lineWidth = s * 0.035; ctx.strokeStyle = '#3d2413'; ctx.stroke();
      // halaman bercahaya
      if (open > 0.1) {
        for (const sx of [-1, 1]) {
          ctx.save();
          ctx.translate(sx * ww * 0.24, 0);
          ctx.rotate(sx * 0.05 * open);
          ctx.fillStyle = `rgba(214,241,255,${0.9 * state.glow + 0.1})`;
          ctx.fillRect(-ww * 0.2, -h * 0.38, ww * 0.4, h * 0.72 * open);
          ctx.strokeStyle = `rgba(90,209,255,${0.5 + 0.5 * state.glow})`; ctx.lineWidth = s * 0.012;
          for (let i = 0; i < 5; i++) {
            const ly = -h * 0.28 + i * h * 0.14 * open;
            ctx.beginPath(); ctx.moveTo(-ww * 0.16, ly); ctx.lineTo(ww * 0.16, ly); ctx.stroke();
          }
          ctx.restore();
        }
      }
      // pita judul
      if (open < 0.3) {
        const bt = textCanvas('BUKU WAKTU', { ph: 150, color: '#f7e3ac' });
        const bw = ww * 0.92, bh = bw / bt.aspect;
        blit(ctx, bt, -bw / 2, -bh / 2, bw, bh);
      }
      ctx.restore();
    },
  });
  return { obj: o, st: state };
}

/** HP dengan layar menyala; st.on 0..1, st.pop for notifications */
export function phone(W, { id = 'phone', pos = [0, 1.2, 0], size = 0.16, st = null } = {}) {
  const state = st || { on: 1 };
  return W.sprite({
    id, pos, size: [size, size * 1.9], anchor: 'center', layer: 2,
    draw: (ctx) => {
      const w = size, h = size * 1.9;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, w * 0.18); else ctx.rect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = '#1b1f2a'; ctx.fill();
      ctx.fillStyle = `rgba(90,209,255,${0.55 + 0.45 * state.on})`;
      ctx.fillRect(-w * 0.4, -h * 0.4, w * 0.8, h * 0.8);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(-w * 0.3, -h * 0.3, w * 0.6, h * 0.06);
      ctx.fillRect(-w * 0.3, -h * 0.18, w * 0.42, h * 0.06);
    },
  });
}

/** laptop sederhana (layar + keyboard) dengan konten layar dari draw() */
export function laptop(W, { pos = [0, 0.72, 0], size = 0.7, screen = null } = {}) {
  const g = W.group({ pos });
  W.box({ parent: g, pos: [0, 0, 0], size: [size * 0.62, 0.03, size * 0.42], color: '#2b3040' });
  W.box({ parent: g, pos: [0, 0, -0.02], size: [size * 0.62, 0.02, size * 0.36], color: '#4a5266' });
  W.sprite({
    parent: g, pos: [0, size * 0.32, -size * 0.2], size: [size * 0.6, size * 0.38 * 1.4], mode: 'fixed', rot: [-12, 0, 0], layer: 1,
    draw: (ctx, t) => {
      const w = size * 0.6, h = size * 0.38 * 1.4;
      ctx.fillStyle = '#121722'; ctx.fillRect(-w / 2, -h, w, h);
      ctx.fillStyle = '#0d1420'; ctx.fillRect(-w / 2 + w * 0.04, -h + h * 0.07, w * 0.92, h * 0.84);
      if (screen) screen(ctx, t, w, h);
      else {
        const st2 = textCanvas('> siap', { ph: 90, color: '#5ad1ff' });
        blit(ctx, st2, -w * 0.42, -h * 0.5, w * 0.5, (w * 0.5) / st2.aspect);
      }
    },
  });
  return g;
}
