import React from "react";
import { Avatar, type Outfit, type Pose } from "../../engine/Avatar.tsx";
import { makeCaptions, type Word } from "../../engine/captions.ts";
import { createFilm, type ShotDef } from "../../engine/Film.tsx";
import { box, cyl, sphere, torus } from "../../engine/geo.ts";
import { glow, plastic } from "../../engine/mats.ts";
import { Ground, Tree } from "../../engine/parts.tsx";
import * as P from "../../engine/poses.ts";
import { clamp } from "../../engine/util.ts";

const VO_LEN = 72.336;

const BACON: Outfit = { skin: "#e6b995", shirt: "#854c31", pants: "#343c52", shoes: "#24232a", hat: "none" };
const NOOB: Outfit = { skin: "#f5c83e", shirt: "#2575d5", pants: "#42a457", shoes: "#30394b", hat: "none" };

const BaconHair: React.FC = () => (
  <group>
    {[
      [-0.43, 5.47, -0.1, 0.2],
      [-0.19, 5.62, -0.06, -0.12],
      [0.06, 5.55, -0.04, 0.12],
      [0.32, 5.49, -0.02, -0.16],
      [-0.39, 5.15, 0.48, 0.22],
      [-0.12, 5.18, 0.52, -0.08],
      [0.16, 5.16, 0.5, 0.13],
      [0.4, 5.14, 0.45, -0.2],
    ].map(([x, y, z, rz], i) => (
      <mesh key={i} geometry={box(0.24, 0.74, 0.22, 0.04)} material={plastic(i % 2 ? "#593018" : "#70401f")} position={[x, y, z]} rotation={[0, 0, rz]} castShadow />
    ))}
  </group>
);

const Bacon: React.FC<{ pos: [number, number, number]; pose?: Pose; expr?: "neutral" | "smile" | "shock" | "worried" | "smug"; yaw?: number; scale?: number }> = ({
  pos,
  pose = P.idle(0),
  expr = "worried",
  yaw = 0,
  scale = 1,
}) => (
  <group position={pos} rotation={[0, yaw, 0]} scale={scale}>
    <Avatar o={BACON} pose={pose} expr={expr} />
    <BaconHair />
  </group>
);

const Noob: React.FC<{ pos: [number, number, number]; pose?: Pose; expr?: "neutral" | "smile" | "shock" | "smug" | "worried"; yaw?: number; scale?: number }> = ({
  pos,
  pose = P.idle(0),
  expr = "smile",
  yaw = 0,
  scale = 1,
}) => <Avatar o={NOOB} pose={pose} expr={expr} pos={pos} yaw={yaw} scale={scale} />;

const TREES: [number, number, number, number][] = [
  [-10, 0, -8, 1.15], [-7, 0, -15, 1.35], [-14, 0, 2, 1.35], [-9, 0, 11, 1.45],
  [10, 0, -10, 1.35], [14, 0, -2, 1.2], [9, 0, 9, 1.4], [16, 0, 12, 1.1],
  [-19, 0, -5, 1.25], [20, 0, 5, 1.3], [-3, 0, -18, 1.2], [4, 0, -17, 1.3],
];

const Hole: React.FC<{ t: number; hand?: boolean }> = ({ t, hand = false }) => {
  const rise = hand ? clamp((t - 0.15) / 1.8) : 0;
  return (
    <group position={[0, 0, -1]}>
      <mesh geometry={cyl(2.0, 2.45, 0.34, 32)} material={plastic("#29212b")} position={[0, 0.04, 0]} receiveShadow />
      <mesh geometry={cyl(1.82, 1.82, 0.18, 32)} material={plastic("#080a13", 0.95)} position={[0, 0.12, 0]} />
      <mesh geometry={torus(2.08, 0.22, 12, 48)} material={glow("#a951ff", 1.2)} position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={torus(2.43, 0.08, 8, 48)} material={plastic("#725178")} position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]} />
      {[-1, 1].map((side) => (
        <mesh key={side} geometry={sphere(0.14, 10, 8)} material={glow(side < 0 ? "#d685ff" : "#6de4ff", 2)} position={[side * (1.55 + Math.sin(t * 2 + side) * 0.2), 0.55 + Math.sin(t * 3 + side) * 0.18, Math.cos(t * 1.7 + side) * 1.3]} />
      ))}
      {hand ? (
        <group position={[0.18, -1.1 + rise * 3.3, -1]} rotation={[0, 0, -0.15]}>
          <mesh geometry={box(0.82, 0.95, 0.42, 0.12)} material={plastic("#b77d67")} position={[0, 0.5, 0]} castShadow />
          {[-0.34, -0.12, 0.1, 0.32].map((x, i) => (
            <mesh key={i} geometry={box(0.16, 0.9 - (i % 2) * 0.12, 0.18, 0.06)} material={plastic("#c99079")} position={[x, 1.28 + rise * 0.12, 0.03]} rotation={[0, 0, (i - 1.5) * 0.07]} />
          ))}
          <mesh geometry={box(0.19, 0.68, 0.2, 0.07)} material={plastic("#c99079")} position={[-0.55, 0.52, 0]} rotation={[0, 0, -0.65]} />
        </group>
      ) : null}
    </group>
  );
};

const Forest: React.FC<{ t: number; hand?: boolean }> = ({ t, hand = false }) => (
  <>
    <Ground tex="grass" size={160} rep={28} tint="#66744a" />
    {TREES.map(([x, y, z, s], i) => <Tree key={i} pos={[x, y, z]} s={s} kind={i % 3 === 0 ? "cypress" : "round"} />)}
    <Hole t={t} hand={hand} />
    <mesh geometry={box(9, 0.12, 0.8, 0.1)} material={plastic("#4b453d")} position={[0, 0.02, 2.9]} rotation={[0, 0, 0.02]} receiveShadow />
  </>
);

const shots: ShotDef[] = [
  {
    at: 0, set: "forest-night", look: "night", shake: 0.7, punch: [{ at: 1.2, amt: 0.16 }],
    cam: { p: [[0, 5.4, 10], [0, 4.5, 7.5]], t: [[0, 1.7, -0.4], [0, 1.7, -0.5]], fov: [44, 38] },
    render: ({ T }) => <><Forest t={T} /><Bacon pos={[-3.4, 0, 4.2]} pose={P.shocked(T)} expr="shock" yaw={-0.3} scale={0.78} /></>,
  },
  {
    at: 11.2, set: "forest-dusk", look: "dusk", shake: 0.65,
    cam: { p: [[10, 8, 16], [8, 6, 14]], t: [[0, 2, 0], [0, 2, -0.5]], fov: [48, 43] },
    render: ({ T, tl }) => <><Forest t={T} /><Bacon pos={[-3, 0, 3.5]} pose={P.walk(tl, 0.6)} expr="worried" /><Noob pos={[2, 0, 3]} pose={P.walk(tl, 0.65, 1)} expr="smile" yaw={-0.2} /></>,
  },
  {
    at: 16, set: "hole-edge", look: "night", shake: 1.5, punch: [{ at: 18, amt: 0.12 }],
    cam: { p: [[5.5, 6, 12], [2.8, 4, 9]], t: [[0, 2, -1], [0, 1, -1]], fov: [43, 36] },
    render: ({ T, tl }) => {
      const falling = clamp((tl - 2.5) / 2.1);
      return <><Forest t={T} /><Bacon pos={[-3.2, 0, 2.8]} pose={tl < 2.5 ? P.point(tl) : P.shocked(tl)} expr="shock" yaw={0.25} /><Noob pos={[1.2, -falling * 6.8, 1.6]} pose={P.after(tl, P.think(tl), P.pull(tl), 1.7)} expr={falling > 0.55 ? "shock" : "smile"} yaw={0.2} /></>;
    },
  },
  {
    at: 26.5, set: "return", look: "dusk", shake: 0.8, punch: [{ at: 27.5, amt: 0.16 }],
    cam: { p: [[-5.5, 5, 11], [-2.8, 4.5, 8]], t: [[0, 2.4, 0], [0, 2.5, 0]], fov: [42, 35] },
    render: ({ T, tl }) => <><Forest t={T} /><Bacon pos={[-3.3, 0, 2.5]} pose={P.shocked(tl)} expr="shock" yaw={0.35} /><Noob pos={[1.7, -3.8 * (1 - clamp(tl / 1.5)), 1.5]} pose={P.idle(tl)} expr={tl < 1 ? "neutral" : "neutral"} yaw={0.35} /></>,
  },
  {
    at: 36, set: "whisper", look: "night", shake: 0.45,
    cam: { p: [[1.5, 4.8, 10], [0.4, 3.9, 8]], t: [[0, 2, -1], [0, 2.1, -0.6]], fov: [40, 35] },
    render: ({ T, tl }) => <><Forest t={T} /><Bacon pos={[-3.5, 0, 1.8]} pose={P.think(tl)} expr="worried" yaw={-0.4} /><Noob pos={[3.5, 0, 2]} pose={P.idle(tl)} expr="smug" yaw={Math.PI * 0.9} /></>,
  },
  {
    at: 44, set: "double-noob", look: "dusk", shake: 1.1, punch: [{ at: 46, amt: 0.13 }],
    cam: { p: [[-5, 5.4, 13], [-1.5, 4.4, 10]], t: [[0, 2.7, 0], [0, 2.6, 0]], fov: [44, 37] },
    render: ({ T, tl }) => <><Forest t={T} /><Bacon pos={[-3, 0, 2.7]} pose={P.shocked(tl)} expr="shock" /><Noob pos={[0.6, 0, 2]} pose={P.laugh(tl)} expr="smug" yaw={-0.2} /><Noob pos={[3.8, 0, -0.8]} pose={P.point(tl, "l")} expr="worried" yaw={Math.PI} /></>,
  },
  {
    at: 53, set: "hand-rising", look: "night", shake: 1.7, punch: [{ at: 54.1, amt: 0.2 }],
    cam: { p: [[0, 3.8, 8], [0, 3.1, 6.7]], t: [[0, 1, -1], [0, 1.5, -1]], fov: [38, 32] },
    render: ({ T, tl }) => <><Forest t={T} hand /><Bacon pos={[-3.7, 0, 3]} pose={P.pull(tl)} expr="shock" scale={0.72} /><Noob pos={[3.1, 0, 2]} pose={P.shocked(tl)} expr="shock" scale={0.78} /></>,
  },
  {
    at: 59, set: "realization", look: "dusk", shake: 1.2,
    cam: { p: [[-6, 5, 13], [-3, 5.8, 10]], t: [[0, 2.2, 0], [0, 2.8, 0]], fov: [44, 37] },
    render: ({ T, tl }) => <><Forest t={T} hand /><Bacon pos={[-2.8, 0, 2.1]} pose={P.shocked(tl)} expr="shock" /><Noob pos={[1, 0, 1.8]} pose={P.laugh(tl)} expr="smug" /><Noob pos={[4.2, 0, -0.4]} pose={P.point(tl, "l")} expr="worried" yaw={Math.PI} scale={0.92} /></>,
  },
  {
    at: 65, set: "chase", look: "night", shake: 2.1, punch: [{ at: 66, amt: 0.18 }],
    cam: { p: [[-1, 5, 14], [1.4, 5.5, 11]], t: [[0, 2.5, 0], [1.4, 2.5, 0]], fov: [44, 38] },
    render: ({ T, tl }) => <><Forest t={T} hand /><Bacon pos={[-2.5 + tl * 0.25, 0, 3]} pose={P.run(tl)} expr="shock" yaw={0.1} /><Noob pos={[2.3 - tl * 0.12, 0, 2]} pose={P.run(tl, 1)} expr="smug" yaw={Math.PI} /></>,
  },
];

const narration = "Di kota ini, siapa pun yang jatuh ke lubang misterius katanya bakal balik lagi dalam lima detik. Kedengarannya aman, kan? Tapi ada satu hal yang bikin merinding. Suatu sore, Noob sama Bacon nemu lubang gede di tengah hutan. Noob penasaran banget, terus ngintip ke bawah. Belum sempat Bacon bilang jangan, Noob malah kepleset dan jatuh! Bacon panik, langsung hitung mundur. Lima... empat... tiga... dua... satu! Eh, beneran muncul lagi! Tapi Noob yang balik ini aneh banget. Mukanya sama, bajunya juga, tapi dia bengong kayak nggak kenal Bacon. Terus dari dalam lubang kedengeran suara, Bacon! Tolong gue! Gue masih di bawah! Bacon langsung noleh ke Noob di sampingnya. Noob itu malah senyum tipis dan bilang, Jangan percaya suara itu. Gue Noob yang asli. Waduh, terus yang di bawah siapa? Belum sempat Bacon jawab, sebuah tangan muncul dari lubang dan nyamber ke atas! Baru deh Bacon sadar. Lubang itu nggak pernah balikin orang yang jatuh. Lubang itu bikin salinannya. Dan sekarang, si tiruan mulai ngejar Bacon. Kalau lo jadi Bacon, bakal lari, atau nekat nyusul Noob asli?";

// Estimasi caption per kata dengan jeda sedikit lebih panjang pada koma dan akhir kalimat.
// Kata-kata tetap mengikuti naskah; timing dinormalisasi ke durasi VO hasil TTS.
const rawWords = [...narration.matchAll(/[\p{L}\p{N}]+(?:[’'][\p{L}\p{N}]+)*/gu)];
const weights = rawWords.map((match, i) => {
  const next = rawWords[i + 1];
  const between = next ? narration.slice(match.index! + match[0].length, next.index) : "";
  const pause = /\.\.\./.test(between) ? 0.8 : /[.!?]/.test(between) ? 0.42 : /[,;:]/.test(between) ? 0.18 : 0;
  return 0.12 + match[0].length * 0.035 + pause;
});
const duration = VO_LEN - 0.25;
const factor = duration / weights.reduce((sum, weight) => sum + weight, 0);
let cursor = 0.12;
const words: Word[] = rawWords.map((match, i) => {
  const len = weights[i] * factor;
  const word = { w: match[0], s: cursor, e: cursor + len * 0.82 };
  cursor += len;
  return word;
});
const captions = makeCaptions({ words });

export const Lubang = createFilm({
  shots,
  captions,
  vo: "audio/voiceover.mp3",
  offset: 0,
  voLen: VO_LEN,
  tail: 1.15,
  caption: { color: "#ffe138", stroke: "#16121a", size: 84, top: 0.69 },
});
