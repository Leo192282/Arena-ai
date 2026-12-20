// Film demo 6 detik tanpa VO: dipakai untuk uji cepat setelah pemasangan (npm run smoke).
// Tiga shot yang mewakili bahasa visual RobMotion: close-up + punch-in, kerumunan bersorak,
// meriam menembak dengan kilatan, asap, dan puing.
import React from "react";
import { Avatar, CAST } from "../../engine/Avatar.tsx";
import { Army } from "../../engine/crowd.tsx";
import { Cannon, Ground, S, Tower, Tree, Wall } from "../../engine/parts.tsx";
import { Ball, Blast, Impact } from "../../engine/fx.tsx";
import { makeCaptions } from "../../engine/captions.ts";
import { createFilm, type ShotDef } from "../../engine/Film.tsx";
import { box } from "../../engine/geo.ts";
import { textured } from "../../engine/mats.ts";
import * as P from "../../engine/poses.ts";

const World: React.FC<{ t: number }> = () => (
  <>
    <Ground tex="grass" size={400} rep={60} />
    <Wall from={-60} to={60} z={-30} h={12} t={4} />
    {[-40, -14, 14, 40].map((x) => (
      <Tower key={x} x={x} z={-30} w={7} h={18} />
    ))}
    {[-22, -10, 12, 24].map((x, i) => (
      <Tree key={x} pos={[x, 0, -14 - (i % 2) * 4]} s={1.1} kind={i % 2 ? "cypress" : "round"} />
    ))}
    <mesh geometry={box(14, 0.3, 40, 0.05)} material={textured("cobble", [3, 8])} position={[0, 0.1, 6]} {...S} />
  </>
);

const SHOTS: ShotDef[] = [
  {
    at: 0,
    set: "demo",
    cam: { p: [[0.6, 4.2, 9.5], [0.4, 4.3, 8.4]], t: [[0, 4.6, 0], [0, 4.7, 0]], fov: [36, 33] },
    punch: [{ at: 0.9, amt: 0.15 }],
    render: ({ tl, T }) => (
      <>
        <World t={T} />
        <Avatar o={CAST.fatih} pose={P.idle(tl)} expr={tl < 0.9 ? "determined" : "grin"} />
      </>
    ),
  },
  {
    at: 2,
    set: "demo",
    look: "golden",
    cam: { p: [[18, 13, 40], [13, 11, 34]], t: [[-1, 3, 6], [-1, 3, 6]], fov: [42, 38] },
    render: ({ T }) => (
      <>
        <World t={T} />
        <Army t={T} rows={3} cols={8} origin={[-10, 0, 4]} dz={3.6} yaw={0} mode="cheer" seed={2} />
      </>
    ),
  },
  {
    at: 4,
    set: "demo",
    cam: { p: [[17, 6, 19], [15, 6.2, 16]], t: [[0, 4, -5], [0, 4.5, -9]], fov: [48, 44] },
    shake: 2.2,
    punch: [{ at: 4.25, amt: 0.12 }],
    render: ({ tl }) => (
      <>
        <World t={tl} />
        <group position={[0, 0, 4]} rotation={[0, Math.PI, 0]}>
          <Cannon recoil={Math.max(0, 1 - Math.abs(tl - 0.25) * 4)} />
        </group>
        <Blast t={tl - 0.25} pos={[0, 4.6, -4.2]} dir={[0, 0.1, -1]} />
        <Ball t={tl - 0.25} a={[0, 4.6, -4.5]} b={[0, 6, -28]} dur={0.9} arc={3} />
        <Impact t={tl - 1.15} pos={[0, 6, -28]} />
      </>
    ),
  },
];

const W = (w: string, s: number, e: number) => ({ w, s, e });
const CAPTIONS = makeCaptions({
  words: [W("Satu", 0.1, 0.5), W("tekad", 0.6, 0.9), W("besar!", 0.95, 1.6), W("Semua", 2.1, 2.6), W("bersorak", 2.7, 3.5), W("BOOM!", 4.25, 5.2)],
});

export const Demo = createFilm({ shots: SHOTS, captions: CAPTIONS, offset: 0, voLen: 5.4, tail: 0.6 });
