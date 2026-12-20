// Constantinople land walls (moat, parapet, outer wall, inner wall), the city behind them and the
// Ottoman camp in front. Coordinates: walls run along X; the camp is at +Z, the city at −Z.
import React from "react";
import { box, cyl } from "../../../engine/geo.ts";
import { plastic, textured } from "../../../engine/mats.ts";
import { FlagCloth } from "../../../engine/Avatar.tsx";
import { District, Dome, Ground, S, Tent, Tower, Tree, Wall, Water } from "../../../engine/parts.tsx";
import { mulberry32 } from "../../../engine/util.ts";

export const WALL = {
  moatZ: -11,
  parapetZ: -16,
  outerZ: -24,
  outerH: 10,
  innerZ: -38,
  innerH: 17,
  half: 130,
};

/** Rubble blocks of the breach (precomputed), revealed when `breach` > 0. */
const RUBBLE = (() => {
  const r = mulberry32(99);
  return Array.from({ length: 34 }, () => ({ x: (r() - 0.5) * 12, z: WALL.outerZ + (r() - 0.5) * 6, s: 0.8 + r() * 1.6, ry: r() * 3, y: r() * 1.2 }));
})();

export const WallsSet: React.FC<{ t: number; breach?: number; camp?: boolean; flagOnTower?: number }> = ({ t, breach = 0, camp = true, flagOnTower = 0 }) => {
  const W = WALL;
  const gap: [number, number] | undefined = breach > 0 ? [-6, 6] : undefined;
  const towersOuter = [];
  for (let x = -W.half + 9; x < W.half; x += 18) towersOuter.push(x);
  const towersInner = [];
  for (let x = -W.half; x <= W.half; x += 18) towersInner.push(x);
  return (
    <group>
      <Ground tex="grass" />
      {/* field in front of the walls is dusty */}
      <mesh geometry={box(2 * W.half + 40, 0.04, 30, 0.01)} material={textured("sand", [30, 4])} position={[0, 0.02, -2]} receiveShadow />
      {/* moat */}
      <mesh geometry={box(2 * W.half + 40, 0.5, 7, 0.02)} material={plastic("#5d5246", 0.9)} position={[0, 0.0, W.moatZ]} receiveShadow />
      <Water w={2 * W.half + 40} d={6} pos={[0, 0.28, W.moatZ]} color="#2f7fb0" rep={20} />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={box(2 * W.half + 40, 1.0, 0.8, 0.05)} material={textured("stone", [30, 0.3])} position={[0, 0.5, W.moatZ + s * 3.4]} {...S} />
      ))}
      {/* parapet */}
      <Wall from={-W.half - 10} to={W.half + 10} z={W.parapetZ} h={3.2} t={1.4} skip={gap} />
      {/* outer wall + towers */}
      <mesh geometry={box(2 * W.half + 20, 0.1, 7, 0.01)} material={textured("cobble", [40, 2])} position={[0, 0.06, (W.parapetZ + W.outerZ) / 2]} receiveShadow />
      <Wall from={-W.half - 10} to={W.half + 10} z={W.outerZ} h={W.outerH} t={3} skip={gap} />
      {towersOuter.map((x) => (breach > 0 && Math.abs(x) < 8 ? null : <Tower key={x} x={x} z={W.outerZ} w={6} h={14} />))}
      {/* inner wall + taller towers */}
      <Wall from={-W.half - 10} to={W.half + 10} z={W.innerZ} h={W.innerH} t={4.5} skip={breach > 0.5 ? [-5, 5] : undefined} />
      {towersInner.map((x) => (
        <Tower key={x} x={x} z={W.innerZ + 1} w={8.5} h={24} />
      ))}
      {/* walkway on the inner wall (for the guard) */}
      <mesh geometry={box(2 * W.half, 0.3, 2.6, 0.05)} material={textured("cobble", [40, 1])} position={[0, W.innerH + 0.15, W.innerZ]} receiveShadow />
      {/* breach rubble */}
      {breach > 0
        ? RUBBLE.map((b, i) => (
            <mesh key={i} geometry={box(b.s, b.s * 0.8, b.s, 0.1)} material={textured("stone", [0.3, 0.3])} position={[b.x, b.s * 0.4 + b.y * 0.3, b.z]} rotation={[b.ry, b.ry * 0.7, 0]} {...S} />
          ))
        : null}
      {/* flag raised on the central inner tower */}
      {flagOnTower > 0 ? (
        <group position={[-4, 25, W.innerZ + 1]}>
          <mesh geometry={cyl(0.18, 0.18, 9, 10)} material={plastic("#6b4a2b")} position={[0, 4.5, 0]} {...S} />
          <FlagCloth t={t} pos={[0.2, 4.5 + flagOnTower * 3.4, 0]} w={5.5} h={3.4} />
        </group>
      ) : null}
      {/* city behind the walls */}
      <District x0={-140} x1={140} z0={-130} z1={-46} seed={5} hole={[20, -95, 26]} />
      <group position={[20, 0, -95]}>
        <mesh geometry={box(34, 14, 34, 0.1)} material={textured("plaster", [5, 2], "#e8d2b0")} position={[0, 7, 0]} {...S} />
        <Dome r={14} pos={[0, 14, 0]} color="#8d9ea6" drum={3} finial={false} />
        <mesh geometry={box(8, 4, 8, 0.1)} material={plastic("#cdb68c")} position={[0, 34, 0]} />
      </group>
      {Array.from({ length: 10 }, (_, i) => (
        <Tree key={i} pos={[-120 + i * 26 + (i % 3) * 4, 0, -52 - (i % 2) * 30]} kind="cypress" s={1.4} />
      ))}
      {camp ? <Camp t={t} /> : null}
    </group>
  );
};

/** Ottoman camp in front of the walls: tents, banners, a command tent with a map table. */
export const CAMP = { mapTable: [-24, 0, 44] as [number, number, number] };

const Camp: React.FC<{ t: number }> = ({ t }) => {
  const tents: [number, number, string][] = [];
  for (let row = 0; row < 3; row++)
    for (let i = -6; i <= 6; i++) {
      if (row === 0 && Math.abs(i) < 2) continue;
      tents.push([i * 11 + (row % 2) * 5, 70 + row * 12, row % 2 ? "#1f7a4d" : "#c8102e"]);
    }
  return (
    <group>
      {tents.map(([x, z, c], i) => (
        <Tent key={i} pos={[x, 0, z]} r={3.4} stripe={c} />
      ))}
      {/* command tent (big, red) with awning and map table */}
      <group position={[CAMP.mapTable[0], 0, CAMP.mapTable[2] - 6]}>
        <Tent pos={[0, 0, 0]} r={6} color="#b3141f" stripe="#e2b84d" />
      </group>
      <mesh geometry={box(16, 0.3, 10, 0.05)} material={plastic("#b3141f", 0.8)} position={[CAMP.mapTable[0], 6.2, CAMP.mapTable[2]]} castShadow />
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} geometry={cyl(0.18, 0.18, 6.2, 8)} material={plastic("#6b4a2b")} position={[CAMP.mapTable[0] + sx * 7.6, 3.1, CAMP.mapTable[2] + sz * 4.6]} castShadow />
        )),
      )}
      <MapTable pos={CAMP.mapTable} />
      {/* banners along the camp front */}
      {[-40, -20, 20, 40].map((x) => (
        <group key={x} position={[x, 0, 22]}>
          <mesh geometry={cyl(0.16, 0.16, 11, 8)} material={plastic("#6b4a2b")} position={[0, 5.5, 0]} castShadow />
          <FlagCloth t={t + x * 0.1} pos={[0.15, 9.4, 0]} w={4.4} h={2.8} />
        </group>
      ))}
    </group>
  );
};

/** Low table with a map of the walls and a few blocky pieces. */
export const MapTable: React.FC<{ pos: [number, number, number]; scale?: number }> = ({ pos, scale = 1 }) => (
  <group position={pos} scale={scale}>
    <mesh geometry={box(6, 0.4, 4, 0.08)} material={textured("planks", [1, 1])} position={[0, 2.6, 0]} {...S} />
    {[-1, 1].map((sx) =>
      [-1, 1].map((sz) => <mesh key={`${sx}${sz}`} geometry={box(0.4, 2.4, 0.4, 0.05)} material={plastic("#5a3a1e")} position={[sx * 2.6, 1.2, sz * 1.6]} castShadow />),
    )}
    <mesh geometry={box(5.4, 0.06, 3.4, 0.02)} material={plastic("#e8d9b0", 0.9)} position={[0, 2.83, 0]} />
    {/* walls on the map */}
    {[0, 1, 2].map((k) => (
      <mesh key={k} geometry={box(4.6, 0.18 + k * 0.08, 0.14, 0.02)} material={plastic("#8e8576")} position={[0, 2.92 + k * 0.04, -0.9 - k * 0.35]} />
    ))}
    <mesh geometry={box(5.4, 0.04, 0.5, 0.01)} material={plastic("#3f8fc6", 0.3)} position={[0, 2.88, -0.35]} />
    {/* pieces */}
    {[
      [-1.6, 0.6, "#c8102e"],
      [-0.6, 0.9, "#c8102e"],
      [0.6, 0.5, "#c8102e"],
      [1.7, 0.8, "#c8102e"],
      [-1.2, -1.45, "#7d1e6e"],
      [1.0, -1.5, "#7d1e6e"],
    ].map(([x, z, c], i) => (
      <mesh key={i} geometry={box(0.32, 0.4, 0.32, 0.05)} material={plastic(c as string)} position={[x as number, 3.06, z as number]} castShadow />
    ))}
  </group>
);
