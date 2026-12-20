// RobMotion — penggerak shot. Tiap shot menyebut set, look cahaya, gerak kamera (dengan goyang
// handheld dan punch-in), lalu merender aktornya. Potongan keras, caption satu kata kuning.
//
// Pakai: const { Film, seconds } = createFilm({ shots, captions, vo, offset, voLen });
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { PCFShadowMap } from "three";
import { Stage, type Look, type ShadowBox, type Shot } from "./Panggung.tsx";
import { SkyDome, useSkyEnvironment, type SkyColors } from "./Langit.tsx";
import { Voiceover } from "./Voiceover.tsx";
import { setWaterTime } from "./mats.ts";
import type { Captions } from "./captions.ts";
import { clamp, easeInOut, easeOut, lerp, pop, v3lerp, wobble, type V3 } from "./util.ts";

// ── Look cahaya ─────────────────────────────────────────────────────────────
export type LookId = "day" | "golden" | "dusk" | "night" | "interior";
type LookDef = { sky: SkyColors; sun: V3; sunColor: string; sunI: number; exposure: number; fog: number; env: number };
export const LOOKS: Record<LookId, LookDef> = {
  day: {
    sky: { zenith: "#3f86d8", horizon: "#cfe6f7", glow: "#fff6e0", halo: "#ffffff", ground: "#7a8a5a", sunDisk: 14 },
    sun: [0.45, 0.78, 0.55],
    sunColor: "#fff3e0",
    sunI: 3.4,
    exposure: 1.05,
    fog: 0.0016,
    env: 0.85,
  },
  golden: {
    sky: { zenith: "#4a78c0", horizon: "#ffd9a8", glow: "#ffb86b", halo: "#fff1d0", ground: "#7a6a4a", sunDisk: 18 },
    sun: [-0.55, 0.32, 0.75],
    sunColor: "#ffc98a",
    sunI: 3.6,
    exposure: 1.02,
    fog: 0.0019,
    env: 0.8,
  },
  dusk: {
    sky: { zenith: "#2b3f78", horizon: "#f08a5d", glow: "#ff8a4a", halo: "#ffd0a0", ground: "#4a3a3a", sunDisk: 22 },
    sun: [-0.5, 0.12, 0.85],
    sunColor: "#ff9a5a",
    sunI: 2.6,
    exposure: 0.95,
    fog: 0.0022,
    env: 0.6,
  },
  night: {
    sky: { zenith: "#0b1430", horizon: "#2a3a6a", glow: "#8fa8ff", halo: "#dfe8ff", ground: "#141a26", sunDisk: 10 },
    sun: [0.3, 0.6, -0.7],
    sunColor: "#9fb6ff",
    sunI: 1.1,
    exposure: 1.0,
    fog: 0.002,
    env: 0.45,
  },
  interior: {
    sky: { zenith: "#9cc4e8", horizon: "#f3e6cf", glow: "#fff0d0", halo: "#ffffff", ground: "#8a6a4a", sunDisk: 0 },
    sun: [0.35, 0.8, 0.5],
    sunColor: "#fff0d8",
    sunI: 1.2,
    exposure: 0.92,
    fog: 0,
    env: 0.7,
  },
};

// ── Definisi shot ───────────────────────────────────────────────────────────
export type Ctx = { tl: number; u: number; T: number; dur: number };
export type ShotDef = {
  /** Detik VO saat shot mulai (potongan keras). */
  at: number;
  /** Nama set (untuk cache bayangan). */
  set: string;
  look?: LookId;
  /** Kamera dari [awal, akhir]: posisi p, target t, fov. */
  cam: { p: [V3, V3]; t: [V3, V3]; fov: [number, number]; ease?: "io" | "out" | "lin"; roll?: number };
  /** Kekuatan goyang handheld (default 1, 0 = tripod). */
  shake?: number;
  /** Punch-in: zoom cepat di detik VO `at`, sebesar `amt` (0.1–0.2). */
  punch?: { at: number; amt: number }[];
  dof?: number;
  exposure?: number;
  shadow?: { min: V3; max: V3 };
  render: (c: Ctx) => React.ReactNode;
};

const SHADOWS = new Map<string, ShadowBox>();
const shadowFor = (key: string, sun: V3, min: V3, max: V3) => {
  const k = key + sun.join();
  let b = SHADOWS.get(k);
  if (!b) SHADOWS.set(k, (b = { min, max, mapWidth: 4096, sun }));
  return b;
};

const shotAt = (shots: ShotDef[], T: number, end: number) => {
  let i = 0;
  for (let k = 0; k < shots.length; k++) if (shots[k].at <= T) i = k;
  const s = shots[i];
  const stop = i + 1 < shots.length ? shots[i + 1].at : end;
  return { s, tl: T - s.at, dur: stop - s.at };
};

const cameraFor = (s: ShotDef, tl: number, dur: number, T: number): Shot => {
  const c = s.cam;
  const ez = c.ease === "lin" ? (x: number) => x : c.ease === "out" ? easeOut : easeInOut;
  const u = ez(clamp(tl / Math.max(0.01, dur)));
  let pos = v3lerp(c.p[0], c.p[1], u);
  let target = v3lerp(c.t[0], c.t[1], u);
  let fov = lerp(c.fov[0], c.fov[1], u);
  for (const p of s.punch ?? []) {
    const k = tl - (p.at - s.at);
    if (k > 0) fov *= 1 - p.amt * pop(k / 0.18) * (1 - 0.25 * clamp((k - 0.18) / 0.6));
  }
  const sh = s.shake ?? 1;
  const dist = Math.hypot(pos[0] - target[0], pos[1] - target[1], pos[2] - target[2]);
  const a = 0.006 * dist * sh;
  const seed = s.at * 13.7;
  pos = [pos[0] + wobble(T, seed) * a, pos[1] + wobble(T, seed + 4) * a * 0.7, pos[2] + wobble(T, seed + 9) * a * 0.5];
  target = [target[0] + wobble(T * 0.8, seed + 2) * a * 0.8, target[1] + wobble(T * 0.8, seed + 6) * a * 0.6, target[2]];
  const roll = wobble(T * 0.6, seed + 11) * 0.006 * sh + (c.roll ?? 0);
  return { pos, target, fov, roll, near: 0.15, far: 4000, focus: dist, aperture: s.dof ?? 0, maxBlur: s.dof ? 0.006 : 0 };
};

const Scene: React.FC<{ shots: ShotDef[]; T: number; end: number; frame: number }> = ({ shots, T, end, frame }) => {
  const envs: Record<LookId, ReturnType<typeof useSkyEnvironment>> = {
    day: useSkyEnvironment(LOOKS.day.sun, LOOKS.day.sky, LOOKS.day.env),
    golden: useSkyEnvironment(LOOKS.golden.sun, LOOKS.golden.sky, LOOKS.golden.env),
    dusk: useSkyEnvironment(LOOKS.dusk.sun, LOOKS.dusk.sky, LOOKS.dusk.env),
    night: useSkyEnvironment(LOOKS.night.sun, LOOKS.night.sky, LOOKS.night.env),
    interior: useSkyEnvironment(LOOKS.interior.sun, LOOKS.interior.sky, LOOKS.interior.env),
  };
  const { s, tl, dur } = shotAt(shots, T, end);
  const id: LookId = s.look ?? "day";
  const L = LOOKS[id];
  setWaterTime(T);
  const look: Look = {
    sun: L.sun,
    sunColor: L.sunColor,
    sunI: L.sunI,
    exposure: L.exposure * (s.exposure ?? 1),
    fog: L.fog > 0 ? { color: L.sky.horizon, density: L.fog } : null,
    background: L.sky.horizon,
    environment: envs[id],
    envIntensity: 1,
    ao: id === "interior" ? 0.7 : 0.55,
    bloom: id === "interior" ? 0.05 : 0.12,
    vignette: 0.2,
    saturation: 1.08,
  };
  const box = s.shadow ?? { min: [-60, -2, -60] as V3, max: [60, 30, 60] as V3 };
  const sb = shadowFor(s.set + id + box.min.join() + box.max.join(), L.sun, box.min, box.max);
  return (
    <Stage shot={cameraFor(s, tl, dur, T)} look={look} shadowBox={sb} frame={frame}>
      {id !== "interior" ? <SkyDome key={id} sun={L.sun} colors={L.sky} /> : null}
      {s.render({ tl, u: clamp(tl / dur), T, dur })}
    </Stage>
  );
};

// ── Caption ─────────────────────────────────────────────────────────────────
const FONT = "RobCaption";
let fontLoad: Promise<void> | null = null;
const loadFont = () =>
  (fontLoad ??= new FontFace(FONT, `url(${staticFile("fonts/jakarta-800.ttf")}) format("truetype")`, { weight: "800" }).load().then((ff) => {
    (document.fonts as unknown as { add(f: FontFace): void }).add(ff);
  }));

export type CaptionStyle = { color: string; stroke: string; size: number; top: number };
const DEFAULT_CAPTION: CaptionStyle = { color: "#ffd21f", stroke: "#1b1206", size: 92, top: 0.69 };

const Caption: React.FC<{ T: number; captions: Captions; st: CaptionStyle }> = ({ T, captions, st }) => {
  const w = captions.wordAt(T);
  if (!w) return null;
  const k = clamp((T - w.s) / 0.12);
  const sc = 0.82 + 0.18 * easeOut(k) + 0.06 * Math.sin(k * Math.PI);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1920 * st.top, textAlign: "center", transform: `scale(${sc})`, transformOrigin: "50% 50%" }}>
      <span
        style={{
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: st.size,
          color: st.color,
          WebkitTextStroke: `${Math.round(st.size * 0.15)}px ${st.stroke}`,
          paintOrder: "stroke fill",
          textShadow: "0 6px 0 rgba(0,0,0,0.35), 0 0 24px rgba(0,0,0,0.25)",
          letterSpacing: -1,
        }}
      >
        {w.w}
      </span>
    </div>
  );
};

// ── Film ────────────────────────────────────────────────────────────────────
export type FilmConfig = {
  shots: ShotDef[];
  captions: Captions;
  /** File VO di public/, mis. "audio/vo.wav". Kosongkan untuk film tanpa VO. */
  vo?: string;
  /** VO mulai sekian detik setelah film mulai. */
  offset: number;
  /** Panjang VO (detik) dari ffprobe. */
  voLen: number;
  /** Ekor setelah VO selesai. */
  tail?: number;
  caption?: Partial<CaptionStyle>;
};

export type FilmProps = { withVo?: boolean; startAt?: number };

export const createFilm = (cfg: FilmConfig) => {
  const tail = cfg.tail ?? 1.2;
  const end = cfg.voLen + tail;
  const seconds = cfg.offset + end;
  const st = { ...DEFAULT_CAPTION, ...cfg.caption };
  const Film: React.FC<FilmProps> = ({ withVo = true, startAt = 0 }) => {
    const frame = useCurrentFrame();
    const { fps, width, height } = useVideoConfig();
    const [handle] = useState(() => delayRender("font caption"));
    const [ready, setReady] = useState(false);
    useEffect(() => {
      loadFont().then(() => {
        setReady(true);
        continueRender(handle);
      });
    }, [handle]);
    const T = frame / fps + startAt - cfg.offset;
    const fade = Math.min(clamp((frame / fps + startAt) / 0.15), clamp((end - T) / 0.6));
    return (
      <AbsoluteFill style={{ backgroundColor: "#000" }}>
        {ready ? (
          <>
            <ThreeCanvas
              width={width}
              height={height}
              shadows={{ type: PCFShadowMap }}
              dpr={1}
              gl={{ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
              camera={{ fov: 40, near: 0.15, far: 4000, position: [0, 5, 20] }}
            >
              <Scene shots={cfg.shots} T={T} end={end} frame={frame} />
            </ThreeCanvas>
            <div style={{ position: "absolute", inset: 0, width: 1080, height: 1920, transform: `scale(${width / 1080})`, transformOrigin: "0 0" }}>
              <Caption T={T} captions={cfg.captions} st={st} />
            </div>
          </>
        ) : null}
        <AbsoluteFill style={{ backgroundColor: "#000", opacity: 1 - fade }} />
        {withVo && cfg.vo ? <Voiceover src={cfg.vo} offset={cfg.offset - startAt} /> : null}
      </AbsoluteFill>
    );
  };
  return { Film, seconds };
};
