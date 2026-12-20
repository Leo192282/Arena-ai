// Formations of blocky soldiers (deterministic variation per member).
import React from "react";
import { Avatar, CAST, type Outfit } from "./Avatar.tsx";
import { cheer, idle, run, walk, pull } from "./poses.ts";
import { mulberry32 } from "./util.ts";
import type { Expr } from "./face.ts";

export type Mode = "idle" | "cheer" | "march" | "run" | "pull";
const SKINS = ["#d8a578", "#b9814f", "#e2b48c", "#c48a5c", "#8d5a36", "#e8c19a"];

export const Army: React.FC<{
  t: number;
  rows: number;
  cols: number;
  origin: [number, number, number];
  dx?: number;
  dz?: number;
  yaw?: number;
  mode?: Mode;
  seed?: number;
  advance?: number; // metres moved along facing
  expr?: Expr;
  outfits?: Outfit[];
}> = ({ t, rows, cols, origin, dx = 3.4, dz = 3.6, yaw = Math.PI, mode = "idle", seed = 1, advance = 0, expr = "determined", outfits = [CAST.janissary, CAST.janissary2] }) => {
  const r = mulberry32(seed);
  const items = [];
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  for (let row = 0; row < rows; row++)
    for (let c = 0; c < cols; c++) {
      const ph = r() * 6.28;
      const jx = (r() - 0.5) * 0.8, jz = (r() - 0.5) * 0.8;
      const base = outfits[Math.floor(r() * outfits.length)];
      const o = { ...base, skin: SKINS[Math.floor(r() * SKINS.length)] };
      const x = origin[0] + (c - (cols - 1) / 2) * dx + jx + fx * advance;
      const z = origin[2] + row * dz * -fz + jz + fz * advance;
      let pose = mode === "cheer" ? cheer(t, ph) : mode === "march" ? walk(t, 1, ph) : mode === "run" ? run(t, ph) : mode === "pull" ? pull(t, ph) : idle(t, ph);
      const flag = c % 4 === 1 && row === 0 && mode !== "pull";
      if (flag) pose = { ...pose, ra: [1.55, 0] };
      items.push(<Avatar key={`${row}-${c}`} o={o} pose={pose} expr={mode === "cheer" ? "grin" : expr} pos={[x, origin[1], z]} yaw={yaw + (r() - 0.5) * 0.15} holding={flag ? "flag" : "none"} flagT={t + ph} />);
    }
  return <group>{items}</group>;
};
