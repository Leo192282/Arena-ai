// Pose library for the blocky rig: functions of time, game-like (snappy, stiff limbs).
import { REST, type Pose } from "./Avatar.tsx";
import { clamp, easeOut, lerp } from "./util.ts";

const P = (p: Partial<Pose>): Pose => ({ ...REST, ...p });
export const mixPose = (a: Pose, b: Pose, k: number): Pose => ({
  la: [lerp(a.la[0], b.la[0], k), lerp(a.la[1], b.la[1], k)],
  ra: [lerp(a.ra[0], b.ra[0], k), lerp(a.ra[1], b.ra[1], k)],
  ll: lerp(a.ll, b.ll, k),
  rl: lerp(a.rl, b.rl, k),
  hy: lerp(a.hy, b.hy, k),
  hp: lerp(a.hp, b.hp, k),
  lean: lerp(a.lean, b.lean, k),
  bob: lerp(a.bob, b.bob, k),
  sit: lerp(a.sit ?? 0, b.sit ?? 0, k),
});
/** Blend in pose `b` from time `at` over `d` seconds (snappy ease-out). */
export const after = (t: number, a: Pose, b: Pose, at: number, d = 0.25) => mixPose(a, b, easeOut(clamp((t - at) / d)));

export const idle = (t: number, ph = 0): Pose =>
  P({ la: [0.04 + Math.sin(t * 1.6 + ph) * 0.03, 0.06], ra: [0.04 - Math.sin(t * 1.6 + ph) * 0.03, 0.06], bob: Math.sin(t * 3.2 + ph) * 0.03, hy: Math.sin(t * 0.7 + ph) * 0.06 });
export const walk = (t: number, speed = 1, ph = 0): Pose => {
  const s = Math.sin(t * 7 * speed + ph);
  return P({ la: [s * 0.7, 0.04], ra: [-s * 0.7, 0.04], ll: -s * 0.7, rl: s * 0.7, bob: Math.abs(Math.cos(t * 7 * speed + ph)) * 0.18 });
};
export const run = (t: number, ph = 0): Pose => {
  const s = Math.sin(t * 11 + ph);
  return P({ la: [s * 1.1, 0.05], ra: [-s * 1.1, 0.05], ll: -s * 0.95, rl: s * 0.95, bob: Math.abs(Math.cos(t * 11 + ph)) * 0.35, lean: 0.12 });
};
export const cheer = (t: number, ph = 0): Pose => {
  const s = Math.sin(t * 9 + ph);
  return P({ la: [2.7 + s * 0.2, 0.35], ra: [2.7 - s * 0.2, 0.35], bob: Math.max(0, Math.sin(t * 9 + ph)) * 0.6, hp: 0.15 });
};
export const point = (t: number, side: "r" | "l" = "r"): Pose => {
  const arm: [number, number] = [1.55 + Math.sin(t * 2) * 0.03, 0.1];
  return side === "r" ? P({ ra: arm, la: [0.05, 0.08], hy: -0.1 }) : P({ la: arm, ra: [0.05, 0.08], hy: 0.1 });
};
export const pointUp = (t: number): Pose => P({ ra: [2.5 + Math.sin(t * 3) * 0.05, 0.15], la: [0.05, 0.08], hp: 0.2 });
export const armsCrossed = (): Pose => P({ la: [1.3, -0.75], ra: [1.3, -0.75] });
export const handsHips = (): Pose => P({ la: [0.25, 0.75], ra: [0.25, 0.75] });
export const explain = (t: number): Pose =>
  P({ la: [1.0 + Math.sin(t * 4) * 0.25, 0.3], ra: [1.2 + Math.sin(t * 4 + 1.6) * 0.3, 0.25], bob: Math.sin(t * 4) * 0.04, hy: Math.sin(t * 1.2) * 0.12 });
export const think = (t: number): Pose => P({ ra: [2.3, -0.55], la: [1.3, -0.75], hp: 0.1 + Math.sin(t * 1.5) * 0.03, hy: 0.15 });
export const shocked = (t: number): Pose => P({ la: [1.0, 0.5], ra: [1.0, 0.5], lean: -0.12, bob: Math.max(0, Math.sin(t * 20)) * 0.06 * Math.max(0, 1 - t) });
export const pull = (t: number, ph = 0): Pose => {
  const s = Math.sin(t * 5 + ph);
  return P({ la: [1.35 + s * 0.15, 0.05], ra: [1.35 + s * 0.15, -0.05], ll: 0.5 + s * 0.3, rl: -0.5 - s * 0.3, lean: -0.35, bob: -0.2 });
};
export const holdFlag = (t: number): Pose => P({ ra: [1.55, 0.0], la: [0.1 + Math.sin(t * 1.6) * 0.03, 0.08] });
export const raiseFlag = (t: number): Pose => P({ ra: [2.4, 0.1], la: [0.6, 0.3], hp: 0.25, bob: Math.max(0, Math.sin(t * 6)) * 0.15 });
export const sitPose = (t: number): Pose => P({ sit: 1, la: [0.6, 0.1], ra: [0.6, 0.1], bob: Math.sin(t * 2) * 0.02 });
export const sitExplain = (t: number): Pose => ({ ...explain(t), sit: 1, ll: 0, rl: 0 });
export const laugh = (t: number): Pose => P({ la: [0.4, 0.5], ra: [0.4, 0.5], lean: -0.15 + Math.sin(t * 14) * 0.05, hp: 0.2, bob: Math.abs(Math.sin(t * 14)) * 0.12 });
export const fire = (t: number): Pose => P({ ra: [1.45, 0.0], la: [0.3, 0.2], lean: 0.1, hy: Math.sin(t) * 0.05 });
export const baby = (t: number): Pose => P({ la: [1.2 + Math.sin(t * 8) * 0.4, 0.4], ra: [1.2 - Math.sin(t * 8) * 0.4, 0.4], ll: Math.sin(t * 6) * 0.4, rl: -Math.sin(t * 6) * 0.4 });
