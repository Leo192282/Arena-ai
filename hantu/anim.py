"""hantu/anim.py — timeline animasi "HANTU SEKOLAH JAM 12 MALAM".

Menjalankan aturan gerak roblox_story.py (place/walk/step/face/shake/hold/show,
WALK=1.4 m/s, SLOW=1.0 m/s, RUN=3.5 m/s, TURN=15, LINEAR) ke objek Blender.

Satu-satunya penyesuaian (ATURAN WAJIB no.7 — geser WAKTU mulai, bukan koordinat):
  BIBI lari ke (0, 11.2) pada frame 1790 akan menabrak 9 karakter di lorong;
  mulai digeser ke frame 780 (saat itu tim sudah lewat di y=13.5, lorong kosong).
"""
import math
import bisect

FPS = 30
END = 2700
WALK = 1.4 / FPS
SLOW = 1.0 / FPS
RUN = 3.5 / FPS
TURN = 15
MIN_DIST = 1.2
WALL_X = 4.3

CH = {"RAKA": "C01_Raka", "LUNA": "C02_Luna", "KAEL": "C03_Kael", "MIKA": "C04_Mika",
      "ZANE": "C05_Zane", "SHADOW": "C06_Penjaga", "NANA": "C07_Nana", "DIMAS": "C08_Dimas",
      "NOEL": "C09_Noel", "BIBI": "C10_Bibi"}
START = {"MIKA": (-2.8, -8.5), "LUNA": (-1.4, -8.5), "BIBI": (0, -8.5), "NANA": (1.4, -8.5),
         "DIMAS": (2.8, -8.5), "ZANE": (-3.5, -7.0), "KAEL": (-2.1, -7.0), "RAKA": (2.1, -7.0),
         "NOEL": (3.5, -7.0)}
FASE3_BIBI_RUN_FRAME = 780          # semula 1790

DIALOG = [
    (100, 145, "SHADOW", "...Akhirnya ada yang datang.", None),
    (160, 230, "LUNA", "Bibi, kamu kenapa dari tadi murung?", None),
    (240, 330, "BIBI", "Teddy aku ketinggalan di kelas... hiks.", "cu"),
    (340, 400, "DIMAS", "Hah?! Sekarang? Jam 12 malam?!", "cu"),
    (410, 480, "RAKA", "Teddy itu penting buat Bibi. Kita ambil sekarang.", "cu"),
    (490, 560, "ZANE", "Santai. Gue pakai kacamata hitam, anti takut.", "cu"),
    (570, 630, "KAEL", "Di tempat gelap malah gak kelihatan, Zane.", "cu"),
    (640, 710, "MIKA", "Aku rekam ya! Konten malam nih!", "cu"),
    (1050, 1130, "NANA", "Ssst... kalian dengar? Ada suara langkah...", "cu"),
    (1140, 1195, "NOEL", "Kok lampunya kedip-kedip sendiri?", "cu"),
    (1380, 1440, "DIMAS", "AAAA! ADA HANTUUU!", "cu"),
    (1450, 1510, "KAEL", "Mundur! Aku di depan.", "cu"),
    (1560, 1620, "RAKA", "Tunggu... dia nggak menyerang.", "cu"),
    (1630, 1720, "SHADOW", "...Ini punya siapa?", dict(side=2.0)),
    (1730, 1790, "BIBI", "TEDDY AKU!!", "cu"),
    (1860, 1940, "SHADOW", "Tadi siang jatuh di tangga. Aku Penjaga Malam, bukan hantu.", dict(side=2.0)),
    (1950, 2020, "DIMAS", "Terus kenapa matamu menyala?!", dict(dist=2.0, side=-0.9)),
    (2030, 2090, "SHADOW", "...Itu senter. Baterainya bocor.", dict(side=2.0)),
    (2100, 2190, "LUNA", "Zane, coba buka kacamata kamu.", dict(dist=2.2, side=0.8)),
    (2200, 2270, "ZANE", "...Pantesan dari tadi gelap banget.", "cu"),
    (2290, 2350, "MIKA", "Konten aman! Nggak ada hantu!", dict(side=-1.0)),
    (2420, 2500, "SHADOW", "Besok jangan ketinggalan lagi ya... atau kusimpan.", None),
]

CAM_SHOTS = [
    (1,    (0, 15, 1.5),   (0, 24, 1.4),  28, (0, 13.5, 1.5)),
    (91,   (0, 21, 1.7),   (0, 24, 1.7),  50, None),
    (151,  (0, -20, 1.8),  (0, -7.8, 1.3), 24, (0, -18.5, 1.8)),
    (711,  (0, -14, 1.7),  (0, 10, 1.4),  28, (0, -3, 1.7)),
    (1201, (0, 2.0, 1.7),  (0, 14, 1.4),  35, (0, 3.0, 1.7)),
    (1511, (0, 2.5, 1.7),  (0, 14, 1.4),  35, None),
    (1791, (0, 2.0, 1.5),  (0, 10, 1.4),  35, None),
    (2351, (0, 2.5, 1.7),  (0, 16, 1.4),  35, None),
    (2601, (0, 19.5, 1.7), (0, 22, 1.7),  50, None),
]


# ------------------------------------------------------------------ timeline murni-python
class Timeline:
    def __init__(self):
        self.kf = {k: {} for k in CH}      # kf[k][frame] = (x, y, z, rz)
        self.wlog = {k: [] for k in CH}    # rentang jalan: (f0, f1, jarak meter)
        self.slog = {k: [] for k in CH}    # rentang gemetar (shake)
        self.st = {}
        self.log = {}
        self._build()

    def _heading(self, dx, dy):
        return math.atan2(dy, dx) - math.pi / 2

    def _unwrap(self, k, rz):
        prev = self.st[k]["rz"]
        while rz - prev > math.pi:
            rz -= 2 * math.pi
        while rz - prev < -math.pi:
            rz += 2 * math.pi
        return rz

    def _key(self, k, f, x, y, rz, z=0.0):
        self.kf[k][int(f)] = (x, y, z, rz)
        self.st[k].update(x=x, y=y, rz=rz)

    def place(self, k, x, y, face=(0, 1)):
        self.st[k] = {"x": x, "y": y, "rz": self._heading(*face)}
        self._key(k, 1, x, y, self.st[k]["rz"])

    def hold(self, k, f):
        s = self.st[k]
        self._key(k, f, s["x"], s["y"], s["rz"])

    def face(self, k, f0, dx, dy, dur=TURN):
        s = self.st[k]
        self.hold(k, f0)
        self._key(k, f0 + dur, s["x"], s["y"], self._unwrap(k, self._heading(dx, dy)))
        return f0 + dur

    def walk(self, k, f0, x, y, speed=WALK):
        f0 = int(f0)
        x0, y0, _z0, old = self.pos_at(k, f0)      # mulai dari posisi NYATA di f0
        # rencana lama setelah f0 dibatalkan (dijadwal ulang oleh walk ini)
        for ff in [ff for ff in self.kf[k] if ff > f0]:
            del self.kf[k][ff]
        clipped = []
        for (a, b, d) in self.wlog[k]:
            if a >= f0:
                continue
            if b > f0:
                d = d * (f0 - a) / max(1, b - a)
                b = f0
            clipped.append((a, b, d))
        self.wlog[k] = clipped
        self.st[k].update(x=x0, y=y0, rz=old)
        dx, dy = x - x0, y - y0
        dist = math.hypot(dx, dy)
        new = self._unwrap(k, self._heading(dx, dy))
        self._key(k, f0, x0, y0, old)
        t0 = f0
        if abs(new - old) > 0.1:
            t0 = f0 + TURN
            self._key(k, t0, x0, y0, new)
        f1 = t0 + max(1, round(dist / speed))
        slow = speed <= WALK * 1.01
        stp, amp = (14, 0.05) if slow else (8, 0.10)
        # zigzag = langkah berjalan: posisi naik linear di SEPANJANG jalur (bukan diam di x0,y0!)
        for i, ff in enumerate(range(int(t0 + stp // 2), int(f1 - stp // 2), stp)):
            t = (ff - t0) / max(1, f1 - t0)
            self.kf[k][int(ff)] = (x0 + dx * t, y0 + dy * t, amp if i % 2 == 0 else 0.0, new)
        self._key(k, f1, x, y, new)
        self.wlog[k].append((t0, f1, dist))
        return f1

    def step(self, k, f0, f1, dx, dy):
        s = self.st[k]
        self._key(k, f0, s["x"], s["y"], s["rz"])
        self._key(k, f1, s["x"] + dx, s["y"] + dy, s["rz"])
        self.wlog[k].append((int(f0), int(f1), math.hypot(dx, dy)))

    def shake(self, k, f0, f1, amp=0.08):
        s = self.st[k]
        for i, ff in enumerate(range(f0, f1, 3)):
            self._key(k, ff, s["x"], s["y"], s["rz"] + (amp if i % 2 else -amp))
        self._key(k, f1, s["x"], s["y"], s["rz"])
        self.slog[k].append((int(f0), int(f1)))

    # ------------------------------------------------------------------ koreografi
    def _build(self):
        for k, (x, y) in START.items():
            self.place(k, x, y, (0, -1))
        self.place("SHADOW", 0, 24, (0, -1))
        group = list(START)

        ends = [self.walk(k, 720, self.st[k]["x"], self.st[k]["y"] + 14) for k in group]
        assert len(set(ends)) == 1 and ends[0] == 1035, ends
        self.log["march"] = ends[0]

        self.log["shadow_walk"] = self.walk("SHADOW", 1200, 0, 12.5, SLOW)     # 1545
        self.shake("DIMAS", 1290, 1380)
        self.step("DIMAS", 1380, 1400, 0, -1.2)
        self.step("KAEL", 1440, 1460, 0, 1.0)
        self.step("RAKA", 1530, 1550, 0, 0.8)

        self.log["bibi_run"] = self.walk("BIBI", FASE3_BIBI_RUN_FRAME, 0, 11.2, RUN)   # 829
        self.log["shadow_leave"] = self.walk("SHADOW", 2360, 0, 22)              # 2579
        self.face("SHADOW", self.log["shadow_leave"] + 6, 0, -1)
        for k in CH:
            self.hold(k, END)

    def pos_at(self, k, f):
        ks = sorted(self.kf[k])
        if f <= ks[0]:
            return self.kf[k][ks[0]]
        if f >= ks[-1]:
            return self.kf[k][ks[-1]]
        i = bisect.bisect_right(ks, f) - 1
        f0, f1 = ks[i], ks[i + 1]
        a, b = self.kf[k][f0], self.kf[k][f1]
        t = (f - f0) / (f1 - f0) if f1 > f0 else 0.0
        return tuple(a[j] + (b[j] - a[j]) * t for j in range(4))

    def pos(self, k, f):        # kompatibel roblox_story
        return self.pos_at(CH_INV.get(k, k), f)


CH_INV = {v: k for k, v in CH.items()}


# ------------------------------------------------------------------ terapkan ke Blender
def reset_anim(objs):
    for o in objs:
        if o.animation_data:
            o.animation_data_clear()


def apply(tl, col=None):
    """Tulis keyframe ke root Empty tiap karakter, lampu, EyeGlow, dan visibilitas properti."""
    import bpy
    from mathutils import Vector, Euler
    from . import kit as K

    for k, objname in CH.items():
        ob = bpy.data.objects.get(objname)
        if ob is None:
            print("[anim][SKIP] objek tidak ada:", objname)
            continue
        for f in sorted(tl.kf[k]):
            x, y, z, rz = tl.kf[k][f]
            K.key(ob, "location", f, Vector((x, y, z)), "LINEAR")
            K.key(ob, "rotation_euler", f, Euler((0.0, 0.0, rz), "XYZ"), "LINEAR")

    # ---- visibilitas properti (show())
    for nm, vis_from, vis_to in (("Teddy_Prop", 1545, 1845), ("C10_Teddy", 1845, 10 ** 9),
                                 ("C05_Sunglasses", 1, 2220)):
        ob = bpy.data.objects.get(nm)
        if ob is None:
            continue
        K.key_vis(ob, 1, vis_from == 1)
        if vis_from > 1:
            K.key_vis(ob, vis_from - 1, False)
            K.key_vis(ob, vis_from, True)
        K.key_vis(ob, vis_to - 1, True)
        K.key_vis(ob, vis_to, False)

    # ---- mata Penjaga (material EyeGlow)
    m = bpy.data.materials.get("EyeGlow")
    if m is not None and m.node_tree:
        bsdf = K.get_bsdf(m)
        path = 'nodes["%s"].inputs["Emission Strength"].default_value' % bsdf.name
        for f, v in ((1, 0.0), (70, 0.0), (80, 7.0), (1850, 2.5), (2600, 9.0)):
            K.key_node(m.node_tree, path, f, v, "CONSTANT")

    # ---- lampu berkedip (flicker())
    L = bpy.data.lights.get("LIGHT_Lorong")
    if L is not None:
        pat = [1, .1, 1, .3, 1, 0, 1, 1]
        for (f0, f1, base) in ((1, 150, 800), (1036, 1200, 600), (1200, 1545, 500)):
            for i, ff in enumerate(range(f0, f1, 4)):
                K.key(L, "energy", ff, base * pat[i % 8], "CONSTANT")
        K.key(L, "energy", 1550, 800.0, "CONSTANT")
        K.key(L, "energy", END, 800.0, "CONSTANT")
    # ---- gerak kecil: lompatan kecil saat bicara (squash & stretch, murni kosmetik)
    for (a, b, who, txt, shot) in DIALOG:
        ob = bpy.data.objects.get(CH[who])
        if ob is None:
            continue
        K.kick(ob, a + 4, amount=0.022 if "!" in txt else 0.014, dur=7, interp="BACK")
        if "!" in txt and (b - a) > 50:
            K.kick(ob, max(a + 34, (a + b) // 2), amount=0.012, dur=6, interp="BOUNCE")
    print("[anim] keyframe karakter + lampu + EyeGlow + visibilitas + lompat bicara selesai")
    return tl
