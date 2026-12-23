// ADEGAN 5 — DEEP BLUE 1997 — PREVIEW (panggung catur, Kasparov vs kotak "DEEP BLUE")
// Sync: "1997" lampu sorot nyala · "komputer IBM" kotak Deep Blue · "juara dunia" wajah Kasparov ·
// "Skornya" papan skor 3,5 - 2,5 muncul · "menang buat mesin" kilat sorak · "ratusan juta posisi" angka 0/1 beterbangan.
// NEX era 2: mata mulai lebih terang (bright 0,45 → 0,68).
import { figure, label, panel, dataStream , shots } from './lib/set.js';
import { makeNEX } from './lib/nex.js';

export const meta = {
  mode: '3d',
  world: { sky: { top: '#101a33', bottom: '#243456' }, ambient: 0.42, sunDir: [-0.3, 0.8, 0.5], shadow: 0.34, outline: '#101018' },
  camera: { handheld: { amp: 0.024, rot: 0.34, freq: 0.3 }, defaults: { fov: 45 } },
  grade: { vignette: 0.3 },
};

export default function (S) {
  const { W, cam, props, at, duration, M } = S;

  // ---------- panggung pertandingan ----------
  props.ground(W, { color: '#1d2438', hills: false });
  W.box({ pos: [0, 0, -1.4], size: [8.4, 0.34, 6.4], color: '#2b3348', anchor: 'bottom', mat: 'concrete' });
  W.box({ pos: [0, 0.34, -1.4], size: [3.4, 0.16, 3.4], color: '#465a70', anchor: 'bottom', mat: 'metal' });
  W.plane({ size: [2.9, 2.9], pos: [0, 0.51, -1.4], checker: ['#e8e2cf', '#39404f'], checkerN: 8, layer: 0 });
  const spot = W.light({ pos: [0, 2.8, -1.1], color: '#fff0cf', radius: 4.8, intensity: 0.35 });
  const spots = [W.light({ pos: [-3.4, 3.1, 0.6], color: '#ffe9b0', radius: 3.4, intensity: 0.15 }),
                 W.light({ pos: [3.4, 3.1, 0.6], color: '#ffe9b0', radius: 3.4, intensity: 0.15 })];

  // ---------- bidak catur ----------
  for (let i = 0; i < 24; i++) {
    const cx = -1.29 + (i % 8) * 0.37, cz = -2.65 + Math.floor(i / 8) * 0.66;
    const dark = (i + Math.floor(i / 8)) % 2 === 0;
    const col = dark ? '#1b2230' : '#f2ecd9';
    W.cylinder({ pos: [cx, 0.52, cz], r: 0.075, rTop: 0.055, h: 0.11, color: col, sides: 10 });
    W.sphere({ pos: [cx, 0.66, cz], r: 0.062, color: col, wSeg: 8, hSeg: 6 });
  }

  // ---------- GARRY KASPAROV (duduk, fokus) ----------
  const gk = figure(S, { pos: [0, 0.34, 0.62], name: 'GARRY KASPAROV', yaw: 180, shirt: '#20304f',
    hair: 'short', hairColor: '#2b2119', height: 1.62,
    act: [{ t: 0, pose: 'sit' }, { t: at('skornya', 1), pose: 'think', blend: 0.4 },
          { t: at('menang', 1), pose: 'handsHips', blend: 0.45 }],
    faceKeys: [{ t: 0, eyes: 'normal', mouth: 'flat', brows: 'angry' },
               { t: at('menang', 1), eyes: 'half', mouth: 'frown', brows: 'sad' }] });
  props.chair(W, { pos: [0, 0.34, 1.52], rotY: 180 });

  // ---------- "DEEP BLUE": kotak besar dengan LED berkedip ----------
  const db = W.group({ id: 'deepblue', pos: [0, 0.34, -3.5] });
  W.box({ parent: db, size: [1.9, 1.25, 1.05], pos: [0, 0, 0], color: '#20303f', anchor: 'bottom', mat: 'metal' });
  W.box({ parent: db, size: [1.5, 0.14, 0.9], pos: [0, 1.25, 0], color: '#16212c', anchor: 'bottom', mat: 'metal' });
  for (let i = 0; i < 7; i++) {
    const x = -0.6 + i * 0.2;
    W.sprite({ mode: 'fixed', parent: db, pos: [x, 0.95, 0.535], size: [0.12, 0.12], anchor: 'center',
      draw: (ctx, t) => {
        const on = 0.3 + 0.7 * Math.abs(Math.sin(t * (2.1 + i * 0.53) + i));
        ctx.fillStyle = `rgba(90,220,255,${on})`;
        ctx.beginPath(); ctx.arc(0, 0, 0.045, 0, Math.PI * 2); ctx.fill();
      } });
  }
  label(S, { text: 'DEEP BLUE', pos: [0, 1.02, -2.94], size: [1.25, 0.26], bg: 'rgba(8,16,24,0.92)',
    color: '#7fe8ff', accent: '#7fe8ff', fixed: true });
  const dbGlow = W.light({ pos: [0, 1.1, -3.0], color: '#6fd8ff', radius: 2.8, intensity: 0.3 });

  // ---------- papan skor (muncul tepat pada kalimat skor) ----------
  const SCORE = [-4.15, 2.05, -2.6];
  const score = panel(S, { pos: SCORE, size: [2.55, 1.2], rot: [0, 34, 0], bg: '#0b1220', frame: '#31506f',
    title: '3,5 - 2,5', sub: 'DEEP BLUE — KASPAROV', titleColor: '#ffd23f', subColor: '#8fd8ff', glow: 0 });
  score.visible = false;
  const scoreLight = W.light({ pos: [SCORE[0], SCORE[1], SCORE[2] + 0.5], color: '#8fe3ff', radius: 2.6, intensity: 0 });

  // GAG "kalkulator raksasa yang jago catur": Deep Blue berubah sekilas jadi kalkulator + mahkota bidak
  const calc = W.sprite({ mode: 'fixed', pos: [0, 1.42, -2.5], size: [1.6, 2.0], anchor: 'center', layer: 6,
    draw: (ctx) => { ctx.save(); ctx.scale(0.001, -0.001);
      ctx.fillStyle = '#39445a'; ctx.strokeStyle = '#101720'; ctx.lineWidth = 28;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-620, 0, 1240, 1560, 76); else ctx.rect(-620, 0, 1240, 1560); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b9f5cf'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-500, 1220, 1000, 260, 40); else ctx.rect(-500, 1220, 1000, 260); ctx.fill();
      ctx.fillStyle = '#16241c'; ctx.font = '800 200px Poppins, Arial'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText('3.5', 440, 1350);
      const ks = [[-430, 900], [-110, 900], [210, 900], [-430, 620], [-110, 620], [210, 620], [-430, 340], [-110, 340], [210, 340]];
      for (let i = 0; i < ks.length; i++) {
        ctx.fillStyle = i === 6 ? '#e0463f': (i % 3 === 2 ? '#8f9bb0' : '#e6ecf6');
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(ks[i][0], ks[i][1], 250, 210, 44); else ctx.rect(ks[i][0], ks[i][1], 250, 210); ctx.fill(); }
      ctx.fillStyle = '#f2ecd9'; ctx.strokeStyle = '#101720'; ctx.lineWidth = 20;      // mahkota tiga bidak
      for (const dx of [-300, 0, 300]) {
        ctx.beginPath(); ctx.moveTo(dx - 78, 1560); ctx.lineTo(dx + 78, 1560); ctx.lineTo(dx + 48, 1690);
        ctx.lineTo(dx - 48, 1690); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(dx, 1752, 66, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.restore(); } });
  calc.opacity = 0;

  // ---------- NEX era 2: makin terang ----------
  const nex = makeNEX(S, { pos: [2.05, 1.18, 0.95], size: 0.34, bright: [0.45, 0.68], blink: 4.4, agility: 1.05, id: 'nex5' });
  const tNum = at('ratusan', 1);
  let numbers = null;

  // ---------- kamera ----------
  const tScore = at('skornya', 1);
  shots(cam, [
    { t: 0, target: [0, 0.75, -1.5], yaw: 10, pitch: 38, dist: 5.6, fov: 45 },
    { t: at('komputer', 1), target: [0, 1.0, -3.5], yaw: -14, pitch: 8, dist: 4.2, fov: 44 },
    { t: at('juara', 1), target: gk, yaw: 24, pitch: 7, dist: 2.8, fov: 42 },
    { t: tScore, target: [0, 0.9, -1.6], yaw: -6, pitch: 42, dist: 5.8, fov: 46 },
    { t: tScore + 0.55, target: SCORE, yaw: 42, pitch: 7, dist: 4.9, fov: 43 },
    { t: at('pertama', 1), target: [0, 1.0, -1.5], yaw: 58, pitch: 14, dist: 6.4, fov: 45 },
    { t: at('jujur', 1), target: [0, 1.0, -3.2], yaw: 18, pitch: 6, dist: 3.3, fov: 42 },
    { t: tNum, target: nex.body, yaw: -28, pitch: 6, dist: 2.6, fov: 41 },
    { t: at('kalkulator', 1) - 0.35, target: [0, 1.3, -2.9], yaw: 6, pitch: 5, dist: 4.4, fov: 44 },
    { t: duration, target: [0.6, 1.15, -2.2], yaw: -34, pitch: 16, dist: 7.0, fov: 47 },
  ], duration);

  return {
    update(t) {
      nex.tick(t);
      // lampu sorot menyala saat "1997"
      const on = S.prog(t, at('1997', 1) - 0.3, at('1997', 1) + 0.9, 'outCubic');
      spot.intensity = 0.3 + 0.62 * on;
      spots.forEach((s) => { s.intensity = 0.12 + 0.3 * on; });
      // papan skor pop + glow
      const k = S.pop(t, tScore - 0.12, 0.5);
      score.visible = k > 0.01; score.__glow = k;
      scoreLight.intensity = 1.5 * Math.min(1, k);
      // sorak saat "menang buat mesin"
      const cheer = S.envelope(t, at('menang', 1), at('menang', 1) + 1.2, 0.16, 0.55);
      spot.intensity += 0.35 * cheer;
      // LED & pendar kotak lebih sibuk saat "ratusan juta posisi" + angka beterbangan
      dbGlow.intensity = 0.25 + 0.45 * Math.abs(Math.sin(t * 1.7)) + (t > tNum ? 0.9 : 0);
      // GAG kalkulator: muncul di "kalkulator", pudar di "beneran mikir"
      const cg = M.clamp((t - at('kalkulator', 1)) / 0.4, 0, 1) * M.clamp((at('beneran', 1) + 0.7 - t) / 0.5, 0, 1);
      calc.opacity = cg;
      calc.opacity = cg * 0.97;
      dbGlow.intensity = 0.25 + 0.5 * Math.abs(Math.sin(t * 1.7)) + 0.8 * cg;
      if (!numbers && t > tNum - 0.25) {
        numbers = dataStream(S, { origin: [0, 1.5, -3.4], spread: [2.6, 1.2, 1.2], n: 30, color: '#9fe8ff',
          toward: [0, 2.3, -3.2], speed: 0.75, size: 0.05, life: 2.4, chars: '01' });
      }
    },
  };
}
