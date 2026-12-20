// RobMotion — suara VO diletakkan `offset` detik setelah film mulai (file di public/).
// Dipakai untuk pratinjau; render final menggabungkan file yang sama di offset yang sama
// lewat scripts/render-final.mjs, jadi keduanya selalu sinkron.
import React from "react";
import { Html5Audio, Sequence, staticFile, useVideoConfig } from "remotion";

export const Voiceover: React.FC<{ src: string; offset: number }> = ({ src, offset }) => {
  const { fps } = useVideoConfig();
  const from = Math.round(offset * fps);
  return (
    <Sequence from={Math.max(0, from)} layout="none">
      <Html5Audio src={staticFile(src)} trimBefore={from < 0 ? -from : undefined} />
    </Sequence>
  );
};
