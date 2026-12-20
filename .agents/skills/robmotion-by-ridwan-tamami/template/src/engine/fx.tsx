// Game-style effects, all functions of time: muzzle flash + smoke, cannonball, impact debris and
// dust, golden sparkles, water splash. Per-particle materials so opacity can animate.
import React, { useMemo } from "react";
import { Color, MeshStandardMaterial } from "three";
import { box, sphere } from "./geo.ts";
import { FX_LAYER } from "./Panggung.tsx";
import { metal, textured } from "./mats.ts";
import { clamp, easeOut, mulberry32, type V3 } from "./util.ts";

const useMats = (n: number, color: string, emissive = false) =>
  useMemo(
    () =>
      Array.from({ length: n }, () => {
        const m = new MeshStandardMaterial({ color: new Color(color), roughness: 0.95, transparent: true, depthWrite: false });
        if (emissive) {
          m.emissive = new Color(color);
          m.emissiveIntensity = 3;
        }
        return m;
      }),
    [n, color, emissive],
  );

/** Muzzle blast at `pos` firing along `dir` (unit), starting at local time 0. */
export const Blast: React.FC<{ t: number; pos: V3; dir: V3; scale?: number; seed?: number }> = ({ t, pos, dir, scale = 1, seed = 1 }) => {
  const N = 22;
  const smoke = useMats(N, "#d9d4cc");
  const fl = useMats(1, "#ffd27a", true);
  const parts = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({ length: N }, () => ({ sp: 3 + r() * 9, sx: (r() - 0.5) * 2.5, sy: r() * 1.5, sz: (r() - 0.5) * 2.5, s: 0.8 + r() * 1.4, d: r() * 0.15 }));
  }, [seed]);
  if (t < 0) return null;
  const f = clamp(1 - t / 0.22);
  fl[0].opacity = f;
  return (
    <group position={pos} scale={scale}>
      {f > 0 ? <mesh geometry={sphere(1, 16, 10)} material={fl[0]} scale={1 + easeOut(t / 0.12) * 3.5} layers={FX_LAYER} /> : null}
      {f > 0 ? <pointLight intensity={400 * f} distance={60} decay={1.3} color="#ffb24a" /> : null}
      {parts.map((p, i) => {
        const k = t - p.d;
        if (k < 0) return null;
        const e = easeOut(clamp(k / 1.6));
        const life = clamp(1 - k / 3.2);
        smoke[i].opacity = 0.85 * life;
        smoke[i].color.set(k < 0.15 ? "#fff0c0" : "#d9d4cc");
        const x = dir[0] * p.sp * e * 2 + p.sx * e * 2;
        const y = dir[1] * p.sp * e * 2 + p.sy * e * 2 + k * 0.6;
        const z = dir[2] * p.sp * e * 2 + p.sz * e * 2;
        return life > 0 ? <mesh key={i} geometry={box(1, 1, 1, 0.3)} material={smoke[i]} position={[x, y, z]} scale={p.s * (0.6 + e * 2.2)} rotation={[k + i, k * 0.5, i]} /> : null;
      })}
    </group>
  );
};

/** Stone ball flying from a to b with an arc, over `dur` seconds. */
export const Ball: React.FC<{ t: number; a: V3; b: V3; dur: number; arc?: number }> = ({ t, a, b, dur, arc = 8 }) => {
  if (t < 0 || t > dur) return null;
  const u = t / dur;
  const p: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + Math.sin(u * Math.PI) * arc, a[2] + (b[2] - a[2]) * u];
  return <mesh geometry={sphere(1.1, 16, 10)} material={metal("#5a5650", 0.6)} position={p} castShadow />;
};

/** Stone chunks + dust bursting from `pos` (towards +Z), starting at t=0. */
export const Impact: React.FC<{ t: number; pos: V3; n?: number; seed?: number; power?: number }> = ({ t, pos, n = 26, seed = 3, power = 1 }) => {
  const dust = useMats(14, "#cbbd9f");
  const parts = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({ length: n }, () => ({ vx: (r() - 0.5) * 16, vy: 6 + r() * 12, vz: 4 + r() * 10, s: 0.5 + r() * 1.3, rx: r() * 8, ry: r() * 8 }));
  }, [n, seed]);
  const puffs = useMemo(() => {
    const r = mulberry32(seed + 5);
    return Array.from({ length: 14 }, () => ({ x: (r() - 0.5) * 8, y: r() * 6, z: r() * 5, s: 2 + r() * 3 }));
  }, [seed]);
  if (t < 0) return null;
  return (
    <group position={pos}>
      {parts.map((p, i) => {
        const y = p.vy * power * t - 15 * t * t;
        if (y < -pos[1]) return null;
        return <mesh key={i} geometry={box(1, 0.8, 1, 0.12)} material={textured("stone", [0.25, 0.25])} position={[p.vx * power * t, y, p.vz * power * t]} rotation={[p.rx * t, p.ry * t, 0]} scale={p.s} castShadow />;
      })}
      {puffs.map((p, i) => {
        const e = easeOut(clamp(t / 1.2));
        const life = clamp(1 - t / 3.5);
        dust[i].opacity = 0.8 * life;
        return life > 0 ? <mesh key={`d${i}`} geometry={box(1, 1, 1, 0.3)} material={dust[i]} position={[p.x * e * 1.5, p.y * e + t * 0.5, p.z * e * 1.5]} scale={p.s * (0.5 + e * 1.6)} /> : null;
      })}
    </group>
  );
};

/** Golden sparkles rising and orbiting around `pos`. */
export const Sparkles: React.FC<{ t: number; pos: V3; n?: number; r?: number; amt?: number }> = ({ t, pos, n = 28, r = 2.2, amt = 1 }) => {
  const mats = useMats(n, "#ffd54a", true);
  const parts = useMemo(() => {
    const rr = mulberry32(77);
    return Array.from({ length: n }, () => ({ a: rr() * 6.28, rad: 0.4 + rr() * r, sp: 0.4 + rr() * 0.8, ph: rr() * 3, s: 0.08 + rr() * 0.12 }));
  }, [n, r]);
  return (
    <group position={pos}>
      {parts.map((p, i) => {
        const k = (t * p.sp + p.ph) % 3;
        mats[i].opacity = amt * Math.sin((k / 3) * Math.PI);
        const a = p.a + t * 0.8;
        return <mesh key={i} geometry={box(1, 1, 1, 0.1)} material={mats[i]} position={[Math.cos(a) * p.rad, k * 1.2, Math.sin(a) * p.rad]} rotation={[t * 2 + i, t * 3, 0]} scale={p.s * 0.9} layers={FX_LAYER} />;
      })}
    </group>
  );
};

/** Water splash ring + droplets at `pos`, starting at t=0. */
export const Splash: React.FC<{ t: number; pos: V3; scale?: number }> = ({ t, pos, scale = 1 }) => {
  const N = 30;
  const mats = useMats(N, "#e8f6ff");
  const parts = useMemo(() => {
    const r = mulberry32(55);
    return Array.from({ length: N }, () => ({ a: r() * 6.28, v: 4 + r() * 8, up: 8 + r() * 10, s: 0.5 + r() * 1.0 }));
  }, []);
  if (t < 0) return null;
  return (
    <group position={pos} scale={scale}>
      {parts.map((p, i) => {
        const y = p.up * t - 14 * t * t;
        if (y < -0.5) return null;
        mats[i].opacity = clamp(1 - t / 1.6) * 0.95;
        return <mesh key={i} geometry={box(1, 1, 1, 0.3)} material={mats[i]} position={[Math.cos(p.a) * p.v * t, y, Math.sin(p.a) * p.v * t]} scale={p.s} />;
      })}
    </group>
  );
};
