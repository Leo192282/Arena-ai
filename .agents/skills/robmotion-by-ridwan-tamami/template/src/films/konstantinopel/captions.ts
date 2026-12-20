// Caption film contoh: kata dari VO, ejaan dibetulkan sesuai naskah.
import raw from "./words.json";
import { makeCaptions } from "../../engine/captions.ts";

export const CAPTIONS = makeCaptions(
  raw,
  {
    "Uthmaniyah.": "Utsmaniyah.",
    meruntukan: "meruntuhkan",
    tandu: "Tanduk",
    "kemas.": "Emas.",
    menaklukan: "menaklukkan",
  },
  (w) => w.replace(/^al-/, "Al-"),
);
