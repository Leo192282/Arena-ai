// Reusable blocky set pieces: ground, water, walls with crenellations, towers, domes, minarets,
// houses, tents, ships, cannon, chain, trees, rooms.
import React, { useMemo } from "react";
import { ExtrudeGeometry, PlaneGeometry, Shape } from "three";
import { box, cached, cyl, sphere, torus } from "./geo.ts";
import { glow, metal, plastic, textured, water, type TEX } from "./mats.ts";
import { FlagCloth } from "./Avatar.tsx";
import { mulberry32 } from "./util.ts";

export const S = { castShadow: true, receiveShadow: true } as const;
const plane = (w: number, d: number, sx = 1, sz = 1) =>
  cached(`plane${w},${d},${sx},${sz}`, () => {
    const g = new PlaneGeometry(w, d, sx, sz);
    g.rotateX(-Math.PI / 2);
    return g;
  });

export const Ground: React.FC<{ tex?: keyof typeof TEX; size?: number; rep?: number; tint?: string; y?: number; pos?: [number, number] }> = ({
  tex = "grass",
  size = 900,
  rep = 90,
  tint = "#ffffff",
  y = 0,
  pos = [0, 0],
}) => <mesh geometry={plane(size, size)} material={textured(tex, [rep, rep], tint, 0.95)} position={[pos[0], y, pos[1]]} receiveShadow />;

export const Water: React.FC<{ w: number; d: number; pos: [number, number, number]; color?: string; rep?: number }> = ({ w, d, pos, color, rep = 10 }) => (
  <mesh geometry={plane(w, d)} material={water(color, rep)} position={pos} receiveShadow />
);

/** Straight wall along X with crenellations; `from`/`to` = x range. */
export const Wall: React.FC<{ from: number; to: number; z: number; h: number; t: number; y?: number; skip?: [number, number]; tint?: string }> = ({
  from,
  to,
  z,
  h,
  t,
  y = 0,
  skip,
  tint = "#ffffff",
}) => {
  const parts: [number, number][] = skip ? [[from, skip[0]], [skip[1], to]] : [[from, to]];
  const m = textured("stone", [1, 1], tint);
  return (
    <group>
      {parts.map(([a, b], i) => {
        const len = b - a;
        if (len <= 0.1) return null;
        const mat = textured("stone", [len / 8, h / 8], tint);
        const n = Math.floor(len / 2.4);
        return (
          <group key={i}>
            <mesh geometry={box(len, h, t, 0.05)} material={mat} position={[(a + b) / 2, y + h / 2, z]} {...S} />
            {Array.from({ length: n }, (_, k) => (
              <mesh key={k} geometry={box(1.3, 1.3, t * 0.35, 0.05)} material={m} position={[a + 1.2 + k * 2.4, y + h + 0.65, z + t * 0.32]} {...S} />
            ))}
          </group>
        );
      })}
    </group>
  );
};

export const Tower: React.FC<{ x: number; z: number; w: number; h: number; y?: number; round?: boolean; tint?: string }> = ({ x, z, w, h, y = 0, round = false, tint = "#ffffff" }) => {
  const mat = textured("stone", [w / 6, h / 8], tint);
  const m2 = textured("stone", [0.6, 0.3], tint);
  const merlons = 8;
  return (
    <group position={[x, y, z]}>
      {round ? (
        <mesh geometry={cyl(w / 2, w / 2 + 0.3, h, 24)} material={mat} position={[0, h / 2, 0]} {...S} />
      ) : (
        <mesh geometry={box(w, h, w, 0.08)} material={mat} position={[0, h / 2, 0]} {...S} />
      )}
      <mesh geometry={box(w + 0.6, 0.6, w + 0.6, 0.05)} material={mat} position={[0, h, 0]} {...S} />
      {Array.from({ length: merlons }, (_, k) => {
        const a = (k / merlons) * Math.PI * 2 + Math.PI / 8;
        const r = w / 2;
        return <mesh key={k} geometry={box(1.2, 1.4, 1.2, 0.05)} material={m2} position={[Math.cos(a) * r, h + 1, Math.sin(a) * r]} {...S} />;
      })}
      {/* arrow slits */}
      {[0.35, 0.65].map((f, k) => (
        <mesh key={k} geometry={box(0.4, 1.6, 0.2, 0.02)} material={plastic("#2a2420", 0.9)} position={[0, h * f, w / 2 + 0.02]} />
      ))}
    </group>
  );
};

export const Dome: React.FC<{ r: number; pos: [number, number, number]; color?: string; drum?: number; finial?: boolean }> = ({ r, pos, color = "#8fa3ad", drum = 0, finial = true }) => (
  <group position={pos}>
    {drum > 0 ? <mesh geometry={cyl(r * 1.02, r * 1.02, drum, 32)} material={textured("plaster", [3, 1])} position={[0, drum / 2, 0]} {...S} /> : null}
    <mesh geometry={sphere(r, 40, 20, Math.PI * 2, Math.PI / 2)} material={plastic(color, 0.45)} position={[0, drum, 0]} {...S} />
    {finial ? (
      <group position={[0, drum + r, 0]}>
        <mesh geometry={cyl(r * 0.04, r * 0.04, r * 0.4, 8)} material={metal("#e2b84d")} position={[0, r * 0.2, 0]} />
        <mesh geometry={torus(r * 0.09, r * 0.025, 6, 16, Math.PI * 1.5)} material={metal("#e2b84d")} position={[0, r * 0.48, 0]} rotation={[0, 0, Math.PI * 0.75]} />
      </group>
    ) : null}
  </group>
);

export const Minaret: React.FC<{ pos: [number, number, number]; h: number; r?: number }> = ({ pos, h, r = 1.1 }) => (
  <group position={pos}>
    <mesh geometry={cyl(r, r * 1.1, h, 16)} material={textured("plaster", [2, 6])} position={[0, h / 2, 0]} {...S} />
    {[0.55, 0.8].map((f) => (
      <mesh key={f} geometry={cyl(r * 1.6, r * 1.3, 0.6, 16)} material={textured("plaster", [2, 1])} position={[0, h * f, 0]} {...S} />
    ))}
    <mesh geometry={cyl(0.01, r * 1.05, h * 0.18, 16)} material={plastic("#6f8793", 0.45)} position={[0, h + h * 0.09, 0]} {...S} />
  </group>
);

export const House: React.FC<{ pos: [number, number, number]; w: number; d: number; h: number; yaw?: number; wall?: string }> = ({ pos, w, d, h, yaw = 0, wall = "#efe2c6" }) => {
  const roofH = Math.min(w, d) * 0.45;
  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      <mesh geometry={box(w, h, d, 0.05)} material={textured("plaster", [w / 6, h / 6], wall)} position={[0, h / 2, 0]} {...S} />
      <mesh geometry={cyl(0.01, Math.max(w, d) * 0.74, roofH, 4)} material={textured("roof", [2, 2])} position={[0, h + roofH / 2, 0]} rotation={[0, Math.PI / 4, 0]} scale={[w / Math.max(w, d), 1, d / Math.max(w, d)]} {...S} />
      <mesh geometry={box(1.2, 2.0, 0.1, 0.02)} material={plastic("#5a3a1e")} position={[0, 1, d / 2 + 0.02]} />
      {h > 5 ? <mesh geometry={box(1.2, 1.2, 0.1, 0.02)} material={plastic("#2f4f6f", 0.3)} position={[w * 0.25, h * 0.7, d / 2 + 0.02]} /> : null}
    </group>
  );
};

/** Deterministic district of houses inside a rectangle; skips a radius around `hole`. */
export const District: React.FC<{ x0: number; x1: number; z0: number; z1: number; seed: number; y?: (x: number, z: number) => number; hole?: [number, number, number] }> = ({
  x0,
  x1,
  z0,
  z1,
  seed,
  y,
  hole,
}) => {
  const items = useMemo(() => {
    const r = mulberry32(seed);
    const out: { x: number; z: number; w: number; d: number; h: number; yaw: number; wall: string }[] = [];
    for (let z = z0; z < z1; z += 9)
      for (let x = x0; x < x1; x += 9) {
        const px = x + r() * 3, pz = z + r() * 3;
        if (hole && Math.hypot(px - hole[0], pz - hole[1]) < hole[2]) continue;
        if (r() < 0.12) continue;
        out.push({ x: px, z: pz, w: 4 + r() * 3, d: 4 + r() * 3, h: 3.5 + r() * 4, yaw: (r() - 0.5) * 0.3, wall: ["#efe2c6", "#e8d2b0", "#f3ead8", "#dfc9a3"][Math.floor(r() * 4)] });
      }
    return out;
  }, [x0, x1, z0, z1, seed, hole]);
  return (
    <group>
      {items.map((h, i) => (
        <House key={i} pos={[h.x, y ? y(h.x, h.z) : 0, h.z]} w={h.w} d={h.d} h={h.h} yaw={h.yaw} wall={h.wall} />
      ))}
    </group>
  );
};

export const Tent: React.FC<{ pos: [number, number, number]; r?: number; color?: string; stripe?: string; yaw?: number }> = ({ pos, r = 3.5, color = "#f1e6cf", stripe = "#c8102e", yaw = 0 }) => (
  <group position={pos} rotation={[0, yaw, 0]}>
    <mesh geometry={cyl(r, r, 2.6, 20)} material={plastic(color, 0.8)} position={[0, 1.3, 0]} {...S} />
    <mesh geometry={cyl(r * 1.06, r * 1.06, 0.4, 20)} material={plastic(stripe, 0.7)} position={[0, 2.5, 0]} {...S} />
    <mesh geometry={cyl(0.05, r * 1.12, r * 0.9, 20)} material={plastic(color, 0.8)} position={[0, 2.7 + r * 0.45, 0]} {...S} />
    <mesh geometry={sphere(0.25, 12, 8)} material={metal("#e2b84d")} position={[0, 2.8 + r * 0.9, 0]} />
    <mesh geometry={box(1.6, 2.2, 0.1, 0.02)} material={plastic("#3a2a1a", 0.9)} position={[0, 1.1, r - 0.02]} />
  </group>
);

export const Tree: React.FC<{ pos: [number, number, number]; s?: number; kind?: "cypress" | "round" }> = ({ pos, s = 1, kind = "round" }) => (
  <group position={pos} scale={s}>
    <mesh geometry={box(0.8, 3, 0.8, 0.08)} material={plastic("#6b4a2b")} position={[0, 1.5, 0]} {...S} />
    {kind === "cypress" ? (
      <mesh geometry={cyl(0.2, 1.4, 7, 10)} material={plastic("#2f6b34", 0.8)} position={[0, 5.8, 0]} {...S} />
    ) : (
      <>
        <mesh geometry={box(3.6, 3, 3.6, 0.4)} material={plastic("#4b9a3c", 0.8)} position={[0, 4.4, 0]} {...S} />
        <mesh geometry={box(2.4, 1.6, 2.4, 0.3)} material={plastic("#56a845", 0.8)} position={[0, 6.4, 0]} {...S} />
      </>
    )}
  </group>
);

// ── Ships ───────────────────────────────────────────────────────────────────
const hullGeo = (L: number, W: number, H: number) =>
  cached(`hull${L},${W},${H}`, () => {
    const s = new Shape();
    s.moveTo(-L / 2, -W * 0.36);
    s.lineTo(L * 0.22, -W / 2);
    s.quadraticCurveTo(L * 0.45, -W * 0.4, L / 2 + 0.6, 0);
    s.quadraticCurveTo(L * 0.45, W * 0.4, L * 0.22, W / 2);
    s.lineTo(-L / 2, W * 0.36);
    s.lineTo(-L / 2, -W * 0.36);
    const g = new ExtrudeGeometry(s, { depth: H, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.2, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2); // extrude goes up (+y)
    return g;
  });

/** Galley along +X (bow at +X). Origin at waterline centre. */
export const Ship: React.FC<{ L?: number; sail?: string; hull?: string; flag?: string; t?: number; furled?: boolean; oars?: boolean }> = ({
  L = 18,
  sail = "#f4efe2",
  hull = "#7a4a26",
  flag = "#c8102e",
  t = 0,
  furled = false,
  oars = true,
}) => {
  const W = L * 0.28, H = 2.4;
  return (
    <group>
      <mesh geometry={hullGeo(L, W, H)} material={textured("planks", [L / 8, 0.5], hull === "#7a4a26" ? "#ffffff" : hull)} position={[0, -1.0, 0]} {...S} />
      <mesh geometry={box(L * 0.8, 0.2, W * 0.7, 0.05)} material={textured("planks", [L / 6, 1], "#d9b48a")} position={[-L * 0.05, H - 0.9, 0]} {...S} />
      <mesh geometry={box(L * 0.18, 1.6, W * 0.66, 0.1)} material={plastic("#6b4423")} position={[-L * 0.38, H - 0.1, 0]} {...S} />
      <mesh geometry={box(L * 0.85, 0.3, 0.2, 0.05)} material={plastic("#e2b84d", 0.5)} position={[-L * 0.02, H - 0.6, W * 0.42]} />
      <mesh geometry={box(L * 0.85, 0.3, 0.2, 0.05)} material={plastic("#e2b84d", 0.5)} position={[-L * 0.02, H - 0.6, -W * 0.42]} />
      <mesh geometry={cyl(0.22, 0.28, L * 0.75, 10)} material={plastic("#5a3a1e")} position={[L * 0.05, H - 0.9 + L * 0.375, 0]} {...S} />
      <mesh geometry={box(0.24, 0.24, W * 1.3, 0.05)} material={plastic("#5a3a1e")} position={[L * 0.05, H + L * 0.6, 0]} {...S} />
      {furled ? (
        <mesh geometry={cyl(0.4, 0.4, W * 1.2, 10)} material={plastic(sail, 0.85)} position={[L * 0.05, H + L * 0.58, 0]} rotation={[Math.PI / 2, 0, 0]} {...S} />
      ) : (
        <mesh geometry={box(0.2, L * 0.42, W * 1.2, 0.1)} material={plastic(sail, 0.85)} position={[L * 0.12, H + L * 0.37, 0]} rotation={[0, 0, -0.06 + Math.sin(t * 1.3) * 0.02]} scale={[1, 1, 1]} {...S} />
      )}
      <FlagCloth t={t} color={flag} pos={[L * 0.05, H + L * 0.75, 0]} w={2.4} h={1.4} emblem={flag === "#c8102e"} />
      {oars
        ? Array.from({ length: 7 }, (_, i) =>
            [-1, 1].map((s) => (
              <mesh
                key={`${i}${s}`}
                geometry={box(0.18, 0.18, W * 0.8, 0.04)}
                material={plastic("#8a5a33")}
                position={[-L * 0.3 + i * L * 0.09, H - 1.4, s * W * 0.72]}
                rotation={[s * 0.5, Math.sin(t * 3 + i * 0.4) * 0.25, 0]}
                castShadow
              />
            )),
          )
        : null}
    </group>
  );
};

// ── Cannon ──────────────────────────────────────────────────────────────────
/** Giant bronze bombard on a timber cradle, barrel along +Z. `recoil` 0..1. */
export const Cannon: React.FC<{ scale?: number; recoil?: number; elev?: number }> = ({ scale = 1, recoil = 0, elev = 0.12 }) => (
  <group scale={scale}>
    <mesh geometry={box(5.6, 1.2, 12, 0.1)} material={textured("planks", [1, 2])} position={[0, 0.6, -0.5]} {...S} />
    {[-1, 1].map((s) => (
      <mesh key={s} geometry={box(0.8, 2.4, 9, 0.1)} material={textured("planks", [1, 2], "#d8b890")} position={[s * 2.5, 2.2, -0.5]} {...S} />
    ))}
    <group position={[0, 3.4, -recoil * 1.6]} rotation={[-elev, 0, 0]}>
      <mesh geometry={cyl(1.9, 1.7, 12, 32)} material={metal("#b07a3a", 0.38)} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 1.5]} {...S} />
      <mesh geometry={cyl(2.2, 2.2, 0.8, 32)} material={metal("#c38a45", 0.34)} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 7.3]} {...S} />
      <mesh geometry={cyl(2.05, 2.05, 0.6, 32)} material={metal("#c38a45", 0.34)} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -1]} {...S} />
      <mesh geometry={cyl(1.3, 1.3, 0.3, 24)} material={plastic("#1a1410", 0.9)} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 7.6]} />
      <mesh geometry={sphere(1.8, 24, 12)} material={metal("#a06c30", 0.4)} position={[0, 0, -4.5]} scale={[1, 1, 0.6]} {...S} />
    </group>
  </group>
);

/** Floating harbour chain from x0 to x1 at z, with timber floats. `drop` sinks it. */
export const Chain: React.FC<{ x0: number; x1: number; z: number; y?: number }> = ({ x0, x1, z, y = 0.35 }) => {
  const n = Math.floor((x1 - x0) / 1.25);
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const x = x0 + i * 1.25;
        const sag = Math.sin((i / n) * Math.PI) * 0.15;
        return <mesh key={i} geometry={torus(0.55, 0.17, 8, 18)} material={metal("#3d3f44", 0.45)} position={[x, y - sag, z]} rotation={[i % 2 ? Math.PI / 2 : 0, 0, 0]} castShadow />;
      })}
      {Array.from({ length: Math.floor(n / 6) }, (_, i) => (
        <mesh key={`f${i}`} geometry={box(1.8, 0.7, 2.4, 0.2)} material={textured("planks", [0.5, 0.5])} position={[x0 + 3 + i * 7.5, 0.1, z]} {...S} />
      ))}
    </group>
  );
};

// ── Rooms ───────────────────────────────────────────────────────────────────
/** Interior box room: floor at y=0, back wall at z=-d/2, side walls; no front wall. Lights included. */
export const Room: React.FC<{ w: number; d: number; h: number; floor: React.ReactNode; wall?: string; trim?: string; windows?: number; warm?: number }> = ({
  w,
  d,
  h,
  floor,
  wall = "#efe2c6",
  trim = "#2f6f8f",
  windows = 3,
  warm = 1,
}) => (
  <group>
    {floor}
    <mesh geometry={box(w, h, 1, 0.02)} material={textured("plaster", [w / 6, h / 6], wall)} position={[0, h / 2, -d / 2 - 0.5]} receiveShadow />
    {[-1, 1].map((s) => (
      <mesh key={s} geometry={box(1, h, d, 0.02)} material={textured("plaster", [d / 6, h / 6], wall)} position={[s * (w / 2 + 0.5), h / 2, 0]} receiveShadow />
    ))}
    <mesh geometry={box(w + 2, 0.6, d + 2, 0.02)} material={plastic("#e6d9bd", 0.9)} position={[0, h + 0.3, 0]} receiveShadow />
    {/* tiled dado band */}
    <mesh geometry={box(w, 3, 0.2, 0.02)} material={textured("tiles", [w / 3, 1])} position={[0, 1.5, -d / 2 + 0.05]} receiveShadow />
    {[-1, 1].map((s) => (
      <mesh key={`d${s}`} geometry={box(0.2, 3, d, 0.02)} material={textured("tiles", [d / 3, 1])} position={[s * (w / 2 - 0.05), 1.5, 0]} receiveShadow />
    ))}
    <mesh geometry={box(w, 0.5, 0.3, 0.02)} material={plastic(trim, 0.6)} position={[0, h - 0.8, -d / 2 + 0.1]} />
    {/* arched windows on the back wall: bright panes */}
    {Array.from({ length: windows }, (_, i) => {
      const x = (i - (windows - 1) / 2) * (w / windows);
      return (
        <group key={i} position={[x, h * 0.55, -d / 2 + 0.06]}>
          <mesh geometry={box(3.4, 5.2, 0.12, 0.02)} material={plastic("#6b4a2b", 0.7)} />
          <mesh geometry={box(2.8, 4.6, 0.14, 0.02)} material={glow("#fff1cf", 0.7)} position={[0, 0, 0.02]} />
          <mesh geometry={box(0.16, 4.6, 0.2, 0.02)} material={plastic("#6b4a2b", 0.7)} position={[0, 0, 0.06]} />
          <mesh geometry={box(2.8, 0.16, 0.2, 0.02)} material={plastic("#6b4a2b", 0.7)} position={[0, 0.6, 0.06]} />
          <mesh geometry={sphere(1.7, 24, 8, Math.PI, Math.PI)} material={plastic("#6b4a2b", 0.7)} position={[0, 2.6, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.08]} />
        </group>
      );
    })}
    <hemisphereLight args={["#fff3dd", "#8a6a4a", 0.35 * warm]} />
    <pointLight position={[0, h - 1.5, 0]} intensity={20 * warm} distance={60} decay={1.4} color="#ffe2b8" />
    <pointLight position={[0, h * 0.6, d / 2]} intensity={16 * warm} distance={60} decay={1.4} color="#fff2dc" />
  </group>
);

export const Carpet: React.FC<{ w: number; d: number; pos?: [number, number, number] }> = ({ w, d, pos = [0, 0.03, 0] }) => (
  <mesh geometry={box(w, 0.06, d, 0.02)} material={textured("carpet", [1, 1])} position={pos} receiveShadow />
);

export const Book: React.FC<{ pos: [number, number, number]; open?: boolean; color?: string; yaw?: number }> = ({ pos, open = false, color = "#2c6e49", yaw = 0 }) =>
  open ? (
    <group position={pos} rotation={[0, yaw, 0]}>
      {[-1, 1].map((s) => (
        <group key={s} rotation={[0, 0, s * -0.18]}>
          <mesh geometry={box(1.3, 0.1, 1.7, 0.03)} material={plastic(color)} position={[s * 0.66, 0, 0]} castShadow />
          <mesh geometry={box(1.2, 0.14, 1.56, 0.02)} material={plastic("#f6edd6", 0.8)} position={[s * 0.64, 0.08, 0]} />
          {[0, 1, 2, 3, 4].map((k) => (
            <mesh key={k} geometry={box(0.9, 0.02, 0.06, 0.005)} material={plastic("#3a2a1a", 0.9)} position={[s * 0.64, 0.16, -0.5 + k * 0.25]} />
          ))}
        </group>
      ))}
    </group>
  ) : (
    <mesh geometry={box(0.5, 1.6, 1.2, 0.04)} material={plastic(color)} position={pos} rotation={[0, yaw, 0]} castShadow />
  );

export const Shelf: React.FC<{ pos: [number, number, number]; w?: number; seed?: number }> = ({ pos, w = 6, seed = 3 }) => {
  const r = mulberry32(seed);
  const books: { x: number; y: number; c: string; h: number }[] = [];
  for (let row = 0; row < 3; row++) {
    let x = -w / 2 + 0.4;
    while (x < w / 2 - 0.6) {
      const bw = 0.35 + r() * 0.2;
      books.push({ x: x + bw / 2, y: 0.9 + row * 2, c: ["#2c6e49", "#b3141f", "#1d4f8c", "#7a4a26", "#e2b84d"][Math.floor(r() * 5)], h: 1.1 + r() * 0.5 });
      x += bw + 0.04;
    }
  }
  return (
    <group position={pos}>
      <mesh geometry={box(w, 6.4, 1.4, 0.06)} material={textured("planks", [1, 1])} position={[0, 3.2, -0.2]} {...S} />
      {[0, 1, 2].map((row) => (
        <mesh key={row} geometry={box(w - 0.4, 1.8, 1.0, 0.02)} material={plastic("#3b2414", 0.9)} position={[0, 1.15 + row * 2, 0.05]} />
      ))}
      {books.map((b, i) => (
        <mesh key={i} geometry={box(0.34, b.h, 0.9, 0.03)} material={plastic(b.c, 0.6)} position={[b.x, b.y - 0.55 + b.h / 2, 0.15]} castShadow />
      ))}
    </group>
  );
};
