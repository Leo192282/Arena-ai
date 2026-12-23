// ADEGAN 6 — MESIN BELAJAR: ALEXNET 2012 → ALPHAGO 2016 → KLIMAKS NEX — PREVIEW
// Sync: "belajar dari data" bar ALEXNET melompati garis pembanding · "2012"/"E-maj-net" papan skor ·
// "2016" "ALPHAGO" menyala · "Li Se-dol" menunduk · "dua ratus juta orang" kerumunan siluet ·
// "belajar sendiri" partikel data mengalir ke NEX → mata cyan penuh + SENYUM PERTAMA (akhir era 5-6).
import { figure, label, panel, crowd, dataStream , shots } from './lib/set.js';
import { makeNEX } from './lib/nex.js';

export const meta = {
  mode: '3d',
  world: { sky: { top: '#16233f', bottom: '#2f4668' }, ambient: 0.5, sunDir: [-0.4, 0.85, 0.4], shadow: 0.3, outline: '#12121a' },
  camera: { handheld: { amp: 0.024, rot: 0.35, freq: 0.3 }, defaults: { fov: 45 } },
  grade: { vignette: 0.28 },
};

export default function (S) {
  const { W, cam, props, at, span, duration, M } = S;

  props.ground(W, { color: '#232c42', hills: false });
  const t2012 = at('2012', 1), t2016 = at('2016', 1), tLearn = at('belajar', 2) || at('belajar', 1);
  const tSelf = at('sendiri', 1);

  // ══════════ SET A (kiri): ImageNet 2012 — papan skor & tim Hinton ══════════
  const setA = [-2.05, 0, -1.2];
  W.box({ pos: [setA[0] - 0.2, 0, -4.55], size: [4.4, 3.4, 0.3], color: '#101a2b', anchor: 'bottom', mat: 'concrete' });
  // bar pembanding (pesaing) + bar ALEXNET yang melompat
  const barOthers = [];
  for (let i = 0; i < 4; i++) {
    const h0 = 0.5 + i * 0.16;
    barOthers.push(W.box({ pos: [setA[0] - 1.05 + i * 0.34, 0, -4.2], size: [0.26, h0, 0.26], color: '#33506f', anchor: 'bottom', mat: 'glass' }));
  }
  const topLine = W.box({ pos: [setA[0] - 0.2, 1.72, -4.16], size: [2.3, 0.05, 0.06], color: '#7fd0ff', anchor: 'bottom' });
  const alexBar = W.box({ id: 'alexBar', pos: [setA[0] + 0.72, 0, -4.2], size: [0.44, 0.4, 0.44], color: '#ffd23f', anchor: 'bottom', mat: 'emissive' });
  const alexGlow = W.light({ pos: [setA[0] + 0.72, 1.2, -3.9], color: '#ffd88a', radius: 2.6, intensity: 0 });
  panel(S, { pos: [setA[0] + 0.8, 2.05, -4.4], size: [2.4, 0.52], title: 'IMAGENET 2012', titleColor: '#eaf6ff',
    sub: '', glow: 0.4 });
  label(S, { text: 'ALEXNET', pos: [setA[0] + 0.72, 1.05, -3.95], size: [0.9, 0.22], bg: 'rgba(24,16,4,0.9)',
    color: '#ffd23f', accent: '#ffd23f' });
  // tim Hinton: tiga stickman + label
  const team = [['GEOFFREY HINTON', -1.5, 'short', '#5b6f8c'], ['ALEX KRIZHEVSKY', -0.95, 'side', '#4f6f5e'], ['ILYA SUTSKEVER', -0.4, 'curly', '#7d6146']];
  const teamFigs = team.map(([n, dx, hair, shirt], i) => figure(S, { pos: [setA[0] + dx + 2.3, 0, 0.5], name: n, yaw: -8, labelY: 1.78 + (i % 2) * 0.46,
    shirt, hair, hairColor: '#2a2118', height: 1.6, act: [{ t: 0, pose: 'idle' }, { t: t2012 + 1.2, pose: 'cheer', blend: 0.4 }] }));

  // ══════════ SET B (kanan): Seoul 2016 — papan Go raksasa & layar ALPHAGO ══════════
  const setB = [3.4, 0, -1.6];
  const gobo = W.box({ pos: [setB[0], 0.3, -3.6], size: [3.4, 0.22, 3.4], color: '#d9a441', anchor: 'bottom', mat: 'wood' });
  // garis papan Go (19x19 disederhanakan 9x9) lewat texture plane
  W.plane({ size: [3.1, 3.1], pos: [setB[0], 0.53, -3.6], layer: 0,
    texture: (ctx, t, o, Wp, Hp) => {
      ctx.fillStyle = '#e8b95c'; ctx.fillRect(0, 0, Wp, Hp);
      ctx.strokeStyle = '#3a2a12'; ctx.lineWidth = Math.max(1, Wp / 260);
      for (let i = 0; i <= 9; i++) {
        const p = (i / 9) * Wp;
        ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, Hp); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(Wp, p); ctx.stroke();
      }
    } });
  for (let i = 0; i < 26; i++) {
    const gx = setB[0] - 1.4 + (i % 9) * 0.35, gz = -4.9 + Math.floor(i / 9) * 0.35;
    W.cylinder({ pos: [gx, 0.53, gz], r: 0.075, rTop: 0.075, h: 0.035, sides: 12,
      color: i % 3 ? '#14161c' : '#f4f1e6' });
  }
  // LEE SEDOL menunduk berpikir
  const ls = figure(S, { pos: [setB[0] - 0.1, 0.3, -1.55], name: 'LEE SEDOL', yaw: 180, shirt: '#2b2f45',
    hair: 'short', hairColor: '#191512', height: 1.6,
    act: [{ t: 0, pose: 'sit' }, { t: t2016 + 1.0, pose: 'sit', blend: 0.5 }],
    faceKeys: [{ t: t2016, eyes: 'closed', mouth: 'flat', brows: 'sad' }] });
  props.chair(W, { pos: [setB[0] - 0.1, 0.3, -0.72], rotY: 180 });
  // layar besar ALPHAGO
  const agScreen = panel(S, { pos: [setB[0] + 2.5, 2.35, -4.2], size: [2.9, 1.0], rot: [0, -18, 0], bg: '#08101c',
    frame: '#2c4a68', title: 'ALPHAGO', sub: '4 - 1', titleColor: '#7fe8ff', subColor: '#ffd23f', glow: 0 });
  const agLight = W.light({ pos: [setB[0] + 2.5, 2.4, -3.7], color: '#7fe8ff', radius: 3.2, intensity: 0 });

  // kerumunan "dua ratus juta orang"
  let sil = null;
  const tWatch = at('dua', 1);

  // ══════════ NEX — klimaks era 5→6: menyala penuh + senyum pertama ══════════
  const nex = makeNEX(S, { pos: [0.15, 1.15, 1.15], size: 0.36, bright: [0.66, 1.0], blink: 3.9, agility: 1.35,
    smileAt: tSelf - 0.15, mouth: 'flat', id: 'nex6' });
  let flow = null;

  // ══════════ kamera ══════════
  shots(cam, [
    { t: 0, target: [setA[0], 1.75, -3.6], yaw: 4, pitch: 8, dist: 8.6, fov: 46 },
    { t: t2012, target: [setA[0] + 0.8, 1.35, -4.1], yaw: -10, pitch: 6, dist: 3.9, fov: 44 },
    { t: t2012 + 1.4, target: [setA[0] + 1.0, 1.4, 0.2], yaw: 30, pitch: 10, dist: 4.6, fov: 44 },
    { t: t2016 - 1.4, target: [1.1, 1.45, -2.4], yaw: 2, pitch: 16, dist: 8.6, fov: 48 },
    { t: t2016, target: [setB[0] + 2.2, 2.2, -4.2], yaw: -10, pitch: 5, dist: 5.8, fov: 45 },
    { t: t2016 + 1.6, target: ls, yaw: 24, pitch: 12, dist: 3.0, fov: 42 },
    { t: tWatch, target: [setB[0] + 1.15, 1.7, -2.7], yaw: -22, pitch: 15, dist: 7.4, fov: 47 },
    { t: tLearn, target: nex.body, yaw: 18, pitch: 6, dist: 3.0, fov: 43 },
    { t: tSelf, target: nex.body, yaw: -6, pitch: 3, dist: 1.55, fov: 40 },
    { t: duration, target: nex.body, yaw: -22, pitch: 8, dist: 2.9, fov: 43 },
  ], duration);

  return {
    update(t) {
      nex.tick(t);
      // pill nama tim AlexNet keluar frame saat adegan pindah ke Seoul
      const outTeam = M.clamp((t - (t2016 - 2.2)) / 0.6, 0, 1);
      for (const c of teamFigs) if (c.nameLabel) c.nameLabel.opacity = 1 - outTeam;
      // bar ALEXNET melompat melewati garis pembanding saat "belajar dari data"→"menang telak"
      const k = S.prog(t, t2012 - 0.4, at('menang', 1) + 0.4, 'outBack');
      alexBar.size = [0.44, Math.max(0.1, 0.4 + 2.0 * k), 0.44];
      alexGlow.intensity = 1.1 * k;
      topLine.visible = t > t2012 - 0.6;
      // layar ALPHAGO menyala
      const a = S.pop(t, t2016 - 0.2, 0.55);
      agScreen.__glow = a; agLight.intensity = 1.6 * a;
      // kerumunan siluet
      if (!sil && t > tWatch - 0.3) sil = crowd(S, { center: [setB[0] + 0.2, 1.4], n: 22, spread: [8.4, 2.4],
        h: [1.25, 1.5], color: 'rgba(14,20,34,0.55)', t0: t, sway: 0.07 });
      // KLIMAKS: partikel data mengalir masuk ke tubuh NEX
      if (!flow && t > tLearn - 0.2) {
        const p = nex.body.pos;
        flow = dataStream(S, { origin: [p[0], p[1] + 0.2, p[2] + 1.2], spread: [3.4, 1.6, 2.4], n: 34,
          color: '#7fe8ff', toward: [p[0], p[1], p[2]], speed: 0.9, size: 0.055, life: 1.9, chars: '01' });
      }
      // begitu mata menyala penuh: pendar cyan besar + kedip bahagia
      const hot = M.clamp((t - (tSelf - 0.1)) / 0.5, 0, 1);
      nex.glow.intensity = 0.6 + 2.6 * hot;
      nex.glow.radius = 1.2 + 2.4 * hot;
      nex.face([{ t: tSelf - 0.1, mouth: 'smile' }, { t: tSelf + 0.7, mouth: 'smile' }]);
      if (t > tSelf - 0.12 && t < tSelf + 0.3) nex.st.blink = 1;   // tidak berkedip saat momen
    },
  };
}
