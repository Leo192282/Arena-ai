// The finished video: 3D reel + opening title + captions + audio, with a short visual fade-out.
import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { CanvasHost } from "./CanvasHost";
import { Captions, type Caption } from "./Captions";

export type FinalProps = {
  shots: Record<string, unknown>;
  captions: Caption[];
  audio?: string;
  scale?: number;
  title?: string;
  titleDurationFrames?: number;
  fadeOutFrames?: number;
};

const TitleOverlay: React.FC<{ title: string; frames: number }> = ({ title, frames }) => {
  const frame = useCurrentFrame();
  const { height } = useVideoConfig();
  const k = height / 960;
  const fadeIn = Math.min(9, Math.max(1, Math.floor(frames * 0.12)));
  const fadeOut = Math.min(10, Math.max(1, Math.floor(frames * 0.14)));
  const opacity = interpolate(frame, [0, fadeIn, Math.max(fadeIn, frames - fadeOut), frames], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const lift = interpolate(frame, [0, fadeIn], [18 * k, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div
      style={{
        position: "absolute", zIndex: 12, top: height * 0.055, left: "50%", width: "88%", maxWidth: 650 * k,
        boxSizing: "border-box", padding: `${18 * k}px ${20 * k}px ${16 * k}px`,
        border: `${Math.max(1, k)}px solid rgba(255,255,255,0.23)`, borderRadius: 17 * k,
        background: "linear-gradient(135deg, rgba(13,17,24,0.94), rgba(42,18,26,0.88))",
        boxShadow: "0 14px 35px rgba(0,0,0,0.32)", textAlign: "center", opacity,
        transform: `translate(-50%, ${lift}px)`, pointerEvents: "none",
      }}
    >
      <div style={{ color: "#fffaf0", fontFamily: "Arial, sans-serif", fontSize: 34 * k, lineHeight: 1.08, fontWeight: 900, letterSpacing: "0.018em", whiteSpace: "pre-line", textShadow: "0 2px 8px rgba(0,0,0,0.45)" }}>
        {title}
      </div>
      <div style={{ display: "flex", width: 48 * k, height: 5 * k, margin: `${12 * k}px auto 0`, borderRadius: 5 * k, overflow: "hidden" }}>
        <span style={{ width: "50%", background: "#dc2637" }} />
        <span style={{ width: "50%", background: "#fff7e9" }} />
      </div>
    </div>
  );
};

export const Final: React.FC<FinalProps> = ({ shots, captions, audio, scale, title, titleDurationFrames = 86, fadeOutFrames = 15 }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const fadeStart = Math.max(0, durationInFrames - fadeOutFrames);
  const fade = fadeOutFrames > 0
    ? interpolate(frame, [fadeStart, Math.max(fadeStart + 1, durationInFrames - 1)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <CanvasHost program="reel" props={shots} scale={scale} />
      {title ? <TitleOverlay title={title} frames={titleDurationFrames} /> : null}
      <Captions captions={captions} />
      {audio ? <Audio src={staticFile(audio)} /> : null}
      {fadeOutFrames > 0 ? <AbsoluteFill style={{ zIndex: 30, background: "#000", opacity: fade, pointerEvents: "none" }} /> : null}
    </AbsoluteFill>
  );
};

/** a single caption over a plain frame or a still: used to check the caption style against the reference */
export const CaptionTest: React.FC<{ word: string; background?: string }> = ({ word, background }) => (
  <AbsoluteFill style={{ background: "#5a5560" }}>
    {background ? <img src={staticFile(background)} style={{ position: "absolute", width: "100%", height: "100%" }} /> : null}
    <Captions captions={[{ w: word, f: 0 }]} />
  </AbsoluteFill>
);
