#!/usr/bin/env python3
"""Caption yang lebih tenang: 1–3 kata, durasi tampil minimum, tidak melewati hening panjang."""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

P = Path(__file__).resolve().parent.parent
MAX_WORDS = 3
MAX_CHARS = 22
MIN_DUR = 0.55      # detik tampil minimum
HOLD = 0.38         # tambahan diam setelah kata terakhir (bila ada ruang)
END_P = re.compile(r"[.!?…][\"')]*$")
SOFT_P = re.compile(r"[,;:][\"')]*$")


def main() -> int:
    words = json.loads((P / "words.json").read_text())
    chunks, cur = [], []

    def flush():
        if cur:
            chunks.append({"text": " ".join(w["text"] for w in cur), "start": cur[0]["start"],
                           "lastEnd": cur[-1]["end"], "words": [w["i"] for w in cur]})
            cur.clear()

    for w in words:
        t = w["text"]
        if cur:
            joined = " ".join(x["text"] for x in cur) + " " + t
            if (len(cur) >= MAX_WORDS or len(joined) > MAX_CHARS
                    or w["start"] - cur[-1]["end"] > 0.30):
                flush()
        cur.append(w)
        if END_P.search(t) or SOFT_P.search(t) or len(t) >= 11:
            flush()
    flush()

    # gabung chunk yang terlalu pendek ke tetangga terdekat
    def dur(c):
        return c["lastEnd"] - c["start"]

    merged = True
    while merged:
        merged = False
        for i, c in enumerate(chunks):
            if dur(c) >= MIN_DUR:
                continue
            # coba gabung ke kanan dulu
            for j in (i + 1, i - 1):
                if 0 <= j < len(chunks):
                    cand = chunks[j]
                    text = (c["text"] + " " + cand["text"]) if j > i else (cand["text"] + " " + c["text"])
                    if len(text) <= MAX_CHARS + 8 and len(text.split()) <= MAX_WORDS:
                        new = {"text": text, "start": min(c["start"], cand["start"]),
                               "lastEnd": max(c["lastEnd"], cand["lastEnd"]),
                               "words": sorted(set(c["words"] + cand["words"]))}
                        chunks[min(i, j)] = new
                        chunks.pop(max(i, j))
                        merged = True
                        break
            if merged:
                break

    for i, c in enumerate(chunks):
        nxt = chunks[i + 1]["start"] if i + 1 < len(chunks) else c["lastEnd"] + 0.5
        end = min(nxt, c["lastEnd"] + HOLD)
        if end - c["start"] < MIN_DUR:
            end = min(nxt - 0.02, c["start"] + MIN_DUR)
        c["end"] = round(max(c["lastEnd"], end), 3)
        c["start"] = round(c["start"], 3)
        del c["lastEnd"]

    # caption yang masih terlalu pendek: pinjam waktu dari ekor caption sebelumnya
    for i, c in enumerate(chunks):
        d = c["end"] - c["start"]
        if d >= MIN_DUR or i == 0:
            continue
        prev = chunks[i - 1]
        room = (prev["end"] - prev["start"]) - MIN_DUR
        take = min(MIN_DUR - d, max(0.0, room), 0.40)
        if take > 0.02:
            c["start"] = round(c["start"] - take, 3)
            prev["end"] = c["start"]

    (P / "captions.json").write_text(json.dumps(chunks, ensure_ascii=False, indent=1))
    ds = [c["end"] - c["start"] for c in chunks]
    print(f"OK {len(chunks)} caption | median {sorted(ds)[len(ds)//2]:.2f}s | min {min(ds):.2f}s | <0.5s: {sum(1 for d in ds if d < 0.5)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
