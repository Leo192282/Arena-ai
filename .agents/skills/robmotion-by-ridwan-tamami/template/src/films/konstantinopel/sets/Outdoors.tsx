// Outdoor sets: Edirne palace, harbour with the chain, the hill road for the ships, Istanbul.
import React, { useMemo } from "react";
import { PlaneGeometry } from "three";
import { box, cached, cyl, sphere } from "../../../engine/geo.ts";
import { metal, plastic, textured, type TEX } from "../../../engine/mats.ts";
import { FlagCloth } from "../../../engine/Avatar.tsx";
import { Chain, District, Dome, Ground, House, Minaret, S, Ship, Tower, Tree, Wall, Water } from "../../../engine/parts.tsx";
import { clamp } from "../../../engine/util.ts";

/** Displaced ground grid from an analytic height function. */
export const HeightGround: React.FC<{ id: string; w: number; d: number; seg: [number, number]; h: (x: number, z: number) => number; tex?: keyof typeof TEX; rep?: number; pos?: [number, number] }> = ({
  id,
  w,
  d,
  seg,
  h,
  tex = "grass",
  rep = 40,
  pos = [0, 0],
}) => {
  const geo = useMemo(
    () =>
      cached(`hg${id}`, () => {
        const g = new PlaneGeometry(w, d, seg[0], seg[1]);
        g.rotateX(-Math.PI / 2);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, h(p.getX(i) + pos[0], p.getZ(i) + pos[1]));
        g.computeVertexNormals();
        return g;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id],
  );
  return <mesh geometry={geo} material={textured(tex, [rep, rep], "#ffffff", 0.95)} position={[pos[0], 0, pos[1]]} receiveShadow />;
};

// ── Edirne palace ───────────────────────────────────────────────────────────
export const PalaceSet: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Ground tex="grass" />
    <mesh geometry={box(70, 0.2, 60, 0.02)} material={textured("tiles", [17, 15])} position={[0, 0.1, -6]} receiveShadow />
    {/* main pavilion with arcade */}
    <group position={[0, 0, -26]}>
      <mesh geometry={box(46, 12, 14, 0.1)} material={textured("plaster", [6, 2])} position={[0, 6, 0]} {...S} />
      <mesh geometry={box(48, 1.2, 16, 0.1)} material={plastic("#b3141f", 0.7)} position={[0, 12.4, 0]} {...S} />
      {Array.from({ length: 9 }, (_, i) => {
        const x = -20 + i * 5;
        return (
          <group key={i} position={[x, 0, 8.6]}>
            <mesh geometry={box(1.2, 8, 1.2, 0.1)} material={textured("plaster", [0.3, 1.5], "#f6efe0")} position={[0, 4, 0]} {...S} />
            {i < 8 ? <mesh geometry={cyl(2.5, 2.5, 1, 24, false, -Math.PI / 2, Math.PI)} material={textured("stone", [1, 0.3])} position={[2.5, 8, 0]} rotation={[Math.PI / 2, 0, 0]} {...S} /> : null}
          </group>
        );
      })}
      <mesh geometry={box(44, 1.4, 3, 0.1)} material={textured("stone", [8, 0.3])} position={[0, 9.4, 8.6]} {...S} />
      <mesh geometry={box(44, 0.4, 9, 0.05)} material={textured("tiles", [11, 2])} position={[0, 0.2, 4.5]} receiveShadow />
      <Dome r={6} pos={[0, 13, 0]} color="#7f949e" drum={2} />
      <Dome r={4} pos={[-13, 13, 0]} color="#7f949e" drum={1.5} />
      <Dome r={4} pos={[13, 13, 0]} color="#7f949e" drum={1.5} />
      {/* viewing tower */}
      <group position={[24, 0, -3]}>
        <mesh geometry={box(8, 26, 8, 0.1)} material={textured("plaster", [1.5, 4])} position={[0, 13, 0]} {...S} />
        <mesh geometry={box(9, 4, 9, 0.1)} material={plastic("#b3141f", 0.7)} position={[0, 27, 0]} {...S} />
        <mesh geometry={cyl(0.01, 7, 6, 4)} material={plastic("#6f8793", 0.5)} position={[0, 32, 0]} rotation={[0, Math.PI / 4, 0]} {...S} />
        <mesh geometry={cyl(0.15, 0.15, 8, 8)} material={plastic("#6b4a2b")} position={[0, 39, 0]} />
        <FlagCloth t={t} pos={[0.15, 41.5, 0]} w={5} h={3} />
      </group>
    </group>
    {/* fountain */}
    <group position={[0, 0, 4]}>
      <mesh geometry={cyl(5, 5.4, 1.2, 8)} material={textured("stone", [3, 0.3], "#f2ead8")} position={[0, 0.6, 0]} {...S} />
      <Water w={8.6} d={8.6} pos={[0, 1.1, 0]} color="#3aa0d8" rep={3} />
      <mesh geometry={cyl(0.8, 1.0, 3, 8)} material={textured("stone", [1, 0.5], "#f2ead8")} position={[0, 1.5, 0]} {...S} />
      <mesh geometry={sphere(0.7, 16, 8)} material={metal("#e2b84d")} position={[0, 3.3, 0]} />
    </group>
    {[-30, -22, 22, 30].map((x) => (
      <Tree key={x} pos={[x, 0, 6]} kind="cypress" s={1.5} />
    ))}
    {[-30, 30].map((x) => (
      <group key={x} position={[x, 0, -6]}>
        <mesh geometry={cyl(0.2, 0.2, 14, 8)} material={plastic("#6b4a2b")} position={[0, 7, 0]} castShadow />
        <FlagCloth t={t + x} pos={[0.2, 12.4, 0]} w={5} h={3} />
      </group>
    ))}
  </group>
);

// ── Harbour (Golden Horn) with the chain ────────────────────────────────────
export const HARBOR = { towerR: [46, 0, 0] as [number, number, number], towerL: [-46, 0, 0] as [number, number, number] };
export const HarborSet: React.FC<{ t: number; fleetInside?: boolean; fleetSail?: number }> = ({ t, fleetInside = false, fleetSail = 0 }) => {
  const bob = (k: number) => Math.sin(t * 1.4 + k) * 0.18;
  return (
    <group>
      <Water w={1600} d={1600} pos={[0, 0, 0]} color="#2a7fc0" rep={120} />
      <mesh geometry={box(1600, 1, 1600, 0.01)} material={plastic("#1d4a6a")} position={[0, -3, 0]} />
      {/* islets with towers at both chain ends */}
      {[HARBOR.towerL, HARBOR.towerR].map((p, i) => (
        <group key={i} position={p}>
          <mesh geometry={box(14, 2, 14, 0.5)} material={textured("stone", [2, 0.3], "#d8ccb0")} position={[0, 0.5, 0]} {...S} />
          <Tower x={0} z={0} w={8} h={16} y={1.5} round />
        </group>
      ))}
      <Chain x0={HARBOR.towerL[0] + 4} x1={HARBOR.towerR[0] - 4} z={0} />
      {/* city shore with sea walls */}
      <mesh geometry={box(400, 3, 120, 0.1)} material={textured("sand", [40, 12])} position={[60, 0.5, -150]} receiveShadow />
      <Wall from={-120} to={240} z={-92} h={9} t={3} y={1} />
      {[-110, -80, -50, -20, 10, 40, 70, 100, 130, 160].map((x) => (
        <Tower key={x} x={x} z={-92} w={6} h={13} y={1} />
      ))}
      <District x0={-120} x1={240} z0={-200} z1={-100} seed={8} y={() => 2} />
      <group position={[60, 2, -150]}>
        <mesh geometry={box(30, 12, 30, 0.1)} material={textured("plaster", [5, 2], "#e8d2b0")} position={[0, 6, 0]} {...S} />
        <Dome r={12} pos={[0, 12, 0]} color="#8d9ea6" drum={3} finial={false} />
      </group>
      {/* Byzantine galleys inside the chain */}
      {[
        [-20, -22, 0.3],
        [8, -30, -0.2],
        [28, -20, 0.1],
      ].map(([x, z, yaw], i) => (
        <group key={i} position={[x, bob(i), z]} rotation={[0, yaw, 0]}>
          <Ship L={16} sail="#7d1e6e" flag="#e2b84d" t={t + i} />
        </group>
      ))}
      {/* Ottoman fleet: outside the chain, or (after the hill) already inside */}
      {[
        [-30, 40, 0],
        [-6, 52, 1],
        [18, 44, 2],
        [40, 60, 3],
        [-50, 66, 4],
      ].map(([x, z, k]) => {
        const zz = fleetInside ? -46 - k * 6 : z - fleetSail * 10;
        const xx = fleetInside ? x - 60 : x;
        return (
          <group key={k} position={[xx, bob(k + 3), zz]} rotation={[0, Math.PI / 2 + 0.15 * (k % 2 ? 1 : -1), 0]}>
            <Ship L={18} t={t + k} />
          </group>
        );
      })}
      <District x0={-260} x1={-120} z0={30} z1={120} seed={12} y={() => 2} />
      <mesh geometry={box(140, 3, 100, 0.1)} material={textured("grass", [14, 10])} position={[-190, 0.5, 75]} receiveShadow />
    </group>
  );
};

// ── Hill road: ships hauled over land ───────────────────────────────────────
export const hillH = (x: number, z: number) => {
  const ridge = 20 * Math.exp(-(x * x) / (2 * 32 * 32)) * Math.exp(-(z * z) / (2 * 70 * 70));
  const shore = 4.5 * clamp((x - 62) / 16);
  const back = 3 * clamp((-x - 70) / 20);
  return ridge - shore - back + Math.sin(z * 0.05) * 0.6;
};
export const hillSlope = (x: number) => (hillH(x + 0.5, 0) - hillH(x - 0.5, 0));
export const HillSet: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <HeightGround id="hill" w={500} d={400} seg={[200, 120]} h={hillH} rep={60} />
    <Water w={600} d={600} pos={[330, 0.4, 0]} color="#2a7fc0" rep={50} />
    <Water w={600} d={600} pos={[-380, 0.4, 0]} color="#2a7fc0" rep={50} />
    {/* log road */}
    {Array.from({ length: 64 }, (_, i) => {
      const x = -78 + i * 2.5;
      const y = hillH(x, 0);
      return <mesh key={i} geometry={cyl(0.35, 0.35, 8, 10)} material={plastic("#8a5a33", 0.8)} position={[x, y + 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} {...S} />;
    })}
    {/* greased-plank rails */}
    {Array.from({ length: 32 }, (_, i) => {
      const x = -78 + i * 5 + 2.5;
      const y = hillH(x, 0);
      return [-1, 1].map((s) => (
        <mesh key={`${i}${s}`} geometry={box(5.2, 0.25, 0.6, 0.05)} material={plastic("#6b4423")} position={[x, y + 0.66, s * 2.4]} rotation={[0, 0, Math.atan(hillSlope(x))]} />
      ));
    })}
    {/* trees and a few tents along the road */}
    {Array.from({ length: 26 }, (_, i) => {
      const x = -90 + (i % 13) * 14 + (i % 3) * 3;
      const z = i < 13 ? -(16 + (i % 4) * 7) : -(40 + (i % 4) * 9);
      return <Tree key={i} pos={[x, hillH(x, z), z]} kind={i % 3 ? "round" : "cypress"} s={1.2} />;
    })}
    {/* far shore across the Horn: walls + city */}
    <group position={[210, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
      <Wall from={-150} to={150} z={0} h={9} t={3} y={0.4} />
      <District x0={-150} x1={150} z0={-80} z1={-10} seed={15} y={() => 0.4} />
      <mesh geometry={box(320, 1, 90, 0.1)} material={textured("sand", [30, 9])} position={[0, 0, -45]} receiveShadow />
    </group>
    <FlagCloth t={t} pos={[0, hillH(0, -12) + 9, -12]} w={4} h={2.5} />
    <mesh geometry={cyl(0.15, 0.15, 10, 8)} material={plastic("#6b4a2b")} position={[0, hillH(0, -12) + 5, -12]} castShadow />
  </group>
);

// ── Istanbul (golden hour / dusk) ───────────────────────────────────────────
export const cityH = (x: number, z: number) => clamp((-z - 6) * 0.14, -1.5, 16) + Math.sin(x * 0.03) * 0.8 * clamp(-z / 40);
export const CITY = { pier: [0, 1.0, 22] as [number, number, number] };
export const CitySet: React.FC<{ t: number; lamps?: boolean }> = ({ t, lamps = false }) => (
  <group>
    <Water w={1400} d={700} pos={[0, 0.3, 340]} color="#2a7fc0" rep={90} />
    <HeightGround id="city" w={700} d={360} seg={[140, 90]} h={cityH} tex="sand" rep={60} pos={[0, -170]} />
    <Water w={1400} d={40} pos={[0, 0.3, 8]} color="#2a7fc0" rep={60} />
    {/* pier */}
    <mesh geometry={box(16, 1.6, 18, 0.1)} material={textured("stone", [2, 0.3], "#e8dcc0")} position={[CITY.pier[0], 0.2, CITY.pier[2]]} {...S} />
    <mesh geometry={box(16, 0.1, 18, 0.01)} material={textured("cobble", [3, 3])} position={[CITY.pier[0], 1.02, CITY.pier[2]]} receiveShadow />
    {/* grand mosque */}
    <group position={[0, cityH(0, -70), -70]}>
      <mesh geometry={box(36, 16, 36, 0.1)} material={textured("plaster", [6, 3], "#ead8b8")} position={[0, 8, 0]} {...S} />
      <Dome r={15} pos={[0, 16, 0]} color="#7f949e" drum={4} />
      {[-1, 1].map((s) => (
        <Dome key={s} r={8} pos={[s * 15, 16, 0]} color="#7f949e" drum={0} finial={false} />
      ))}
      {[-1, 1].map((sx) => [-1, 1].map((sz) => <Minaret key={`${sx}${sz}`} pos={[sx * 22, 0, sz * 22]} h={48} />))}
      {[-1, 1].map((sx) => [-1, 1].map((sz) => <Dome key={`d${sx}${sz}`} r={3.5} pos={[sx * 12, 16, sz * 12]} color="#7f949e" drum={1.5} />))}
    </group>
    <group position={[-85, cityH(-85, -110), -110]}>
      <mesh geometry={box(24, 10, 24, 0.1)} material={textured("plaster", [4, 2], "#ead8b8")} position={[0, 5, 0]} {...S} />
      <Dome r={10} pos={[0, 10, 0]} color="#7f949e" drum={2} />
      <Minaret pos={[14, 0, 12]} h={34} />
      <Minaret pos={[-14, 0, 12]} h={34} />
    </group>
    <District x0={-200} x1={200} z0={-170} z1={-14} seed={21} y={cityH} hole={[0, -70, 34]} />
    {/* sea walls along the shore */}
    <Wall from={-220} to={220} z={-10} h={5} t={2} y={cityH(0, -10)} />
    {[-160, -100, -40, 40, 100, 160].map((x) => (
      <Tower key={x} x={x} z={-10} w={5} h={8} y={cityH(0, -10)} />
    ))}
    {Array.from({ length: 16 }, (_, i) => {
      const x = -180 + i * 24 + (i % 3) * 5;
      const z = -20 - (i % 4) * 30;
      return <Tree key={i} pos={[x, cityH(x, z), z]} kind="cypress" s={1.3} />;
    })}
    {/* ships on the water */}
    {[
      [-50, 60, 0.3],
      [40, 90, -0.4],
      [90, 50, 0.1],
    ].map(([x, z, yaw], i) => (
      <group key={i} position={[x, 0.3 + Math.sin(t * 1.3 + i) * 0.15, z]} rotation={[0, yaw, 0]}>
        <Ship L={18} t={t + i} />
      </group>
    ))}
    <group position={[-6.5, 1.0, 14.5]}>
      <mesh geometry={cyl(0.15, 0.15, 10, 8)} material={plastic("#6b4a2b")} position={[0, 5, 0]} castShadow />
      <FlagCloth t={t} pos={[0.15, 8.6, 0]} w={4} h={2.5} />
    </group>
    {lamps
      ? [-6, 6].map((x) => (
          <group key={x} position={[x, 1.0, 16]}>
            <mesh geometry={cyl(0.12, 0.12, 4, 8)} material={plastic("#3a2616")} position={[0, 2, 0]} />
            <mesh geometry={box(0.8, 0.9, 0.8, 0.1)} material={plastic("#ffcf7a")} position={[0, 4.2, 0]} />
            <pointLight position={[0, 4.2, 0]} intensity={14} distance={16} decay={1.5} color="#ffb060" />
          </group>
        ))
      : null}
    {void House}
  </group>
);
