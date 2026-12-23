// Helper set untuk "AI: MESIN YANG BELAJAR BERPIKIR" — semua digambar dengan kode (tanpa generator).
// dipakai lintas adegan supaya identitas tokoh sejarah & properti konsisten.

const INK = '#1b1b22';

/** Label nama / label program di atas benda: papan kecil teks (bisa billboard atau tertempel). */
export function label(S, { text, pos, size = [0.9, 0.2], color = '#f4f7ff', bg = 'rgba(16,22,34,0.86)',
  accent = null, parent = null, fixed = false, rot = [0, 0, 0], fontSize = null, anchor = 'bottom' } = {}) {
  const { W } = S;
  return W.sprite({
    pos, size, parent, rot, anchor, mode: fixed ? 'fixed' : undefined,
    draw: (ctx) => {
      const [w, h] = size;
      ctx.save();
      ctx.fillStyle = bg; ctx.strokeStyle = accent || 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.012;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-w / 2, -h, w, h, h * 0.28); else ctx.rect(-w / 2, -h, w, h);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      if (accent) { ctx.fillStyle = accent; ctx.fillRect(-w / 2 + 0.02, -h + 0.02, 0.035, h - 0.04); }
      ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.scale(0.001, 0.001);                       // hindari font sub-pixel (di-clamp browser)
      let fs = fontSize || h * 0.52;
      ctx.font = `700 ${fs * 1000}px Poppins, Arial`;
      const maxW = w * 0.86 * 1000, tw = ctx.measureText(text).width;
      if (tw > maxW) { fs = fs * maxW / tw; ctx.font = `700 ${fs * 1000}px Poppins, Arial`; }   // auto-fit
      ctx.fillText(text, 0, -h * 0.48 * 1000);
      ctx.restore();
    },
  });
}

/** Tokoh sejarah: stickman sederhana + label nama terkunci. Gaya rambut/warna membedakan tokoh. */
export function figure(S, { pos, name, yaw = 0, height = 1.62, shirt = '#5b6472', hair = 'short',
  hairColor = '#2a2118', labelY = null, labelSize = [0.86, 0.19], accent = null, labelTint = 'rgba(16,22,34,0.86)',
  line = '#15151b', act = null, faceKeys = null, glasses = false, hat = null, hatColor = null } = {}) {
  const { W } = S;
  const ch = W.character({
    id: (name || 'fig').toLowerCase().replace(/[^a-z0-9]+/g, '_') + '_' + Math.round(pos[0] * 100),
    pos, yaw, height, facing: 'front', shadow: true, boardPull: 0.2,
    style: { line, lineW: 0.05, shirt, body: 'shirt', headShape: 'bean', hair, hairColor, glasses, hat, hatColor },
  });
  if (act) ch.act(act);
  if (faceKeys) ch.face(faceKeys);
  if (name) ch.nameLabel = label(S, { text: name, pos: [pos[0], pos[1] + (labelY ?? height * 1.2), pos[2]],
    size: labelSize, parent: null, bg: labelTint, accent });
  return ch;
}

/** Siluet kerumunan (jauh, sederhana) — untuk "sekitar dua puluh ilmuwan" / "dua ratus juta orang". */
export function crowd(S, { center, n = 12, spread = [3, 1.6], h = [1.35, 1.6], color = 'rgba(20,26,40,0.55)',
  t0 = 0, sway = 0.05, seed = 7 } = {}) {
  const { W, rand } = S;
  const list = [];
  for (let i = 0; i < n; i++) {
    const x = center[0] + rand.range(-spread[0] / 2, spread[0] / 2);
    const z = center[1] + rand.range(-spread[1] / 2, spread[1] / 2);
    const hh = rand.range(h[0], h[1]);
    const ph = rand.range(0, Math.PI * 2);
    const headR = hh * 0.14, bw = hh * 0.3;
    const s = W.sprite({
      pos: [x, hh / 2, z], size: [bw * 1.7, hh * 1.15], anchor: 'center',
      draw: (ctx, t) => {
        const k = Math.sin((t - t0) * 0.9 + ph) * sway;
        ctx.save(); ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineJoin = 'round';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(-bw / 2 + k * 0.3, -hh * 0.2, bw, hh * 0.72, bw * 0.42);
        else ctx.rect(-bw / 2 + k * 0.3, -hh * 0.2, bw, hh * 0.72);
        ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.arc(k, -hh * 0.2 - headR * 0.9, headR, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      },
    });
    list.push(s);
  }
  return list;
}

/** Papan/layar besar dengan teks & sub-teks (skor, tahun, label program). */
export function panel(S, { pos, size = [2.2, 1.2], rot = [0, 0, 0], bg = '#0e1420', frame = '#2b3546',
  title = '', titleColor = '#ffffff', sub = '', subColor = '#8fd8ff', parent = null, glow = 0,
  rows = null, rowColor = '#cfe3ff', lines = null, lineColor = '#7fe8ff', fixed = true } = {}) {
  const { W } = S;
  const [w, h] = size;
  return W.sprite({
    pos, size: [w, h], rot, parent, anchor: 'center', mode: fixed ? 'fixed' : undefined,
    draw: (ctx, t, o) => {
      const gl = o && o.__glow != null ? o.__glow : glow;   // bisa dianimasikan dari scene.update()
      ctx.save();
      if (gl > 0) {
        const g = ctx.createRadialGradient(0, 0, w * 0.1, 0, 0, w * 1.1);
        g.addColorStop(0, `rgba(120,225,255,${0.30 * gl})`); g.addColorStop(1, 'rgba(120,225,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, w * 1.1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = bg; ctx.strokeStyle = frame; ctx.lineWidth = w * 0.022;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, w * 0.03); else ctx.rect(-w / 2, -h / 2, w, h);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.scale(0.001, 0.001); const U = 1000;   // font numerik besar + ctx discalakan
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (title) {
        ctx.fillStyle = titleColor;
        let ft = h * (sub ? 0.26 : 0.3);
        ctx.font = `800 ${ft * U}px Poppins, Arial`;
        const tw = ctx.measureText(title).width, mw = w * 0.88 * U;
        if (tw > mw) { ft = ft * mw / tw; ctx.font = `800 ${ft * U}px Poppins, Arial`; }
        ctx.fillText(title, 0, (sub ? -h * 0.16 : 0) * U);
      }
      if (sub) {
        ctx.fillStyle = subColor;
        ctx.font = `700 ${h * 0.16 * U}px Poppins, Arial`;
        ctx.fillText(sub, 0, h * 0.18 * U);
      }
      if (rows) rows.forEach((tx, i) => {
        ctx.fillStyle = rowColor; ctx.textAlign = 'left';
        let fr = h * 0.11; ctx.font = `600 ${fr * U}px Poppins, Arial`;
        const tw = ctx.measureText(tx).width, mw = w * 0.8 * U;
        if (tw > mw) { fr = fr * mw / tw; ctx.font = `600 ${fr * U}px Poppins, Arial`; }
        ctx.fillText(tx, -w * 0.4 * U, (-h * 0.26 + i * h * 0.16) * U);
      });
      ctx.restore();
      if (lines) lines.forEach((tx, i) => {
        ctx.strokeStyle = lineColor; ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t * 1.4 + i));
        ctx.lineWidth = 0.012; ctx.beginPath();
        ctx.moveTo(-w * 0.38, -h * 0.3 + i * h * 0.13); ctx.lineTo(-w * 0.38 + (w * 0.3) * (0.4 + 0.6 * Math.abs(Math.sin(i + t))), -h * 0.3 + i * h * 0.13);
        ctx.stroke(); ctx.globalAlpha = 1;
      });
      ctx.restore();
    },
  });
}

/** Buku Waktu — buku catatan cokelat; garis cahaya biru keluar dari halaman (transisi ke masa lalu). */
export function timeBook(S, { pos, rot = [0, 0, 0], open = 0.5, size = 0.34, glow = 1, parent = null, id = 'book' } = {}) {
  const { W, M } = S;
  const g = W.group({ id: id + 'G', pos, rot, parent });
  const cov = W.box({ id: id + 'Cov', size: [size, size * 0.1, size * 1.32], pos: [0, 0, 0], parent: g, color: '#7a4a24', anchor: 'center', mat: 'wood' });
  const pages = W.box({ id: id + 'Pg', size: [size * 0.94, size * 0.14, size * 1.26], pos: [0, size * 0.075, 0], parent: g, color: '#f3e6c8', anchor: 'center' });
  const lid = W.box({ id: id + 'Lid', size: [size, size * 0.06, size * 1.32], pos: [0, size * 0.15, 0], parent: g, color: '#8a5a2b', anchor: 'center', mat: 'wood' });
  const ribbon = W.sprite({ id: id + 'Rib', pos: [0, size * 0.2, size * 0.3], parent: g, size: [size * 0.1, size * 0.7],
    anchor: 'bottom', draw: (ctx) => { ctx.fillStyle = '#276ee4'; ctx.fillRect(-size * 0.05, 0, size * 0.1, -size * 0.7); } });
  // pendar biru dari halaman
  const light = W.light({ pos: [0, size * 0.4, 0], color: '#6fd0ff', radius: size * 4.5, intensity: 0.9 * glow, parent: g });
  const rays = W.particles({ origin: [pos[0], pos[1] + size * 0.3, pos[2]], spread: [size * 1.6, size * 0.2, size * 1.6],
    count: 26, velocity: [0, 0.55, 0], gravity: -0.05, life: 1.8, size: 0.028, color: '#8fe3ff', kind: 'dot', loop: true });
  return { group: g, cov, pages, lid, ribbon, light, rays,
    setOpen(v, t = 0) { lid.rot = [-M.clamp(v, 0, 1) * 78, 0, 0]; lid.pos = [0, size * 0.15 + v * size * 0.06, -v * size * 0.2]; pages.pos = [0, size * 0.075, 0]; light.intensity = glow * (0.25 + 1.15 * v); } };
}

/** Hujan partikel data / kristal salju / angka beterbangan. */
export function dataStream(S, { origin = [0, 1.2, 0], toward = [0, 2.6, 0], n = 10,
  chars = '01', color = '#8ff0ff', size = 0.1, life = 2.4, spread = [0.6, 0.4, 0.5] } = {}) {
  const { W } = S;
  const items = [];
  for (let i = 0; i < n; i++) {
    const b = [origin[0] + S.rand.range(-spread[0] / 2, spread[0] / 2),
               origin[1] + S.rand.range(-spread[1] / 2, spread[1] / 2),
               origin[2] + S.rand.range(-spread[2] / 2, spread[2] / 2)];
    const ph = S.rand.range(0, life);
    const ch = chars[Math.floor(S.rand.range(0, chars.length))];
    const sp = W.sprite({ pos: [...b], size: [size * 4, size * 4], anchor: 'center', layer: 5,
      draw: (ctx, t, o) => {
        const k = (((t + ph) % life) + life) % life / life;
        o.opacity = 0.12 + 0.85 * Math.sin(Math.PI * k);
        ctx.save(); ctx.scale(0.001, 0.001); ctx.fillStyle = color;
        ctx.font = `700 ${size * 1000}px Poppins, Arial`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ch, 0, 0);
        ctx.restore();
      } });
    items.push({ sp, b, ph });
  }
  return {
    tick(t) {
      for (const it of items) {
        const k = ((((t + it.ph) % life) + life) % life) / life, e = k * k;
        it.sp.pos = [it.b[0] + (toward[0] - it.b[0]) * e,
                     it.b[1] + (toward[1] - it.b[1]) * e + Math.sin(t * 0.8 + it.ph) * 0.02,
                     it.b[2] + (toward[2] - it.b[2]) * e];
      }
    },
  };
}

/** Kamera dengan HOLD: tiap shot ditahan sampai 0,45 s sebelum shot berikutnya,
    supaya komposisi sempat terbaca (tanpa ini Lite3D interpolasi terus). */
export function shots(cam, list, tail) {
  for (let i = 0; i < list.length; i++) {
    const k = list[i], t = k.t, o = { ...k }; delete o.t;
    cam.shot(t, o);
    const next = i + 1 < list.length ? list[i + 1].t : (tail == null ? t + 2 : tail);
    const hold = Math.max(t + 0.25, next - 0.45);
    if (hold > t + 0.05) cam.shot(hold, o);
  }
}
