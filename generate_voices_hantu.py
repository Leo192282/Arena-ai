#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
generate_voices_hantu.py — Dubbing 22 dialog "HANTU SEKOLAH JAM 12 MALAM" dengan Edge TTS
(per gaya suara karakter), di-mix ke build/hantu_audio.wav pada timestamp dialog.

Dijalankan dari mesin yang bisa mengakses Microsoft TTS (mis. GitHub Actions / laptop sendiri):
    pip install edge-tts
    python3 generate_voices_hantu.py

Output:
    build/hantu_voices/vo_01.mp3 ... vo_22.mp3   (V)
    build/hantu_audio.wav                        (BGM+SFX diregenerasi lalu + VO di-mix pada waktunya)
"""
import asyncio
import json
import subprocess
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent
BUILD = ROOT / "build"
VO_DIR = BUILD / "hantu_voices"
SR = 48000

# ---------------------------------------------------------------- 22 dialog + waktu (frame @30fps)
DIALOG = [
    (100, 145, "SHADOW", "...Akhirnya ada yang datang."),
    (160, 230, "LUNA", "Bibi, kamu kenapa dari tadi murung?"),
    (240, 330, "BIBI", "Teddy aku ketinggalan di kelas... hiks."),
    (340, 400, "DIMAS", "Hah?! Sekarang? Jam 12 malam?!"),
    (410, 480, "RAKA", "Teddy itu penting buat Bibi. Kita ambil sekarang."),
    (490, 560, "ZANE", "Santai. Gue pakai kacamata hitam, anti takut."),
    (570, 630, "KAEL", "Di tempat gelap malah gak kelihatan, Zane."),
    (640, 710, "MIKA", "Aku rekam ya! Konten malam nih!"),
    (1050, 1130, "NANA", "Ssst... kalian dengar? Ada suara langkah..."),
    (1140, 1195, "NOEL", "Kok lampunya kedip-kedip sendiri?"),
    (1380, 1440, "DIMAS", "AAAA! ADA HANTUUU!"),
    (1450, 1510, "KAEL", "Mundur! Aku di depan."),
    (1560, 1620, "RAKA", "Tunggu... dia nggak menyerang."),
    (1630, 1720, "SHADOW", "...Ini punya siapa?"),
    (1730, 1790, "BIBI", "TEDDY AKU!!"),
    (1860, 1940, "SHADOW", "Tadi siang jatuh di tangga. Aku Penjaga Malam, bukan hantu."),
    (1950, 2020, "DIMAS", "Terus kenapa matamu menyala?!"),
    (2030, 2090, "SHADOW", "...Itu senter. Baterainya bocor."),
    (2100, 2190, "LUNA", "Zane, coba buka kacamata kamu."),
    (2200, 2270, "ZANE", "...Pantesan dari tadi gelap banget."),
    (2290, 2350, "MIKA", "Konten aman! Nggak ada hantu!"),
    (2420, 2500, "SHADOW", "Besok jangan ketinggalan lagi ya... atau kusimpan."),
]

# gaya suara per karakter (Edge TTS voice + rate/pitch)
VOICE = {
    "RAKA":   ("id-ID-ArdiNeural", "+0%",  "+0Hz"),
    "LUNA":   ("id-ID-GadisNeural", "-2%", "+0Hz"),
    "KAEL":   ("id-ID-ArdiNeural", "+6%",  "-2Hz"),
    "MIKA":   ("id-ID-GadisNeural", "+12%", "+6Hz"),
    "ZANE":   ("id-ID-ArdiNeural", "+2%",  "+2Hz"),
    "SHADOW": ("id-ID-ArdiNeural", "-8%",  "-6Hz"),
    "NANA":   ("id-ID-GadisNeural", "+4%", "+2Hz"),
    "DIMAS":  ("id-ID-ArdiNeural", "+10%", "+6Hz"),
    "NOEL":   ("id-ID-ArdiNeural", "-3%",  "-2Hz"),
    "BIBI":   ("id-ID-GadisNeural", "+3%", "+4Hz"),
}
# pitch ekstra via rubberband (biar tiap karakter beda sedikit): rasio = 2**(semit/12)
SEMITONE = {"RAKA": 0.0, "LUNA": 1.0, "KAEL": -2.0, "MIKA": 2.0, "ZANE": 0.5,
            "SHADOW": -3.0, "NANA": 3.0, "DIMAS": 1.5, "NOEL": -1.0, "BIBI": 2.5}
EMO_TEXT = {
    100: "berbisik misterius", 160: "lembut prihatin", 240: "sedih terisak", 340: "panik kaget",
    410: "tenang tegas", 490: "santai sok cool", 570: "mengejek santai", 640: "heboh semangat",
    1050: "berbisik tegang", 1140: "heran", 1380: "teriak histeris", 1450: "tegas", 1560: "waspada",
    1630: "dingin bertanya", 1730: "gembira melompat", 1860: "kalem ramah", 1950: "heran takut",
    2030: "santai malu", 2100: "menasihati", 2200: "kesadaran bodoh", 2290: "lega heboh",
    2420: "mengancam bercanda",
}


def ff() -> str:
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return "ffmpeg"


async def synth(idx, who, text, voice, rate, pitch, out_mp3):
    import edge_tts
    com = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
    await asyncio.wait_for(com.save(str(out_mp3)), timeout=45)


def ensure_voices(force=False):
    VO_DIR.mkdir(parents=True, exist_ok=True)
    for i, (a, b, who, text) in enumerate(DIALOG, 1):
        mp3 = VO_DIR / ("vo_%02d.mp3" % i)
        if mp3.exists() and mp3.stat().st_size > 1000 and not force:
            continue
        voice, rate, pitch = VOICE[who]
        last = None
        for attempt in range(3):
            try:
                asyncio.run(synth(i, who, text, voice, rate, pitch, mp3))
                if mp3.exists() and mp3.stat().st_size > 1000:
                    break
            except Exception as e:
                last = e
                import time
                time.sleep(1.0)
        if not mp3.exists() or mp3.stat().st_size <= 1000:
            print("[GAGAL VO]", i, who, repr(last)[:80])
        else:
            print("[VO %02d] %-7s %s (%s %s %s)" % (i, who, text[:40], voice, rate, pitch))
    return VO_DIR


def wav_duration(p):
    with wave.open(str(p)) as w:
        return w.getnframes() / float(w.getframerate())


def to_wav(mp3, wav, semitones=0.0):
    """trim hening + (opsional) pitch shift via rubberband -> 48k mono s16"""
    af = ["silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02",
          "areverse", "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02", "areverse"]
    if abs(semitones) > 0.01:
        ratio = 2.0 ** (semitones / 12.0)
        af.append("rubberband=pitch=%.4f:tempo=1.0:formant=preserved" % ratio)
    af += ["aresample=%d" % SR, "aformat=sample_fmts=s16:channel_layouts=mono"]
    subprocess.run([ff(), "-y", "-hide_banner", "-loglevel", "error", "-i", str(mp3),
                    "-af", ",".join(af), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(wav)], check=True)


def load_mono(p):
    with wave.open(str(p)) as w:
        d = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
        if w.getnchannels() > 1:
            d = d.reshape(-1, w.getnchannels()).mean(axis=1)
        return d, w.getframerate()


def mix_into(master_wav, vo_wavs, offsets):
    """master_wav: path wav stereo 48k (BGM+SFX). vo_wavs: list (path, t0_detik, gain) - dipotong bila lewat slot."""
    m, sr = load_mono(master_wav)
    with wave.open(str(master_wav)) as w:
        ch = w.getnchannels()
        raw = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
        st = raw.reshape(-1, ch) if ch > 1 else np.stack([raw, raw], axis=1)
    for (vp, t0, gain, max_dur) in vo_wavs:
        v, vsr = load_mono(vp)
        if vsr != sr:
            # resample linier sederhana
            k = sr / float(vsr)
            xi = np.arange(0, len(v), k)
            v = np.interp(xi, np.arange(len(v)), v).astype(np.float32)
        if max_dur and len(v) / sr > max_dur:
            v = v[:int(max_dur * sr)]
        i0 = int(t0 * sr)
        n = min(len(v), len(st) - i0)
        if n <= 0:
            continue
        st[i0:i0 + n, 0] += v[:n] * gain
        st[i0:i0 + n, 1] += v[:n] * gain
    peak = np.abs(st).max()
    if peak > 0.98:
        st = st / peak * 0.96
    with wave.open(str(master_wav), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(st, -1, 1) * 32767).astype(np.int16).tobytes())


def fit_voices(plan):
    """percepat VO yang lebih panjang dari slotnya (atempo maks 1.45) supaya tidak terpotong."""
    ffx = ff()
    for p in plan:
        wav = VO_DIR / p["wav"]
        dur = wav_duration(wav)
        slot = p["slot"]
        if dur > slot * 0.98:
            tempo = min(1.60, dur / slot)
            tmp = VO_DIR / "_fit.wav"
            subprocess.run([ffx, "-y", "-hide_banner", "-loglevel", "error", "-i", str(wav),
                            "-af", "atempo=%.4f,aresample=%d" % (tempo, SR),
                            "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(tmp)], check=True)
            wav.write_bytes(tmp.read_bytes())
            tmp.unlink()
            p["dur"] = round(wav_duration(wav), 3)
            p["tempo"] = round(tempo, 3)
        p["slot"] = slot
    return plan


def mix_only():
    """pakai VO wav yang sudah ada (mis. hasil workflow) -> fit ke slot -> mix ulang BGM+SFX."""
    import json as _json
    JP = VO_DIR / "voices.json"
    plan = _json.loads(JP.read_text(encoding="utf-8"))
    plan = fit_voices(plan)
    JP.write_text(_json.dumps(plan, ensure_ascii=False, indent=1), encoding="utf-8")
    subprocess.run(["python3", str(ROOT / "generate_audio_hantu.py")], check=True)
    mix_into(BUILD / "hantu_audio.wav",
             [(str(VO_DIR / p["wav"]), p["t0"], 0.95, p["slot"] + 0.25) for p in plan], None)
    print("[MIX-ONLY] %d VO -> %s" % (len(plan), BUILD / "hantu_audio.wav"))


def main():
    if "--mix-only" in __import__("sys").argv:
        return mix_only()
    ensure_voices(force="--force" in __import__("sys").argv)
    tmp_wav = VO_DIR / "_tmp.wav"
    plan = []
    for i, (a, b, who, text) in enumerate(DIALOG, 1):
        mp3 = VO_DIR / ("vo_%02d.mp3" % i)
        if not mp3.exists() or mp3.stat().st_size <= 1000:
            continue
        to_wav(mp3, tmp_wav, SEMITONE[who])
        final_wav = VO_DIR / ("vo_%02d.wav" % i)
        final_wav.write_bytes(tmp_wav.read_bytes())
        dur = wav_duration(final_wav)
        t0 = a / 30.0 + 0.05
        slot = (b - a) / 30.0 + 0.35
        plan.append(dict(i=i, who=who, text=text, wav=str(final_wav.name), t0=round(t0, 3),
                         slot=round(slot, 3), dur=round(dur, 3), emosi=EMO_TEXT.get(a, "")))
    (VO_DIR / "voices.json").write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding="utf-8")
    plan = fit_voices(plan)
    (VO_DIR / "voices.json").write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding="utf-8")
    # regenerate BGM+SFX lalu mix VO
    subprocess.run(["python3", str(ROOT / "generate_audio_hantu.py")], check=True)
    mix_into(BUILD / "hantu_audio.wav",
             [(str(VO_DIR / p["wav"]), p["t0"], 0.95, p["slot"] + 0.25) for p in plan], None)
    print("[MIX] %d VO dimix ke %s" % (len(plan), BUILD / "hantu_audio.wav"))
    if tmp_wav.exists():
        tmp_wav.unlink()


if __name__ == "__main__":
    main()
