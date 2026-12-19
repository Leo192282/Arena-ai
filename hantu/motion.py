"""hantu/motion.py — animasi prosedural tambahan (di luar timeline gerak root).

Semua murni kosmetik & deterministik (tanpa random):
  - WALK CYCLE : kaki & tangan benar-benar melangkah mengikuti rentang jalan (Timeline.wlog)
  - IDLE       : napas pelan, kepala menoleh halus, tangan bergoyang santai
  - BICARA     : mulut (MulutBuka) membuka-menutup sinkron dubbing (voices.json),
                 kepala mengangguk, tangan memberi gestur
  - KEDIP      : mata berkedip berkala (termasuk catchlight)
Semua keyframe memakai interpolasi LINEAR (sesuai aturan storyboard) dan tidak mengubah
posisi/rotasi root karakter (itu urusan hantu/anim.py).
"""
import json
import math
import os

import bpy
from mathutils import Euler, Vector

from . import anim as A

R = math.radians
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICES = os.path.join(ROOT_DIR, "build", "hantu_voices", "voices.json")

# pusat pivot di ruang root (harus sama dengan characters.Avatar.ROOT_Z)
PIV_ROOT = {"Kepala": (0.0, 0.0, 1.49), "Torso": (0.0, 0.0, 1.02), "Pelvis": (0.0, 0.0, 0.88),
            "BahuL": (-0.345, 0.0, 1.355), "BahuR": (0.345, 0.0, 1.355),
            "SikuL": (-0.355, 0.0, 1.02), "SikuR": (0.355, 0.0, 1.02),
            "PinggulL": (-0.145, 0.0, 0.88), "PinggulR": (0.145, 0.0, 0.88),
            "LututL": (-0.145, 0.0, 0.45), "LututR": (0.145, 0.0, 0.45)}


# ------------------------------------------------------------------ helper keyframe cepat
def _set_key(ob, path, frame, value):
    """Set nilai + keyframe tanpa memindai fcurve tiap kali (linearisasi di akhir)."""
    frame = int(round(frame))
    try:
        setattr(ob, path, value)
    except Exception:
        cur = getattr(ob, path)
        for i in range(min(len(cur), len(value))):
            cur[i] = value[i]
    try:
        ob.keyframe_insert(data_path=path, frame=frame)
    except Exception as e:
        print("[motion] key gagal %s.%s @%d: %s" % (ob.name, path, frame, e))


def _linearize(ob, paths=None):
    ad = getattr(ob, "animation_data", None)
    if ad is None or ad.action is None:
        return
    from . import kit as K
    for fc in K.action_fcurves(ad.action):
        if paths is not None and fc.data_path not in paths:
            continue
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"


def _piv(char, name):
    return bpy.data.objects.get("%s_J_%s" % (char, name))


def _envelope(f, f0, f1, ramp=5):
    """0..1 halus di tepi rentang supaya tidak ada patahan mendadak."""
    if f <= f0 or f >= f1:
        return 0.0
    a = min(1.0, (f - f0 + 1) / float(ramp))
    b = min(1.0, (f1 - f + 1) / float(ramp))
    return max(0.0, min(a, b))


# ------------------------------------------------------------------ jendela bicara
def speech_windows():
    """[(who, f0, f1, teks)] pakai waktu VO asli (voices.json), fallback slot DIALOG."""
    out = []
    data = None
    if os.path.exists(VOICES):
        try:
            data = json.load(open(VOICES, encoding="utf-8"))
        except Exception as e:
            print("[motion] voices.json tidak terbaca:", e)
    if data:
        for e in data:
            who = e.get("who")
            if who not in A.CH:
                continue
            f0 = int(round(float(e.get("t0", 0.0)) * A.FPS))
            f1 = f0 + max(4, int(round(float(e.get("dur", 1.0)) * A.FPS)))
            out.append((who, max(1, f0), min(A.END - 1, f1), e.get("text", "")))
    else:
        for (a, b, who, txt, _shot) in A.DIALOG:
            out.append((who, a, b, txt))
    return out


# ------------------------------------------------------------------ attach properti ke pivot
def attach_props():
    """Teddy_Prop / C10_Teddy / C05_Sunglasses ikut pivot tubuh (tidak tertinggal saat bergerak)."""
    for name, char, piv in (("C05_Sunglasses", "C05_Zane", "Kepala"),
                            ("Teddy_Prop", "C06_Penjaga", "Torso"),
                            ("C10_Teddy", "C10_Bibi", "SikuL")):
        ob = bpy.data.objects.get(name)
        pv = _piv(char, piv)
        if ob is None or pv is None:
            continue
        loc = Vector(ob.location)             # lokal di ruang root
        w = PIV_ROOT.get(piv, (0.0, 0.0, 0.0))
        ob.parent = pv
        ob.location = Vector((loc.x - w[0], loc.y - w[1], loc.z - w[2]))
        try:
            from mathutils import Matrix
            ob.matrix_parent_inverse = Matrix.Identity(4)
        except Exception:
            pass


# ------------------------------------------------------------------ idle (napas, toleh, ayun)
def _busy_ranges(tl, windows):
    """Rentang frame per karakter yang sedang dipakai animasi lain (jalan / bicara)."""
    out = {k: [] for k in A.CH}
    for k in A.CH:
        for (a, b, _d) in tl.wlog.get(k, []):
            out[k].append((int(a) - 3, int(b) + 3))
    for (who, f0, f1, _t) in windows:
        if who in out:
            out[who].append((int(f0) - 3, int(f1) + 3))
    return out


def _is_busy(ranges, f):
    for (a, b) in ranges:
        if a <= f <= b:
            return True
    return False


def idle_all(tl, phase=0.0, busy=None):
    busy = busy or {}
    for ci, (k, objname) in enumerate(A.CH.items()):
        br = busy.get(k, [])
        root = bpy.data.objects.get(objname)
        if root is None:
            continue
        ph = phase + ci * 0.61
        p_torso = _piv(objname, "Torso")
        p_head = _piv(objname, "Kepala")
        p_pel = _piv(objname, "Pelvis")
        armL, armR = _piv(objname, "BahuL"), _piv(objname, "BahuR")
        foreL, foreR = _piv(objname, "SikuL"), _piv(objname, "SikuR")
        if not (p_torso and p_head and armL and armR):
            continue
        for f in range(1, A.END + 1, 6):
            if _is_busy(br, f) or _is_busy(br, f - 3) or _is_busy(br, f + 3):
                continue                      # biarkan walk cycle / gestur bicara yang mengisi
            t = f / 30.0
            breath = math.sin(2 * math.pi * t / 3.2 + ph)
            sway = math.sin(2 * math.pi * t / 5.6 + ph * 1.7)
            look = math.sin(2 * math.pi * t / 7.4 + ph * 0.7)
            nod = math.sin(2 * math.pi * t / 4.1 + ph * 2.1)
            # napas: dada naik-turun sedikit + condong halus
            _set_key(p_torso, "rotation_euler", f, Euler((R(0.9) * breath, 0.0, R(0.6) * sway), "XYZ"))
            # kepala: toleh kiri-kanan pelan + angguk halus
            _set_key(p_head, "rotation_euler", f, Euler((R(0.7) * nod, 0.0, R(2.6) * look), "XYZ"))
            # lengan bergoyang santai (buka sedikit dari badan)
            out_l = R(2.2) + R(1.6) * math.sin(2 * math.pi * t / 4.6 + ph + 0.4)
            out_r = R(2.2) + R(1.6) * math.sin(2 * math.pi * t / 4.6 + ph + 1.3)
            _set_key(armL, "rotation_euler", f, Euler((R(1.5) * sway, out_l, 0.0), "XYZ"))
            _set_key(armR, "rotation_euler", f, Euler((-R(1.5) * sway, -out_r, 0.0), "XYZ"))
            if foreL and foreR:
                fl = R(7.0) + R(3.0) * math.sin(2 * math.pi * t / 4.2 + ph)
                fr = R(7.0) + R(3.0) * math.sin(2 * math.pi * t / 4.2 + ph + 1.4)
                _set_key(foreL, "rotation_euler", f, Euler((fl, 0.0, 0.0), "XYZ"))
                _set_key(foreR, "rotation_euler", f, Euler((fr, 0.0, 0.0), "XYZ"))
            if p_pel and f % 12 == 1:
                _set_key(p_pel, "rotation_euler", f, Euler((0.0, 0.0, R(1.0) * sway), "XYZ"))


# ------------------------------------------------------------------ walk cycle
def walk_cycles(tl):
    """Kaki & tangan mengayun mengikuti setiap rentang jalan (Timeline.wlog)."""
    for k, objname in A.CH.items():
        root = bpy.data.objects.get(objname)
        if root is None:
            continue
        for (f0, f1, dist) in tl.wlog.get(k, []):
            dur = max(1, f1 - f0)
            speed = dist / dur * A.FPS                 # m/detik
            if dist < 0.05 or dur < 2:
                continue
            run = speed > 2.2
            amp_leg = R(40.0 if run else (22.0 if speed > 1.15 else 16.0))
            amp_arm = R(32.0 if run else 15.0)
            bend_knee = R(58.0 if run else 26.0)
            lean = R(10.0 if run else 3.0)
            elbow = R(52.0 if run else 14.0)
            cycle = 18.0 if run else (26.0 if speed > 1.15 else 34.0)
            p_legL, p_legR = _piv(objname, "PinggulL"), _piv(objname, "PinggulR")
            p_kneeL, p_kneeR = _piv(objname, "LututL"), _piv(objname, "LututR")
            p_armL, p_armR = _piv(objname, "BahuL"), _piv(objname, "BahuR")
            p_foreL, p_foreR = _piv(objname, "SikuL"), _piv(objname, "SikuR")
            p_torso, p_head = _piv(objname, "Torso"), _piv(objname, "Kepala")
            if not (p_legL and p_legR and p_armL and p_armR):
                continue
            step = 2
            for f in range(int(f0) - 2, int(f1) + 3, step):
                env = _envelope(f, f0, f1, ramp=6)
                ph = 2 * math.pi * (f - f0) / cycle
                s, c = math.sin(ph), math.cos(ph)
                sL = s * env
                # paha: positif = kaki ke depan (+Y)
                _set_key(p_legL, "rotation_euler", f, Euler((amp_leg * sL, 0.0, 0.0), "XYZ"))
                _set_key(p_legR, "rotation_euler", f, Euler((-amp_leg * sL, 0.0, 0.0), "XYZ"))
                # lutut menekuk saat kaki di belakang (mengangkat telapak)
                if p_kneeL and p_kneeR:
                    kL = -bend_knee * env * max(0.0, -math.sin(ph - 0.5))
                    kR = -bend_knee * env * max(0.0, math.sin(ph - 0.5))
                    _set_key(p_kneeL, "rotation_euler", f, Euler((kL, 0.0, 0.0), "XYZ"))
                    _set_key(p_kneeR, "rotation_euler", f, Euler((kR, 0.0, 0.0), "XYZ"))
                # lengan berayun berlawanan dengan kaki
                _set_key(p_armL, "rotation_euler", f,
                         Euler((-amp_arm * sL, R(4.0) * env, 0.0), "XYZ"))
                _set_key(p_armR, "rotation_euler", f,
                         Euler((amp_arm * sL, -R(4.0) * env, 0.0), "XYZ"))
                if p_foreL and p_foreR:
                    fl = elbow * env + R(8.0) * env * (0.5 + 0.5 * s)
                    fr = elbow * env + R(8.0) * env * (0.5 - 0.5 * s)
                    _set_key(p_foreL, "rotation_euler", f, Euler((fl, 0.0, 0.0), "XYZ"))
                    _set_key(p_foreR, "rotation_euler", f, Euler((fr, 0.0, 0.0), "XYZ"))
                # badan condong ke depan (lari lebih condong) + puntiran halus
                if p_torso:
                    _set_key(p_torso, "rotation_euler", f,
                             Euler((lean * env, 0.0, R(3.5) * env * c), "XYZ"))
                if p_head:
                    _set_key(p_head, "rotation_euler", f,
                             Euler((-lean * 0.55 * env + R(1.5) * env * math.sin(2 * ph), 0.0, 0.0), "XYZ"))


# ------------------------------------------------------------------ bicara (mulut + gestur)
def talk(tl, windows=None):
    windows = windows if windows is not None else speech_windows()
    for (who, f0, f1, txt) in windows:
        mid = (f0 + f1) // 2
        walking = any(a - 2 <= mid <= b + 2 for (a, b, _d) in tl.wlog.get(who, []))
        objname = A.CH.get(who)
        if objname is None:
            continue
        root = bpy.data.objects.get(objname)
        if root is None:
            continue
        mouth = bpy.data.objects.get("%s_MulutBuka" % objname)
        p_head = _piv(objname, "Kepala")
        p_armR = _piv(objname, "BahuR")
        p_armL = _piv(objname, "BahuL")
        p_foreR = _piv(objname, "SikuR")
        p_foreL = _piv(objname, "SikuL")
        p_torso = _piv(objname, "Torso")
        ex = 1.55 if "!" in txt else 1.0
        dur = max(1, f1 - f0)
        # mulut membuka-menutup mengikuti suku kata (objek MulutBuka di-scale pada sumbu Z)
        if mouth is not None:
            s0 = (float(txt[0].isupper() if txt else 0) or 21) % 7
            _set_key(mouth, "scale", f0 - 1, Vector((1.0, 1.0, 0.03)))
            for f in range(f0, f1 + 1, 2):
                i = (f - f0) / 2.0
                env = _envelope(f, f0, f1, ramp=4)
                # pola buka-tutup suku kata: cepat & bergelombang (deterministik dari teks)
                w1 = 0.5 + 0.5 * math.sin(i * 1.85 + s0)
                w2 = 0.5 + 0.5 * math.sin(i * 0.63 + 1.1)
                # buka lebar saat suku kata, menutup (hampir rapat) di antaranya
                syl = (w1 ** 1.6) * (0.60 + 0.40 * w2)
                op = env * (0.04 + 0.94 * syl * ex)
                op = max(0.03, min(0.95, op))
                _set_key(mouth, "scale", f, Vector((1.0, 1.0, op)))
            _set_key(mouth, "scale", f1 + 1, Vector((1.0, 1.0, 0.03)))
        # gestur: kepala mengangguk & tangan kanan mengangkat memberi tanda
        if p_head and p_armR and p_foreR:
            for f in range(f0 - 1, f1 + 2, 2):
                env = _envelope(f, f0, f1, ramp=5)
                t = (f - f0) / 30.0
                nod = math.sin(2 * math.pi * t * (2.6 if ex > 1 else 1.9))
                tilt = math.sin(2 * math.pi * t * 1.2 + 0.6)
                _set_key(p_head, "rotation_euler", f,
                         Euler((R(-2.5) * ex * env + R(3.4) * ex * env * nod, 0.0,
                                R(2.6) * env * tilt), "XYZ"))
                if walking:
                    continue                      # sedang berjalan -> tangan tetap mengayun (walk cycle)
                # tangan kanan: terangkat + goyah mengikuti irama bicara
                up = R(14.0) * ex * env
                wave = math.sin(2 * math.pi * t * (2.2 if ex > 1 else 1.5))
                _set_key(p_armR, "rotation_euler", f,
                         Euler((up + R(9.0) * ex * env * wave, -R(9.0) * env, 0.0), "XYZ"))
                _set_key(p_foreR, "rotation_euler", f,
                         Euler((R(34.0) * ex * env + R(14.0) * ex * env * wave, 0.0, 0.0), "XYZ"))
                if p_armL and p_foreL:
                    _set_key(p_armL, "rotation_euler", f,
                             Euler((R(4.0) * env, R(5.0) * env, 0.0), "XYZ"))
                    _set_key(p_foreL, "rotation_euler", f,
                             Euler((R(12.0) * env, 0.0, 0.0), "XYZ"))
                if p_torso:
                    _set_key(p_torso, "rotation_euler", f,
                             Euler((R(1.6) * ex * env * nod, 0.0, R(1.8) * env * tilt), "XYZ"))


# ------------------------------------------------------------------ kedip mata
def blinks(tl):
    for ci, (k, objname) in enumerate(A.CH.items()):
        if k == "SHADOW":
            continue                       # mata Penjaga menyala (tidak berkedip)
        eobjs = [bpy.data.objects.get("%s_%s" % (objname, t))
                 for t in ("MataL", "MataR", "CahayaMataL", "CahayaMataR")]
        eobjs = [o for o in eobjs if o is not None]
        if len(eobjs) < 2:
            continue
        per = 84 + (ci % 4) * 11
        off = 17 + ci * 13
        f = off
        while f < A.END - 4:
            for ob in eobjs:
                _set_key(ob, "scale", f - 1, Vector((1.0, 1.0, 1.0)))
                _set_key(ob, "scale", f, Vector((1.0, 1.0, 0.10)))
                _set_key(ob, "scale", f + 1, Vector((1.0, 1.0, 0.10)))
                _set_key(ob, "scale", f + 2, Vector((1.0, 1.0, 1.0)))
            f += per


# ------------------------------------------------------------------ entry point
def apply(tl):
    """Pasang semua animasi prosedural ke scene yang sudah dibangun."""
    attach_props()
    windows = speech_windows()
    busy = _busy_ranges(tl, windows)
    idle_all(tl, busy=busy)
    walk_cycles(tl)
    talk(tl, windows)
    blinks(tl)
    # linearisasi semua fcurve pivot/mata/mulut (aturan storyboard: interpolasi LINEAR)
    for objname in A.CH.values():
        for nm in ("Kepala", "Torso", "Pelvis", "BahuL", "BahuR", "SikuL", "SikuR",
                   "PinggulL", "PinggulR", "LututL", "LututR"):
            ob = _piv(objname, nm)
            if ob is not None:
                _linearize(ob)
        for suffix in ("_MulutBuka", "_MataL", "_MataR"):
            ob = bpy.data.objects.get(objname + suffix)
            if ob is not None:
                _linearize(ob)
    for nm in ("C05_Sunglasses", "Teddy_Prop", "C10_Teddy"):
        ob = bpy.data.objects.get(nm)
        if ob is not None:
            _linearize(ob)
    print("[motion] walk cycle + bicara (mulut/gestur) + idle + kedip terpasang")
    return tl
