#!/usr/bin/env python3
"""Bangun caption dan timeline skill dari audio WAV aktual tanpa memerlukan ffprobe."""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[1]
ROOT = PROJECT.parents[1]
SKILL = ROOT / '.claude' / 'skills' / 'creative-aldi-stickman-animation'
sys.path.insert(0, str(SKILL / 'scripts'))
import timeline  # noqa: E402


def norm(text):
    return re.sub(r'[^\w]', '', text.lower())


def find(words, phrase, chunk=None):
    toks = [norm(t) for t in phrase.split() if norm(t)]
    pool = [w for w in words if chunk is None or w.get('chunk') == chunk]
    for i in range(len(pool) - len(toks) + 1):
        if all(norm(pool[i + j]['text']) == t for j, t in enumerate(toks)):
            return pool[i:i + len(toks)]
    raise ValueError(f'Frasa tidak ditemukan: {phrase!r} (chunk {chunk})')


SPECS = [
    (1, 'DUA SAUDARA', 'saudaraan', 1.5),
    (1, 'MESIN SEBESAR KAMAR', 'lebih besar dari kamar', 1.8),
    (2, '1945', '1945', 1.4),
    (2, 'ENIAC', 'ENIAC', 1.5),
    (2, 'SEBESAR RUANGAN', 'sebesar ruangan', 1.6),
    (3, '6 PROGRAMMER', 'enam perempuan matematikawan', 1.8),
    (4, '1971', '1971', 1.4),
    (4, 'INTEL 4004', '4004', 1.6),
    (4, '2.300 TRANSISTOR', '2.300 transistor', 1.7),
    (4, 'MIKROPROSESOR PERTAMA', 'mikroprosesor pertama', 1.8),
    (5, '1981', '1981', 1.4),
    (5, 'IBM 5150', '5150', 1.6),
    (5, 'ARSITEKTUR TERBUKA', 'arsitekturnya terbuka', 1.8),
    (6, 'PC JADI', 'PC jadi', 1.0),
    (6, 'NAMA UMUM', 'nama umum', 1.2),
    (7, 'DYNABOOK', 'Dynabook', 1.5),
    (7, 'OSBORNE 1', 'Osborne 1', 1.6),
    (7, 'GRiD COMPASS', 'GRiD Compass', 1.7),
    (7, 'LAYAR LIPAT PERTAMA', 'layar lipat', 1.8),
    (8, 'PROSESOR', 'prosesor', 1.3),
    (8, 'RAM', 'RAM', 1.2),
    (8, 'SSD', 'SSD', 1.4),
    (8, 'BATERAI', 'baterai', 1.3),
    (8, 'BANYAK ORANG', 'banyak orang', 1.7),
    (9, 'BEDANYA?', 'apa bedanya', 1.4),
    (9, 'PC: LEBIH KUAT', 'performa lebih stabil', 1.7),
    (9, 'LAPTOP: LEBIH BEBAS', 'Laptop bisa dibawa', 1.7),
    (9, 'KELEBIHAN', 'lebih murah', 1.3),
    (9, 'KEKURANGAN', 'Kekurangannya', 1.4),
    (10, 'BUKAN SAINGAN', 'bukan saingan', 1.7),
    (10, 'DUA SAUDARA', 'dua saudara', 1.5),
    (10, 'TERGANTUNG KEBUTUHAN', 'Tergantung lo', 1.8),
]


def main():
    words = json.loads((PROJECT / 'words.json').read_text(encoding='utf-8'))
    manifest = json.loads((PROJECT / 'audio_manifest.json').read_text(encoding='utf-8'))
    captions = []
    for chunk, text, phrase, length in SPECS:
        found = find(words, phrase, chunk)
        captions.append({'text': text, 'start': found[0]['start'], 'end': round(found[0]['start'] + length, 3), 'words': [w['i'] for w in found], 'hl': text in {'1971', '1945', '1981', 'INTEL 4004', 'ARSITEKTUR TERBUKA', 'SSD', 'BUKAN SAINGAN'}})
    captions.sort(key=lambda c: c['start'])
    for a, b in zip(captions, captions[1:]):
        if a['end'] > b['start'] - 0.08:
            a['end'] = round(max(a['start'] + 0.15, b['start'] - 0.08), 3)
    (PROJECT / 'captions.json').write_text(json.dumps(captions, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    timeline.media_duration = lambda _: float(manifest['duration'])
    tl = timeline.build_timeline(PROJECT)
    print(json.dumps({'duration': tl['duration'], 'frames': tl['totalFrames'], 'scenes': [(s['id'], s['start'], s['end']) for s in tl['scenes']], 'captions': len(captions)}, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
