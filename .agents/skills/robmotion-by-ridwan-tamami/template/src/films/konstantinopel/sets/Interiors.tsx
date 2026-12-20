// Interiors: nursery (Edirne palace), study room, throne hall. Floor at y=0, back wall at −Z.
import React from "react";
import { box, cyl, sphere } from "../../../engine/geo.ts";
import { glow, metal, plastic, textured } from "../../../engine/mats.ts";
import { Book, Carpet, Room, S, Shelf } from "../../../engine/parts.tsx";
import { MapTable } from "./WallsSet.tsx";

const tileFloor = (w: number, d: number) => <mesh geometry={box(w, 0.2, d, 0.02)} material={textured("tiles", [w / 4, d / 4])} position={[0, -0.1, 0]} receiveShadow />;
const woodFloor = (w: number, d: number) => <mesh geometry={box(w, 0.2, d, 0.02)} material={textured("planks", [w / 6, d / 6])} position={[0, -0.1, 0]} receiveShadow />;

export const Cushion: React.FC<{ pos: [number, number, number]; color?: string }> = ({ pos, color = "#2c6e49" }) => (
  <mesh geometry={box(3, 0.9, 3, 0.35)} material={plastic(color, 0.85)} position={[pos[0], pos[1] + 0.45, pos[2]]} {...S} />
);

export const NurserySet: React.FC = () => (
  <group>
    <Room w={22} d={18} h={11} floor={tileFloor(26, 22)} windows={3} />
    <Carpet w={12} d={9} pos={[0, 0.03, -1]} />
    {/* cradle on rockers */}
    <group position={[0, 0, -2]}>
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={cyl(1.6, 1.6, 0.3, 24, false, Math.PI * 0.62, Math.PI * 0.76)} material={plastic("#6b4423")} position={[s * 1.3, 1.6, 0]} rotation={[0, Math.PI / 2, Math.PI]} castShadow />
      ))}
      <mesh geometry={box(3.4, 0.25, 2.2, 0.06)} material={textured("planks", [0.6, 0.4])} position={[0, 0.65, 0]} {...S} />
      <mesh geometry={box(3.4, 1.3, 0.2, 0.06)} material={textured("planks", [0.6, 0.3])} position={[0, 1.3, -1.0]} {...S} />
      <mesh geometry={box(0.2, 1.8, 2.2, 0.06)} material={textured("planks", [0.3, 0.3])} position={[-1.6, 1.55, 0]} {...S} />
      <mesh geometry={box(0.2, 1.8, 2.2, 0.06)} material={textured("planks", [0.3, 0.3])} position={[1.6, 1.55, 0]} {...S} />
      <mesh geometry={box(3.0, 0.4, 1.9, 0.15)} material={plastic("#f4f1ea", 0.8)} position={[0, 0.95, 0]} {...S} />
      <mesh geometry={box(3.4, 0.5, 0.2, 0.06)} material={textured("planks", [0.6, 0.2])} position={[0, 0.95, 1.0]} {...S} />
    </group>
    {/* side table with a lamp */}
    <mesh geometry={box(2, 2.4, 2, 0.08)} material={textured("planks", [0.4, 0.4])} position={[-6.5, 1.2, -5]} {...S} />
    <mesh geometry={sphere(0.5, 16, 10)} material={glow("#ffcf7a", 2.5)} position={[-6.5, 3.0, -5]} />
    <pointLight position={[-6.5, 3.4, -5]} intensity={18} distance={20} decay={1.5} color="#ffbe6a" />
    <Shelf pos={[7, 0, -8.2]} w={5} seed={9} />
  </group>
);

/** Study room: shelves, book stand with the glowing book, cushions, map table. */
export const STUDY = { book: [0, 2.2, -3.2] as [number, number, number], map: [5.5, 0, 3.5] as [number, number, number] };
export const StudySet: React.FC<{ bookGlow?: number }> = ({ bookGlow = 0 }) => (
  <group>
    <Room w={26} d={20} h={11} floor={woodFloor(30, 24)} windows={3} warm={0.95} />
    <Carpet w={14} d={11} pos={[0, 0.03, -1]} />
    <Shelf pos={[-8, 0, -9.2]} w={6} seed={4} />
    <Shelf pos={[8, 0, -9.2]} w={6} seed={5} />
    <group position={[-12.2, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
      <Shelf pos={[0, 0, 0]} w={8} seed={6} />
    </group>
    {/* rahle (book stand) */}
    <group position={[STUDY.book[0], 0, STUDY.book[2]]}>
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={box(2.4, 0.15, 2.0, 0.04)} material={textured("planks", [0.4, 0.3])} position={[0, 1.2, s * 0.45]} rotation={[s * 0.75, 0, 0]} castShadow />
      ))}
      <Book pos={[0, STUDY.book[1] - 0.3, 0]} open color="#2c6e49" />
    </group>
    {bookGlow > 0 ? (
      <>
        <mesh geometry={sphere(0.7, 16, 10)} material={glow("#ffd76a", 0.9)} position={[0, STUDY.book[1] + 0.12, STUDY.book[2]]} scale={[1.3 * bookGlow, 0.12, 0.9 * bookGlow]} />
        <pointLight position={[0, STUDY.book[1] + 1.4, STUDY.book[2] + 0.6]} intensity={9 * bookGlow} distance={10} decay={1.5} color="#ffcf5a" />
      </>
    ) : null}
    <Cushion pos={[-1.9, 0, -1.2]} color="#2c6e49" />
    <Cushion pos={[1.9, 0, -0.6]} color="#b3141f" />
    <MapTable pos={STUDY.map} scale={0.8} />
    {/* stacked books, inkpot */}
    {[0, 1, 2].map((k) => (
      <mesh key={k} geometry={box(1.5, 0.3, 1.1, 0.05)} material={plastic(["#b3141f", "#1d4f8c", "#e2b84d"][k])} position={[-2.2, 0.15 + k * 0.3, 0.5]} rotation={[0, k * 0.3, 0]} castShadow />
    ))}
    <mesh geometry={cyl(0.25, 0.3, 0.5, 12)} material={plastic("#1a1410", 0.3)} position={[-1.2, 0.25, 0.9]} castShadow />
  </group>
);

/** Throne hall: columns, red carpet, dais with throne at −Z, banners. */
export const THRONE = { seat: [0, 2.65, -14.3] as [number, number, number] };
export const ThroneSet: React.FC = () => (
  <group>
    <Room w={28} d={40} h={17} floor={tileFloor(32, 44)} windows={4} wall="#f1e4c8" trim="#b3141f" />
    <mesh geometry={box(5, 0.08, 34, 0.02)} material={plastic("#b3141f", 0.85)} position={[0, 0.05, 2]} receiveShadow />
    {[-1, 1].map((s) => (
      <mesh key={s} geometry={box(0.3, 0.1, 34, 0.02)} material={plastic("#e2b84d", 0.5)} position={[s * 2.6, 0.06, 2]} />
    ))}
    {/* columns */}
    {[-1, 1].map((s) =>
      [-10, -2, 6, 14].map((z) => (
        <group key={`${s}${z}`} position={[s * 9, 0, z]}>
          <mesh geometry={cyl(0.9, 1.0, 16, 20)} material={textured("plaster", [1, 4], "#f6efe0")} position={[0, 8, 0]} {...S} />
          <mesh geometry={box(2.6, 0.8, 2.6, 0.1)} material={plastic("#e2b84d", 0.5)} position={[0, 0.4, 0]} {...S} />
          <mesh geometry={box(2.6, 0.8, 2.6, 0.1)} material={plastic("#e2b84d", 0.5)} position={[0, 15.6, 0]} {...S} />
        </group>
      )),
    )}
    {/* dais */}
    {[0, 1, 2].map((k) => (
      <mesh key={k} geometry={box(14 - k * 3, 0.7, 7 - k * 1.2, 0.05)} material={k === 2 ? plastic("#b3141f", 0.8) : textured("stone", [1.5, 0.2], "#f2ead8")} position={[0, 0.35 + k * 0.7, -14 + k * 0.4]} {...S} />
    ))}
    {/* throne */}
    <group position={[0, 2.1, -14.6]}>
      <mesh geometry={box(4.4, 1.1, 3.2, 0.15)} material={metal("#e2b84d", 0.3)} position={[0, 0.55, 0]} {...S} />
      <mesh geometry={box(3.6, 0.5, 2.8, 0.2)} material={plastic("#b3141f", 0.8)} position={[0, 1.3, 0.1]} {...S} />
      <mesh geometry={box(4.4, 5.2, 0.6, 0.15)} material={metal("#e2b84d", 0.3)} position={[0, 2.6, -1.4]} {...S} />
      <mesh geometry={box(3.4, 4.0, 0.2, 0.1)} material={plastic("#b3141f", 0.8)} position={[0, 2.8, -1.05]} />
      <mesh geometry={sphere(0.6, 20, 10)} material={metal("#e2b84d", 0.3)} position={[0, 5.5, -1.4]} {...S} />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={box(0.6, 2.0, 3.0, 0.15)} material={metal("#e2b84d", 0.3)} position={[s * 2.0, 1.6, 0]} {...S} />
      ))}
    </group>
    {/* banners on the back wall */}
    {[-9, -4.5, 4.5, 9].map((x) => (
      <group key={x} position={[x, 9, -20.3]}>
        <mesh geometry={box(3, 9, 0.2, 0.05)} material={plastic(Math.abs(x) > 6 ? "#1f7a4d" : "#b3141f", 0.8)} />
        <mesh geometry={box(1.0, 1.0, 0.3, 0.05)} material={plastic("#e2b84d", 0.5)} position={[0, 1.5, 0]} rotation={[0, 0, Math.PI / 4]} />
      </group>
    ))}
    {/* hanging lamps */}
    {[-6, 4].map((z) => (
      <group key={z} position={[0, 12, z]}>
        <mesh geometry={cyl(0.05, 0.05, 5, 6)} material={metal("#e2b84d")} position={[0, 2.5, 0]} />
        <mesh geometry={sphere(0.8, 16, 10)} material={glow("#ffcf7a", 2.2)} />
        <pointLight intensity={40} distance={30} decay={1.4} color="#ffc06a" />
      </group>
    ))}
  </group>
);
