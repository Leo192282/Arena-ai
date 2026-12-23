// Alat bantu bersama: NEX (robot bola), label nama, papan teks, kerumunan, dan teks overlay.
export const FONT = 'Poppins, Arial, sans-serif';
export const INK = '#12151f';

/** Teks mengambang (tahun, status, nama program) dimatikan: yang boleh tampil cuma nama tokoh
 *  di atas kepala + title card penutup. */
let TEXT_ON = false;
export function showText(v) { TEXT_ON = !!v; }

const TEXC = new Map();

/** Kanvas teks beresolusi tinggi: bitmap diskalakan ke dunia → teks selalu tajam. */
export function textCanvas(text, { ph = 180, color = '#141926', bg = null, border = null, radius = 0.45, weight = 700, padX = 0.52, padY = 0.28, align = 'center' } = {}) {
  const key = [text, ph, color, bg, border, radius, weight, padX, padY, align].join('|');
  if (TEXC.has(key)) return TEXC.get(key);
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = `${weight} ${ph}px ${FONT}`;
  const tw = Math.max(1, probe.measureText(text).width);
  const c = document.createElement('canvas');
  c.width = Math.ceil(tw + ph * padX * 2);
  c.height = Math.ceil(ph * (1 + padY * 2));
  const x = c.getContext('2d');
  if (bg) {
    x.beginPath();
    if (x.roundRect) x.roundRect(ph * 0.02, ph * 0.02, c.width - ph * 0.04, c.height - ph * 0.04, ph * radius);
    else x.rect(ph * 0.02, ph * 0.02, c.width - ph * 0.04, c.height - ph * 0.04);
    x.fillStyle = bg; x.fill();
    if (border) { x.lineWidth = ph * 0.07; x.strokeStyle = border; x.stroke(); }
  }
  x.font = `${weight} ${ph}px ${FONT}`;
  x.fillStyle = color; x.textAlign = align; x.textBaseline = 'middle';
  x.fillText(text, align === 'center' ? c.width / 2 : ph * padX, c.height / 2 + ph * 0.02);
  const out = { canvas: c, aspect: c.width / c.height };
  TEXC.set(key, out);
  return out;
}

export function blit(ctx, tex, x, y, w, h) { ctx.drawImage(tex.canvas, x, y, w, h); }

export function txt(ctx, s, x, y, size, { color = '#fff', weight = 700, align = 'center', base = 'middle', stroke = 0, strokeColor = 'rgba(0,0,0,0.85)', alpha = 1, tracking = 0, glow = 0 } = {}) {
  if (!TEXT_ON) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
  if (stroke) { ctx.lineWidth = stroke; ctx.strokeStyle = strokeColor; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = color;
  if (tracking) {
    const chars = [...s];
    const widths = chars.map((c) => ctx.measureText(c).width + tracking);
    const total = widths.reduce((a, b) => a + b, 0) - tracking;
    let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    const old = ctx.textAlign; ctx.textAlign = 'left';
    chars.forEach((c, i) => { ctx.fillText(c, cx, y); cx += widths[i]; });
    ctx.textAlign = old;
  } else ctx.fillText(s, x, y);
  ctx.restore();
}

export function pill(ctx, x, y, w, h, { fill = 'rgba(10,16,26,0.72)', stroke = 'rgba(255,255,255,0.22)', r = null, lw = 2 } = {}) {
  if (!TEXT_ON) return;
  const rr = r == null ? h / 2 : r;
  ctx.save();
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x - w / 2, y - h / 2, w, h, rr);
  else ctx.rect(x - w / 2, y - h / 2, w, h);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
  ctx.restore();
}

/* ---------- NEX: robot bola putih gading + mata cyan + antena ujung kuning ---------- */
export function makeNex(W, { id = 'nex', pos = [0, 1.25, 0], size = 0.52, st = null, shadow = true } = {}) {
  const state = st || { bright: 0.32, mood: 'plain', glow: 0.18, blink: 0, ant: 0.25, tilt: 0 };
  const o = W.sprite({
    id, pos: pos.slice(), size: [size, size], anchor: 'center', layer: 2,
    draw: (ctx, t) => drawNex(ctx, t, size, state),
  });
  let sh = null;
  if (shadow) {
    sh = W.sprite({
      pos: [pos[0], 0.012, pos[2]], size: [size * 0.62, size * 0.2], anchor: 'center', layer: 1, opacity: 0.28,
      draw: (ctx) => {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.31);
        g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, size * 0.31, size * 0.1, 0, 0, 7); ctx.fill();
      },
    });
  }
  return {
    obj: o, shadow: sh, st: state,
    set(p) { Object.assign(state, p); if (p.pos) { o.pos = p.pos.slice(); if (sh) sh.pos = [p.pos[0], 0.012, p.pos[2]]; } return this; },
  };
}

function drawNex(ctx, t, size, st) {
  const R = size * 0.30;
  const bright = Math.max(0, Math.min(1, st.bright));
  // aura
  if (st.glow > 0.01) {
    const g = ctx.createRadialGradient(0, 0, R * 0.4, 0, 0, R * 2.2);
    g.addColorStop(0, `rgba(90,230,255,${0.30 * st.glow})`);
    g.addColorStop(1, 'rgba(90,230,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 2.2, 0, 7); ctx.fill();
  }
  const ay = -R * 1.55, tilt = st.tilt || 0;
  ctx.save();
  ctx.translate(0, 0);
  // antena
  ctx.save();
  ctx.rotate((tilt * Math.PI) / 180);
  ctx.strokeStyle = '#8d8577'; ctx.lineWidth = size * 0.018; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -R * 0.86); ctx.lineTo(0, ay + R * 0.14); ctx.stroke();
  const bg = ctx.createRadialGradient(0, ay, 0, 0, ay, size * 0.075);
  const aa = 0.35 + 0.65 * (st.ant ?? 0.3);
  bg.addColorStop(0, `rgba(255,239,160,${aa})`);
  bg.addColorStop(0.45, `rgba(255,206,64,${aa})`);
  bg.addColorStop(1, 'rgba(255,196,40,0)');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, ay, size * 0.075, 0, 7); ctx.fill();
  ctx.restore();
  // badan
  const body = ctx.createRadialGradient(-R * 0.35, -R * 0.42, R * 0.15, 0, 0, R * 1.08);
  body.addColorStop(0, '#fffdf7'); body.addColorStop(0.6, '#f4ecdd'); body.addColorStop(1, '#d8cdb8');
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
  ctx.lineWidth = Math.max(1.6, size * 0.018); ctx.strokeStyle = 'rgba(40,38,46,0.85)'; ctx.stroke();
  // layar wajah
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, R * 0.06, R * 0.74, R * 0.62, 0, 0, 7);
  ctx.fillStyle = `rgba(18,26,38,${0.82 + 0.12 * bright})`; ctx.fill();
  ctx.restore();
  // mata LED
  const er = R * 0.15, ex = R * 0.3, ey = -R * 0.02;
  const blink = st.blink > 0 ? Math.max(0.06, 1 - st.blink) : 1;
  const eyeAlpha = 0.18 + 0.82 * bright;
  for (const sx of [-1, 1]) {
    const g = ctx.createRadialGradient(sx * ex, ey, 0, sx * ex, ey, er * 2.6);
    g.addColorStop(0, `rgba(180,255,255,${eyeAlpha})`);
    g.addColorStop(0.45, `rgba(70,240,255,${0.85 * eyeAlpha})`);
    g.addColorStop(1, 'rgba(70,240,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx * ex, ey, er * 2.6, 0, 7); ctx.fill();
    ctx.fillStyle = `rgba(225,255,255,${eyeAlpha})`;
    ctx.beginPath(); ctx.ellipse(sx * ex, ey, er, er * blink, 0, 0, 7); ctx.fill();
  }
  // mulut
  ctx.strokeStyle = `rgba(120,245,255,${0.9 * bright})`; ctx.lineWidth = R * 0.075; ctx.lineCap = 'round';
  if (st.mood === 'smile' || st.mood === 'happy') {
    ctx.beginPath(); ctx.arc(0, R * 0.16, R * 0.24, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else if (st.mood === 'sad') {
    ctx.beginPath(); ctx.arc(0, R * 0.42, R * 0.22, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
  } else if (st.mood === 'wow' || st.mood === 'o') {
    ctx.beginPath(); ctx.arc(0, R * 0.3, R * 0.13, 0, 7); ctx.stroke();
  } else if (st.mood === 'flat') {
    ctx.beginPath(); ctx.moveTo(-R * 0.18, R * 0.3); ctx.lineTo(R * 0.18, R * 0.3); ctx.stroke();
  }
  if (st.mood === 'x') {  // tanda silang kecil (salah)
    ctx.strokeStyle = '#ff5c62'; ctx.lineWidth = R * 0.12;
    ctx.beginPath(); ctx.moveTo(-R * 0.2, R * 0.16); ctx.lineTo(R * 0.2, R * 0.48); ctx.moveTo(R * 0.2, R * 0.16); ctx.lineTo(-R * 0.2, R * 0.48); ctx.stroke();
  }
  if (st.mood === 'think') { // tanda tanya di atas kepala
    ctx.fillStyle = 'rgba(255,231,120,0.95)';
    ctx.font = `700 ${R * 0.9}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', R * 0.95, -R * 1.15);
  }
  ctx.restore();
}

/* ---------- label nama / papan kecil menempel di dunia ---------- */
export function tag(W, text, pos, { h = 0.16, bg = 'rgba(255,255,255,0.95)', color = '#141926', border = 'rgba(20,25,38,0.9)', id = null, alpha = 1, yaw = 0, billboard = false } = {}) {
  const tex = textCanvas(text, { ph: 200, color, bg, border, padX: 0.46, padY: 0.30 });
  const w = h * 1.5 * tex.aspect;
  return W.sprite({
    id, pos, size: [w, h * 1.5], anchor: billboard ? 'center' : 'bottom', layer: 2, opacity: alpha,
    ...(billboard ? {} : { mode: 'fixed', rot: [0, yaw, 0], texRes: 512 }),
    draw: (ctx) => { blit(ctx, tex, -w / 2, -h * 1.5, w, h * 1.5); },
  });
}

/* ---------- label tajam di layar dari titik dunia ---------- */
const RAD = Math.PI / 180;
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm3 = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Proyeksi titik dunia → fraksi layar (x,y 0..1, y ke bawah). Faktor 0.74 = kalibrasi engine. */
export function projector(S) {
  const w = S.width || 1080, h = S.height || 1920;
  return (t, P) => {
    const pose = S.cam.sample(t);
    const f = nrm3(sub3(pose.target, pose.pos));
    const r = nrm3(crs3(f, [0, 1, 0]));
    const u = crs3(r, f);
    const d = sub3(P, pose.pos);
    const depth = Math.max(0.05, dot3(d, f));
    const tf = 0.74 * Math.tan((pose.fov || 45) * RAD / 2);
    return {
      x: 0.5 + (dot3(d, r) / depth) / (2 * tf * (w / h)),
      y: 0.5 - (dot3(d, u) / depth) / (2 * tf),
      s: (h / 2) / (depth * tf),
      depth,
    };
  };
}

/** Label nama di layar pada titik dunia (tajam, ukuran px tetap). */
export function label3d(ctx, p, text, { size = 30, color = '#141926', bg = 'rgba(255,255,255,0.95)', border = 'rgba(20,25,38,0.9)', alpha = 1, W = 1080, H = 1920, pad = 0.5 } = {}) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `700 ${size}px ${FONT}`;
  const tw = ctx.measureText(text).width;
  const bw = tw + size * pad * 2, bh = size * 1.72;
  const x = p.x * W, y = p.y * H;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x - bw / 2, y - bh / 2, bw, bh, bh * 0.34); else ctx.rect(x - bw / 2, y - bh / 2, bw, bh);
  ctx.fillStyle = bg; ctx.fill();
  ctx.lineWidth = size * 0.11; ctx.strokeStyle = border; ctx.stroke();
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + size * 0.04);
  ctx.restore();
}

/* ---------- kerumunan / siluet orang murah (satu sprite berisi beberapa figur) ---------- */
export function crowd(W, { pos = [0, 0, -3], size = [6, 2.2], n = 8, color = 'rgba(24,32,48,0.55)', seed = 1, id = null, sway = 0.02 } = {}) {
  const rnd = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233 + seed * 37.719) * 43758.5453; return v - Math.floor(v); };
  return W.sprite({
    id, pos, size, anchor: 'bottom', layer: 1,
    draw: (ctx, t) => {
      const [w, h] = size;
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + w * ((i + 0.5 + (rnd(i, 1) - 0.5) * 0.5) / n);
        const hh = h * (0.62 + 0.36 * rnd(i, 2));
        const sway2 = Math.sin(t * (0.9 + rnd(i, 3)) + i) * sway * hh;
        ctx.strokeStyle = color; ctx.fillStyle = color;
        ctx.lineWidth = Math.max(2, hh * 0.055);
        ctx.beginPath(); ctx.arc(x + sway2, -(hh - hh * 0.1), hh * 0.1, 0, 7); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x + sway2, -hh * 0.86); ctx.lineTo(x + sway2, -hh * 0.42);
        ctx.moveTo(x + sway2, -hh * 0.78); ctx.lineTo(x + sway2 - hh * 0.16, -hh * 0.55);
        ctx.moveTo(x + sway2, -hh * 0.78); ctx.lineTo(x + sway2 + hh * 0.16, -hh * 0.55);
        ctx.moveTo(x + sway2, -hh * 0.42); ctx.lineTo(x + sway2 - hh * 0.13, 0);
        ctx.moveTo(x + sway2, -hh * 0.42); ctx.lineTo(x + sway2 + hh * 0.13, 0);
        ctx.stroke();
      }
    },
  });
}

/* ---------- paparan: ikon kecil melayang (pensil, gambar, video, kode, suara) ---------- */
export function iconSprite(W, kind, pos, { size = 0.62, color = '#5ad1ff', id = null } = {}) {
  return W.sprite({
    id, pos, size: [size, size], anchor: 'center', layer: 2,
    draw: (ctx, t) => {
      const s = size;
      const bob = Math.sin(t * 2.2 + pos[0] * 3) * s * 0.04;
      ctx.save(); ctx.translate(0, bob);
      const r = s * 0.44;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-r, -r, 2 * r, 2 * r, r * 0.34); else ctx.rect(-r, -r, 2 * r, 2 * r);
      ctx.fillStyle = 'rgba(14,22,34,0.86)'; ctx.fill();
      ctx.lineWidth = s * 0.03; ctx.strokeStyle = color; ctx.stroke();
      ctx.strokeStyle = '#eaf7ff'; ctx.fillStyle = '#eaf7ff'; ctx.lineWidth = s * 0.045; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const k = r * 0.52;
      if (kind === 'text') { for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-k, -k * 0.6 + i * k * 0.6); ctx.lineTo(k * (i === 2 ? 0.2 : 1), -k * 0.6 + i * k * 0.6); ctx.stroke(); } }
      if (kind === 'image') { ctx.strokeRect(-k, -k * 0.8, 2 * k, 1.6 * k); ctx.beginPath(); ctx.arc(-k * 0.35, -k * 0.25, k * 0.2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(-k * 0.9, k * 0.7); ctx.lineTo(-k * 0.1, -k * 0.1); ctx.lineTo(k * 0.9, k * 0.7); ctx.stroke(); }
      if (kind === 'video') { ctx.beginPath(); ctx.moveTo(-k * 0.55, -k * 0.8); ctx.lineTo(k * 0.85, 0); ctx.lineTo(-k * 0.55, k * 0.8); ctx.closePath(); ctx.fill(); }
      if (kind === 'code') { ctx.beginPath(); ctx.moveTo(-k * 0.2, -k * 0.8); ctx.lineTo(-k * 0.9, 0); ctx.lineTo(-k * 0.2, k * 0.8); ctx.moveTo(k * 0.2, -k * 0.8); ctx.lineTo(k * 0.9, 0); ctx.lineTo(k * 0.2, k * 0.8); ctx.stroke(); }
      if (kind === 'sound') { ctx.beginPath(); ctx.moveTo(-k * 0.8, -k * 0.25); ctx.lineTo(-k * 0.4, -k * 0.25); ctx.lineTo(0, -k * 0.8); ctx.lineTo(0, k * 0.8); ctx.lineTo(-k * 0.4, k * 0.25); ctx.lineTo(-k * 0.8, k * 0.25); ctx.closePath(); ctx.fill(); for (let i = 1; i <= 2; i++) { ctx.beginPath(); ctx.arc(k * 0.1, 0, k * 0.35 * i, -0.7, 0.7); ctx.stroke(); } }
      ctx.restore();
    },
  });
}

/* ---------- kartu teks di dunia (papan tulis / layar / dokumen) ---------- */
export function board(W, { pos = [0, 1.4, -2], size = [2.4, 1.2], rot = [0, 0, 0], bg = '#0e2233', line = '#2b6f8f', text = '', sub = '', textColor = '#eaf7ff', subColor = '#7fe1ff', id = null } = {}) {
  const t1 = text ? textCanvas(text, { ph: 220, color: textColor }) : null;
  const t2 = sub ? textCanvas(sub, { ph: 130, color: subColor }) : null;
  return W.sprite({
    id, pos, size, mode: 'fixed', rot, layer: 1, texRes: 1024,
    draw: (ctx) => {
      const [w, h] = size;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-w / 2, -h, w, h, Math.min(w, h) * 0.07); else ctx.rect(-w / 2, -h, w, h);
      ctx.fillStyle = bg; ctx.fill(); ctx.lineWidth = Math.min(w, h) * 0.035; ctx.strokeStyle = line; ctx.stroke();
      const fit = (tex, maxW, y, maxH) => {
        let hh = maxH, ww = hh * tex.aspect;
        if (ww > maxW) { ww = maxW; hh = ww / tex.aspect; }
        blit(ctx, tex, -ww / 2, y, ww, hh);
      };
      if (t1) fit(t1, w * 0.86, -h * (t2 ? 0.72 : 0.62), h * 0.34);
      if (t2) fit(t2, w * 0.82, -h * 0.36, h * 0.22);
    },
  });
}

/** Rangkaian shot dengan potongan tajam: {t, cut:true, ...opts} → pindah shot dalam ~1 frame.
 *  Tanpa cut, kamera bergerak halus dari shot sebelumnya (untuk push-in / tracking). */
export function cuts(cam, shots) {
  let prev = null;
  for (const s of shots) {
    const { t, cut, ...o } = s;
    if (cut && prev) cam.shot(Math.max(0, t - 0.04), prev);
    cam.shot(t, o);
    prev = o;
  }
}

/** Versi cuts() untuk kamera berbasis posisi absolut (cam.at). */
export function cutsAt(cam, shots) {
  let prev = null;
  for (const s of shots) {
    const { t, cut, ...o } = s;
    if (cut && prev) cam.at(Math.max(0, t - 0.05), prev);
    cam.at(t, o);
    prev = o;
  }
}
