// NEX — asisten AI mini, "bintang" plot twist. IDENTITAS TERKUNCI (bentuk TIDAK boleh berubah):
// bola putih gading ± ukuran kepala Leo · tanpa kaki · melayang setinggi dada · bayangan kecil di lantai
// · wajah layar bulat dengan DUA MATA LED CYAN BULAT · antena kecil dengan UJUNG BOLA CAHAYA KUNING.
// Yang boleh berubah hanya KECERAHAN & EKSPRESI (tabel evolusi per era) — lewat opts.
//
// Digambar sebagai satu papan (billboard sprite) seperti karakter stickman: gaya "2D di ruang 3D",
// sehingga wajahnya selalu terbaca dari sudut kamera mana pun dan urutan gambarnya tidak pernah salah.

const INK = '#26262e';
const IVORY = '#f5efe2';
const IVORY_SH = '#ddd3c0';
const CYAN = '#39e0ff';
const YELLOW = '#ffd23f';
const SCREEN = '#101820';

// ── ekspresi wajah NEX (layar) ────────────────────────────────────────────────
function facePath(ctx, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, r); else ctx.rect(-w / 2, -h / 2, w, h);
  ctx.closePath();
}

function drawEye(ctx, x, y, r, open, bright, look = [0, 0]) {
  ctx.save();
  // kelopak: open=1 mata bulat penuh, 0 merem (garis)
  const rr = r * (0.35 + 0.65 * open);
  ctx.fillStyle = CYAN; ctx.globalAlpha = 0.25 + 0.75 * bright;
  ctx.beginPath(); ctx.ellipse(x + look[0] * r * 0.3, y + look[1] * r * 0.3, rr, Math.max(r * 0.09, rr * (open < 0.18 ? 0.16 : 1)), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = Math.min(1, 0.5 + bright);
  ctx.fillStyle = '#eafcff';
  ctx.beginPath(); ctx.arc(x + look[0] * r * 0.3 - rr * 0.28, y + look[1] * r * 0.3 - rr * 0.3, rr * 0.3, 0, Math.PI * 2);
  ctx.fill();
  if (bright > 0.55) {                       // pendar mata saat sudah terang
    ctx.globalAlpha = (bright - 0.55) * 0.9;
    ctx.fillStyle = CYAN;
    ctx.beginPath(); ctx.arc(x, y, rr * 1.9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ── builder ──────────────────────────────────────────────────────────────────
// opts:
//   pos:[x,y,z]            tinggi y = tinggi melayang (default setinggi dada: 1.15)
//   size                   diameter bola (m). default 0.30 (± ukuran kepala Leo 1.7m)
//   bright:[a,b]           rentang kecerahan mata/aura selama adegan (era 1-4 rendah, era 5-6 naik, era 7-9 penuh)
//   blink                  periode kedip (detik) — lambat saat redup
//   mouth                  'none' | 'flat' | 'smile' | 'open'
//   smileAt                waktu lokal ketika senyum pertama muncul (mulai)
//   antennaOn              true = ujung antena kuning menyala stabil (era 7-9)
//   agility                1 = lambat/bayi, 2 = gesit & dekat Leo
//   mood                   {eyes,mouth,look} statis per frame (bisa diubah via nex.face())
export function makeNEX(S, opts = {}) {
  const { W, M } = S;
  const size = opts.size || 0.3;
  const r = size / 2;
  const base = { pos: opts.pos || [0, 1.15, 0], bright: opts.bright || [0.35, 0.35], blink: opts.blink ?? 4.6,
    mouth: opts.mood?.mouth || opts.mouth || 'none', smileAt: opts.smileAt ?? null,
    antennaOn: !!opts.antennaOn, agility: opts.agility || 1, look: opts.mood?.look || [0, 0],
    eyes: opts.mood?.eyes || 'normal' };
  const dur = opts.dur || S.duration || 10;
  const sway = opts.pos[0], swayZ = opts.pos[2];

  // bayangan kecil di lantai
  const shY = opts.floorY ?? 0.012;
  const shadow = W.plane({ id: (opts.id || 'nex') + 'Shadow', size: [size * 1.15, size * 1.15], pos: [sway, shY, swayZ],
    color: '#0b1020', opacity: 0.18, layer: 0 });

  // bola tubuh + wajah = satu papan
  const h = size * 1.62;
  const body = W.sprite({
    id: (opts.id || 'nex') + 'Body', pos: base.pos, size: [h, h], anchor: 'center',
    draw: (ctx, t, o) => {
      const st = o._st || (o._st = { bright: base.bright[0], blink: 1, smile: 0, antenna: 0, bob: 0 });
      const b = st.bright;
      ctx.save();
      ctx.lineWidth = 0.014; ctx.strokeStyle = INK; ctx.lineJoin = 'round';

      // pendar/aura
      if (b > 0.05) {
        const g = ctx.createRadialGradient(0, size * 0.1, r * 0.2, 0, size * 0.1, r * 3.1);
        g.addColorStop(0, `rgba(90,225,255,${0.30 * b})`); g.addColorStop(1, 'rgba(90,225,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, size * 0.1, r * 3.1, 0, Math.PI * 2); ctx.fill();
      }

      // antena (di atas bola) + ujung bola cahaya kuning
      const ay = -size * 0.52;
      ctx.strokeStyle = INK; ctx.lineWidth = 0.016;
      ctx.beginPath(); ctx.moveTo(0, ay); ctx.lineTo(0, ay - size * 0.2); ctx.stroke();
      const tipY = ay - size * 0.235, tr = size * 0.075;
      const ant = st.antenna;
      ctx.fillStyle = ant > 0.04 ? YELLOW : '#c9b06a';
      if (ant > 0.04) {
        const gg = ctx.createRadialGradient(0, tipY, tr * 0.2, 0, tipY, tr * 3.4);
        gg.addColorStop(0, `rgba(255,210,63,${0.55 * ant})`); gg.addColorStop(1, 'rgba(255,210,63,0)');
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, tipY, tr * 3.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = YELLOW;
      }
      ctx.beginPath(); ctx.arc(0, tipY, tr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 0.012; ctx.stroke();

      // bola tubuh (sedikit gepeng + sisi gelap biar terasa bulat)
      const by = size * 0.1;
      ctx.fillStyle = IVORY; ctx.strokeStyle = INK; ctx.lineWidth = 0.016;
      ctx.beginPath(); ctx.ellipse(0, by, r, r * 0.96, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = IVORY_SH;
      ctx.beginPath(); ctx.ellipse(r * 0.42, by + r * 0.22, r * 0.62, r * 0.5, -0.5, 0, Math.PI * 2); ctx.fill();

      // layar wajah
      const fw = r * 1.32, fh = r * 1.02, fy = by - r * 0.02;
      ctx.fillStyle = SCREEN; ctx.strokeStyle = INK; ctx.lineWidth = 0.014;
      ctx.save(); ctx.translate(0, fy); facePath(ctx, fw, fh, r * 0.34); ctx.fill(); ctx.stroke(); ctx.restore();

      // dua mata LED cyan bulat
      const er = r * 0.19, ey = fy - fh * 0.08, open = st.blink;
      drawEye(ctx, -fw * 0.21, ey, er, open, b, st.look || [0, 0]);
      drawEye(ctx, fw * 0.21, ey, er, open, b, st.look || [0, 0]);

      // mulut (senyum sederhana / garis), hanya saat kecerahan cukup
      const mo = st.mouth, alpha = M.clamp((b - 0.25) / 0.35, 0, 1);
      if (mo !== 'none' && alpha > 0.02) {
        ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = CYAN; ctx.lineWidth = 0.017; ctx.lineCap = 'round';
        const my = fy + fh * 0.27, mw = fw * 0.22 * (1 + st.smile * 0.5);
        ctx.beginPath();
        if (mo === 'open') { ctx.fillStyle = CYAN; ctx.globalAlpha = alpha * 0.8;
          ctx.beginPath(); ctx.ellipse(0, my, mw * 0.55, fh * 0.1, 0, 0, Math.PI * 2); ctx.fill(); }
        else { ctx.moveTo(-mw, my - st.smile * fh * 0.06); ctx.quadraticCurveTo(0, my + st.smile * fh * 0.16, mw, my - st.smile * fh * 0.06); ctx.stroke(); }
        ctx.restore();
      }
      ctx.restore();
      return o;
    },
    update: (t, o) => { o.draw && 0; },
  });

  // cahaya nyata di dunia (bloom di Blender / pendar di backend lain)
  const glow = W.light({ pos: [base.pos[0], base.pos[1], base.pos[2] + 0.1], color: '#7fe8ff', radius: size * 1.4, intensity: 0.25 });

  const st = { bright: base.bright[0], blink: 1, smile: base.smileAt !== null && opts.smileFromStart ? 1 : 0,
    antenna: base.antennaOn ? 1 : 0, mouth: base.mouth, look: base.look, t0: 0 };

  const nex = {
    id: opts.id || 'nex', body, shadow, glow, st,
    // ubah ekspresi per waktu (mirip ch.face di karakter)
    face(keys) { nex._face = keys; return nex; },
    set(p) { Object.assign(st, p); return nex; },
    // dipanggil dari scene.update(t) — sinkron dengan kata lewat S.at(...)
    tick(t) {
      const p = M.clamp(t / Math.max(0.001, dur), 0, 1);
      st.bright = M.lerp(base.bright[0], base.bright[1], opts.brightEase === 'in' ? p * p : p);
      // kedip: lambat & berat saat redup, cepat saat gesit
      const period = base.blink * (1.35 - 0.6 * st.bright) / (0.8 + 0.4 * base.agility);
      const ph = (t % period) / period;
      st.blink = ph < 0.07 ? Math.abs(Math.cos(ph / 0.07 * Math.PI)) : 1;
      // senyum pertama (akhir adegan 6)
      if (base.smileAt !== null) st.smile = M.clamp((t - base.smileAt) / 0.5, 0, 1);
      if (base.antennaOn) st.antenna = M.clamp(0.15 + (t / Math.max(0.001, dur)) * 1.2, 0, 1);
      // mulut: override dari face() bila ada
      let mouth = base.mouth;
      if (nex._face) {
        for (const k of nex._face) if (t >= k.t) { if (k.mouth) mouth = k.mouth; if (k.look) st.look = k.look; if (k.bright != null) base.bright[1] = k.bright; }
      }
      if (st.smile > 0.4 && mouth === 'none') mouth = 'smile';
      st.mouth = mouth;
      // melayang + goyang (era muda: lamban, era akhir: gesit & mendekat)
      const ag = base.agility;
      const bob = Math.sin(t * (0.9 + 0.7 * ag)) * (0.018 + 0.014 * ag);
      const dx = Math.sin(t * (0.5 + 0.4 * ag)) * 0.02 * ag;
      body.pos = [sway + dx, base.pos[1] + bob, swayZ + Math.cos(t * (0.42 + 0.3 * ag)) * 0.015 * ag];
      glow.pos = [body.pos[0], body.pos[1], body.pos[2] + 0.1];
      glow.intensity = 0.1 + 1.15 * st.bright * (base.antennaOn ? 1.25 : 1);
      shadow.pos = [body.pos[0], shY, body.pos[2]];
      shadow.opacity = 0.10 + 0.10 * st.bright - bob * 0.6;
      if (body._st) Object.assign(body._st, { bright: st.bright, blink: st.blink, smile: st.smile, antenna: st.antenna, mouth, look: st.look });
      return body._st;
    },
  };
  // pastikan updater jalan untuk objek yang dibuat sebelum update dipasang
  W.updaters.push({ update: (t) => nex.tick(t) });
  return nex;
}
