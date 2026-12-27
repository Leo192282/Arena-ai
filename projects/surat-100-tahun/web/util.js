// Matematika gerak: easing, keyframe berlapis, campur nilai bersarang.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export const back = (t, s = 1.4) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; };
export const ramp = (t, a, b) => clamp((t - a) / (b - a));
export const mixDeep = (a, b, w) => {
  if (typeof b === 'number') return lerp(a ?? 0, b, w);
  if (Array.isArray(b)) return b.map((v, i) => mixDeep(a?.[i], v, w));
  if (b && typeof b === 'object') { const o = { ...a }; for (const k in b) o[k] = mixDeep(a?.[k], b[k], w); return o; }
  return w > 0.5 ? b : a;
};
/** keys: [tTiba, durasi, nilaiSebagian, easing?]; tiap kunci melapis hasil sebelumnya, jadi pose bisa ditahan. */
export const keys = (t, base, K) => { let s = structuredClone(base); /* salinan: pose bersama (POSE, G) tidak boleh ikut berubah */ for (const [t1, d, p, e] of K) { const w = (e || smooth)((t - (t1 - d)) / d); if (w > 0) s = mixDeep(s, p, w); } return s; };
export const rng = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
/** bekukan pose bersama: perubahan tak sengaja langsung jadi galat, bukan merusak adegan lain */
export const beku = (o) => { for (const k in o) if (o[k] && typeof o[k] === 'object') beku(o[k]); return Object.freeze(o); };
