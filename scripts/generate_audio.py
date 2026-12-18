#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
generate_audio.py — "Obby Tersusah Demi 1 Hal" (Budi & Riko)

Menghasilkan:
  build/audio/*.wav|mp3      -> potongan VO per segmen
  build/timeline.json        -> timing akurat per adegan (startFrame / durationInFrames / totalFrames)
  build/subtitles.ass        -> subtitle gaya YouTube Shorts (putih + pop kuning)
  build/master_audio.wav     -> VO + BGM + SFX, sudah di-mastering ala YouTube Shorts

Urutan mesin TTS (otomatis, yang pertama berhasil dipakai):
  1. edge-tts  (id-ID-ArdiNeural)  -> kualitas terbaik, butuh internet
  2. piper     (model id_ID-news_tts-medium.onnx, otomatis di-download bila belum ada)
  3. espeak-ng (espeakng-loader)   -> offline, kualitas robotik
  4. cache     (build/audio/vo_cache/*.wav bila sudah pernah dibuat)

FFmpeg dicari dari PATH, atau dari paket python `imageio-ffmpeg`.
Hanya memakai stdlib + ffmpeg (numpy/edge_tts/piper bersifat opsional).
"""

from __future__ import annotations

import asyncio
import array
import json
import math
import os
import random
import shutil
import struct
import subprocess
import sys
import wave
from pathlib import Path

# --------------------------------------------------------------------------------------
# PATH
# --------------------------------------------------------------------------------------
ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "build"
AUDIO = BUILD / "audio"
CACHE = AUDIO / "vo_cache"

# versi/pengaturan suara -> dipakai untuk nama file cache VO (ganti suara = regenerasi)
VOICE_CACHE_KEY = "pria_shorts_v2"
OUT = ROOT / "out"

for _p in (BUILD, AUDIO, CACHE, OUT):
    _p.mkdir(parents=True, exist_ok=True)

FPS = 30
VOICE_EDGE = "id-ID-ArdiNeural"
SR = 48000  # sample rate kerja (48 kHz mono -> stereo saat mastering)

# --------------------------------------------------------------------------------------
# NASKAH 7 ADEGAN  (gaya emosi -> rate / pitch ala YouTuber Shorts)
# --------------------------------------------------------------------------------------
# -- SUARA: laki-laki "ala video Shorts YouTube" --
# Model TTS lokal (piper id_ID-news_tts-medium) adalah suara PEREMPUAN dengan F0 ±260 Hz
# (terukur). Supaya jadi narator pria yang nyaring & bertenaga:
#   1) pitch diturunkan ±1 oktaf (rasio 0.48-0.54) dengan rubberband (formant dipertahankan
#      = "formant=preserved", jadi tetap terdengar pria natural, bukan chipmunk/robot),
#   2) sedikit "rasa iklan": kompresi lembut (acompressor) + presence boost 3 kHz (treble)
#      + bass hangat 110 Hz, lalu normalisasi.
# Semua angka ada di STYLES / MALE_VOICE supaya gampang disetel ulang.
MALE_VOICE = dict(
    pitch_f0=150.0,     # F0 target narator pria MENENGAH-MUDA (Hz). 132 = berat, 150 = ringan.
    formant="preserved",  # rubberband: 'preserved' (pria natural) | 'shifted' (lebih chipmunk)
)

STYLES = {
    # rate/pitch = perubahan kecil per adegan untuk Edge TTS (id-ID-ArdiNeural, pria).
    #   hook/action/shout  -> sedikit lebih cepat & sedikit lebih tinggi (semangat)
    #   suspense/admin     -> sedikit lebih pelan & lebih rendah (tenang / santai)
    #            rate%  pitch(Hz)  base_f0(source)  espeak_rate  espeak_pitch
    "hook":     dict(rate=8,  pitch=2,  f0=115.0, esp_r=190, esp_p=55),
    "story":    dict(rate=5,  pitch=0,  f0=115.0, esp_r=175, esp_p=48),
    "action":   dict(rate=12, pitch=3,  f0=118.0, esp_r=205, esp_p=60),
    "suspense": dict(rate=-2, pitch=-2, f0=112.0, esp_r=150, esp_p=40),
    "shout":    dict(rate=14, pitch=5,  f0=122.0, esp_r=215, esp_p=68),
    "admin":    dict(rate=-3, pitch=-3, f0=106.0, esp_r=140, esp_p=26),
}


# "rasa iklan / Shorts": kompresi ringan + kejelasan + bass hangat
MALE_POLISH_AF = [
    "acompressor=threshold=-18dB:ratio=2.5:attack=6:release=120",
    "equalizer=f=110:t=q:w=1.0:g=1.0",     # bass hangat (ringan saja)
    "equalizer=f=3000:t=q:w=1.2:g=2.0",    # presence / kejelasan
    "treble=g=1.5:f=6500",
    "alimiter=limit=0.95",
]


def male_pitch_ratio(style: dict) -> float:
    """Rasio pitch untuk mengubah suara sumber (F0 ±260 Hz) menjadi narator pria.
    Semua gaya diskalakan dengan rasio dasar yang sama (MALE_VOICE['pitch_f0'] / 260);
    `style['pitch']` (Hz) dipakai sebagai variasi kecil antar-gaya (ikut dikonversi)."""
    base = MALE_VOICE["pitch_f0"] / 260.0
    return max(0.40, min(0.72, base + style["pitch"] / 260.0))

SCENES = [
    dict(
        id=1, name="obby_reveal", pause=0.35,
        segments=[
            ("hook",  "Budi baru aja bangun... dan langsung nemuin Obby paling gila sedunia!"),
            ("story", "Di bawahnya lautan lava menyala, dan di ujung sana ada peti emas bertuliskan: Hadiah Rahasia!"),
        ],
        beats={"budi_jump": (0, 0.08), "budi_point": (1, 0.80)},
    ),
    dict(
        id=2, name="slippery_block", pause=0.35,
        segments=[
            ("action", "Demi hadiah itu, Budi langsung nekat lari! Baru injak balok pertama... eh, licin banget!"),
            ("shout",  "Dia hampir nyemplung sambil gaya balet dadakan!"),
        ],
        beats={"run_start": (0, 0.0), "slip": (0, 0.80), "ballet": (1, 0.06)},
    ),
    dict(
        id=3, name="giant_hammers", pause=0.35,
        segments=[
            ("story",  "Belum selesai! Muncul dua palu raksasa yang berayun secepat kilat!"),
            ("action", "Budi langsung pasang mode ninja... nunduk... lompat... Wush! Hampir aja kepalanya gepeng!"),
        ],
        beats={"run_start": (1, 0.0), "duck": (1, 0.34), "jump": (1, 0.62), "whoosh": (1, 0.74)},
    ),
    dict(
        id=4, name="thin_bridge", pause=0.45,
        segments=[
            ("suspense", "Tinggal satu rintangan lagi: jembatan setipis lidi! Keringat dingin Budi bercucuran."),
            ("suspense", "Satu langkah... dua langkah... jangan lihat ke bawah, jangan lihat ke bawah!"),
        ],
        beats={"walk_start": (0, 0.0), "sweat": (0, 0.55), "wobble": (1, 0.10)},
    ),
    dict(
        id=5, name="golden_chest", pause=0.45,
        segments=[
            ("hook",  "Akhirnya! Budi melompat dramatis dan mendarat mulus di depan peti emas!"),
            ("story", "Dengan penuh haru, dia buka tutupnya... pasti isinya sejuta koin nih!"),
        ],
        beats={"jump": (0, 0.30), "land": (0, 0.62), "open": (1, 0.66)},
    ),
    dict(
        id=6, name="remote_twist", pause=0.45,
        segments=[
            ("suspense", "Tunggu dulu... kok isinya cuma... remote TV?!"),
            ("hook",     "Tiba-tiba semua lampu menyala, lava di bawah langsung mati... dan berubah jadi karpet ruang tamu!"),
        ],
        beats={"lift_remote": (0, 0.05), "switch": (1, 0.18)},
    ),
    dict(
        id=7, name="admin_riko", pause=1.40,
        segments=[
            ("story", "Ternyata di sebelah peti, Riko si Admin lagi santai rebahan di sofa!"),
            ("admin", "Wah, makasih ya Budi udah mau ambilin remote TV-ku... soalnya aku mager banget bangun."),
            ("shout", "Mendengar itu, Budi nggak bisa berkata-kata... dan langsung pingsan!"),
        ],
        beats={"riko_wave": (0, 0.45), "freeze": (2, 0.0), "fall": (2, 0.52), "oof": (2, 0.72)},
    ),
]

TARGET_MIN, TARGET_MAX = 58.0, 66.0
INTRO_DELAY = 0.15     # hening sebelum suara pertama
SEG_GAP = 0.16         # jeda antar segmen dalam satu adegan

# --------------------------------------------------------------------------------------
# FFMPEG
# --------------------------------------------------------------------------------------
def find_ffmpeg() -> str:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg  # type: ignore
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        pass
    raise RuntimeError("FFmpeg tidak ditemukan. Install ffmpeg atau `pip install imageio-ffmpeg`.")


FFMPEG = find_ffmpeg()


def ffmpeg_has_filter(name: str) -> bool:
    try:
        out = subprocess.run([FFMPEG, "-hide_banner", "-filters"], capture_output=True, text=True, timeout=30).stdout
        return (" " + name + " ") in out
    except Exception:
        return False


HAS_RUBBERBAND = ffmpeg_has_filter("rubberband")


def run(cmd, timeout=600):
    p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    if p.returncode != 0:
        raise RuntimeError("cmd gagal: %s\n%s" % (" ".join(map(str, cmd[:12])), p.stderr[-1500:]))
    return p


def wav_duration(path: Path) -> float:
    try:
        with wave.open(str(path), "rb") as w:
            return w.getnframes() / float(w.getframerate())
    except Exception:
        out = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path)], capture_output=True, text=True).stderr
        for line in out.splitlines():
            if "Duration:" in line:
                t = line.split("Duration:")[1].split(",")[0].strip()
                h, m, s = t.split(":")
                return int(h) * 3600 + int(m) * 60 + float(s)
        return 0.0


# --------------------------------------------------------------------------------------
# TTS ENGINES
# --------------------------------------------------------------------------------------
def edge_tts_available() -> bool:
    """Cek edge-tts: paket ada DAN endpoint Microsoft bisa di-TLS-handshake.
    (TCP connect saja tidak cukup: di beberapa jaringan TCP nyambung tapi TLS di-reset.)"""
    try:
        import edge_tts  # noqa: F401
    except Exception:
        return False
    import socket, ssl
    try:
        ctx = ssl.create_default_context()
        raw = socket.create_connection(("speech.platform.bing.com", 443), timeout=4.0)
        raw.settimeout(4.0)
        ss = ctx.wrap_socket(raw, server_hostname="speech.platform.bing.com")
        ss.close()
        return True
    except Exception as e:
        print("  [edge] endpoint tidak bisa dihubungi (%s) -> fallback" % str(e)[:60])
        return False


def synth_edge(text: str, style: dict, out_mp3: Path) -> None:
    """Microsoft Edge TTS — suara laki-laki Indonesia `id-ID-ArdiNeural`.
    rate/pitch diubah sedikit per adegan sesuai STYLES (mis. hook +14%/+6Hz, admin -4%/-8Hz)."""
    import edge_tts

    async def _go():
        com = edge_tts.Communicate(
            text, VOICE_EDGE,
            rate="%+d%%" % style["rate"],
            pitch="%+dHz" % style["pitch"],
            volume="+0%",
        )
        await asyncio.wait_for(com.save(str(out_mp3)), timeout=30)

    last = None
    for attempt in range(3):
        try:
            asyncio.run(_go())
            if out_mp3.exists() and out_mp3.stat().st_size > 500:
                return
        except Exception as e:
            last = e
            import time
            time.sleep(0.8 * (attempt + 1))
    if last is not None:
        raise last


def polish_wav(src: Path, dst: Path, use_polish: bool = True):
    """Trim hening + (opsional) rantai 'rasa iklan Shorts' -> WAV 48k mono.
    Untuk Edge TTS (ArdiNeural sudah pria) kita hanya menambah kompresi/EQ ringan,
    TIDAK menurunkan pitch seperti jalur Piper (yang sumbernya suara perempuan)."""
    af = [TRIM_AF]
    if use_polish:
        af += MALE_POLISH_AF
    af += ["aresample=%d" % SR, "aformat=sample_fmts=s16:channel_layouts=mono"]
    run([FFMPEG, "-y", "-hide_banner", "-loglevel", "error", "-i", str(src),
         "-af", ",".join(af), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(dst)])


PIPER_MODEL_CANDIDATES = [
    BUILD / "models" / "id_ID-news_tts-medium.onnx",
    Path(os.environ.get("PIPER_MODEL", "")) if os.environ.get("PIPER_MODEL") else None,
    Path("/tmp/piper_voice/id_ID-news_tts-medium.onnx"),
]
PIPER_REMOTE = [
    ("https://raw.githubusercontent.com/Franklnir/AI-chatbot-voice-asisten-laptop/main/piper/id_ID-news_tts-medium.onnx",
     "id_ID-news_tts-medium.onnx"),
    ("https://raw.githubusercontent.com/Franklnir/AI-chatbot-voice-asisten-laptop/main/piper/id_ID-news_tts-medium.onnx.json",
     "id_ID-news_tts-medium.onnx.json"),
]


def piper_model_path():
    for c in PIPER_MODEL_CANDIDATES:
        if c and Path(c).exists():
            return Path(c)
    return None


_piper_voice = None


def get_piper_voice():
    global _piper_voice
    if _piper_voice is not None:
        return _piper_voice
    mp = piper_model_path()
    if mp is None:
        # coba unduh sekali (model TTS, bukan aset Blender)
        try:
            import urllib.request
            (BUILD / "models").mkdir(parents=True, exist_ok=True)
            for url, name in PIPER_REMOTE:
                dst = BUILD / "models" / name
                if not dst.exists():
                    print("  [piper] mengunduh model %s ..." % name)
                    urllib.request.urlretrieve(url, dst)
            mp = BUILD / "models" / "id_ID-news_tts-medium.onnx"
        except Exception as e:
            print("  [piper] model tidak tersedia:", e)
            return None
    try:
        try:
            from piper import PiperVoice  # type: ignore
        except Exception:
            from piper_tts import PiperVoice  # type: ignore
        _piper_voice = PiperVoice.load(str(mp), config_path=str(mp) + ".json")
        print("  [piper] model aktif:", mp)
        return _piper_voice
    except Exception as e:
        print("  [piper] gagal memuat:", e)
        return None


def synth_piper(text: str, style: dict, out_wav: Path) -> bool:
    """Piper neural TTS (id_ID) -> WAV 48k mono yang sudah di-pitch/tempo sesuai gaya."""
    voice = get_piper_voice()
    if voice is None:
        return False
    length_scale = 1.0 / (1.0 + style["rate"] / 100.0)
    tmp = out_wav.with_suffix(".raw.wav")
    try:
        try:
            from piper.config import SynthesisConfig  # type: ignore
            cfg = SynthesisConfig(length_scale=length_scale, noise_scale=0.667, noise_w_scale=0.8)
            with wave.open(str(tmp), "wb") as w:
                voice.synthesize_wav(text, w, syn_config=cfg)
        except Exception:
            with wave.open(str(tmp), "wb") as w:
                voice.synthesize_wav(text, w)
    except Exception as e:
        print("  [piper] synth gagal:", e)
        return False
    if not tmp.exists() or tmp.stat().st_size < 1000:
        return False
    # pitch & tempo presisi pakai ffmpeg (rubberband bila ada) -> suara pria ala Shorts
    ratio = male_pitch_ratio(style)
    tempo = 1.0 + style["rate"] / 100.0
    af = []
    if HAS_RUBBERBAND:
        af.append("rubberband=pitch=%.4f:tempo=%.4f:formant=%s" % (
            ratio, tempo, MALE_VOICE.get("formant", "preserved")))
    else:
        af.append("asetrate=%d" % int(22050 * ratio))
        af.append("aresample=48000")
        af.append("atempo=%.4f" % max(0.5, min(2.0, tempo / ratio)))
    af += MALE_POLISH_AF
    af += ["aresample=%d" % SR, "aformat=sample_fmts=s16:channel_layouts=mono"]
    run([FFMPEG, "-y", "-hide_banner", "-loglevel", "error", "-i", str(tmp),
         "-af", ",".join(af), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(out_wav)])
    tmp.unlink(missing_ok=True)
    return out_wav.exists() and out_wav.stat().st_size > 1000


_espeak_lib = None


def synth_espeak(text: str, style: dict, out_wav: Path) -> bool:
    """Fallback offline: espeak-ng lewat espeakng-loader (bila terpasang)."""
    global _espeak_lib
    try:
        import ctypes
        import espeakng_loader  # type: ignore
        lib = ctypes.CDLL(espeakng_loader.get_library_path())
        data = espeakng_loader.get_data_path()
        lib.espeak_Initialize.restype = ctypes.c_int
        lib.espeak_Initialize.argtypes = [ctypes.c_int, ctypes.c_int, ctypes.c_char_p, ctypes.c_int]
        rate = lib.espeak_Initialize(1, 0, data.encode(), 0)  # AUDIO_OUTPUT_RETRIEVAL
        lib.espeak_SetVoiceByName.argtypes = [ctypes.c_char_p]
        lib.espeak_SetVoiceByName(b"id")
        lib.espeak_SetParameter.argtypes = [ctypes.c_int, ctypes.c_int, ctypes.c_int]
        # 1=RATE (words/min), 3=PITCH (0-99)
        lib.espeak_SetParameter(1, style["esp_r"], 0)
        lib.espeak_SetParameter(3, style["esp_p"], 0)
        chunks = []
        CB = ctypes.CFUNCTYPE(ctypes.c_int, ctypes.POINTER(ctypes.c_short), ctypes.c_int, ctypes.c_void_p)

        def _cb(wav, n, ev):
            if n > 0:
                chunks.append(ctypes.string_at(wav, n * 2))
            return 0

        cb = CB(_cb)
        lib.espeak_SetSynthCallback.argtypes = [CB]
        lib.espeak_SetSynthCallback(cb)
        lib.espeak_Synth.argtypes = [ctypes.c_char_p, ctypes.c_size_t, ctypes.c_uint, ctypes.c_int,
                                     ctypes.c_uint, ctypes.c_uint, ctypes.c_void_p, ctypes.c_void_p]
        lib.espeak_Synth.restype = ctypes.c_int
        lib.espeak_Synth(text.encode("utf-8"), 0, 0, 0, 0, 1, None, None)
        pcm = b"".join(chunks)
        if not pcm:
            return False
        tmp = out_wav.with_suffix(".raw.wav")
        with wave.open(str(tmp), "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(rate)
            w.writeframes(pcm)
        run([FFMPEG, "-y", "-hide_banner", "-loglevel", "error", "-i", str(tmp),
             "-af", "aresample=%d" % SR, "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(out_wav)])
        tmp.unlink(missing_ok=True)
        return out_wav.exists() and out_wav.stat().st_size > 1000
    except Exception as e:
        print("  [espeak] gagal:", e)
        return False


# --------------------------------------------------------------------------------------
# PER-SEGMEN: synth + trim hening + normalisasi ringan -> WAV 48k mono
# --------------------------------------------------------------------------------------
TRIM_AF = (
    "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.03:detection=peak,"
    "areverse,"
    "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.06:detection=peak,"
    "areverse"
)


def trim_to_wav(src: Path, dst: Path):
    run([FFMPEG, "-y", "-hide_banner", "-loglevel", "error", "-i", str(src),
         "-af", TRIM_AF + ",aresample=%d" % SR + ",aformat=sample_fmts=s16:channel_layouts=mono",
         "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(dst)])


def build_segment(idx: int, scene_id: int, seg_i: int, style_key: str, text: str, engine: str):
    """Sintesis 1 segmen VO. Mengembalikan (Path|None, nama_mesin)."""
    wav_out = AUDIO / ("vo_s%02d_%d.wav" % (scene_id, seg_i))
    raw_mp3 = AUDIO / ("raw_s%02d_%d.mp3" % (scene_id, seg_i))
    raw_wav = AUDIO / ("raw_s%02d_%d.wav" % (scene_id, seg_i))
    cache_key = "%s_%s" % (VOICE_CACHE_KEY, engine)
    cached = CACHE / ("vo_s%02d_%d_%s.wav" % (scene_id, seg_i, cache_key))
    if wav_out.exists() and cached.exists() and wav_out.stat().st_size == cached.stat().st_size \
            and wav_out.read_bytes() == cached.read_bytes():
        return wav_out, "cache"
    style = STYLES[style_key]

    # 1) edge-tts (utama): id-ID-ArdiNeural — pria Indonesia, rate/pitch per adegan
    if engine == "edge":
        try:
            synth_edge(text, style, raw_mp3)
            if raw_mp3.exists() and raw_mp3.stat().st_size > 500:
                polish_wav(raw_mp3, wav_out, use_polish=True)
                raw_mp3.unlink(missing_ok=True)
                if wav_duration(wav_out) > 0.3:
                    return wav_out, "edge"
        except Exception as e:
            print("  [edge] gagal (%s) -> fallback" % str(e)[:70])
        raw_mp3.unlink(missing_ok=True)

    # 2) piper (neural lokal)
    if engine in ("edge", "piper"):
        if synth_piper(text, style, raw_wav):
            trim_to_wav(raw_wav, wav_out)
            raw_wav.unlink(missing_ok=True)
            if wav_duration(wav_out) > 0.3:
                return wav_out, "piper"
        raw_wav.unlink(missing_ok=True)

    # 3) espeak-ng (offline, robotik)
    if synth_espeak(text, style, raw_wav):
        trim_to_wav(raw_wav, wav_out)
        raw_wav.unlink(missing_ok=True)
        if wav_duration(wav_out) > 0.3:
            return wav_out, "espeak"
    raw_wav.unlink(missing_ok=True)

    if wav_out.exists():
        return wav_out, "cache"
    return None, "none"


def detect_engine() -> str:
    if "--no-edge" not in sys.argv and edge_tts_available():
        print("[TTS] edge-tts tersedia -> pakai %s (pria ID, rate/pitch per adegan)" % VOICE_EDGE)
        return "edge"
    if "--no-edge" in sys.argv:
        print("[TTS] --no-edge -> pakai piper (neural lokal, pitch diturunkan jadi pria)")
    else:
        print("[TTS] edge-tts tidak terjangkau -> fallback piper (neural lokal, pitch diturunkan jadi pria)")
    return "piper"


# --------------------------------------------------------------------------------------
# PROCEDURAL SFX / BGM  (wave + math + struct + random)
# --------------------------------------------------------------------------------------
def save_wav(path: Path, samples, sr=SR):
    pcm = array.array("h")
    for s in samples:
        v = int(max(-1.0, min(1.0, s)) * 32767.0)
        pcm.append(v)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())


def load_wav_mono(path: Path):
    with wave.open(str(path), "rb") as w:
        assert w.getsampwidth() == 2
        n = w.getnframes()
        data = array.array("h")
        data.frombytes(w.readframes(n))
        ch = w.getnchannels()
        if ch > 1:
            data = array.array("h", data[::ch])
        return [v / 32768.0 for v in data]


def gen_sfx_slip(path, rng):
    dur = 0.55
    n = int(dur * SR)
    out = []
    for i in range(n):
        t = i / SR
        k = t / dur
        f = 1400 * (1 - k) ** 1.6 + 220          # sweep turun
        env = math.sin(min(1.0, k * 6.0) * math.pi / 2) * math.exp(-2.4 * k)
        tone = math.sin(2 * math.pi * (f * t + 3.0 * math.sin(2 * math.pi * 23 * t))) * 0.55
        nz = (rng.random() * 2 - 1) * 0.28 * (0.5 + 0.5 * math.sin(2 * math.pi * 31 * t))
        out.append((tone + nz) * env * 0.9)
    save_wav(path, out)


def gen_sfx_whoosh(path, rng):
    dur = 0.42
    n = int(dur * SR)
    out = []
    lp = 0.0
    for i in range(n):
        t = i / SR
        k = t / dur
        env = math.sin(math.pi * k) ** 1.3
        cutoff = 0.06 + 0.5 * math.sin(math.pi * k)
        lp += (rng.random() * 2 - 1 - lp) * cutoff
        out.append(lp * env * 1.25)
    save_wav(path, out)


def gen_sfx_sparkle(path, rng):
    dur = 1.15
    n = int(dur * SR)
    out = [0.0] * n
    notes = [1046.5, 1318.5, 1568.0, 2093.0, 2637.0, 3136.0, 4186.0]
    for j, f in enumerate(notes):
        start = int(j * 0.075 * SR)
        for i in range(int(0.55 * SR)):
            if start + i >= n:
                break
            t = i / SR
            env = math.exp(-7.0 * t) * (1 - math.exp(-400 * t))
            v = (math.sin(2 * math.pi * f * t) + 0.35 * math.sin(2 * math.pi * f * 2 * t)) * env * 0.24
            out[start + i] += v
    save_wav(path, out)


def gen_sfx_switch(path, rng):
    dur = 0.42
    n = int(dur * SR)
    out = []
    for i in range(n):
        t = i / SR
        click = (rng.random() * 2 - 1) * math.exp(-160 * t) * 0.9
        thump = math.sin(2 * math.pi * 92 * t) * math.exp(-22 * t) * 0.8
        tick = math.sin(2 * math.pi * 1900 * t) * math.exp(-90 * t) * 0.45
        out.append(click + thump + tick)
    save_wav(path, out)


def gen_sfx_twist(path, rng):
    dur = 1.6
    n = int(dur * SR)
    out = []
    lp = 0.0
    for i in range(n):
        t = i / SR
        sub = math.sin(2 * math.pi * (58 - 14 * t / dur) * t) * math.exp(-2.6 * t) * 0.85
        sub2 = math.sin(2 * math.pi * (116 - 28 * t / dur) * t) * math.exp(-4.2 * t) * 0.35
        lp += (rng.random() * 2 - 1 - lp) * 0.02
        crack = lp * math.exp(-14 * t) * 2.2
        out.append(sub + sub2 + crack)
    save_wav(path, out)


def gen_sfx_oof(path, rng):
    """'GEDUBRAK!' + suara komedi 'ooof' (square wave turun)."""
    dur = 0.95
    n = int(dur * SR)
    out = []
    for i in range(n):
        t = i / SR
        # dentuman badan jatuh
        thud = (math.sin(2 * math.pi * (78 - 28 * min(t, 0.3)) * t) * math.exp(-16 * t) * 0.95
                + (rng.random() * 2 - 1) * math.exp(-55 * t) * 0.5)
        # "ooof": square wave menyempit
        if 0.04 < t < 0.62:
            k = (t - 0.04) / 0.58
            f = 196 * (1 - 0.55 * k) ** 1.4 + 60
            ph = 2 * math.pi * f * (t - 0.04)
            sq = 1.0 if math.sin(ph) > 0 else -1.0
            env = math.sin(math.pi * min(1.0, k * 1.15)) ** 0.6 * (1 - 0.4 * k)
            thud += sq * 0.22 * env
        out.append(thud * 0.95)
    save_wav(path, out)


def gen_bgm_obby(path, duration: float, rng):
    """BGM chiptune ceria-tegang, loopable, pelan (nanti di-mix 0.10)."""
    bpm = 124.0
    beat = 60.0 / bpm
    step = beat / 2.0  # 1/8 note
    n_steps = int(duration / step) + 2
    total = int(n_steps * step * SR)
    out = [0.0] * total

    # progresi: Am - F - C - G  (2 baris masing-masing)
    roots = [220.00, 174.61, 261.63, 196.00]
    chords = [
        [440.00, 523.25, 659.25],   # Am: A4 C5 E5
        [349.23, 440.00, 523.25],   # F : F4 A4 C5
        [523.25, 659.25, 783.99],   # C : C5 E5 G5
        [392.00, 493.88, 587.33],   # G : G4 B4 D5
    ]
    arp = [0, 1, 2, 1, 0, 2, 1, 2]

    for s in range(n_steps):
        bar = s // 8
        ch = (bar // 2) % 4
        root = roots[ch]
        start = int(s * step * SR)
        # bass (tiap ketukan genap)
        if s % 2 == 0:
            ln = int(beat * 1.6 * SR)
            f = root / 2
            for i in range(ln):
                if start + i >= total:
                    break
                t = i / SR
                env = (1 - math.exp(-300 * t)) * math.exp(-3.2 * t)
                v = (math.sin(2 * math.pi * f * t) + 0.3 * math.sin(2 * math.pi * f * 2 * t)) * env * 0.5
                out[start + i] += v
        # arpeggio pluck
        f = chords[ch][arp[s % 8]]
        ln = int(step * 1.25 * SR)
        for i in range(ln):
            if start + i >= total:
                break
            t = i / SR
            env = (1 - math.exp(-500 * t)) * math.exp(-9.5 * t)
            tri = 2 / math.pi * math.asin(math.sin(2 * math.pi * f * t))
            out[start + i] += tri * env * 0.16
        # hi-hat
        if s % 4 == 2:
            for i in range(int(0.05 * SR)):
                if start + i >= total:
                    break
                out[start + i] += (rng.random() * 2 - 1) * math.exp(-90 * (i / SR)) * 0.07
        # kick halus
        if s % 8 == 0:
            for i in range(int(0.16 * SR)):
                if start + i >= total:
                    break
                t = i / SR
                out[start + i] += math.sin(2 * math.pi * (95 - 180 * t) * t) * math.exp(-17 * t) * 0.42

    # haluskan pinggir (fade 0.6s)
    fade = int(0.6 * SR)
    for i in range(min(fade, total)):
        k = i / fade
        out[i] *= k
        out[total - 1 - i] *= k
    save_wav(path, out)
    return total / SR


# --------------------------------------------------------------------------------------
# TIMELINE
# --------------------------------------------------------------------------------------
def _load_locked_frames():
    """Baca frame adegan/beat terkunci dari build/timeline.json (bila ada).
    Mode --lock-timing: adegan & beat TIDAK bergeser oleh durasi VO — VO ditaruh
    presisi di atas frame kunci (startFrame/beats) yang dipakai build_blender_scene.py.
    VO yang lebih panjang dari segmennya di-tempo (rubberband) agar tidak menabrak segmen berikut.
    """
    p = BUILD / "timeline.json"
    if "--lock-timing" not in sys.argv or not p.exists():
        return None
    try:
        tl = json.loads(p.read_text(encoding="utf-8"))
        if not tl.get("scenes"):
            return None
        return tl
    except Exception:
        return None


def _compute_scene_segment_slots(sc, sc_start, sc_end, n_seg):
    """Bagi [sc_start, sc_end] jadi n_seg slot sesuai komposisi naskah."""
    if n_seg <= 1:
        return [(sc_start, sc_end)]
    out = []
    w = 1.0 / n_seg
    for i in range(n_seg):
        a = sc_start + i * w * (sc_end - sc_start)
        b = sc_start + (i + 1) * w * (sc_end - sc_start)
        out.append((a, b))
    return out


def build_timeline(seg_records):
    """seg_records: list of {scene_id, seg_i, style, text, wav, dur}"""
    by_scene = {}
    for r in seg_records:
        by_scene.setdefault(r["scene_id"], []).append(r)

    cursor = INTRO_DELAY
    scenes_out = []
    timeline_segments = []

    for sc in SCENES:
        sc_start = cursor
        segs = sorted(by_scene.get(sc["id"], []), key=lambda r: r["seg_i"])
        seg_meta = []
        for r in segs:
            seg_start = cursor
            seg_end = seg_start + r["dur"]
            seg_meta.append(dict(start=seg_start, end=seg_end, text=r["text"], style=r["style"]))
            timeline_segments.append(dict(
                scene_id=sc["id"], start=seg_start, end=seg_end, text=r["text"], style=r["style"],
                startFrame=int(round(seg_start * FPS)), endFrame=int(round(seg_end * FPS)),
            ))
            cursor = seg_end + SEG_GAP
        # buang gap terakhir sebelum pause
        if segs:
            cursor -= SEG_GAP
        cursor += sc["pause"]
        sc_end = cursor

        beats = {}
        for bname, (si, frac) in sc.get("beats", {}).items():
            if si < len(seg_meta):
                t = seg_meta[si]["start"] + frac * (seg_meta[si]["end"] - seg_meta[si]["start"])
            else:
                t = sc_end - 0.1
            beats[bname] = int(round(t * FPS))

        scenes_out.append(dict(
            id=sc["id"], name=sc["name"],
            startFrame=int(round(sc_start * FPS)), endFrame=int(round(sc_end * FPS)),
            durationInFrames=int(round(sc_end * FPS)) - int(round(sc_start * FPS)),
            startSeconds=round(sc_start, 3), durationSeconds=round(sc_end - sc_start, 3),
            segments=[dict(start=round(s["start"], 3), end=round(s["end"], 3), text=s["text"], style=s["style"])
                      for s in seg_meta],
            beats=beats,
        ))

    total_seconds = round(cursor, 3)
    total_frames = int(round(total_seconds * FPS))
    tl = dict(
        fps=FPS, totalFrames=total_frames, totalSeconds=total_seconds,
        segments=timeline_segments, scenes=scenes_out,
    )

    # ---- mode --lock-timing: pakai frame kunci dari timeline.json yang sudah ada ----
    locked = _load_locked_frames()
    if locked:
        by_sc = {s["id"]: s for s in locked["scenes"]}
        seg_out = []
        for sc in SCENES:
            lsc = by_sc.get(sc["id"])
            if lsc is None:
                continue
            ss, se = lsc["startFrame"] / FPS, lsc["endFrame"] / FPS
            recs = sorted(by_scene.get(sc["id"], []), key=lambda r: r["seg_i"])
            slots = _compute_scene_segment_slots(sc, ss, se, len(recs))
            for r, (a, b) in zip(recs, slots):
                seg_out.append(dict(scene_id=sc["id"], seg_i=r["seg_i"], start=round(a, 3),
                                    end=round(min(b, a + r["dur"]), 3), slotEnd=round(b, 3),
                                    text=r["text"], style=r["style"]))
        # rebuild segments (order: scene, seg_i)
        timeline_segments = []
        for so in seg_out:
            timeline_segments.append(dict(scene_id=so["scene_id"], start=so["start"], end=so["end"],
                                          slotEnd=so["slotEnd"], text=so["text"], style=so["style"],
                                          startFrame=int(round(so["start"] * FPS)),
                                          endFrame=int(round(so["end"] * FPS))))
        tl = dict(fps=FPS, totalFrames=locked["totalFrames"], totalSeconds=locked["totalSeconds"],
                  segments=timeline_segments, scenes=locked["scenes"], timingLocked=True)
    return tl


# --------------------------------------------------------------------------------------
# SUBTITLES (ASS gaya YouTube Shorts)
# --------------------------------------------------------------------------------------
ASS_HEADER = """[Script Info]
Title: Obby Tersusah Demi 1 Hal
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Shorts,Impact,68, &H00FFFFFF, &H000000FF, &H00000000, &H96000000, -1, 0, 0, 0, 100, 100, 1, 0, 1, 4, 2, 2, 70, 70, 280, 1
Style: ShortsPop,Impact,72, &H0000FFFF, &H000000FF, &H00000000, &H96000000, -1, 0, 0, 0, 100, 100, 1, 0, 1, 4, 2, 2, 70, 70, 280, 1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

POP_WORDS = {"licin", "banget", "gedubrak", "pingsan", "wush", "remote", "tv", "lava", "hadiah",
             "rahasia", "emas", "palu", "raksasa", "ninja", "setipis", "lidi", "karpet", "sofa",
             "admin", "mager", "obby", "gila", "sedunia", "balet", "dadakan", "nyemplung"}


def ass_time(t: float) -> str:
    t = max(0.0, t)
    h = int(t // 3600)
    m = int((t % 3600) // 60)
    s = t % 60
    return "%d:%02d:%05.2f" % (h, m, s)


def split_chunks(text: str, max_words=4):
    words = text.replace("...", " ... ").split()
    # gabungkan kembali token "..." dengan kata sebelumnya
    merged = []
    for w in words:
        if w == "..." and merged:
            merged[-1] = merged[-1] + "..."
        elif w.startswith("...") and merged:
            merged[-1] = merged[-1] + "..." + w[3:]
        else:
            merged.append(w)
    chunks, cur = [], []
    for w in merged:
        cur.append(w)
        plain = [x for x in cur if x != "..."]
        if len(plain) >= max_words or (w.endswith((".", "!", "?", "...")) and len(plain) >= 2):
            chunks.append(" ".join(cur))
            cur = []
    if cur:
        chunks.append(" ".join(cur))
    return [c for c in chunks if c.strip()]


def build_ass(timeline):
    lines = [ASS_HEADER]
    rng = random.Random(7)
    idx = 0
    for seg in timeline["segments"]:
        chunks = split_chunks(seg["text"], max_words=4)
        if not chunks:
            continue
        total_chars = sum(len(c) + 4 for c in chunks)
        t = seg["start"]
        dur = max(0.4, seg["end"] - seg["start"])
        for c in chunks:
            share = (len(c) + 4) / total_chars
            cd = dur * share
            start = t
            end = min(seg["end"] + 0.05, t + cd)
            t += cd

            words = c.split()
            # pop: kata kunci -> kuning + huruf besar
            pop_idx = None
            for i, w in enumerate(words):
                if w.strip(".,!?...").lower() in POP_WORDS:
                    pop_idx = i
                    break
            if pop_idx is None:
                # kata terpanjang jadi pop
                pop_idx = max(range(len(words)), key=lambda i: len(words[i]))

            styled = []
            for i, w in enumerate(words):
                if i == pop_idx:
                    styled.append("{\\c&H00FFFF&}%s{\\c&HFFFFFF&}" % w.upper())
                else:
                    styled.append(w)
            text = " ".join(styled).replace(" ...", "...")

            # animasi pop (skala 118 -> 100) + posisi bawah tengah
            effect = "{\\an2\\pos(540,1700)\\fscx114\\fscy114\\t(0,110,\\fscx100\\fscy100)}" + text
            # tiap 4 baris: warna utama selang-seling putih / kuning muda
            style = "Shorts" if (idx // 3) % 2 == 0 else "ShortsPop"
            if style == "ShortsPop":
                # untuk style kuning, kata pop jadi putih
                effect = "{\\an2\\pos(540,1700)\\fscx114\\fscy114\\t(0,110,\\fscx100\\fscy100)}" + \
                         " ".join((w.upper() if i == pop_idx else w) for i, w in enumerate(words)).replace(" ...", "...")
                effect = "{\\an2\\pos(540,1700)\\fscx114\\fscy114\\t(0,110,\\fscx100\\fscy100)}" + \
                         " ".join(words).replace(" ...", "...")
            lines.append("Dialogue: 0,%s,%s,%s,,0,0,0,,%s" % (ass_time(start), ass_time(end), style, effect))
            idx += 1
    ass_path = BUILD / "subtitles.ass"
    ass_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return ass_path


# --------------------------------------------------------------------------------------
# MIXING (pure python, float)
# --------------------------------------------------------------------------------------
def add_at(mix, samples, t, gain=1.0):
    start = int(t * SR)
    if start >= len(mix):
        return
    if start < 0:
        samples = samples[-start:]
        start = 0
    n = min(len(samples), len(mix) - start)
    for i in range(n):
        mix[start + i] += samples[i] * gain


def apply_tempo_to_file(src: Path, dst: Path, tempo: float):
    if abs(tempo - 1.0) < 0.004:
        shutil.copyfile(src, dst)
        return
    if HAS_RUBBERBAND:
        af = "rubberband=tempo=%.4f" % tempo
    else:
        af = "atempo=%.4f" % max(0.5, min(2.0, tempo))
    run([FFMPEG, "-y", "-hide_banner", "-loglevel", "error", "-i", str(src),
         "-af", af + ",aresample=%d" % SR, "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(dst)])


# --------------------------------------------------------------------------------------
# MAIN
# --------------------------------------------------------------------------------------
def main():
    print("=" * 78)
    print("  GENERATE AUDIO — Obby Tersusah Demi 1 Hal")
    print("=" * 78)
    print("FFmpeg :", FFMPEG)
    print("rubberband:", HAS_RUBBERBAND)

    engine = detect_engine()
    engines_used = set()

    # ---------- 1. sintesis VO per segmen ----------
    seg_records = []
    for sc in SCENES:
        for i, (style_key, text) in enumerate(sc["segments"]):
            print("\n[VO] Scene %d seg %d [%s] %s" % (sc["id"], i, style_key, text[:64] + ("..." if len(text) > 64 else "")))
            wav, used_engine = build_segment(0, sc["id"], i, style_key, text, engine)
            if wav is not None and used_engine not in ("none", "cache"):
                engines_used.add(used_engine)
            if wav is None or not wav.exists():
                # coba cache
                cw = CACHE / ("vo_s%02d_%d_%s_%s.wav" % (sc["id"], i, VOICE_CACHE_KEY, engine))
                if cw.exists():
                    print("   -> pakai cache:", cw.name)
                    wav = cw
                else:
                    print("   !! GAGAL membuat audio untuk segmen ini, dilewati")
                    continue
            dur = wav_duration(wav)
            print("   -> %.2fs  (%s)" % (dur, wav.name))
            seg_records.append(dict(scene_id=sc["id"], seg_i=i, style=style_key, text=text, wav=wav, dur=dur))

    # simpan cache supaya run berikutnya offline-safe (nama ber-key versi suara)
    for r in seg_records:
        try:
            shutil.copyfile(r["wav"], CACHE / ("%s_%s_%s" % (r["wav"].stem, VOICE_CACHE_KEY, engine)) + r["wav"].suffix)
        except Exception:
            pass

    if len(seg_records) < len(SCENES):
        raise RuntimeError("Tidak ada mesin TTS yang berhasil. Pasang edge-tts + internet, atau piper-tts, atau espeakng-loader.")

    # ---------- 2. normalisasi total durasi ke 58–66 dtk ----------
    tl = build_timeline(seg_records)
    total = tl["totalSeconds"]
    print("\n[timeline] total awal = %.2fs (target %.0f-%.0f)" % (total, TARGET_MIN, TARGET_MAX))
    if tl.get("timingLocked"):
        # mode --lock-timing: frame adegan/beat tetap seperti di timeline.json (cocok dengan
        # animasi 3D). VO yang lebih panjang dari slot segmennya di-tempo (rubberband) agar pas.
        print("[timeline] LOCKED: %d frame / %.2fs — menyelaraskan VO ke slot kunci" % (tl["totalFrames"], total))
        changed = False
        for seg in tl["segments"]:
            slot_end = seg.get("slotEnd", seg["end"])
            dur = seg["end"] - seg["start"]
            # VO asli durasinya bisa lebih panjang dari slot
            rec = next((r for r in seg_records if r["text"] == seg["text"] and r["scene_id"] == seg["scene_id"]), None)
            if rec is None:
                continue
            slot_len = max(0.35, slot_end - seg["start"])
            if rec["dur"] > slot_len + 0.04:
                tempo = rec["dur"] / slot_len
                tempo = max(1.0, min(1.45, tempo))
                if tempo > 1.02:
                    tmp = rec["wav"].with_suffix(".tempo.wav")
                    apply_tempo_to_file(rec["wav"], tmp, tempo)
                    tmp.replace(rec["wav"])
                    rec["dur"] = wav_duration(rec["wav"])
                    changed = True
        if changed:
            tl = build_timeline(seg_records)
        print("[timeline] LOCKED selesai: %d frame / %.2fs" % (tl["totalFrames"], tl["totalSeconds"]))
    elif total < TARGET_MIN - 0.2 or total > TARGET_MAX + 0.2:
        # hitung faktor tempo global (hanya untuk bagian VO)
        vo_total = sum(r["dur"] for r in seg_records)
        fixed = total - vo_total
        want_vo = max(5.0, TARGET_MIN + 1.5 - fixed) if total < TARGET_MIN else TARGET_MAX - 1.5 - fixed
        tempo = vo_total / want_vo
        tempo = max(0.88, min(1.16, tempo))
        print("[timeline] menyesuaikan tempo VO x%.3f" % tempo)
        for r in seg_records:
            tmp = r["wav"].with_suffix(".tempo.wav")
            apply_tempo_to_file(r["wav"], tmp, tempo)
            tmp.replace(r["wav"])
            r["dur"] = wav_duration(r["wav"])
        tl = build_timeline(seg_records)

    total_seconds = tl["totalSeconds"]
    total_frames = tl["totalFrames"]
    print("[timeline] total akhir = %.2fs  (%d frame @ %d fps)" % (total_seconds, total_frames, FPS))

    # ---------- 3. SFX + BGM prosedural ----------
    rng = random.Random(42)
    sfx_files = {
        "sfx_slip": AUDIO / "sfx_slip.wav",
        "sfx_whoosh": AUDIO / "sfx_whoosh.wav",
        "sfx_sparkle": AUDIO / "sfx_sparkle.wav",
        "sfx_switch": AUDIO / "sfx_switch.wav",
        "sfx_twist": AUDIO / "sfx_twist.wav",
        "sfx_oof": AUDIO / "sfx_oof.wav",
    }
    gen_sfx_slip(sfx_files["sfx_slip"], rng)
    gen_sfx_whoosh(sfx_files["sfx_whoosh"], rng)
    gen_sfx_sparkle(sfx_files["sfx_sparkle"], rng)
    gen_sfx_switch(sfx_files["sfx_switch"], rng)
    gen_sfx_twist(sfx_files["sfx_twist"], rng)
    gen_sfx_oof(sfx_files["sfx_oof"], rng)
    bgm_path = AUDIO / "bgm_obby.wav"
    gen_bgm_obby(bgm_path, total_seconds + 0.5, rng)
    print("[sfx] 6 SFX + BGM prosedural dibuat")

    # ---------- 4. mix VO + BGM (0.10) + SFX ----------
    n_total = int((total_seconds + 0.05) * SR)
    mix = [0.0] * n_total

    # VO
    for r in seg_records:
        start = None
        for seg in tl["segments"]:
            if seg["text"] == r["text"]:
                start = seg["start"]
                break
        if start is None:
            continue
        add_at(mix, load_wav_mono(r["wav"]), start, 1.0)

    # BGM pelan
    bgm = load_wav_mono(bgm_path)
    add_at(mix, bgm, 0.0, 0.10)

    # SFX ditempel di beat adegan
    def beat_frame(scene_id, name):
        for s in tl["scenes"]:
            if s["id"] == scene_id:
                return s["beats"].get(name)
        return None

    sfx_cues = []

    def cue(fname, frame, gain=1.0):
        if frame is None:
            return
        sfx_cues.append(dict(file=sfx_files[fname].name, frame=int(frame), seconds=round(frame / FPS, 3), gain=gain))
        add_at(mix, load_wav_mono(sfx_files[fname]), frame / FPS, gain)

    # Scene 2: slip + balet
    cue("sfx_slip", beat_frame(2, "slip"), 1.0)
    cue("sfx_slip", (beat_frame(2, "ballet") or 0) + 4, 0.7)
    # Scene 3: whoosh palu
    cue("sfx_whoosh", beat_frame(3, "duck"), 0.9)
    cue("sfx_whoosh", beat_frame(3, "jump"), 1.0)
    cue("sfx_whoosh", (beat_frame(3, "whoosh") or 0), 1.0)
    # Scene 5: sparkle buka peti
    cue("sfx_sparkle", (beat_frame(5, "open") or 0) + 2, 1.0)
    # Scene 6: klik lampu
    cue("sfx_switch", beat_frame(6, "switch"), 1.0)
    # Scene 7: twist + oof
    cue("sfx_twist", (beat_frame(7, "riko_wave") or 0) - 6, 0.9)
    cue("sfx_oof", beat_frame(7, "fall"), 1.0)
    cue("sfx_oof", (beat_frame(7, "oof") or 0), 1.0)

    # clip-safe
    peak = max(1e-6, max(abs(v) for v in mix))
    norm_gain = min(1.0, 0.96 / peak)
    pre_mix = AUDIO / "premix.wav"
    save_wav(pre_mix, [v * norm_gain for v in mix])
    print("[mix] pre-mix peak %.3f -> gain %.3f" % (peak, norm_gain))

    # ---------- 5. mastering (rantai spesifikasi) ----------
    master = BUILD / "master_audio.wav"
    master_af = (
        "highpass=f=85,"
        "equalizer=f=220:t=q:w=1.2:g=2.5,"
        "equalizer=f=3800:t=q:w=1.0:g=3.5,"
        "acompressor=threshold=-18dB:ratio=3.5:attack=10:release=120:makeup=3,"
        "loudnorm=I=-14:TP=-1.0:LRA=7"
    )
    run([FFMPEG, "-y", "-hide_banner", "-loglevel", "error", "-i", str(pre_mix),
         "-af", master_af, "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(master)])
    print("[master] %s  (%.2fs)" % (master, wav_duration(master) if master.suffix == ".wav" else 0))

    # ---------- 6. timeline.json + subtitles.ass ----------
    tl["audio"] = dict(
        master=str(master.relative_to(ROOT)).replace("\\", "/"),
        voice=("edge:" + VOICE_EDGE) if "edge" in engines_used else (("piper:" + (piper_model_path().name if piper_model_path() else "id_ID")) if "piper" in engines_used else ("espeak:id" if "espeak" in engines_used else "cache")),
        bgm=str(bgm_path.relative_to(ROOT)).replace("\\", "/"),
        bgmGain=0.10,
        sfxCues=sfx_cues,
    )
    (BUILD / "timeline.json").write_text(json.dumps(tl, indent=2, ensure_ascii=False), encoding="utf-8")
    ass_path = build_ass(tl)

    print("\n[SELESAI]")
    print("  - %s" % (BUILD / "master_audio.wav").relative_to(ROOT))
    print("  - %s   (%d frame, %.2f dtk)" % ((BUILD / "timeline.json").relative_to(ROOT), total_frames, total_seconds))
    print("  - %s" % ass_path.relative_to(ROOT))
    for s in tl["scenes"]:
        print("    Scene %d %-16s %4d -> %4d  (%5.2fs)  beats=%s" % (
            s["id"], s["name"], s["startFrame"], s["endFrame"], s["durationSeconds"], s["beats"]))


if __name__ == "__main__":
    main()
