#!/usr/bin/env python3
"""Alignment kata yang lebih ketat: semua jeda (bukan hanya batas kalimat) dipakai sebagai jangkar.

Metode: analisis energi → deteksi semua jeda ≥ 50 ms → DP monoton yang memetakan setiap jeda ke
batas kata (bobot = jumlah suku kata + tanda baca) → sisa kata dibagi proporsional di antara jangkar.
Menghasilkan words.json + captions dirapikan ulang.

  python tools/align2.py
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 16000
P = Path(__file__).resolve().parent.parent


def pcm(path: Path) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def syllables(w: str) -> int:
    x = re.sub(r"[^A-Za-z0-9]", "", w.lower())
    if not x:
        return 1
    groups = re.findall(r"[aiueo]+", x)
    n = max(1, len(groups))
    if len(x) > 8 and n == 1:
        n = 2
    return n


def main():
    proj = P
    script = (proj / "script.txt").read_text()
    tokens = [t for t in re.split(r"\s+", script.strip()) if t]
    x = pcm(proj / "audio/narration.mp3")

    hop = int(SR * 0.01)
    n = len(x) // hop
    rms = np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(rms)
    floor, peak = np.percentile(db, 12), np.percentile(db, 96)
    thr = floor + (peak - floor) * 0.26
    v = db > thr
    # tutup celah < 60 ms, buang bunyi < 40 ms
    i = 0
    while i < n:
        if not v[i]:
            j = i
            while j < n and not v[j]:
                j += 1
            if j - i < 6 and 0 < i and j < n:
                v[i:j] = True
            i = j
        else:
            i += 1
    idx = np.where(v)[0]
    s0, s1 = int(idx[0]), int(idx[-1]) + 1
    speech = np.where(v[s0:s1])[0] + s0

    # jeda
    pauses = []
    i = s0
    while i < s1:
        if not v[i]:
            j = i
            while j < s1 and not v[j]:
                j += 1
            if j - i >= 5:
                pauses.append((i, j))
            i = j
        else:
            i += 1

    sent_breaks = {k for k, t in enumerate(tokens[:-1]) if re.search(r"[.!?…]['\")]*$", t)}
    soft_breaks = {k for k, t in enumerate(tokens[:-1]) if re.search(r"[,;:]['\")]*$", t)}
    w = np.array([syllables(t) + (0.7 if k in soft_breaks else 0) + (1.8 if k in sent_breaks else 0)
                  for k, t in enumerate(tokens)], dtype=float)
    cum = np.concatenate([[0], np.cumsum(w)]) / w.sum()

    def t_of(frac: float) -> float:  # detik pada fraksi bicara
        return speech[min(len(speech) - 1, int(round(frac * (len(speech) - 1))))] * 0.01

    pred = np.array([t_of(c) for c in cum])  # waktu prediksi tiap batas kata 0..N

    # --- penjangkaran berurutan: setiap jeda dicocokkan ke batas kata terdekat ---
    N = len(tokens)
    T_END = s1 * 0.01
    FR = speech  # frame bicara (ascending)

    def frame_at(frac: float, fa: int, fb: int) -> float:
        seg = FR[(FR >= fa) & (FR <= fb)]
        if len(seg) < 2:
            return fa * 0.01 if frac <= 0 else fb * 0.01
        return seg[min(len(seg) - 1, int(round(frac * (len(seg) - 1))))] * 0.01

    centers = np.array([(a + b) / 2 * 0.01 for a, b in pauses])
    anchors = [(0, s0 * 0.01)]
    last_k, last_t = 0, s0 * 0.01
    tol = 0.40
    for (pa, pb), c in zip(pauses, centers):
        if c <= last_t + 0.05:
            continue
        fa = int(round(last_t * 100))
        fb = s1
        # perkiraan waktu batas kata k (k > last_k) dari jangkar terakhir
        ks = np.arange(last_k + 1, N)
        frac = (cum[ks] - cum[last_k]) / max(1e-9, (1.0 - cum[last_k]))
        tt = np.array([frame_at(f, fa, fb) for f in frac])
        d = np.abs(tt - c)
        j = int(np.argmin(d))
        if d[j] <= tol:
            k = int(ks[j])
            anchors.append((k, pb * 0.01))
            last_k, last_t = k, pb * 0.01
    # sesuaikan toleransi (pass kedua lebih longgar untuk jeda pendek)
    last_k, last_t = anchors[-1]
    for (pa, pb), c in zip(pauses, centers):
        if c <= last_t + 0.05:
            continue
        fa = int(round(last_t * 100))
        ks = np.arange(last_k + 1, N)
        frac = (cum[ks] - cum[last_k]) / max(1e-9, (1.0 - cum[last_k]))
        tt = np.array([frame_at(f, fa, s1) for f in frac])
        d = np.abs(tt - c)
        j = int(np.argmin(d))
        if d[j] <= 0.55 and (pb - pa) >= 6:
            k = int(ks[j])
            anchors.append((k, pb * 0.01))
            last_k, last_t = k, pb * 0.01
    anchors.sort()

    # batas kata absolut (detik) berbasis jangkar, sisanya proporsional di antara jangkar
    times = [None] * N
    pts = [(0, s0 * 0.01)] + anchors + [(N, s1 * 0.01)]
    # buang duplikat index
    clean = [pts[0]]
    for k2, t2 in pts[1:]:
        if k2 > clean[-1][0] and t2 > clean[-1][1] - 1e-6:
            clean.append((k2, t2))
    if clean[-1][0] != N:
        clean.append((N, s1 * 0.01))
    for (ka, ta), (kb, tb) in zip(clean[:-1], clean[1:]):
        if kb <= ka:
            continue
        fa, fb = int(round(ta * 100)), int(round(tb * 100))
        seg = np.where(v[max(0, fa):min(n, fb)])[0] + max(0, fa)
        if len(seg) < 2:
            seg = np.arange(fa, max(fb, fa + 2))
        ww = w[ka:kb]
        cc = np.concatenate([[0], np.cumsum(ww)]) / ww.sum()

        def at(f):
            return seg[min(len(seg) - 1, int(round(f * (len(seg) - 1))))] * 0.01

        for j2, kk in enumerate(range(ka, kb)):
            a = at(cc[j2])
            b = max(a + 0.09, at(cc[j2 + 1]))
            times[kk] = (round(a, 3), round(b, 3))
    # kata yang belum terisi
    for kk in range(N):
        if times[kk] is None:
            times[kk] = (round(pred[kk], 3), round(pred[kk + 1], 3))

    words = [{"i": i, "text": t, "start": s, "end": e, "estimated": True} for i, (t, (s, e)) in enumerate(zip(tokens, times))]
    (proj / "words.json").write_text(json.dumps(words, ensure_ascii=False, indent=1))
    meta = {"method": "pauses-dp", "pauses": len(pauses), "anchored": len(anchors),
            "sentenceBreaks": len(sent_breaks), "speechSpan": [s0 * 0.01, s1 * 0.01]}
    (proj / "align_meta.json").write_text(json.dumps(meta, indent=1))
    print("OK", meta)
    # QC: berapa persen batas kalimat yang jatuh di jeda
    def in_pause(t):
        return any(a * 0.01 - 0.06 <= t <= b * 0.01 + 0.06 for a, b in pauses)
    hit = sum(1 for k in sent_breaks if in_pause(times[k][1]))
    print(f"batas kalimat di jeda: {hit}/{len(sent_breaks)}")


if __name__ == "__main__":
    sys.exit(main())
