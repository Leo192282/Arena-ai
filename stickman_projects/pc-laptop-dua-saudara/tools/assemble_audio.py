#!/usr/bin/env python3
"""Gabungkan VO Leo, rapikan hanya jeda/hening, dan buat timing perkiraan dari audio aktual."""
from __future__ import annotations

import json
import sys
import wave
from pathlib import Path

import numpy as np

PROJECT = Path(__file__).resolve().parents[1]
ROOT = PROJECT.parents[1]
SKILL = ROOT / '.claude' / 'skills' / 'creative-aldi-stickman-animation'
sys.path.insert(0, str(SKILL / 'scripts'))
from audio_align import energy_align  # noqa: E402
from timeline import sentences  # noqa: E402

SR = 24000
HOP = int(SR * 0.01)
EDGE = 0.04
GAPS = {2: 0.45, 5: 0.45, 9: 0.50}
SPECIAL = {
    1: [(11.2, 12.3, 0.65)],
    4: [(6.0, 7.1, 0.70)],
    9: [(26.5, 27.7, 0.55), (30.2, 31.3, 0.55)],
}
SCENE_CHUNKS = {1: 1, 2: 2, 3: 4, 4: 5, 5: 7, 6: 8, 7: 9, 8: 10}


def load(path: Path) -> np.ndarray:
    with wave.open(str(path), 'rb') as w:
        assert (w.getnchannels(), w.getsampwidth(), w.getframerate()) == (1, 2, SR)
        return np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').copy()


def activity(a: np.ndarray):
    x = a.astype(np.float32) / 32768.0
    n = len(x) // HOP
    rms = np.sqrt(np.mean(x[:n * HOP].reshape(n, HOP) ** 2, axis=1))
    peak = float(np.max(np.abs(x)))
    active = rms > max(0.0008, peak * 0.025)
    return active


def gaps(a: np.ndarray):
    active = activity(a)
    idx = np.flatnonzero(active)
    if not len(idx):
        raise ValueError('Audio hening')
    first, last = int(idx[0]), int(idx[-1])
    out = []
    i = first
    while i <= last:
        if active[i]:
            i += 1
            continue
        j = i
        while j <= last and not active[j]:
            j += 1
        if (j - i) * 0.01 >= 0.12:
            out.append((i * HOP, j * HOP))
        i = j
    return first * HOP, (last + 1) * HOP, out


def process(a: np.ndarray, number: int):
    first, last, internal = gaps(a)
    keep = int(EDGE * SR)
    start = max(0, first - keep)
    end = min(len(a), last + keep)
    parts = []
    pos = start
    changed = []
    for gs, ge in internal:
        duration = (ge - gs) / SR
        if duration <= 0.35:
            continue
        target = 0.25
        for lo, hi, cap in SPECIAL.get(number, []):
            if gs / SR <= hi and ge / SR >= lo:
                target = cap
                break
        if duration <= target:
            continue
        retain = int(target * SR)
        left = retain // 2
        right = retain - left
        parts.append(a[pos:gs + left])
        parts.append(a[ge - right:ge])
        pos = ge
        changed.append({'start': round(gs / SR, 3), 'end': round(ge / SR, 3), 'kept': target})
    parts.append(a[pos:end])
    out = np.concatenate(parts) if parts else a[start:end].copy()
    if len(out) > 240:
        fade = min(120, len(out) // 4)
        ramp = np.linspace(0, 1, fade, dtype=np.float32)
        out[:fade] = (out[:fade] * ramp).astype(np.int16)
        out[-fade:] = (out[-fade:] * ramp[::-1]).astype(np.int16)
    return out, changed


def write(path: Path, a: np.ndarray):
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(a.astype('<i2').tobytes())


def pcm16(a: np.ndarray):
    x = a.astype(np.float32) / 32768.0
    old = np.arange(len(x), dtype=np.float64)
    new = np.arange(0, len(x), SR / 16000, dtype=np.float64)
    return np.interp(new, old, x).astype(np.float32)


def align(tokens, a: np.ndarray):
    times, meta = energy_align(tokens, pcm16(a))
    return times, meta


def split_1971(a: np.ndarray):
    _, _, found = gaps(a)
    options = [(s, e) for s, e in found if 5.0 <= s / SR <= 7.2 and (e - s) / SR >= 0.35]
    if not options:
        return None
    s, e = max(options, key=lambda p: p[1] - p[0])
    return (s + e) // 2


def save_json(path: Path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def main():
    paragraphs = [p.strip() for p in (PROJECT / 'script.txt').read_text(encoding='utf-8').split('\n\n') if p.strip()]
    assert len(paragraphs) == 8
    s2a, s2b = paragraphs[1].split(' Nggak ada layar', 1)
    s4a, s4b = paragraphs[3].split(' Siapa pun', 1)
    texts = [paragraphs[0], s2a, 'Nggak ada layar' + s2b, paragraphs[2], s4a, 'Siapa pun' + s4b, paragraphs[4], paragraphs[5], paragraphs[6], paragraphs[7]]
    parts = []
    starts = {}
    details = []
    offset = 0
    for n, text in enumerate(texts, 1):
        source = PROJECT / 'audio' / 'chunks' / f'{n:02d}.wav'
        raw = load(source)
        a, changed = process(raw, n)
        starts[n] = offset / SR
        parts.append(a)
        offset += len(a)
        gap = GAPS.get(n, 0.12) if n < len(texts) else 0.0
        if gap:
            silence = np.zeros(int(gap * SR), dtype=np.int16)
            parts.append(silence)
            offset += len(silence)
        details.append({'chunk': n, 'source': str(source.relative_to(PROJECT)), 'start': starts[n], 'duration': len(a) / SR, 'gap_after': gap, 'trimmed_internal_pauses': changed})
    narration = np.concatenate(parts)
    frames = int(np.ceil(len(narration) / SR * 30))
    target_samples = int(round(frames * SR / 30))
    if target_samples > len(narration):
        narration = np.pad(narration, (0, target_samples - len(narration)))
    write(PROJECT / 'audio' / 'narration.wav', narration)

    words = []
    alignment_meta = []
    for n, text in enumerate(texts, 1):
        tokens = text.split()
        raw = load(PROJECT / 'audio' / 'chunks' / f'{n:02d}.wav')
        a, _ = process(raw, n)
        offset = starts[n]
        if n == 4:
            split = split_1971(a)
            marker = next(i for i, token in enumerate(tokens) if token.startswith('1971')) + 1
            if split:
                t1, m1 = align(tokens[:marker], a[:split])
                t2, m2 = align(tokens[marker:], a[split:])
                times = t1 + [(s + split / SR, e + split / SR) for s, e in t2]
                meta = {'parts': [m1, m2], 'manual_anchor': '1971:'}
            else:
                times, meta = align(tokens, a)
        else:
            times, meta = align(tokens, a)
        for token, (s, e) in zip(tokens, times):
            words.append({'i': len(words), 'text': token, 'start': round(offset + s, 3), 'end': round(offset + max(e, s + 0.08), 3), 'estimated': True, 'chunk': n})
        alignment_meta.append({'chunk': n, **meta})

    assert len(words) == len((PROJECT / 'script.txt').read_text(encoding='utf-8').split())
    save_json(PROJECT / 'words.json', words)
    save_json(PROJECT / 'transcript.json', {'language': 'id-ID', 'estimated': True, 'method': 'energy-pauses', 'source': 'audio/narration.wav', 'words': words})
    save_json(PROJECT / 'sentences.json', sentences(words))
    save_json(PROJECT / 'align_meta.json', {'method': 'energy-pauses', 'confidence': 'perkiraan; batas chunk TTS diketahui, timing kata diestimasi dari energi audio dan jeda', 'source': 'audio/narration.wav', 'chunk_alignment': alignment_meta, 'phonetic_tts_only': {'ENIAC': 'E-ni-ak', 'Dynabook': 'Di-na-buk', 'Osborne': 'Oz-born', 'Moggridge': 'Mog-ridj'}})
    save_json(PROJECT / 'audio_manifest.json', {'duration': len(narration) / SR, 'sample_rate': SR, 'channels': 1, 'sample_width': 2, 'chunks': details, 'scene_starts': {str(scene): starts[chunk] for scene, chunk in SCENE_CHUNKS.items()}, 'processing': 'hanya trim hening tepi dan jeda berlebih; tidak ada time-stretch atau perubahan pitch'})
    print(json.dumps({'duration': round(len(narration) / SR, 3), 'words': len(words), 'wpm': round(len(words) / (len(narration) / SR / 60), 1), 'scene_starts': {str(scene): round(starts[chunk], 3) for scene, chunk in SCENE_CHUNKS.items()}}, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
