// ADEGAN 4 — ELIZA 1966 & MUSIM DINGIN AI — PREVIEW (mata NEX meredup hampir mati)
// Sync: "1966" terminal hidup · "ELIZA" teks hijau scroll · "didengerin" antrean mengangguk ·
// "kaget" Wai-zen-baum mengusap kepala · "musim dingin" warna turun ke biru dingin + salju · "mimpi kosong" mata NEX nyaris padam.
import { figure, label, dataStream , shots } from './lib/set.js';
import { makeNEX } from './lib/nex.js';

export const meta = {
  mode: '3d',
  world: { sky: { top: '#2c3550', bottom: '#48536f' }, ambient: 0.5, sunDir: [0.4, 0.7, 0.5], shadow: 0.3, outline: '#141419' },
  camera: { handheld: { amp: 0.022, rot: 0.3, freq: 0.28 }, defaults: { fov: 45 } },
  grade: { vignette: 0.26 },
};

const GREEN = '#59ff9b';
const LINES = ['> HAI, APA YANG MEMBUATMU SEDIH?', '> KATAKAN PADAKU...', '> Coba lanjutkan.', '> Itu menarik.', '> Siapa lagi?'];

export default function (S) {
  const { W, cam, props, at, duration, M } = S;

  // ---------- lab MIT 1966 ----------
  const r = props.room(W, { w: 9.5, d: 8, h: 3.1, wall: '#cfc7b4', floor: '#8e8577', checker: ['#8b8274', '#968d7d'], checkerN: 12 });
  props.frameOn(W, r.back, { x: -3.1, y: 1.75, size: [0.6, 0.5], bg: '#e8e0cc' });
  props.lamp(W, { pos: [-3.4, 0, -3.2], on: true });
  props.table(W, { pos: [0, 0, -2.6], size: [2.6, 0.95, 1.0] });
  // lemari rak perkakas
  W.box({ pos: [4.4, 0, -3.5], size: [1.3, 1.9, 0.5], color: '#6d6357', anchor: 'bottom', mat: 'metal' });
  W.box({ pos: [-4.6, 0, -3.7], size: [1.1, 1.4, 0.6], color: '#7d5f43', anchor: 'bottom', mat: 'wood' });

  // terminal besar hitam dengan teks hijau + label "ELIZA"
  const term = W.group({ id: 'termG', pos: [0, 0.95, -2.55] });
  W.box({ size: [1.5, 1.1, 0.75], pos: [0, 0, 0], parent: term, color: '#2a2f38', anchor: 'center', mat: 'metal' });
  const crt = W.sprite({ mode: 'fixed', pos: [0, 0.03, 0.385], parent: term, size: [1.18, 0.82],
    draw: (ctx, t) => {
      const on = M.clamp((t - at('1966', 1)) / 0.7, 0, 1);
      ctx.save();
      ctx.fillStyle = '#050806'; ctx.fillRect(-0.59, -0.41, 1.18, 0.82);
      if (on > 0.02) {
        ctx.globalAlpha = on; ctx.fillStyle = GREEN; ctx.font = '700 0.1px Poppins, Arial'; ctx.textAlign = 'left';
        for (let i = 0; i < 5; i++) {
          const tt = (t * 0.5 + i * 1.7) % 8;
          if (tt < 1 + i * 1.2) { ctx.globalAlpha = on * M.clamp(tt, 0, 1); ctx.fillText(LINES[i].slice(0, Math.max(0, Math.floor((tt - 0) * 40))), -0.52, -0.3 + i * 0.15); }
        }
        ctx.globalAlpha = on * (0.4 + 0.6 * Math.abs(Math.sin(t * 3)));
        ctx.fillRect(-0.52, -0.3 + 5 * 0.15, 0.05, 0.02);
      }
      ctx.restore();
    } });
  W.light({ pos: [0, 1.0, -2.0], color: '#6effb4', radius: 2.4, intensity: 0.7 });
  label(S, { text: 'ELIZA', pos: [0, 1.72, -2.4], size: [0.7, 0.22], bg: 'rgba(6,10,8,0.9)', color: GREEN, accent: GREEN, fixed: false });

  // ---------- antrean orang yang ngobrol dengan terminal ----------
  const queue = [];
  for (let i = 0; i < 4; i++) {
    const z = -2.55 + i * 0.62, x = -1.5 + (i % 2) * 0.36;
    queue.push(figure(S, { pos: [x, 0, z], name: null, yaw: i === 0 ? -6 : 8, height: 1.6 - i * 0.02,
      shirt: ['#7a5f8c', '#3f6b6b', '#8a5a3a', '#5a6a86'][i], hair: ['short', 'long', 'buzz', 'curly'][i],
      hairColor: ['#241a12', '#4a2f1e', '#2c2620', '#3a2b1e'][i] }));
  }
  // Wai-zen-baum — kebingungan melihat orang percaya pada program pencocok kata
  const wz = figure(S, { pos: [1.9, 0, -1.5], name: 'JOSEPH WEIZENBAUM', yaw: -18, shirt: '#4a4f5e', hair: 'side',
    hairColor: '#38302a', height: 1.66,
    act: [{ t: 0, pose: 'idle' }, { t: at('kaget', 1), pose: 'facepalm', blend: 0.35 }, { t: at('janji-janji', 1), pose: 'handsHips', blend: 0.4 }] });
  wz.face([{ t: at('didengerin', 1), eyes: 'wide', mouth: 'o', brows: 'raised' },
           { t: at('kaget', 1), eyes: 'half', mouth: 'wavy', brows: 'worried' },
           { t: at('musim', 1), eyes: 'closed', mouth: 'frown', brows: 'sad' }]);

  // NEX — era 1 → meredup hampir mati saat musim dingin
  const nex = makeNEX(S, { pos: [1.55, 1.12, 1.1], size: 0.34, bright: [0.4, 0.06], blink: 6.2, agility: 0.7,
    brightEase: 'in', id: 'nex4' });
  // GAG "mode hemat baterai": ikon HP dengan baterai kosong, sebentar saja
  const batt = W.sprite({ mode: 'fixed', pos: [0.86, 1.42, -1.25], size: [0.78, 0.44], anchor: 'center', layer: 6,
    draw: (ctx) => { ctx.save(); ctx.scale(0.001, -0.001);
      ctx.fillStyle = 'rgba(8,14,26,0.9)'; ctx.strokeStyle = '#cfd6e6'; ctx.lineWidth = 26;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-190, -300, 380, 600, 70); else ctx.rect(-190, -300, 380, 600); ctx.fill(); ctx.stroke();
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-230, 300, 460, 130, 46); else ctx.rect(-230, 300, 460, 130); ctx.stroke();
      ctx.fillStyle = '#e0463f'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-175, 330, 90, 70, 18); else ctx.rect(-175, 330, 90, 70); ctx.fill();
      ctx.strokeStyle = '#e0463f'; ctx.lineWidth = 54; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-95, 200); ctx.lineTo(95, -60); ctx.moveTo(95, 200); ctx.lineTo(-95, -60); ctx.stroke();
      ctx.restore(); } });
  batt.opacity = 0;

  let snow = null;
  const tWinter = at('musim', 1);

  // ---------- kamera ----------
  shots(cam, [
    { t: 0, target: [0, 1.15, -2.1], yaw: -8, pitch: 8, dist: 5.4, fov: 45 },
    { t: at('program', 1), target: [0, 1.05, -2.3], yaw: 6, pitch: 5, dist: 4.4, fov: 44 },
    { t: at('modalnya', 1), target: [-0.4, 1.1, 0.4], yaw: 34, pitch: 7, dist: 5.2, fov: 45 },
    { t: at('kaget', 1), target: wz, yaw: 14, pitch: 7, dist: 4.2, fov: 44 },
    { t: tWinter, target: [0.2, 1.2, -0.6], yaw: -2, pitch: 12, dist: 8.2, fov: 47 },
    { t: at('banyak', 1), target: nex.body, yaw: -12, pitch: 6, dist: 2.9, fov: 42 },
    { t: duration, target: [0.2, 1.05, -1.6], yaw: -28, pitch: 13, dist: 7.8, fov: 47 },
  ], duration);

  return {
    update(t) {
      nex.tick(t);
      // ikon baterai kosong muncul di punchline "mode hemat baterai"
      batt.opacity = M.clamp((t - at('mode', 1)) / 0.35, 0, 1) * M.clamp((at('baterai', 1) + 1.6 - t) / 0.5, 0, 1);
      // antrean mengangguk-angguk "ngerasa didengerin"
      queue.forEach((q, i) => {
        const nod = Math.sin((t - i * 0.35) * 3.2) * 0.5 + 0.5;
        q.act([{ t: 0, pose: 'idle', headTilt: nod * 9 - 4 }]);
        if (t > tWinter) q.act([{ t: tWinter, pose: 'idle', blend: 0.6 }]);
      });
      // salju tipis + warna turun ke biru dingin mulai "musim dingin"
      if (!snow && t > tWinter - 0.4) {
        snow = dataStream(S, { origin: [0, 3.0, -0.6], spread: [9, 0.6, 7], n: 46, color: '#dce9ff',
          speed: -0.35, kind: 'dot', size: 0.026, life: 4.5, gravity: -0.02 });
        for (let i = 0; i < 14; i++) {
          W.particles({ origin: [S.rand.range(-4.5, 4.5), 3.0, S.rand.range(-3.5, 3)], spread: [0.6, 0.2, 0.6],
            count: 3, velocity: [0, -0.35, 0], gravity: -0.02, life: 6, size: 0.03, color: '#eaf4ff', kind: 'dot', loop: true });
        }
      }
      // mata NEX meredup perlahan mengikuti "musim dingin → mimpi kosong"
      nex.set({ bright: M.clamp(0.4 - 0.36 * S.prog(t, tWinter, at('banyak', 1) + 0.6, 'inOutSine'), 0.03, 1) });
      if (t > tWinter) nex.st.bright = M.clamp(0.4 - 0.36 * S.prog(t, tWinter, at('banyak', 1) + 0.6, 'inOutSine'), 0.03, 1);
    },
    overlay(ctx, t, W, H) {
      // wash biru dingin (musim dingin AI) — nuansa turun, bukan objek baru
      const k = M.clamp((t - tWinter) / 2.2, 0, 1) * 0.42;
      if (k > 0.001) {
        ctx.save();
        ctx.fillStyle = `rgba(74,112,168,${k})`; ctx.fillRect(0, 0, W, H);
        const g = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.12, W / 2, H * 0.5, H * 0.78);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(6,12,26,${0.4 + k})`);
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    },
  };
}
