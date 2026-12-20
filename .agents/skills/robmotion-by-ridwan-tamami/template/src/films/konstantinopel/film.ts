// Film contoh lengkap (94 detik): "Al-Fatih menaklukkan Konstantinopel".
// VO tidak ikut dalam skill — taruh rekamanmu di public/audio/konstantinopel.wav untuk mencobanya.
import { createFilm } from "../../engine/Film.tsx";
import { SHOTS } from "./shots.tsx";
import { CAPTIONS } from "./captions.ts";

export const Konstantinopel = createFilm({
  shots: SHOTS,
  captions: CAPTIONS,
  vo: "audio/konstantinopel.wav",
  offset: 0.25,
  voLen: 92.48,
  tail: 1.2,
});
