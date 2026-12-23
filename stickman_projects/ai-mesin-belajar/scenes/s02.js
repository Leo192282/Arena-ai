// ADEGAN 2 — ALAN TURING 1950 (ruang kerja Cambridge + Leo & NEX menonton)
// Sync lokal: 1950@0.3 plakat · Turing@2.5 nama · pertanyaan@4.0 papan tulis menyala ·
// teks@9.2 dua kolom ngobrol · lima@10.5 pill "5 MENIT" · bedain@12.7 tanda "?" tukar kolom ·
// Test.@19.2 pil "TES TURING" · 1954@21.7 lampu meredup, plakat 1954.
import { makeLeo } from './lib/leo.js';
import { makeNEX } from './lib/nex.js';
import { figure, label, panel , shots } from './lib/set.js';

export const meta = {
  mode: '3d',
  world: { sky: { top: '#1d2438', bottom: '#3b4763' }, ambient: 0.5, sunDir: [-0.45, 0.8, 0.45], shadow: 0.32, outline: '#12121a' },
  camera: { handheld: { amp: 0.022, rot: 0.32, freq: 0.3 }, defaults: { fov: 44 } },
  grade: { vignette: 0.26 },
};

export default function (S) {
  const { W, cam, props, at, duration, M } = S;

  // ---------- ruang kerja ----------
  const r = props.room(W, { w: 8.4, d: 7, h: 3.0, wall: '#cbbfa6', floor: '#7d6448', floorStyle: 'wood', rug: '#8e5a44' });
  props.windowOn(W, r.left, { x: 0, y: 1.35, size: [1.25, 1.3], sky: ['#8ab8e8', '#dceaf6'], frame: '#f0ead8', curtain: '#8a6f52' });
  props.lamp(W, { pos: [-2.9, 0, -1.4], h: 1.45, color: '#e6c98a' });
  const deskLamp = W.light({ pos: [-2.9, 1.45, -1.4], color: '#ffe0a8', radius: 3.2, intensity: 0.85 });
  props.table(W, { pos: [-1.05, 0, -2.5], size: [1.8, 0.78, 0.9], color: '#8a5f38' });
  props.chair(W, { pos: [-1.05, 0, -1.62], yaw: 184, color: '#6f4a2c' });
  // tumpukan kertas + mesin tik sederhana
  for (let i = 0; i < 4; i++) W.box({ pos: [-0.62 + i * 0.012, 0.79 + i * 0.022, -2.6], size: [0.34, 0.02, 0.44], color: '#f2e9d2', rot: [0, i * 4 - 6, 0] });
  W.box({ pos: [-1.5, 0.86, -2.62], size: [0.5, 0.18, 0.36], color: '#3a3f4a', mat: 'metal' });
  W.box({ pos: [-1.5, 0.98, -2.74], size: [0.44, 0.06, 0.1], color: '#22262e', mat: 'metal' });
  // papan tulis besar di dinding belakang
  const board = panel(S, { pos: [1.55, 1.78, -3.4], size: [2.7, 1.35], title: '', rows: null, bg: '#22392e', frame: '#8a6a3f' });
  const boardGlow = W.light({ pos: [1.55, 1.9, -2.9], color: '#bfe9ff', radius: 2.4, intensity: 0 });
  const chalk = W.sprite({ mode: 'fixed', pos: [1.55, 1.95, -3.34], size: [2.2, 0.78], anchor: 'center',
    draw: (ctx) => {
      ctx.save(); ctx.scale(0.001, 0.001); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(240,250,255,0.92)'; ctx.font = '700 210px Poppins, Arial';
      ctx.fillText('BISA NGGAK', 0, -110); ctx.fillText('MESIN BERPIKIR?', 0, 110);
      ctx.restore();
    } });
  chalk.opacity = 0;

  // ---------- ALAN TURING ----------
  const turing = figure(S, { pos: [-1.05, 0, -2.05], name: 'ALAN TURING', yaw: 190, height: 1.66, shirt: '#4f5d78',
    hair: 'side', hairColor: '#2b2118',
    act: [{ t: 0, pose: 'sit' }, { t: at('pertanyaan', 1), pose: 'pointRight', blend: 0.4 },
          { t: at('test', 1), pose: 'handsHips', blend: 0.35 }],
    faceKeys: [{ t: 0, eyes: 'normal' }, { t: at('pertanyaan', 1), eyes: 'wide' }, { t: at('wafat', 1), eyes: 'sad' }] });

  // plakat tahun
  const p1950 = label(S, { text: '1950', pos: [1.55, 2.72, -3.35], size: [0.66, 0.24], fontSize: 0.15,
    bg: 'rgba(14,22,34,0.9)', color: '#ffe9b0', accent: '#f0b64a' });
  const p1954 = label(S, { text: '1954', pos: [1.55, 2.72, -3.35], size: [0.66, 0.24], fontSize: 0.15,
    bg: 'rgba(30,16,16,0.9)', color: '#ffb4b4', accent: '#e0554f' });
  p1954.opacity = 0;

  // ---------- dua kolom: MESIN vs MANUSIA (imitation game) ----------
  // dua kotak percakapan TANPA identitas (inti imitation game)
  const colA = panel(S, { pos: [-2.0, 1.62, -3.35], size: [1.0, 1.45], title: 'A', rows: [' Halo,', ' saya bisa', ' bantu.'], sub: null });
  const colB = panel(S, { pos: [-0.42, 1.62, -3.35], size: [1.0, 1.45], title: 'B', rows: [' Ini saya,', ' tulisan', ' tangan.'], sub: null });
  [colA, colB].forEach((p) => { p.opacity = 0; });
  const five = label(S, { text: '5 MENIT', pos: [-1.25, 2.5, -3.2], size: [0.8, 0.24], fontSize: 0.14,
    bg: 'rgba(20,26,40,0.92)', color: '#dff6ff', accent: '#39e0ff' });
  five.opacity = 0;
  const turingTest = label(S, { text: 'TES TURING', pos: [-1.25, 0.62, -2.2], size: [1.1, 0.26], fontSize: 0.145,
    bg: 'rgba(12,20,34,0.92)', color: '#ffe9b0', accent: '#f0b64a' });
  turingTest.opacity = 0;

  // kertas paper berlabel "MIND 1950" di meja Turing
  const mind = W.sprite({ pos: [-1.78, 1.06, -1.62], size: [0.5, 0.66], anchor: 'bottom', rot: [0, 16, -4],
    draw: (ctx) => { ctx.save(); ctx.scale(0.001, 0.001);
      ctx.fillStyle = '#f4ecd6'; ctx.strokeStyle = '#b7a985'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.rect(-250, -660, 500, 660); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7d6a48'; ctx.font = '800 74px Poppins, Arial'; ctx.textAlign = 'center';
      ctx.fillText('MIND', 0, -560); ctx.font = '700 60px Poppins, Arial'; ctx.fillText('1950', 0, -478);
      ctx.strokeStyle = '#c3b694'; ctx.lineWidth = 9;
      for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(-185, -400 + i * 46); ctx.lineTo(185, -400 + i * 46); ctx.stroke(); }
      ctx.restore(); } });
  mind.opacity = 0;

  // ---------- Leo & NEX (penonton, kanan depan) ----------
  const leo = makeLeo(S, { pos: [1.55, 0, 1.05], yaw: -150, height: 1.66 });
  leo.act([{ t: 0, pose: 'pointRight', blend: 0.5 }, { t: at('simpel', 1), pose: 'shrug', blend: 0.28 },
           { t: at('test', 1), pose: 'idle', blend: 0.3 }, { t: at('wafat', 1), pose: 'handsHips', blend: 0.4 }]);
  const nex = makeNEX(S, { pos: [0.95, 1.12, 1.3], size: 0.3, bright: [0.18, 0.32], blink: 5.4, agility: 0.75, mouth: 'none' });

  // ---------- kamera ----------
  shots(cam, [
    { t: 0, target: [0.1, 1.35, -1.0], yaw: 6, pitch: 11, dist: 8.6, fov: 47 },
    { t: at('1950', 1) + 0.4, target: [-0.95, 1.25, -2.2], yaw: 2, pitch: 8, dist: 5.6, fov: 45 },
    { t: at('pertanyaan', 1), target: [1.1, 1.75, -3.2], yaw: -4, pitch: 6, dist: 5.6, fov: 45 },
    { t: at('teks', 1), target: [-1.2, 1.6, -3.2], yaw: 4, pitch: 6, dist: 5.6, fov: 45 },
    { t: at('bedain', 1), target: [-1.2, 1.6, -3.2], yaw: 2, pitch: 8, dist: 6.0, fov: 46 },
    { t: at('test', 1), target: [-1.0, 1.3, -2.4], yaw: -4, pitch: 7, dist: 5.6, fov: 45 },
    { t: at('sayangnya', 1), target: [-1.05, 1.3, -2.15], yaw: 6, pitch: 7, dist: 4.4, fov: 44 },
    { t: duration, target: [1.1, 1.25, -0.2], yaw: 16, pitch: 12, dist: 6.2, fov: 46 },
  ], duration);

  let lampBase = 0.7;
  return {
    update(t) {
      nex.tick(t);
      // papan tulis menyala saat pertanyaan
      const q = M.clamp((t - at('pertanyaan', 1)) / 0.7, 0, 1) * M.clamp((at('dia', 2) - t) / 0.9, 0, 1);
      chalk.opacity = q; boardGlow.intensity = q * 1.1; board.__glow = 0.35 + q * 0.5;
      // plakat tahun
      p1950.opacity = M.clamp((t - 0.1) / 0.4, 0, 1) * M.clamp((at('1954', 1) - t) / 0.5, 0, 1);
      // dua kolom muncul saat "lewat teks"
      const ca = M.clamp((t - at('teks', 1)) / 0.6, 0, 1) * M.clamp((at('test', 1) + 0.6 - t) / 0.6, 0, 1);
      colA.opacity = ca; colB.opacity = ca;
      five.opacity = M.clamp((t - at('lima', 1)) / 0.5, 0, 1) * M.clamp((at('bedain', 1) + 2.2 - t) / 0.7, 0, 1);
      turingTest.opacity = M.clamp((t - at('test', 1)) / 0.5, 0, 1) * M.clamp((at('sayangnya', 1) + 1.2 - t) / 0.8, 0, 1);
      // 1954: lampu meredup
      const dim = M.clamp((t - at('wafat', 1)) / 1.6, 0, 1);
      deskLamp.intensity = lampBase * (1 - 0.8 * dim);
      p1954.opacity = dim * M.clamp((t - at('1954', 1) - 0.1) / 0.4, 0, 1);
      // kertas MIND: muncul saat "paper", melipat pelan di kalimat penutup
      mind.opacity = M.clamp((t - at('paper', 1)) / 0.6, 0, 1);
      const fold = M.clamp((t - at('sayangnya', 1)) / 2.2, 0, 1);
      mind.rot = [-fold * 74, 16, -4]; mind.size = [0.5, 0.66 * (1 - 0.55 * fold)];
      mind.opacity = mind.opacity * (1 - 0.75 * fold);
      nex.body.opacity = 1 - 0.55 * dim;
    },
  };
}
