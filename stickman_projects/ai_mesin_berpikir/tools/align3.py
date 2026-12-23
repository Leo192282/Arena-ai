#!/usr/bin/env python3
"""Transkrip + timing per kata yang presisi (align3).

Beda dengan align2:
  1. Tiap adegan punya klip VO sendiri, jadi kata adegan ke-n WAJIB berada di jendela waktunya
     (audio/clip_offsets.json). Tidak ada drift antar-adegan.
  2. Jangkar tidak cuma jeda penuh — dip energi di dalam frasa juga dipakai sebagai batas kata
     (DP monoton, cari m dip yang paling dekat dengan perkiraan suku kata).
  3. Batas kata ditarik ke lembah energi, jadi pergantian caption jatuh tepat di titik
     suara mulai/berhenti, bukan di tengah kata.

  python tools/align3.py            # → words.json, transcript.txt, align_meta.json
"""
from __future__ import annotations

import json
import re
from pathlib import Path

import numpy as np
import subprocess

SR = 16000
HOP = 0.01
P = Path(__file__).resolve().parent.parent


def pcm(path: Path) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR),
                          "-f", "s16le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def syllables(w: str) -> int:
    x = re.sub(r"[^A-Za-z0-9]", "", w.lower())
    if not x:
        return 1
    n = max(1, len(re.findall(r"[aiueo]+", x)))
    if len(x) > 8 and n == 1:
        n = 2
    if x.isdigit():
        n = 2 if len(x) <= 2 else 3
    return n


END_P = re.compile(r"[.!?…][\"')]*$")
SOFT_P = re.compile(r"[,;:][\"')]*$")


def envelope(x: np.ndarray) -> np.ndarray:
    n = len(x) // int(SR * HOP)
    rms = np.sqrt(np.mean(x[: n * int(SR * HOP)].reshape(n, int(SR * HOP)) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(rms)
    # haluskan 3 frame
    k = np.ones(3) / 3
    return np.convolve(db, k, mode="same")


def main() -> int:
    script = (P / "script.txt").read_text().strip()
    paras = [p.strip() for p in re.split(r"\n\s*\n", script) if p.strip()]
    sid_order = [f"s{i:02d}" for i in range(len(paras))]
    offsets = json.loads((P / "audio/clip_offsets.json").read_text())

    x = pcm(P / "audio/narration.mp3")
    db = envelope(x)
    n = len(db)
    floor, peak = np.percentile(db, 12), np.percentile(db, 96)
    thr = floor + (peak - floor) * 0.24
    voiced = db > thr

    # tutup celah < 60 ms, buang bunyi < 45 ms
    i = 0
    while i < n:
        if not voiced[i]:
            j = i
            while j < n and not voiced[j]:
                j += 1
            if 0 < i and j < n and (j - i) * HOP < 0.06:
                voiced[i:j] = True
            i = j
        else:
            i += 1
    i = 0
    while i < n:
        if voiced[i]:
            j = i
            while j < n and voiced[j]:
                j += 1
            if (j - i) * HOP < 0.045:
                voiced[i:j] = False
            i = j
        else:
            i += 1

    # semua jeda >= 40 ms
    pauses = []
    i = 0
    while i < n:
        if not voiced[i]:
            j = i
            while j < n and not voiced[j]:
                j += 1
            if (j - i) * HOP >= 0.04:
                pauses.append((i * HOP, j * HOP))
            i = j
        else:
            i += 1

    all_words, report = [], []

    for sid, para in zip(sid_order, paras):
        win = offsets[sid]
        w0, w1 = win["start"], win["end"]
        tokens = [t for t in re.split(r"\s+", para) if t]
        N = len(tokens)

        fa, fb = int(w0 / HOP), int(min(n, w1 / HOP))
        seg_db = db[fa:fb]
        seg_v = voiced[fa:fb]
        if seg_v.sum() < 10:
            seg_v[:] = True
        # rentang bicara aktual di dalam jendela
        idx = np.where(seg_v)[0]
        s0, s1 = fa + int(idx[0]), fa + int(idx[-1]) + 1
        speech_frames = np.where(voiced[s0:s1])[0] + s0

        sent_br = {k for k, t in enumerate(tokens[:-1]) if END_P.search(t)}
        soft_br = {k for k, t in enumerate(tokens[:-1]) if SOFT_P.search(t)}
        wgt = np.array([syllables(t) + (0.5 if k in soft_br else 0) + (1.4 if k in sent_br else 0)
                        for k, t in enumerate(tokens)], float)

        def frame_of(frac: float, a: int, b: int) -> float:
            seg = speech_frames[(speech_frames >= a) & (speech_frames <= b)]
            if len(seg) < 2:
                return a * HOP if frac <= 0 else b * HOP
            return seg[min(len(seg) - 1, int(round(frac * (len(seg) - 1))))] * HOP

        # --- jangkar: jeda → batas kata (greedy berurutan, dua toleransi) ---
        anchors = [(0, s0 * HOP)]
        for tol, min_gap in ((0.35, 0.05), (0.55, 0.05)):
            lk, lt = anchors[-1]
            for pa, pb in pauses:
                if pb <= lt + 0.04 or pa >= w1:
                    continue
                ks = np.arange(lk + 1, N)
                cs = np.cumsum(wgt[lk:])
                cs = cs / cs[-1]
                cum = cs[:-1]  # posisi batas setelah kata lk..N-2
                if len(cum) == 0:
                    continue
                tt = np.array([frame_of(c, int(lt / HOP), s1) for c in cum])
                d = np.abs(tt - (pa + pb) / 2)
                j = int(np.argmin(d))
                if d[j] <= tol:
                    k = int(ks[j])
                    anchors.append((k, pb))
                    lk, lt = k, pb
        anchors.sort()
        clean = [anchors[0]]
        for k, t in anchors[1:]:
            if k > clean[-1][0] and t > clean[-1][1]:
                clean.append((k, t))
        if clean[-1][0] < N:
            clean.append((N, s1 * HOP))

        bounds = [None] * (N + 1)  # waktu batas kata k
        for (ka, ta), (kb, tb) in zip(clean[:-1], clean[1:]):
            bounds[ka] = ta
            bounds[kb] = tb
            m = kb - ka - 1
            if m <= 0:
                continue
            a_f, b_f = int(ta / HOP), int(tb / HOP)
            cum = np.concatenate([[0], np.cumsum(wgt[ka:kb])]) / wgt[ka:kb].sum()
            exp = np.array([a_f + cum[i] * (b_f - a_f) for i in range(1, kb - ka)], float)
            # kandidat dip: lokal minima dB, jarak >= 55 ms, di dalam bicara
            local = db[a_f:b_f]
            cands = []
            lo = 2
            for p in range(lo, len(local) - lo):
                if not voiced[a_f + p]:
                    continue
                if local[p] <= local[p - 2] and local[p] <= local[p + 2] and local[p] <= local.min() + 14:
                    if cands and (p - cands[-1]) < 5:
                        if local[p] < local[cands[-1]]:
                            cands[-1] = p
                        continue
                    cands.append(p)
            cands = np.array(sorted(cands), float)
            chosen = []
            if len(cands) >= m:
                # DP monoton: pilih m kandidat, biaya = deviasi dari posisi perkiraan + penalti tak rata
                C = np.full((m + 1, len(cands)), 1e9)
                B = np.full((m + 1, len(cands)), -1, int)
                C[0, :] = 0
                for i2 in range(1, m + 1):
                    for j2 in range(len(cands)):
                        cost = abs(cands[j2] - exp[i2 - 1]) * HOP
                        if cost > 0.45:
                            continue
                        best, bj = 1e9, -1
                        for jp in range(j2):
                            if C[i2 - 1, jp] + cost < best:
                                best, bj = C[i2 - 1, jp] + cost, jp
                        C[i2, j2], B[i2, j2] = best, bj
                j2 = int(np.argmin(C[m]))
                if C[m, j2] < 1e8:
                    for i2 in range(m, 0, -1):
                        chosen.append(cands[j2])
                        j2 = B[i2, j2]
                    chosen.reverse()
            if len(chosen) == m:
                for i2, cf in enumerate(chosen):
                    bounds[ka + i2 + 1] = (a_f + cf) * HOP
            else:
                for i2 in range(1, m + 1):
                    bounds[ka + i2] = exp[i2 - 1] * HOP

        # rapikan: monoton & minimal 60 ms
        for k in range(1, N + 1):
            if bounds[k] is None:
                bounds[k] = (bounds[k - 1] or s0 * HOP) + 0.12
            if bounds[k] <= bounds[k - 1] + 0.05:
                bounds[k] = bounds[k - 1] + 0.06
        bounds[N] = min(bounds[N], s1 * HOP)

        for k, t in enumerate(tokens):
            all_words.append({"i": len(all_words), "text": t, "scene": sid,
                              "start": round(bounds[k], 3), "end": round(bounds[k + 1], 3)})

        # QC adegan: berapa batas kata yang jatuh di lembah energi
        vals = []
        for k in range(1, N):
            p = int(bounds[k] / HOP)
            v = db[max(0, p - 1):p + 2].mean()
            vals.append(v - np.median(db[s0:s1]))
        report.append({"scene": sid, "words": N, "anchors": len(clean) - 2,
                       "dip_delta_db": round(float(np.median(vals)), 2) if vals else None})

    (P / "words.json").write_text(json.dumps(all_words, ensure_ascii=False, indent=1))

    # transkrip yang bisa dibaca: satu kalimat per baris + waktu
    lines, cur = [], []
    for w in all_words:
        cur.append(w)
        if END_P.search(w["text"]):
            lines.append(cur)
            cur = []
    if cur:
        lines.append(cur)
    out = []
    for ln in lines:
        out.append(f"[{ln[0]['start']:7.2f} – {ln[-1]['end']:6.2f}] " + " ".join(w["text"] for w in ln))
    (P / "transcript.txt").write_text("\n".join(out) + "\n")

    meta = {"method": "pause-anchor + energy-dip DP", "scenes": report,
            "words": len(all_words), "pauses": len(pauses),
            "duration": all_words[-1]["end"]}
    (P / "align_meta.json").write_text(json.dumps(meta, indent=2))
    print(json.dumps(meta, indent=2)[:1200])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
