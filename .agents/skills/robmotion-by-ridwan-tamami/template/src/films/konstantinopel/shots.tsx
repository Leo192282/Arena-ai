// Shot list in VO seconds. Every shot: set, look, camera move, punch-ins, actors.
import React from "react";
import { Avatar, CAST } from "../../engine/Avatar.tsx";
import type { Expr } from "../../engine/face.ts";
import { Army, type Mode } from "../../engine/crowd.tsx";
import { CAMP, WallsSet } from "./sets/WallsSet.tsx";
import { NurserySet, StudySet, THRONE, ThroneSet } from "./sets/Interiors.tsx";
import { CITY, CitySet, HarborSet, hillH, hillSlope, HillSet, PalaceSet } from "./sets/Outdoors.tsx";
import { Cannon, Ship } from "../../engine/parts.tsx";
import { Ball, Blast, Impact, Sparkles, Splash } from "../../engine/fx.tsx";
import * as P from "../../engine/poses.ts";
import { clamp, easeOut, ramp, type V3 } from "../../engine/util.ts";
import type { ShotDef } from "../../engine/Film.tsx";

/** Expression switching on VO times: [[time, expr], ...]. */
const exprAt = (T: number, seq: [number, Expr][]): Expr => {
  let e = seq[0][1];
  for (const [t, x] of seq) if (T >= t) e = x;
  return e;
};

const FATIH_POS: V3 = [-4, 0, 8];
const ArmyBehind: React.FC<{ t: number; mode?: Mode }> = ({ t, mode = "idle" }) => (
  <Army t={t} rows={3} cols={12} origin={[-4, 0, -5.5]} dz={3.6} yaw={Math.PI} mode={mode} seed={3} />
);
const CANNON_POS: V3 = [26, 0, 6];
const MUZZLE: V3 = [26, 4.6, -2.2];
const CannonHere: React.FC<{ recoil?: number }> = ({ recoil = 0 }) => (
  <group position={CANNON_POS} rotation={[0, Math.PI, 0]}>
    <Cannon recoil={recoil} />
  </group>
);
const CannonCrew: React.FC<{ t: number; mode?: "idle" | "cheer" }> = ({ t, mode = "idle" }) => (
  <>
    <Avatar o={CAST.janissary} pos={[20.5, 0, 9]} yaw={-0.5} pose={mode === "cheer" ? P.cheer(t) : P.point(t)} expr={mode === "cheer" ? "grin" : "determined"} />
    <Avatar o={{ ...CAST.janissary2, skin: "#8d5a36" }} pos={[31.5, 0, 10]} yaw={0.6} pose={mode === "cheer" ? P.cheer(t, 1) : P.handsHips()} expr={mode === "cheer" ? "grin" : "smile"} />
  </>
);
const GUARD_POS: V3 = [4, 17.3, -37];
const Guard: React.FC<{ t: number; expr: Expr; pose: ReturnType<typeof P.idle> }> = ({ expr, pose }) => (
  <Avatar o={CAST.guard} pos={GUARD_POS} pose={pose} expr={expr} />
);
const MAP_FATIH: V3 = [CAMP.mapTable[0], 0, CAMP.mapTable[2] + 3.6];

/** Fixed facing for the study: ulama left facing +X, child right facing −X. */
const ULAMA_SEAT: V3 = [-1.9, -0.1, -1.2];
const KID_SEAT: V3 = [1.9, 0.15, -0.6];

/** Ship on the hill road at x (bow +X), with haulers ahead. */
const HauledShip: React.FC<{ x: number; t: number; haulers?: boolean }> = ({ x, t, haulers = true }) => {
  const y = Math.max(hillH(x, 0), 0.4);
  const slope = x < 74 ? Math.atan(hillSlope(x)) : 0;
  const men = [];
  if (haulers)
    for (let k = 0; k < 5; k++)
      for (const s of [-1, 1]) {
        const hx = x + 13 + k * 3.2;
        men.push(
          <Avatar key={`${k}${s}`} o={k % 2 ? CAST.janissary : { ...CAST.sailor, skin: k % 3 ? "#c9925f" : "#8d5a36" }} pos={[hx, hillH(hx, s * 3.4), s * 3.4]} yaw={-Math.PI / 2} pose={P.pull(t, k + s)} expr={k === 0 ? "determined" : "grin"} />,
        );
      }
  const ropeLen = 13 + 4 * 3.2;
  return (
    <group>
      <group position={[x, y + 1.6, 0]} rotation={[0, 0, slope]}>
        <Ship L={18} t={t} furled />
      </group>
      {haulers
        ? [-1, 1].map((s) => {
            const x0 = x + 9, x1 = x + ropeLen;
            const y0 = y + 3, y1 = hillH(x1, s * 3.4) + 3.6;
            return (
              <mesh key={s} position={[(x0 + x1) / 2, (y0 + y1) / 2, s * 3.1]} rotation={[0, 0, Math.atan2(y1 - y0, x1 - x0)]} castShadow>
                <boxGeometry args={[Math.hypot(x1 - x0, y1 - y0), 0.16, 0.16]} />
                <meshStandardMaterial color="#c9a46a" roughness={0.9} />
              </mesh>
            );
          })
        : null}
      {men}
    </group>
  );
};

const Courtiers: React.FC<{ t: number; mode: "idle" | "cheer" }> = ({ t, mode }) => {
  const out = [];
  const looks = [CAST.vizier, CAST.janissary, CAST.janissary2, CAST.vizier];
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1]) {
      const z = -7 + i * 5;
      const o = looks[(i + (s > 0 ? 1 : 0)) % 4];
      out.push(<Avatar key={`${i}${s}`} o={o} pos={[s * 5, 0, z]} yaw={(s > 0 ? -1 : 1) * Math.PI / 2 + 0.5 * (s > 0 ? -1 : 1) * 0.6} pose={mode === "cheer" ? P.cheer(t, i * 1.3 + s) : P.idle(t, i + s)} expr={mode === "cheer" ? "grin" : "smile"} />);
    }
  return <>{out}</>;
};

const studyInterior = { min: [-20, -2, -20] as V3, max: [20, 14, 20] as V3 };

export const SHOTS: ShotDef[] = [
  // ── HOOK ─────────────────────────────────────────────────────────────────
  // "Usianya baru 21 tahun"
  {
    at: 0,
    set: "walls",
    cam: { p: [[-3.4, 4.0, 16.5], [-3.7, 4.1, 15.2]], t: [[-4, 4.6, 8], [-4, 4.7, 8]], fov: [36, 33] },
    punch: [{ at: 1.1, amt: 0.14 }],
    render: ({ tl, T }) => (
      <>
        <WallsSet t={T} />
        <ArmyBehind t={T} />
        <Avatar o={CAST.fatih} pos={FATIH_POS} pose={P.idle(tl)} expr={exprAt(T, [[0, "determined"], [1.1, "smile"]])} />
      </>
    ),
  },
  // "namun ia berhasil menaklukkan kota"
  {
    at: 2.6,
    set: "walls",
    cam: { p: [[12, 1.4, -5.5], [9, 1.6, -6.5]], t: [[0, 15, -38], [0, 16, -38]], fov: [52, 46] },
    shadow: { min: [-70, -2, -60], max: [70, 30, 20] },
    render: ({ T }) => <WallsSet t={T} />,
  },
  // "yang bertahan lebih dari 1000 tahun"
  {
    at: 4.48,
    set: "walls",
    cam: { p: [[-78, 46, 34], [-52, 40, 22]], t: [[-10, 8, -32], [0, 8, -32]], fov: [42, 40], ease: "lin" },
    shadow: { min: [-110, -2, -110], max: [110, 30, 60] },
    punch: [{ at: 5.66, amt: 0.1 }],
    render: ({ T }) => <WallsSet t={T} />,
  },
  // "Inilah kisah Muhammad Al-Fatih"
  {
    at: 7.18,
    set: "walls",
    cam: { p: [[-0.5, 3.8, 20], [-1.6, 4.0, 17.5]], t: [[-4, 4.2, 8], [-4, 4.4, 8]], fov: [40, 38] },
    punch: [{ at: 8.08, amt: 0.1 }],
    render: ({ tl, T }) => (
      <>
        <WallsSet t={T} />
        <ArmyBehind t={T} />
        <Avatar o={CAST.fatih} pos={FATIH_POS} pose={P.after(tl, P.idle(tl), P.pointUp(tl), 0.5)} holding="sword" expr={exprAt(T, [[0, "smile"], [7.7, "grin"]])} />
      </>
    ),
  },
  // "sang penakluk Konstantinopel"
  {
    at: 9.2,
    set: "walls",
    cam: { p: [[-1.2, 6.2, 15], [-1.9, 5.6, 12.6]], t: [[0, 13, -38], [-1, 12.5, -38]], fov: [44, 40] },
    punch: [{ at: 9.8, amt: 0.14 }],
    shadow: { min: [-70, -2, -60], max: [70, 30, 30] },
    render: ({ tl, T }) => (
      <>
        <WallsSet t={T} />
        <ArmyBehind t={T} mode={T > 9.8 ? "cheer" : "idle"} />
        <Avatar o={CAST.fatih} pos={FATIH_POS} yaw={Math.PI} pose={P.holdFlag(tl)} holding="flag" flagT={T} expr="determined" />
      </>
    ),
  },
  // ── BIRTH ────────────────────────────────────────────────────────────────
  // "Muhammad lahir tahun 1432"
  {
    at: 11.84,
    set: "palace",
    cam: { p: [[4, 5, 44], [2, 8, 33]], t: [[0, 12, -26], [0, 13, -26]], fov: [46, 44] },
    punch: [{ at: 12.86, amt: 0.1 }],
    render: ({ tl, T }) => (
      <>
        <PalaceSet t={T} />
        <Avatar o={CAST.vizier} pos={[-8 + tl * 2.2, 0.2, 10]} yaw={Math.PI / 2} pose={P.walk(tl)} expr="smile" />
        <Avatar o={CAST.janissary} pos={[-14, 0.2, -12]} pose={P.holdFlag(tl)} holding="flag" flagT={T} expr="neutral" />
        <Avatar o={CAST.janissary2} pos={[14, 0.2, -12]} pose={P.holdFlag(tl)} holding="flag" flagT={T + 1} expr="neutral" />
      </>
    ),
  },
  // "di Edirne"
  {
    at: 14.1,
    set: "nursery",
    look: "interior",
    shadow: studyInterior,
    cam: { p: [[0.4, 2.7, 3.4], [0.2, 2.6, 2.6]], t: [[0, 2.1, -2], [0, 2.15, -2]], fov: [40, 38] },
    render: ({ tl }) => (
      <>
        <NurserySet />
        <Avatar o={CAST.baby} scale={0.42} pos={[0, 0.73, -2]} pose={{ ...P.baby(tl), sit: 1 }} expr={tl > 0.5 ? "grin" : "calm"} />
      </>
    ),
  },
  // "wilayah Kesultanan Utsmaniyah"
  {
    at: 15.38,
    set: "nursery",
    look: "interior",
    shadow: studyInterior,
    cam: { p: [[1.5, 4.2, 10.5], [1.2, 4.0, 9]], t: [[1.4, 3.3, -2], [1.4, 3.4, -2]], fov: [42, 40] },
    punch: [{ at: 16.26, amt: 0.08 }],
    render: ({ tl }) => (
      <>
        <NurserySet />
        <Avatar o={CAST.baby} scale={0.42} pos={[0, 0.73, -2]} pose={{ ...P.baby(tl), sit: 1 }} expr="grin" />
        <Avatar o={CAST.murad} pos={[3.6, 0, -1.2]} yaw={-0.45} pose={P.after(tl, P.idle(tl), P.cheer(tl), 0.3)} expr="grin" />
      </>
    ),
  },
  // ── EDUCATION ────────────────────────────────────────────────────────────
  // "Sejak kecil, ia dididik para ulama"
  {
    at: 17.5,
    set: "study",
    look: "interior",
    shadow: studyInterior,
    cam: { p: [[0, 4.4, 12.5], [0, 4.1, 10.8]], t: [[0, 2.7, -1], [0, 2.7, -1]], fov: [44, 42] },
    punch: [{ at: 18.98, amt: 0.1 }],
    render: ({ tl }) => (
      <>
        <StudySet />
        <Avatar o={CAST.ulama} pos={ULAMA_SEAT} yaw={1.05} pose={P.sitExplain(tl)} expr="smile" />
        <Avatar o={CAST.fatihKid} scale={0.75} pos={KID_SEAT} yaw={-1.1} pose={P.sitPose(tl)} expr={tl > 1.2 ? "shock" : "smile"} />
      </>
    ),
  },
  // "dan ahli strategi"
  {
    at: 19.42,
    set: "study",
    look: "interior",
    shadow: studyInterior,
    cam: { p: [[8.6, 4.6, -2.2], [8.0, 4.3, -1.2]], t: [[5.2, 2.5, 4.6], [5.2, 2.6, 4.6]], fov: [42, 40] },
    render: ({ tl }) => (
      <>
        <StudySet />
        <Avatar o={CAST.vizier} pos={[2.4, 0, 3.6]} yaw={Math.PI / 2} pose={P.point(tl)} expr="determined" />
        <Avatar o={CAST.fatihKid} scale={0.75} pos={[5.5, 0, 6.4]} yaw={Math.PI} pose={P.after(tl, P.idle(tl), P.point(tl), 0.4)} expr={tl > 0.4 ? "determined" : "think"} />
      </>
    ),
  },
  // ── DREAM ────────────────────────────────────────────────────────────────
  // "Ia tumbuh dengan satu cita-cita besar"
  {
    at: 21.02,
    set: "walls",
    cam: { p: [[30.2, 4.6, 131], [30.1, 4.6, 129]], t: [[27, 7, -40], [27, 8, -40]], fov: [36, 33] },
    shadow: { min: [10, -2, 100], max: [50, 20, 140] },
    render: ({ tl, T }) => (
      <>
        <WallsSet t={T} camp={false} />
        <Avatar o={CAST.fatihKid} scale={0.75} pos={[30, 0, 120]} yaw={Math.PI} pose={P.idle(tl)} expr="smile" />
      </>
    ),
  },
  // "menjadi penakluk Konstantinopel"
  {
    at: 23.48,
    set: "walls",
    cam: { p: [[30.6, 3.0, 116.3], [30.4, 3.1, 117.0]], t: [[30, 3.5, 120], [30, 3.5, 120]], fov: [40, 36] },
    shadow: { min: [10, -2, 100], max: [50, 20, 140] },
    punch: [{ at: 24.26, amt: 0.16 }],
    render: ({ tl, T }) => (
      <>
        <WallsSet t={T} camp={false} />
        <Avatar o={CAST.fatihKid} scale={0.75} pos={[30, 0, 120]} yaw={Math.PI + 0.25} pose={P.after(tl, P.idle(tl), P.pointUp(tl), 0.7)} expr={exprAt(T, [[0, "think"], [24.26, "determined"]])} />
      </>
    ),
  },
  // "kota yang telah lama dikabarkan dalam hadis Nabi"
  {
    at: 25.58,
    set: "study",
    look: "interior",
    shadow: studyInterior,
    cam: { p: [[0.9, 4.3, 0.8], [0.4, 3.7, -0.6]], t: [[0, 2.0, -3.2], [0, 1.95, -3.2]], fov: [42, 38] },
    exposure: 0.95,
    render: ({ tl, T }) => (
      <>
        <StudySet bookGlow={easeOut(ramp(tl, 0.2, 1.4))} />
        <Sparkles t={T} pos={[0, 2.1, -3.2]} amt={ramp(tl, 0.3, 1.2)} />
      </>
    ),
  },
  // ── THRONE ───────────────────────────────────────────────────────────────
  // "Pada tahun 1451"
  {
    at: 28.92,
    set: "throne",
    look: "interior",
    shadow: { min: [-16, -2, -22], max: [16, 18, 22] },
    cam: { p: [[0, 5.5, 17], [0, 5.2, 11]], t: [[0, 4.5, -14], [0, 4.6, -14]], fov: [46, 44] },
    punch: [{ at: 29.54, amt: 0.08 }],
    render: ({ tl }) => (
      <>
        <ThroneSet />
        <Courtiers t={tl} mode="idle" />
        <Avatar o={CAST.fatih} pos={THRONE.seat} pose={P.sitPose(tl)} expr="smile" />
      </>
    ),
  },
  // "di usia 19 tahun"
  {
    at: 31.38,
    set: "throne",
    look: "interior",
    shadow: { min: [-16, -2, -22], max: [16, 18, 22] },
    cam: { p: [[0.8, 5.9, -7.6], [0.5, 6.0, -8.6]], t: [[0, 6.3, -14.3], [0, 6.35, -14.3]], fov: [40, 38] },
    punch: [{ at: 31.8, amt: 0.15 }],
    render: ({ tl }) => (
      <>
        <ThroneSet />
        <Avatar o={CAST.fatih} pos={THRONE.seat} pose={P.sitPose(tl)} expr={tl > 0.42 ? "grin" : "smile"} />
      </>
    ),
  },
  // "ia kembali naik tahta sebagai sultan"
  {
    at: 33.08,
    set: "throne",
    look: "interior",
    shadow: { min: [-16, -2, -22], max: [16, 18, 22] },
    cam: { p: [[4.5, 1.6, -1], [3.5, 1.8, -3]], t: [[0, 6.5, -14], [0, 6.8, -14]], fov: [50, 46] },
    punch: [{ at: 34.56, amt: 0.12 }],
    render: ({ tl, T }) => (
      <>
        <ThroneSet />
        <Courtiers t={tl} mode={T > 34.4 ? "cheer" : "idle"} />
        <Avatar o={CAST.fatih} pos={THRONE.seat} pose={{ ...P.after(tl, P.sitPose(tl), P.pointUp(tl), 1.3), sit: 1, ll: 0, rl: 0 }} holding={tl > 1.3 ? "sword" : "none"} expr="determined" />
      </>
    ),
  },
  // ── THE CITY ─────────────────────────────────────────────────────────────
  // "Konstantinopel bukan kota biasa"
  {
    at: 36.02,
    set: "walls",
    cam: { p: [[4.7, 21.3, -30.8], [4.6, 21.5, -31.8]], t: [[4, 21.8, -37], [4, 21.85, -37]], fov: [40, 38] },
    shadow: { min: [-30, 0, -60], max: [30, 30, -20] },
    punch: [{ at: 37.2, amt: 0.12 }],
    render: ({ tl, T }) => (
      <>
        <WallsSet t={T} camp={false} />
        <Guard t={tl} pose={P.after(tl, P.idle(tl), P.armsCrossed(), 0.4)} expr="smug" />
      </>
    ),
  },
  // "Tiga lapis tembok raksasa melindunginya di darat"
  {
    at: 38.28,
    set: "walls",
    cam: { p: [[38, 50, 40], [16, 40, 14]], t: [[0, 6, -28], [0, 8, -30]], fov: [44, 42], ease: "lin" },
    shadow: { min: [-110, -2, -110], max: [110, 30, 60] },
    punch: [{ at: 39.14, amt: 0.08 }],
    render: ({ T }) => <WallsSet t={T} camp={false} />,
  },
  // "dan rantai besar menutup pelabuhan Tanduk Emas"
  {
    at: 41.18,
    set: "harbor",
    cam: { p: [[-34, 2.6, 9], [-14, 2.8, 8]], t: [[20, 0.5, -2], [34, 1, -4]], fov: [44, 40], ease: "lin" },
    shadow: { min: [-70, -2, -60], max: [70, 25, 70] },
    punch: [{ at: 41.3, amt: 0.1 }],
    render: ({ T }) => <HarborSet t={T} />,
  },
  // ── PREPARATION ──────────────────────────────────────────────────────────
  // "Al-Fatih menyiapkan segalanya"
  {
    at: 44.42,
    set: "walls",
    cam: { p: [[-21, 5.6, 38.5], [-22, 5.4, 39.6]], t: [[-24, 4.0, 46], [-24, 4.0, 46]], fov: [44, 40] },
    shadow: { min: [-45, -2, 25], max: [0, 15, 65] },
    render: ({ tl, T }) => (
      <>
        <WallsSet t={T} />
        <Avatar o={CAST.fatih} pos={MAP_FATIH} yaw={Math.PI} pose={P.after(tl, P.think(tl), P.point(tl), 0.6)} expr={tl > 0.6 ? "determined" : "think"} />
        <Avatar o={CAST.vizier} pos={[MAP_FATIH[0] - 4.5, 0, MAP_FATIH[2] - 1.5]} yaw={Math.PI * 0.75} pose={P.idle(tl)} expr="smile" />
      </>
    ),
  },
  // "Pasukan puluhan ribu orang"
  {
    at: 46.3,
    set: "walls",
    cam: { p: [[44, 24, 68], [32, 17, 56]], t: [[0, 2, 30], [0, 3, 28]], fov: [44, 42] },
    shadow: { min: [-50, -2, 10], max: [50, 20, 70] },
    punch: [{ at: 46.66, amt: 0.08 }],
    render: ({ tl, T }) => (
      <>
        <WallsSet t={T} />
        <Army t={tl} rows={5} cols={16} origin={[0, 0, 24]} yaw={Math.PI} mode="march" advance={-tl * 3} seed={9} />
      </>
    ),
  },
  // "armada laut"
  {
    at: 48.0,
    set: "harbor",
    cam: { p: [[8, 5, 92], [6, 6, 84]], t: [[0, 6, 45], [0, 6, 44]], fov: [44, 42] },
    shadow: { min: [-70, -2, 20], max: [70, 25, 80] },
    render: ({ tl, T }) => <HarborSet t={T} fleetSail={tl} />,
  },
  // "dan meriam raksasa yang mampu meruntuhkan dinding"
  {
    at: 48.98,
    set: "walls",
    cam: { p: [[33, 1.2, -6], [31, 1.4, -5]], t: [[26, 5, 4], [26, 5.5, 4]], fov: [52, 48] },
    shadow: { min: [10, -2, -10], max: [40, 15, 20] },
    punch: [{ at: 49.36, amt: 0.14 }],
    render: ({ tl, T }) => (
      <>
        <WallsSet t={T} />
        <CannonHere />
        <CannonCrew t={tl} />
      </>
    ),
  },
  // ── SIEGE ────────────────────────────────────────────────────────────────
  // "Pengepungan dimulai" — FIRE
  {
    at: 52.14,
    set: "walls",
    cam: { p: [[42, 5.5, 4], [43, 5.8, 5]], t: [[24, 4, -2], [24, 4.2, -2]], fov: [46, 46] },
    shadow: { min: [5, -2, -15], max: [45, 15, 20] },
    shake: 1.4,
    punch: [{ at: 52.5, amt: 0.12 }],
    render: ({ tl, T }) => {
      const f = tl - 0.36;
      return (
        <>
          <WallsSet t={T} />
          <CannonHere recoil={f > 0 ? Math.exp(-f * 4) * Math.min(1, f * 20) : 0} />
          <CannonCrew t={tl} mode={f > 0.3 ? "cheer" : "idle"} />
          <Blast t={f} pos={MUZZLE} dir={[0, 0.12, -1]} scale={1.2} />
        </>
      );
    },
  },
  // "pada April 1453" — impact on the outer wall
  {
    at: 53.72,
    set: "walls",
    cam: { p: [[40, 9, 14], [38, 9.5, 12]], t: [[22, 6, -22], [22, 6.5, -22]], fov: [44, 42] },
    shadow: { min: [-10, -2, -40], max: [50, 25, 20] },
    shake: 1.6,
    punch: [{ at: 54.05, amt: 0.1 }],
    render: ({ tl, T }) => (
      <>
        <WallsSet t={T} />
        <CannonHere />
        <Blast t={tl + 1.3} pos={MUZZLE} dir={[0, 0.12, -1]} scale={1.2} />
        <Ball t={tl} a={[26, 5, -4]} b={[22, 6, -22.4]} dur={0.32} arc={3} />
        <Impact t={tl - 0.32} pos={[22, 5, -22.2]} />
      </>
    ),
  },
  // "Namun serangan demi serangan"
  {
    at: 56.14,
    set: "walls",
    cam: { p: [[2, 6.5, 22], [1, 6.5, 17]], t: [[0, 7, -30], [0, 7.5, -30]], fov: [48, 46] },
    shadow: { min: [-40, -2, -40], max: [40, 25, 30] },
    shake: 1.5,
    render: ({ tl, T }) => (
      <>
        <WallsSet t={T} />
        <Army t={tl} rows={3} cols={10} origin={[0, 0, 2]} yaw={Math.PI} mode="run" advance={tl * 4} seed={14} />
        <Impact t={tl - 0.4} pos={[-14, 6, -22.2]} seed={8} />
        <Impact t={tl - 1.1} pos={[12, 7, -22.2]} seed={11} />
      </>
    ),
  },
  // "belum cukup" — the guard laughs, the wall still stands
  {
    at: 57.46,
    set: "walls",
    cam: { p: [[4.8, 21.4, -31.2], [4.6, 21.5, -32]], t: [[4, 21.7, -37], [4, 21.8, -37]], fov: [40, 38] },
    shadow: { min: [-30, 0, -60], max: [30, 30, -20] },
    punch: [{ at: 57.64, amt: 0.1 }],
    render: ({ tl, T }) => (
      <>
        <WallsSet t={T} camp={false} />
        <Guard t={tl} pose={P.laugh(tl)} expr="grin" />
      </>
    ),
  },
  // ── DECISION ─────────────────────────────────────────────────────────────
  // "Lalu Al-Fatih mengambil keputusan yang dianggap mustahil"
  {
    at: 58.62,
    set: "walls",
    cam: { p: [[-22.8, 5.2, 41.6], [-23.4, 5.1, 42.4]], t: [[-24, 4.7, 47.6], [-24, 4.7, 47.6]], fov: [42, 38] },
    shadow: { min: [-45, -2, 25], max: [0, 15, 65] },
    punch: [
      { at: 59.72, amt: 0.08 },
      { at: 60.84, amt: 0.16 },
    ],
    render: ({ tl, T }) => (
      <>
        <WallsSet t={T} />
        <Avatar o={CAST.fatih} pos={MAP_FATIH} yaw={Math.PI} pose={T > 60.84 ? P.point(tl) : P.think(tl)} expr={exprAt(T, [[0, "think"], [59.72, "worried"], [60.84, "determined"]])} />
      </>
    ),
  },
  // ── SHIPS OVER THE HILL ──────────────────────────────────────────────────
  // "Puluhan kapal diseret melewati bukit"
  {
    at: 62.06,
    set: "hill",
    cam: { p: [[-30, 22, 42], [-12, 30, 42]], t: [[-24, 12, 0], [-6, 18, 0]], fov: [44, 42], ease: "lin" },
    shadow: { min: [-80, -5, -30], max: [60, 35, 30] },
    punch: [{ at: 63.82, amt: 0.08 }],
    render: ({ tl, T }) => (
      <>
        <HillSet t={T} />
        <HauledShip x={-34 + tl * 6} t={T} />
        <HauledShip x={-62 + tl * 6} t={T + 1} haulers={false} />
      </>
    ),
  },
  // "lewat daratan" — close on the haulers
  {
    at: 64.54,
    set: "hill",
    cam: { p: [[3, 25, 15], [4, 25.5, 13]], t: [[-9, 20.5, 0], [-7, 21, 0]], fov: [46, 44] },
    shadow: { min: [-40, -5, -20], max: [30, 35, 20] },
    render: ({ tl, T }) => <><HillSet t={T} /><HauledShip x={-20 + tl * 3} t={T} /></>,
  },
  // "lalu diluncurkan ke Tanduk Emas"
  {
    at: 65.72,
    set: "hill",
    cam: { p: [[90, 3.5, 34], [94, 3, 30]], t: [[58, 6, 0], [86, 3, 0]], fov: [46, 44], ease: "lin" },
    shadow: { min: [30, -5, -30], max: [120, 30, 30] },
    punch: [{ at: 66.68, amt: 0.12 }],
    render: ({ tl, T }) => {
      const x = 46 + 9 * tl + 6 * tl * tl;
      return (
        <>
          <HillSet t={T} />
          <HauledShip x={Math.min(x, 96)} t={T} haulers={false} />
          <Splash t={tl - 1.5} pos={[76, 0.4, 0]} scale={1.5} />
        </>
      );
    },
  },
  // "Pertahanan musuh" — Ottoman ships now inside the Horn
  {
    at: 68.02,
    set: "harbor",
    cam: { p: [[64, 12, -14], [60, 11, -18]], t: [[-20, 2, -55], [-24, 2, -56]], fov: [44, 42] },
    shadow: { min: [-90, -2, -80], max: [70, 25, 10] },
    render: ({ T }) => (
      <>
        <HarborSet t={T} fleetInside />
        <Avatar o={CAST.guard} pos={[46, 17.8, 1]} yaw={Math.PI + 0.6} pose={P.idle(T)} expr="worried" />
      </>
    ),
  },
  // "pun terpecah"
  {
    at: 69.1,
    set: "harbor",
    cam: { p: [[45.4, 22.4, -4.8], [45.6, 22.4, -4.2]], t: [[46, 22.5, 1], [46, 22.5, 1]], fov: [40, 38] },
    shadow: { min: [30, 0, -20], max: [60, 30, 20] },
    punch: [{ at: 69.1, amt: 0.14 }],
    render: ({ tl, T }) => (
      <>
        <HarborSet t={T} fleetInside />
        <Avatar o={CAST.guard} pos={[46, 17.8, 1]} yaw={Math.PI} pose={P.shocked(tl)} expr="shock" />
      </>
    ),
  },
  // ── THE FALL ─────────────────────────────────────────────────────────────
  // "Setelah 53 hari" — the breach
  {
    at: 70.48,
    set: "walls",
    cam: { p: [[14, 6, 16], [12, 6.5, 14]], t: [[0, 7, -24], [0, 7.5, -24]], fov: [46, 44] },
    shadow: { min: [-40, -2, -45], max: [40, 25, 20] },
    shake: 1.6,
    punch: [{ at: 70.8, amt: 0.12 }],
    render: ({ tl, T }) => (
      <>
        <WallsSet t={T} breach={tl > 0.35 ? 1 : 0} />
        <Impact t={tl - 0.3} pos={[0, 5, -22.2]} n={40} power={1.3} seed={21} />
        <Impact t={tl - 0.45} pos={[0, 9, -36]} n={30} power={1.1} seed={22} />
      </>
    ),
  },
  // "pada 29 Mei 1453" — soldiers storm the breach
  {
    at: 71.86,
    set: "walls",
    cam: { p: [[8, 9, 22], [5, 8, 15]], t: [[0, 5, -26], [0, 5.5, -28]], fov: [48, 46] },
    shadow: { min: [-40, -2, -45], max: [40, 25, 25] },
    shake: 1.4,
    punch: [{ at: 72.6, amt: 0.08 }],
    render: ({ tl, T }) => (
      <>
        <WallsSet t={T} breach={1} />
        <Army t={tl} rows={3} cols={6} origin={[0, 0, 0]} dx={2.8} yaw={Math.PI} mode="run" advance={tl * 6} seed={31} />
      </>
    ),
  },
  // "Konstantinopel jatuh" — the flag rises
  {
    at: 75.3,
    set: "walls",
    cam: { p: [[6, 12, -10], [5, 13, -12]], t: [[-4, 28, -37], [-4, 30, -37]], fov: [48, 44] },
    shadow: { min: [-40, -2, -50], max: [40, 40, 10] },
    punch: [{ at: 75.94, amt: 0.12 }],
    render: ({ tl, T }) => (
      <>
        <WallsSet t={T} breach={1} camp={false} flagOnTower={easeOut(clamp(tl / 1.0))} />
        <Avatar o={CAST.janissary} pos={[-1, 24.6, -36]} yaw={-0.3} pose={P.cheer(tl)} expr="grin" />
      </>
    ),
  },
  // ── ISTANBUL ─────────────────────────────────────────────────────────────
  // "Kota itu kemudian dikenal sebagai Istanbul"
  {
    at: 77.18,
    set: "city",
    look: "golden",
    cam: { p: [[0, 5, 46], [0, 22, 36]], t: [[0, 16, -70], [0, 20, -70]], fov: [46, 44] },
    shadow: { min: [-80, -5, -120], max: [80, 60, 40] },
    punch: [{ at: 78.72, amt: 0.1 }],
    render: ({ T }) => <CitySet t={T} />,
  },
  // "Al-Fatih wafat pada tahun 1481"
  {
    at: 80.4,
    set: "city",
    look: "dusk",
    cam: { p: [[2.2, 6.2, 33], [3, 7.5, 38]], t: [[0, 5.5, -40], [0, 7.5, -40]], fov: [44, 46] },
    shadow: { min: [-20, -2, 5], max: [20, 20, 40] },
    exposure: 0.95,
    render: ({ tl, T }) => (
      <>
        <CitySet t={T} lamps />
        <Avatar o={CAST.fatihOld} pos={[CITY.pier[0], 1.05, CITY.pier[2]]} yaw={Math.PI} pose={P.idle(tl * 0.5)} expr="calm" />
      </>
    ),
  },
  // ── LESSON ───────────────────────────────────────────────────────────────
  // "Kisahnya mengajarkan bahwa"
  {
    at: 83.2,
    set: "study",
    look: "interior",
    shadow: studyInterior,
    cam: { p: [[0, 4.6, 12.8], [0, 4.2, 11]], t: [[0, 2.7, -1], [0, 2.7, -1]], fov: [44, 42] },
    render: ({ tl }) => (
      <>
        <StudySet bookGlow={0.6} />
        <Avatar o={CAST.ulama} pos={ULAMA_SEAT} yaw={1.05} pose={P.sitExplain(tl)} expr="smile" />
        <Avatar o={CAST.fatihKid} scale={0.75} pos={KID_SEAT} yaw={-1.1} pose={P.sitPose(tl)} expr="smile" />
      </>
    ),
  },
  // "kemenangan besar lahir dari ilmu"
  {
    at: 85.04,
    set: "study",
    look: "interior",
    shadow: studyInterior,
    cam: { p: [[0.9, 4.3, 0.8], [0.4, 3.7, -0.6]], t: [[0, 2.0, -3.2], [0, 1.95, -3.2]], fov: [42, 38] },
    punch: [{ at: 86.64, amt: 0.14 }],
    render: ({ T }) => (
      <>
        <StudySet bookGlow={1} />
        <Sparkles t={T} pos={[0, 2.1, -3.2]} amt={1} />
      </>
    ),
  },
  // "persiapan matang"
  {
    at: 87.58,
    set: "walls",
    cam: { p: [[40, 7, 22], [36, 6, 18]], t: [[20, 3, 6], [20, 3.5, 4]], fov: [46, 44] },
    shadow: { min: [-10, -2, -10], max: [45, 15, 40] },
    render: ({ tl, T }) => (
      <>
        <WallsSet t={T} />
        <CannonHere />
        <CannonCrew t={tl} mode="cheer" />
        <Army t={tl} rows={3} cols={8} origin={[4, 0, 14]} yaw={Math.PI} mode="march" seed={41} />
      </>
    ),
  },
  // "dan keberanian mengambil langkah"
  {
    at: 88.66,
    set: "hill",
    cam: { p: [[18, 24, 30], [8, 25, 30]], t: [[0, 18, 0], [-4, 19, 0]], fov: [44, 42], ease: "lin" },
    shadow: { min: [-40, -5, -20], max: [40, 35, 20] },
    punch: [{ at: 88.78, amt: 0.1 }],
    render: ({ tl, T }) => <><HillSet t={T} /><HauledShip x={-6 + tl * 3} t={T} /></>,
  },
  // "yang tak terpikirkan orang lain."
  {
    at: 90.34,
    set: "city",
    look: "golden",
    cam: { p: [[0.6, 5.6, 29.5], [3, 13, 46]], t: [[0, 5.9, 22], [0, 11, -10]], fov: [38, 46], ease: "io" },
    shadow: { min: [-20, -2, 0], max: [20, 20, 40] },
    punch: [{ at: 90.94, amt: 0.08 }],
    render: ({ tl, T }) => (
      <>
        <CitySet t={T} />
        <Avatar o={CAST.fatih} pos={[CITY.pier[0], 1.05, CITY.pier[2]]} yaw={0} pose={P.after(tl, P.idle(tl), P.holdFlag(tl), 0.6)} holding="flag" flagT={T} expr={tl > 0.6 ? "grin" : "smile"} />
      </>
    ),
  },
];
