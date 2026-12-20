// Blocky game avatar: 2×2×1 torso, 1×2×1 limbs, rounded can head with a decal face.
// Pivots: legs at the hip (y=2), arms at the shoulder (y=4). Origin at the feet.
import React from "react";
import { box, cyl, sphere, torus } from "./geo.ts";
import { faceMaterial, headGeometry, HEAD, type Expr } from "./face.ts";
import { glow, metal, plastic } from "./mats.ts";

export type Hat = "none" | "turban" | "turbanBig" | "turbanKid" | "bork" | "helmet" | "fez" | "turbanUlama";
export type Outfit = {
  skin: string;
  shirt: string;
  sleeve?: string; // arm colour (defaults to shirt)
  pants: string;
  shoes?: string;
  robe?: string; // long kaftan skirt over the upper legs
  sash?: string;
  trim?: string; // vertical front stripe on the torso
  hat: Hat;
  hatColor?: string;
  hatTop?: string;
  beard?: string;
  hair?: string;
  cape?: string;
  shield?: string;
};

export type Pose = {
  la: [number, number]; // left arm  [forward swing (+ = forward/up), outward]
  ra: [number, number];
  ll: number; // left leg forward swing
  rl: number;
  hy: number; // head yaw
  hp: number; // head pitch (+ = look up)
  lean: number; // torso lean forward
  bob: number; // vertical offset
  sit?: number; // 0..1 sitting
};
export const REST: Pose = { la: [0, 0.05], ra: [0, 0.05], ll: 0, rl: 0, hy: 0, hp: 0, lean: 0, bob: 0 };

const S = { castShadow: true, receiveShadow: true } as const;
const R = 0.09; // bevel

const HatMesh: React.FC<{ o: Outfit }> = ({ o }) => {
  const c = o.hatColor ?? "#f4f1ea";
  const top = o.hatTop ?? "#c4262e";
  switch (o.hat) {
    case "turbanBig":
      return (
        <group position={[0, HEAD.h / 2 - 0.12, 0]} scale={0.86}>
          <mesh geometry={sphere(0.92, 40, 20)} material={plastic(c, 0.7)} scale={[1, 0.82, 1]} position={[0, 0.48, 0]} {...S} />
          <mesh geometry={torus(0.7, 0.2, 14, 40)} material={plastic(c, 0.7)} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.12, 0]} {...S} />
          <mesh geometry={cyl(0.26, 0.32, 0.5, 24)} material={plastic(top, 0.55)} position={[0, 1.18, 0]} {...S} />
          <mesh geometry={sphere(0.12, 16, 8)} material={metal("#e8c35a")} position={[0, 0.62, 0.86]} {...S} />
          <mesh geometry={box(0.06, 0.42, 0.06, 0.02)} material={plastic("#ffffff", 0.4)} position={[0, 0.92, 0.84]} rotation={[0.25, 0, 0]} />
        </group>
      );
    case "turban":
      return (
        <group position={[0, HEAD.h / 2 - 0.12, 0]}>
          <mesh geometry={sphere(0.8, 36, 18)} material={plastic(c, 0.7)} scale={[1, 0.7, 1]} position={[0, 0.34, 0]} {...S} />
          <mesh geometry={torus(0.62, 0.16, 12, 36)} material={plastic(c, 0.7)} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.1, 0]} {...S} />
          <mesh geometry={cyl(0.22, 0.28, 0.36, 24)} material={plastic(top, 0.55)} position={[0, 0.86, 0]} {...S} />
          <mesh geometry={sphere(0.09, 16, 8)} material={metal("#e8c35a")} position={[0, 0.46, 0.76]} {...S} />
        </group>
      );
    case "turbanKid":
      return (
        <group position={[0, HEAD.h / 2 - 0.1, 0]}>
          <mesh geometry={sphere(0.74, 32, 16)} material={plastic(c, 0.7)} scale={[1, 0.6, 1]} position={[0, 0.22, 0]} {...S} />
          <mesh geometry={torus(0.62, 0.13, 12, 36)} material={plastic(c, 0.7)} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} {...S} />
          <mesh geometry={cyl(0.2, 0.25, 0.26, 24)} material={plastic(top, 0.55)} position={[0, 0.62, 0]} {...S} />
        </group>
      );
    case "turbanUlama":
      return (
        <group position={[0, HEAD.h / 2 - 0.12, 0]}>
          <mesh geometry={cyl(0.72, 0.7, 0.42, 36)} material={plastic(c, 0.75)} position={[0, 0.2, 0]} {...S} />
          <mesh geometry={torus(0.7, 0.13, 10, 36)} material={plastic(c, 0.75)} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} {...S} />
          <mesh geometry={sphere(0.52, 28, 14, Math.PI * 2, Math.PI / 2)} material={plastic(top, 0.6)} position={[0, 0.4, 0]} {...S} />
        </group>
      );
    case "bork":
      // Janissary cap: white felt sleeve folding back + gold front plate
      return (
        <group position={[0, HEAD.h / 2 - 0.15, 0]}>
          <mesh geometry={cyl(0.7, 0.72, 0.36, 32)} material={plastic(c, 0.7)} position={[0, 0.15, 0]} {...S} />
          <mesh geometry={cyl(0.5, 0.66, 0.9, 32)} material={plastic(c, 0.7)} position={[0, 0.72, -0.05]} rotation={[-0.15, 0, 0]} {...S} />
          <mesh geometry={box(0.9, 0.12, 1.9, 0.05)} material={plastic(c, 0.7)} position={[0, 1.05, -0.95]} rotation={[-1.2, 0, 0]} {...S} />
          <mesh geometry={box(0.34, 0.5, 0.08, 0.03)} material={metal("#e2b84d")} position={[0, 0.45, 0.66]} {...S} />
        </group>
      );
    case "helmet":
      return (
        <group position={[0, HEAD.h / 2 - 0.2, 0]}>
          <mesh geometry={sphere(0.76, 32, 16, Math.PI * 2, Math.PI / 2)} material={metal("#a8adb3", 0.35)} position={[0, 0.06, 0]} {...S} />
          <mesh geometry={cyl(0.8, 0.8, 0.12, 32)} material={metal("#8d9297", 0.4)} position={[0, 0.06, 0]} {...S} />
          <mesh geometry={box(0.12, 0.5, 0.12, 0.03)} material={metal("#a8adb3", 0.35)} position={[0, 0.98, 0]} {...S} />
          <mesh geometry={box(0.14, 0.42, 0.9, 0.06)} material={plastic(o.hatTop ?? "#b3242a", 0.7)} position={[0, 1.02, -0.1]} {...S} />
        </group>
      );
    case "fez":
      return <mesh geometry={cyl(0.42, 0.52, 0.55, 28)} material={plastic(top, 0.6)} position={[0, HEAD.h / 2 + 0.2, 0]} {...S} />;
    default:
      return o.hair ? <mesh geometry={sphere(0.7, 28, 14, Math.PI * 2, Math.PI / 2)} material={plastic(o.hair, 0.7)} position={[0, HEAD.h / 2 - 0.3, -0.03]} scale={[1, 0.9, 1.05]} {...S} /> : null;
  }
};

export const Avatar: React.FC<{
  o: Outfit;
  pose?: Pose;
  expr?: Expr;
  pos?: [number, number, number];
  yaw?: number;
  scale?: number;
  holding?: "flag" | "scroll" | "sword" | "none";
  flagT?: number;
}> = ({ o, pose = REST, expr = "neutral", pos = [0, 0, 0], yaw = 0, scale = 1, holding = "none", flagT = 0 }) => {
  const sleeve = o.sleeve ?? o.shirt;
  const sit = pose.sit ?? 0;
  const legSit = -sit * Math.PI / 2;
  return (
    <group position={pos} rotation={[0, yaw, 0]} scale={scale}>
      <group position={[0, pose.bob - sit * 1.0, 0]}>
        {/* legs */}
        {([-1, 1] as const).map((s) => (
          <group key={s} position={[s * 0.5, 2, 0]} rotation={[(s < 0 ? pose.ll : pose.rl) * -1 + legSit, 0, 0]}>
            <mesh geometry={box(0.98, 2, 1, R)} material={plastic(o.pants)} position={[0, -1, 0]} {...S} />
            {o.shoes ? <mesh geometry={box(1.0, 0.36, 1.06, 0.07)} material={plastic(o.shoes)} position={[0, -1.83, 0.02]} {...S} /> : null}
          </group>
        ))}
        {/* upper body pivots at the hip for lean */}
        <group position={[0, 2, 0]} rotation={[pose.lean, 0, 0]}>
          <mesh geometry={box(2, 2, 1, R)} material={plastic(o.shirt)} position={[0, 1, 0]} {...S} />
          {o.trim ? <mesh geometry={box(0.34, 2.0, 0.06, 0.02)} material={plastic(o.trim)} position={[0, 1, 0.51]} {...S} /> : null}
          {o.sash ? <mesh geometry={box(2.06, 0.34, 1.06, 0.06)} material={plastic(o.sash)} position={[0, 0.25, 0]} {...S} /> : null}
          {o.robe ? (
            <>
              <mesh geometry={box(2.1, 1.25, 1.12, 0.08)} material={plastic(o.robe)} position={[0, -0.5, 0]} rotation={[sit * -1.2, 0, 0]} {...S} />
              {o.trim ? <mesh geometry={box(0.34, 1.2, 0.06, 0.02)} material={plastic(o.trim)} position={[0, -0.5, 0.58]} /> : null}
            </>
          ) : null}
          {o.cape ? <mesh geometry={box(2.1, 2.6, 0.16, 0.06)} material={plastic(o.cape, 0.75)} position={[0, 0.75, -0.62]} rotation={[0.06, 0, 0]} {...S} /> : null}
          {/* arms */}
          {([-1, 1] as const).map((s) => {
            const a = s < 0 ? pose.la : pose.ra;
            return (
              <group key={s} position={[s * 1.5, 1.95, 0]} rotation={[-a[0], 0, s * a[1]]}>
                <mesh geometry={box(0.98, 2, 1, R)} material={plastic(sleeve)} position={[0, -0.98, 0]} {...S} />
                {o.sleeve && o.sleeve !== o.skin ? <mesh geometry={box(1.0, 0.36, 1.02, 0.07)} material={plastic(o.skin)} position={[0, -1.8, 0]} {...S} /> : null}
                {s > 0 && holding === "flag" ? <Flag t={flagT} /> : null}
                {s > 0 && holding === "sword" ? (
                  <group position={[0, -1.85, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
                    <mesh geometry={box(0.16, 2.6, 0.06, 0.02)} material={metal("#d6dbe0", 0.2)} position={[0, 1.4, 0]} {...S} />
                    <mesh geometry={box(0.7, 0.14, 0.2, 0.04)} material={metal("#e2b84d")} position={[0, 0.1, 0]} {...S} />
                  </group>
                ) : null}
                {s < 0 && holding === "scroll" ? (
                  <mesh geometry={cyl(0.16, 0.16, 1.2, 16)} material={plastic("#f0e2bc")} position={[0, -1.9, 0.35]} rotation={[0, 0, Math.PI / 2]} {...S} />
                ) : null}
              </group>
            );
          })}
          {/* head */}
          <group position={[0, 2.0 + HEAD.h / 2 + 0.02, 0]} rotation={[-pose.hp, pose.hy, 0]}>
            <mesh geometry={cyl(0.36, 0.4, 0.2, 20)} material={plastic(o.skin)} position={[0, -HEAD.h / 2 - 0.02, 0]} />
            <mesh geometry={headGeometry()} material={faceMaterial(o.skin, expr)} {...S} />
            {o.beard ? (
              <mesh geometry={box(1.0, 0.5, 0.34, 0.12)} material={plastic(o.beard, 0.8)} position={[0, -0.5, 0.52]} {...S} />
            ) : null}
            <HatMesh o={o} />
          </group>
        </group>
      </group>
    </group>
  );
};

/** Ottoman-red flag on a pole held in the right hand; waves with t. */
export const Flag: React.FC<{ t: number; color?: string; pole?: number }> = ({ t, color = "#c8102e", pole = 7 }) => (
  <group position={[0, -1.85, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
    <mesh geometry={cyl(0.08, 0.08, pole, 10)} material={plastic("#6b4a2b")} position={[0, pole / 2 - 1.2, 0]} {...S} />
    <mesh geometry={sphere(0.18, 12, 8)} material={metal("#e8c35a")} position={[0, pole - 1.1, 0]} />
    <FlagCloth t={t} color={color} pos={[0, pole - 2.1, 0]} />
  </group>
);

/** A flag made of a few hinged blocky strips (game-style waving). */
export const FlagCloth: React.FC<{ t: number; color?: string; pos: [number, number, number]; w?: number; h?: number; emblem?: boolean }> = ({
  t,
  color = "#c8102e",
  pos,
  w = 3.2,
  h = 2.0,
  emblem = true,
}) => {
  const n = 5;
  const sw = w / n;
  let acc: React.ReactNode = null;
  for (let i = n - 1; i >= 0; i--) {
    const ang = Math.sin(t * 5 - i * 0.9) * 0.22;
    acc = (
      <group position={[i === 0 ? 0.08 : sw, 0, 0]} rotation={[0, ang, 0]}>
        <mesh geometry={box(sw + 0.02, h, 0.07, 0.02)} material={plastic(color, 0.7)} position={[sw / 2, 0, 0]} castShadow />
        {emblem && i === 2 ? (
          <group position={[sw / 2, 0, 0]}>
            <mesh geometry={torus(0.42, 0.11, 8, 28, Math.PI * 1.5)} material={plastic("#ffffff", 0.6)} rotation={[0, 0, Math.PI * 0.5]} position={[-0.05, 0, 0.05]} />
            <mesh geometry={box(0.24, 0.24, 0.08, 0.02)} material={plastic("#ffffff", 0.6)} position={[0.35, 0, 0.05]} rotation={[0, 0, Math.PI / 4]} />
          </group>
        ) : null}
        {acc}
      </group>
    );
  }
  return <group position={pos}>{acc}</group>;
};

export const glint = glow;

// ── Cast ───────────────────────────────────────────────────────────────────
export const CAST = {
  fatih: { skin: "#d9a273", shirt: "#b3141f", sleeve: "#b3141f", pants: "#2a2f45", shoes: "#3a2616", robe: "#b3141f", sash: "#e2b84d", trim: "#e2b84d", hat: "turbanBig", hatColor: "#f6f3ec", hatTop: "#b3141f" },
  fatihKid: { skin: "#dcaa7c", shirt: "#1f7a4d", pants: "#e9dfc6", shoes: "#5a3a1e", sash: "#e2b84d", hat: "turbanKid", hatColor: "#f6f3ec", hatTop: "#1f7a4d" },
  fatihOld: { skin: "#cf9a6c", shirt: "#7a1520", pants: "#2a2f45", shoes: "#3a2616", robe: "#7a1520", sash: "#e2b84d", trim: "#e2b84d", hat: "turbanBig", hatColor: "#f6f3ec", hatTop: "#7a1520", beard: "#d9d6cf" },
  baby: { skin: "#e3b38a", shirt: "#ffffff", pants: "#ffffff", hat: "none", hair: "#3a2414" },
  murad: { skin: "#c99063", shirt: "#1d4f8c", pants: "#2a2f45", shoes: "#3a2616", robe: "#1d4f8c", sash: "#e2b84d", trim: "#e2b84d", hat: "turbanBig", hatColor: "#f6f3ec", hatTop: "#1d4f8c", beard: "#2b1a10" },
  ulama: { skin: "#c48a5c", shirt: "#e9e2d0", pants: "#e9e2d0", shoes: "#5a3a1e", robe: "#e9e2d0", sash: "#2c6e49", hat: "turbanUlama", hatColor: "#ffffff", hatTop: "#2c6e49", beard: "#eeeeee" },
  vizier: { skin: "#d39d6e", shirt: "#4d2a7a", pants: "#2a2f45", shoes: "#3a2616", robe: "#4d2a7a", sash: "#e2b84d", hat: "turban", hatColor: "#ffffff", hatTop: "#4d2a7a", beard: "#3a2414" },
  janissary: { skin: "#d8a578", shirt: "#1f4fa3", pants: "#c8102e", shoes: "#e2b84d", sash: "#e2b84d", hat: "bork", hatColor: "#f4f1ea" },
  janissary2: { skin: "#b9814f", shirt: "#c8102e", pants: "#1f4fa3", shoes: "#e2b84d", sash: "#e2b84d", hat: "bork", hatColor: "#f4f1ea" },
  sailor: { skin: "#c9925f", shirt: "#ffffff", pants: "#1f4fa3", shoes: "#3a2616", sash: "#c8102e", hat: "fez", hatTop: "#c8102e" },
  guard: { skin: "#e2b48c", shirt: "#7d1e6e", sleeve: "#7d1e6e", pants: "#4a4e57", shoes: "#3a2616", sash: "#e2b84d", hat: "helmet", hatTop: "#7d1e6e", cape: "#7d1e6e", hair: "#3a2414" },
} satisfies Record<string, Outfit>;
