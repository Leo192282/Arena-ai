"""hantu/characters.py — 10 avatar Roblox R15 3D prosedural sesuai foto referensi.

Setiap karakter = Empty root (C01_Raka ... C10_Bibi) + child mesh:
  torso, kepala (box bevel besar), 2 lengan (upper/lower), 2 kaki (upper/lower),
  wajah (mata hitam glossy + catchlight, alis, mulut), rambut, aksesori sesuai foto.
Properti: Teddy_Prop (child C06_Penjaga, lokal (0, 0.55, 1.1)), C10_Teddy (child C10_Bibi),
          C05_Sunglasses (child C05_Zane di dahi, objek terpisah), material EyeGlow (emisi putih).
Root rotasi (0,0,0) -> model menghadap +Y. Tinggi ±1.86 m.
"""
import math
import bpy
from mathutils import Vector, Euler, Matrix

from . import kit as K

R = math.radians

CHAR_NAMES = ["C01_Raka", "C02_Luna", "C03_Kael", "C04_Mika", "C05_Zane",
              "C06_Penjaga", "C07_Nana", "C08_Dimas", "C09_Noel", "C10_Bibi"]

# ------------------------------------------------------------------ palet per karakter (dari foto)
PAL = {
    "C01_Raka": dict(skin="#F2CBA8", top="#16161A", sleeve="#16161A", pants="#121216", shoes="#F2F2F2",
                     hair="#101014", hair_style="spiky_black", acc=["glasses_round", "cross_chain", "hoodie_cross"]),
    "C02_Luna": dict(skin="#F6D5B6", top="#F2EFE8", sleeve="#F2EFE8", pants="#EFEBE1", shoes="#F4F4F4",
                     hair="#F1D9A6", hair_style="long_blonde", acc=["bear_hat", "bow_chest", "knit_set"]),
    "C03_Kael": dict(skin="#F2CBA8", top="#121216", sleeve="#121216", pants="#0E0E12", shoes="#E9E9E9",
                     hair="#101014", hair_style="spiky_black", acc=["horns_red", "mask_black", "cracks_red", "belt"]),
    "C04_Mika": dict(skin="#F6D5B6", top="#F2E6E8", sleeve="#F4A9BC", pants="#F1F1F4", shoes="#F4A9BC",
                     hair="#6B4423", hair_style="long_brown", acc=["headphones", "bow_head", "skirt", "knee_socks", "tee_print"]),
    "C05_Zane": dict(skin="#F2CBA8", top="#E9E9EC", sleeve="#E9E9EC", pants="#1B1B21", shoes="#F2F2F2",
                     hair="#EDEDEF", hair_style="spiky_white", acc=["shades_head", "star_chest", "chain_pants"]),
    "C06_Penjaga": dict(skin="#141A26", top="#0F131C", sleeve="#0F131C", pants="#0C0F16", shoes="#07090D",
                        hair="#0B0B0F", hair_style="short_black", acc=["cap_black", "cracks_white", "dark_face", "glow_eyes"]),
    "C07_Nana": dict(skin="#F6D5B6", top="#F7B9C7", sleeve="#F8E3E8", pants="#F4F1EA", shoes="#F4A9BC",
                     hair="#F3A8BC", hair_style="long_pink", acc=["headphones_cat", "skirt", "knee_socks", "plush_white"]),
    "C08_Dimas": dict(skin="#F2CBA8", top="#D6D8DD", sleeve="#D6D8DD", pants="#15151A", shoes="#F2F2F2",
                      hair="#101014", hair_style="spiky_black", acc=["star_chest_black", "cargo", "backpack", "hoodie"]),
    "C09_Noel": dict(skin="#F2CBA8", top="#0F1522", sleeve="#0F1522", pants="#0B1018", shoes="#DDE7F5",
                     hair="#101014", hair_style="spiky_black", acc=["horns_blue", "mask_black", "cracks_blue", "chain_pants"]),
    "C10_Bibi": dict(skin="#F6D5B6", top="#F5EEE1", sleeve="#F3E2CC", pants="#EFE3D2", shoes="#F4A9BC",
                     hair="#F1D9A6", hair_style="long_blonde", acc=["bear_hat_bibi", "blue_eyes", "plaid_pants"]),
}


# ------------------------------------------------------------------ helper material per karakter
class Mats:
    def __init__(self, name, pal):
        self.skin = K.mat("M_%s_Skin" % name, pal["skin"], 0.55, coat=0.15, spec=0.45, noise=0.05, noise_scale=180)
        self.top = K.mat("M_%s_Top" % name, pal["top"], 0.72, coat=0.1, spec=0.35, noise=0.25, noise_scale=260)
        self.sleeve = K.mat("M_%s_Sleeve" % name, pal["sleeve"], 0.72, coat=0.1, spec=0.35, noise=0.25, noise_scale=260)
        self.pants = K.mat("M_%s_Pants" % name, pal["pants"], 0.78, coat=0.1, spec=0.3, noise=0.3, noise_scale=200)
        self.shoes = K.mat("M_%s_Shoes" % name, pal["shoes"], 0.45, coat=0.35, spec=0.5)
        self.hair = K.mat("M_%s_Hair" % name, pal["hair"], 0.42, coat=0.35, spec=0.45, noise=0.12, noise_scale=120)
        self.white = K.mat("M_%s_White" % name, "#F5F5F5", 0.5, coat=0.2)
        self.black = K.mat("M_%s_Black" % name, "#101014", 0.45, coat=0.2)
        self.silver = K.mat("M_%s_Silver" % name, "#D9DDE4", 0.25, metal=0.95, coat=0.2)
        self.gold = K.mat("M_%s_Gold" % name, "#D4AF37", 0.28, metal=0.95, coat=0.2)
        self.blush = K.mat("M_%s_Blush" % name, "#F2A6A6", 0.85, coat=0.0)
        self.lip = K.mat("M_%s_Lip" % name, "#3A0E14", 0.5, coat=0.2)


# ------------------------------------------------------------------ builder satu karakter
class Avatar:
    def __init__(self, name, pal, col):
        self.name = name
        self.pal = pal
        self.col = col
        self.M = Mats(name, pal)
        self.parts = {}
        old = bpy.data.objects.get(name)
        if old is not None:
            for d in list(old.children_recursive):
                bpy.data.objects.remove(d, do_unlink=True)
            bpy.data.objects.remove(old, do_unlink=True)
        for ob in list(bpy.data.objects):
            if ob.name.startswith(name + "_"):
                bpy.data.objects.remove(ob, do_unlink=True)
        self.root = K.empty(name, col=col, size=0.25)
        self.root.rotation_euler = Euler((0, 0, 0), "XYZ")
        self._body()
        self._face()
        self._hair()
        for a in pal["acc"]:
            self._accessory(a)
        self._rig()

    # ---------- rig: pivot sendi (kepala, bahu, siku, pinggul, lutut, torso, pelvis)
    ROOT_Z = {"kepala": (0.0, 0.0, 1.49), "torso": (0.0, 0.0, 1.02), "pelvis": (0.0, 0.0, 0.88),
              "bahuL": (-0.345, 0.0, 1.355), "bahuR": (0.345, 0.0, 1.355),
              "sikuL": (-0.355, 0.0, 1.02), "sikuR": (0.355, 0.0, 1.02),
              "pinggulL": (-0.145, 0.0, 0.88), "pinggulR": (0.145, 0.0, 0.88),
              "lututL": (-0.145, 0.0, 0.45), "lututR": (0.145, 0.0, 0.45)}
    ROOT_Z = {k: v for k, v in ROOT_Z.items()}
    ROOT_Z.update({"BahuL": ROOT_Z["bahuL"], "BahuR": ROOT_Z["bahuR"], "SikuL": ROOT_Z["sikuL"],
                   "SikuR": ROOT_Z["sikuR"], "PinggulL": ROOT_Z["pinggulL"], "PinggulR": ROOT_Z["pinggulR"],
                   "LututL": ROOT_Z["lututL"], "LututR": ROOT_Z["lututR"], "Kepala": ROOT_Z["kepala"],
                   "Torso": ROOT_Z["torso"], "Pelvis": ROOT_Z["pelvis"]})

    def _rig(self):
        """Kelompokkan part ke pivot sendi supaya bisa dianimasikan (jalan, bicara, idle).
        Koordinat semua part standar di ruang root; pivot hanya hasil translasi -> lokal = dunia - pivot."""
        W = self.ROOT_Z
        self.piv = {}
        self.piv_world = {}

        def wp(key):                                  # posisi dunia pivot (relatif root)
            return W[key]

        def mk(name, key, parent_name=None):
            w = wp(key)
            pl = wp(parent_key_map[parent_name]) if parent_name else (0.0, 0.0, 0.0)
            loc = (w[0] - pl[0], w[1] - pl[1], w[2] - pl[2])
            e = K.empty("%s_J_%s" % (self.name, name), loc, parent=(self.piv[parent_name] if parent_name else self.root),
                        col=self.col, size=0.07)
            self.piv[name] = e
            self.piv_world[name] = w
            return e

        parent_key_map = {"Kepala": "kepala", "Torso": "torso", "Pelvis": "pelvis",
                          "BahuL": "bahuL", "BahuR": "bahuR", "PinggulL": "pinggulL", "PinggulR": "pinggulR"}
        # hierarki: root -> Pelvis -> {Torso -> {Kepala, Bahu -> Siku}, Pinggul -> Lutut}
        # (condong badan / napas ikut membawa kepala & lengan; kaki menempel di pinggul)
        mk("Pelvis", "pelvis")
        mk("Torso", "torso", "Pelvis")
        mk("Kepala", "kepala", "Torso")
        for t in ("L", "R"):
            mk("Bahu" + t, "bahu" + t, "Torso")
            mk("Siku" + t, "siku" + t, "Bahu" + t)
            mk("Pinggul" + t, "pinggul" + t, "Pelvis")
            mk("Lutut" + t, "lutut" + t, "Pinggul" + t)
        alias = {"armL": "BahuL", "armR": "BahuR", "foreL": "SikuL", "foreR": "SikuR",
                 "legL": "PinggulL", "legR": "PinggulR", "kneeL": "LututL", "kneeR": "LututR",
                 "Kepala": "Kepala", "Torso": "Torso", "pelvis": "Pelvis"}
        self.piv.update({a: self.piv[b] for a, b in alias.items() if b in self.piv})
        self.piv_world.update({a: self.piv_world[b] for a, b in alias.items() if b in self.piv_world})

        for ob in list(self.root.children):
            if ob.type != "MESH":
                continue
            tag = ob.name[len(self.name) + 1:] if ob.name.startswith(self.name + "_") else ob.name
            pname = self._part_target(tag)
            if pname is None:
                continue
            old = ob.location.copy()
            w = self.piv_world[pname]
            ob.parent = self.piv[pname]
            ob.location = Vector((old.x - w[0], old.y - w[1], old.z - w[2]))
            try:
                ob.matrix_parent_inverse = Matrix.Identity(4)
            except Exception:
                pass

    def _part_target(self, tag):
        """Nama pivot untuk sebuah part (lihat ROOT_Z)."""
        head_pref = ("Kepala", "Mata", "CahayaMata", "Alis", "Mulut", "Pipi", "Rambut", "Poni", "Jambul",
                     "Masker", "WajahGelap", "Kacamata", "Topi", "Telinga", "Headband", "EarCup",
                     "PitaRambut", "Tanduk")
        if tag.startswith(head_pref):
            return "Kepala"
        if tag.startswith(("LenganAtas", "Bahu", "RetakanLenganA")):
            return "Bahu" + ("L" if tag.endswith("L") else "R")
        if tag.startswith(("LenganBawah", "Tangan", "RetakanLenganB")):
            return "Siku" + ("L" if tag.endswith("L") else "R")
        if tag.startswith(("KakiAtas", "RetakanKaki")):
            return "Pinggul" + ("L" if tag.endswith("L") else "R")
        if tag.startswith(("KakiBawah", "Sepatu", "KausKaki", "PitaKK")):
            return "Lutut" + ("L" if tag.endswith("L") else "R")
        if tag.startswith("KotakVert"):
            side = "L" if "L" in tag[9:11] else "R"
            return "Pinggul" + side
        if tag.startswith(("Rok", "IkatPinggang", "KepalaSabuk", "RantaiP")):
            return "Pelvis"
        if tag.startswith("RantaiG"):
            return "PinggulR"
        if tag.startswith(("KantongCargo", "CargoTali")):
            return "Pinggul" + ("L" if tag.endswith("L") else "R")
        if tag.startswith("Boneka"):
            return "BahuL"
        return "Torso"

    # ---------- util penamaan + parenting
    def _n(self, tag):
        return "%s_%s" % (self.name, tag)

    def bx(self, tag, size, loc, material, rot=(0, 0, 0), parent=None, bevel=0.03, segs=3, scale=(1, 1, 1)):
        return K.box(self._n(tag), size, loc, material, rot, parent or self.root, self.col,
                     bevel=bevel, segs=segs, scale=scale)

    def cy(self, tag, radius, depth, loc, material, axis="Z", rot=(0, 0, 0), parent=None,
           segs=18, radius2=None, bevel=0.0):
        return K.cyl(self._n(tag), radius, depth, loc, material, axis, rot, parent or self.root,
                     self.col, segs=segs, radius2=radius2, bevel=bevel)

    def sp(self, tag, radius, loc, material, scale=(1, 1, 1), rot=(0, 0, 0), parent=None, rings=12, segs=16):
        return K.sph(self._n(tag), radius, loc, material, scale, rot, parent or self.root, self.col, rings, segs)

    def cap(self, tag, radius, length, loc, material, axis="Z", rot=(0, 0, 0), parent=None):
        return K.capsule(self._n(tag), radius, length, loc, material, axis, rot, parent or self.root, self.col)

    # ---------- tubuh R15 modern (blok dengan bevel & sendi bulat)
    def _body(self):
        M = self.M
        # pelvis + pinggang
        self.parts["pelvis"] = self.bx("Pelvis", (0.40, 0.26, 0.18), (0, 0, 0.88), M.pants, bevel=0.05)
        # torso (hoodie/jaket)
        self.parts["torso"] = self.bx("Torso", (0.52, 0.30, 0.50), (0, 0, 1.16), M.top, bevel=0.06, segs=4)
        # bahu bulat
        for sgn, tag in ((-1, "L"), (1, "R")):
            self.sp("Bahu" + tag, 0.105, (sgn * 0.325, 0, 1.355), M.sleeve)
            # lengan atas + bawah (kapsul -> sendi bulat halus)
            ua = self.cap("LenganAtas" + tag, 0.098, 0.34, (sgn * 0.345, 0, 1.17), M.sleeve)
            la = self.cap("LenganBawah" + tag, 0.090, 0.32, (sgn * 0.355, 0, 0.86), M.sleeve)
            hd = self.sp("Tangan" + tag, 0.082, (sgn * 0.36, 0.01, 0.69), M.skin, scale=(1, 1.05, 0.95))
            self.parts["upper_arm" + tag] = ua
            self.parts["lower_arm" + tag] = la
            self.parts["hand" + tag] = hd
            # kaki
            ul = self.cap("KakiAtas" + tag, 0.115, 0.44, (sgn * 0.145, 0, 0.62), M.pants)
            ll = self.cap("KakiBawah" + tag, 0.100, 0.36, (sgn * 0.145, 0, 0.28), M.pants)
            sh = self.bx("Sepatu" + tag, (0.235, 0.36, 0.13), (sgn * 0.145, 0.045, 0.065), M.shoes, bevel=0.05, segs=4)
            self.parts["upper_leg" + tag] = ul
            self.parts["lower_leg" + tag] = ll
            self.parts["shoe" + tag] = sh
        # leher
        self.cy("Leher", 0.085, 0.09, (0, 0, 1.455), M.skin)

    # ---------- kepala + wajah
    def _face(self):
        M = self.M
        pal = self.pal
        # kepala: box besar bevel 4 segmen -> silinder membulat ala Roblox
        self.parts["head"] = self.bx("Kepala", (0.44, 0.42, 0.36), (0, 0, 1.66), M.skin, bevel=0.11, segs=4)
        fy = 0.212
        eye_mat = K.mat("M_%s_Mata" % self.name, "#0B0B0E", 0.12, coat=0.6, spec=0.7)
        if "blue_eyes" in pal["acc"]:
            eye_mat = K.mat("M_%s_MataBiru" % self.name, "#2F6FD8", 0.12, coat=0.6, emission="#2F6FD8", emit=0.6)
        glow = "glow_eyes" in pal["acc"]
        if glow:
            eye_mat = K.mat("EyeGlow", "#FFFFFF", 0.2, coat=0.0, emission="#FFFFFF", emit=15.0)
        # mata: bola pipih glossy + catchlight (glow_eyes: lebih besar & menyala)
        er = 0.055 if glow else 0.045
        ey = (fy + 0.004) if glow else (fy - 0.006)     # glow: menonjol di depan pelat wajah gelap
        for sgn, tag in ((-1, "L"), (1, "R")):
            e = self.sp("Mata" + tag, er, (sgn * 0.095, ey, 1.705), eye_mat, scale=(1.0, 0.55, 1.12))
            self.parts["eye" + tag] = e
            if not glow:
                self.sp("CahayaMata" + tag, 0.015, (sgn * 0.095 - 0.015, ey + 0.022, 1.725), M.white)
            self.parts["brow" + tag] = self.bx("Alis" + tag, (0.090, 0.022, 0.018),
                                               (sgn * 0.095, fy, 1.768), M.black,
                                               rot=(0, R(-12 if sgn > 0 else 12), 0), bevel=0.006, segs=2)
        # mulut (pita melengkung senyum tipis) + bibir
        v, f = K.ribbon_vf(0.078, 0.020, -150, -30, 0.020)
        self.parts["mouth"] = K.mesh_obj(self._n("Mulut"), v, f, M.lip, (0, fy + 0.010, 1.658),
                                         (0, 0, 0), (1, 1, 1), self.root, self.col, True, 0.0, 2)
        # mulut terbuka (elipsoid gelap) — ditutup (skala z kecil) lalu dibuka saat bicara oleh motion.py
        mm = K.mat("M_%s_MulutBuka" % self.name, "#26070A", 0.55, coat=0.15)
        self.parts["mouth_open"] = K.sph(self._n("MulutBuka"), 0.060, (0, fy + 0.012, 1.646), mm,
                                         scale=(1.15, 0.30, 0.85), parent=self.root, col=self.col,
                                         rings=10, segs=14)
        self.parts["mouth_open"].scale = (1.0, 1.0, 0.03)
        if pal["acc"] and ("blue_eyes" in pal["acc"] or "knee_socks" in pal["acc"] or "bow_chest" in pal["acc"]):
            self.sp("PipiL", 0.035, (-0.155, fy - 0.03, 1.635), M.blush, scale=(1.2, 0.35, 0.7))
            self.sp("PipiR", 0.035, (0.155, fy - 0.03, 1.635), M.blush, scale=(1.2, 0.35, 0.7))

    # ---------- rambut
    def _hair(self):
        M = self.M
        st = self.pal["hair_style"]
        if st.startswith("spiky"):
            # tutup kepala + jambul/jurai
            self.bx("RambutTutup", (0.48, 0.46, 0.16), (0, -0.01, 1.845), M.hair, bevel=0.07, segs=4)
            self.bx("RambutBelakang", (0.44, 0.10, 0.30), (0, -0.19, 1.70), M.hair, bevel=0.04)
            for i, (x, y, z, rx, ry, rz) in enumerate((
                    (-0.17, 0.19, 1.80, -0.55, 0.15, 0.25), (-0.06, 0.21, 1.82, -0.5, -0.1, -0.15),
                    (0.06, 0.21, 1.82, -0.5, 0.12, 0.1), (0.17, 0.19, 1.80, -0.55, -0.2, -0.25),
                    (0.0, -0.02, 1.96, -0.35, 0.0, 0.15), (-0.12, -0.06, 1.94, -0.5, 0.2, 0.4),
                    (0.12, -0.06, 1.94, -0.5, -0.2, -0.4), (0.22, 0.0, 1.83, 0.1, 0.5, 0.1),
                    (-0.22, 0.0, 1.83, 0.1, -0.5, -0.1))):
                self.cy("Jambul%02d" % i, 0.062, 0.20, (x, y, z), M.hair, radius2=0.006,
                        rot=(rx, ry, rz), segs=10)
        elif st.startswith("long"):
            self.bx("RambutTutup", (0.50, 0.48, 0.18), (0, -0.01, 1.855), M.hair, bevel=0.08, segs=4)
            self.bx("RambutBelakang", (0.38, 0.13, 0.78), (0, -0.185, 1.47), M.hair, bevel=0.06, segs=4)
            self.cy("RambutBelakangAtas", 0.20, 0.14, (0, -0.16, 1.80), M.hair, axis="Z", segs=18,
                    radius2=0.24, bevel=0.04)
            for i, (x, z, ln) in enumerate(((-0.13, 1.12, 0.34), (0.0, 1.06, 0.40), (0.13, 1.12, 0.34))):
                self.cy("RambutBelakangUjung%d" % i, 0.085, ln, (x, -0.175, z), M.hair, radius2=0.035, segs=12)
            self.bx("RambutSisiL", (0.10, 0.28, 0.80), (-0.265, -0.02, 1.50), M.hair, bevel=0.05)
            self.bx("RambutSisiR", (0.10, 0.28, 0.80), (0.265, -0.02, 1.50), M.hair, bevel=0.05)
            self.bx("RambutDepanL", (0.070, 0.080, 0.56), (-0.232, 0.135, 1.53), M.hair, rot=(0, 0, R(-6)), bevel=0.033)
            self.bx("RambutDepanR", (0.070, 0.080, 0.56), (0.232, 0.135, 1.53), M.hair, rot=(0, 0, R(6)), bevel=0.033)
            self.bx("Poni", (0.36, 0.07, 0.11), (0, 0.205, 1.848), M.hair, bevel=0.035)
            # ujung rambut melengkung
            for sgn, tag in ((-1, "L"), (1, "R")):
                self.cap("RambutUjung" + tag, 0.068, 0.50, (sgn * 0.265, -0.06, 1.08), M.hair)
        else:   # short_black
            self.bx("RambutTutup", (0.48, 0.46, 0.16), (0, -0.01, 1.845), M.hair, bevel=0.07, segs=4)
            self.bx("RambutBelakang", (0.44, 0.10, 0.26), (0, -0.19, 1.72), M.hair, bevel=0.04)
            self.bx("Poni", (0.40, 0.07, 0.10), (0, 0.205, 1.845), M.hair, bevel=0.035)

    # ---------- aksesori
    def _accessory(self, a):
        M = self.M
        fn = getattr(self, "_acc_" + a, None)
        if fn:
            fn()

    # == kepala ==
    def _acc_glasses_round(self):
        gm = K.mat("M_Kacamata_Raka", "#15151A", 0.3, coat=0.4)
        lens = K.mat("M_Lensa_Raka", "#2A2A33", 0.08, coat=0.9, spec=0.9)
        for sgn, tag in ((-1, "L"), (1, "R")):
            self.cy("KacamataRing" + tag, 0.072, 0.022, (sgn * 0.095, 0.236, 1.705), gm, axis="Y", segs=20)
            self.cy("KacamataLensa" + tag, 0.060, 0.026, (sgn * 0.095, 0.240, 1.705), lens, axis="Y", segs=20)
        self.bx("KacamataJembatan", (0.085, 0.022, 0.018), (0, 0.238, 1.710), gm, bevel=0.005, segs=2)
        for sgn, tag in ((-1, "L"), (1, "R")):
            self.bx("KacamataTangkai" + tag, (0.018, 0.26, 0.018), (sgn * 0.215, 0.11, 1.710), gm, bevel=0.005, segs=2)

    def _acc_shades_head(self):
        gm = K.mat("M_KacamataZane", "#0C0C10", 0.18, coat=0.7)
        self.bx("KacamataDahi", (0.44, 0.06, 0.085), (0, 0.185, 1.905), gm, bevel=0.03, segs=3)
        self.bx("KacamataDahiBingkai", (0.48, 0.05, 0.028), (0, 0.185, 1.95), gm, bevel=0.01, segs=2)

    def _acc_bear_hat(self):
        self._bear_hat()

    def _bear_hat(self):
        hm = K.mat("M_TopiBeruang", "#F6F6F6", 0.85, coat=0.05, spec=0.25, noise=0.4, noise_scale=300)
        self.sp("TopiBeruang", 0.238, (0, -0.01, 1.895), hm, scale=(1.04, 1.0, 0.80))
        self.cy("TopiTepi", 0.250, 0.055, (0, -0.01, 1.835), hm, segs=28)
        for sgn, tag in ((-1, "L"), (1, "R")):
            self.sp("Telinga" + tag, 0.085, (sgn * 0.165, -0.02, 2.075), hm, scale=(1, 0.8, 1))
            self.sp("TelingaDalam" + tag, 0.048, (sgn * 0.165, 0.012, 2.075), K.mat("M_TopiDalam", "#E8B4BC", 0.8),
                    scale=(1, 0.5, 1))
        # wajah beruang kecil (hidung + mata) di depan topi
        sm = K.mat("M_TopiHidung", "#2A2A2E", 0.35)
        self.sp("TopiMoncong", 0.058, (0, 0.212, 1.872), hm, scale=(1.15, 0.75, 0.85))
        self.sp("TopiHidung", 0.028, (0, 0.246, 1.882), sm, scale=(1.2, 0.7, 0.9))
        self.sp("TopiMataL", 0.013, (-0.070, 0.222, 1.930), sm)
        self.sp("TopiMataR", 0.013, (0.070, 0.222, 1.930), sm)

    def _acc_bear_hat_bibi(self):
        self._bear_hat()

    def _acc_cap_black(self):
        cm = K.mat("M_TopiHitam", "#12141B", 0.62, coat=0.15, noise=0.2, noise_scale=300)
        self.sp("Topi", 0.232, (0, -0.01, 1.885), cm, scale=(1.04, 1.0, 0.80))
        self.cy("TopiTepi", 0.246, 0.055, (0, -0.01, 1.825), cm, segs=28)
        self.bx("TopiBrim", (0.40, 0.24, 0.035), (0, 0.30, 1.822), cm, rot=(R(-8), 0, 0), bevel=0.015)
        self.sp("TopiLogo", 0.045, (0, 0.070, 2.060), K.mat("M_TopiLogo", "#3A4458", 0.4), scale=(1, 1, 0.5))

    def _acc_horns_red(self):
        hm = K.mat("M_Tanduk_Merah", "#E11D48", 0.3, coat=0.4, emission="#E11D48", emit=1.0)
        self._horns(hm)

    def _acc_horns_blue(self):
        hm = K.mat("M_Tanduk_Biru", "#3B82F6", 0.3, coat=0.4, emission="#3B82F6", emit=1.0)
        self._horns(hm)

    def _horns(self, hm):
        for sgn, tag in ((-1, "L"), (1, "R")):
            self.cy("Tanduk" + tag, 0.070, 0.30, (sgn * 0.165, -0.02, 2.00), hm, radius2=0.008,
                    rot=(R(-0.12), R(0.30 * -sgn), 0), segs=14)
            self.cy("TandukUjung" + tag, 0.045, 0.16, (sgn * 0.155, 0.02, 2.11), hm, radius2=0.006,
                    rot=(R(0.2), R(0.45 * -sgn), 0), segs=12)

    def _acc_mask_black(self):
        mm = K.mat("M_Masker", "#0E0E13", 0.8, coat=0.05, noise=0.35, noise_scale=300)
        self.bx("Masker", (0.42, 0.10, 0.19), (0, 0.188, 1.575), mm, bevel=0.05, segs=4)
        self.bx("MaskerHidung", (0.15, 0.06, 0.085), (0, 0.226, 1.640), mm, bevel=0.03)
        for sgn, tag in ((-1, "L"), (1, "R")):
            self.bx("MaskerTali" + tag, (0.02, 0.26, 0.03), (sgn * 0.205, 0.06, 1.655), mm, bevel=0.006, segs=2)

    def _acc_dark_face(self):
        dm = K.mat("M_WajahGelap", "#080B12", 0.9, coat=0.0, spec=0.15)
        self.bx("WajahGelap", (0.405, 0.06, 0.32), (0, 0.196, 1.66), dm, bevel=0.06, segs=4)

    def _acc_blue_eyes(self):
        pass   # warna mata biru sudah ditangani di _face

    def _acc_headphones(self):
        hm = K.mat("M_Headphone_Putih", "#F6F6F6", 0.4, coat=0.35)
        am = K.mat("M_HeadphoneAksen", "#F4A6B8", 0.45, coat=0.3)
        self.bx("Headband", (0.06, 0.12, 0.44), (0, -0.01, 1.90), hm, bevel=0.03, segs=3)
        self.bx("HeadbandAtas", (0.50, 0.12, 0.06), (0, -0.01, 2.12), hm, bevel=0.03, segs=3)
        for sgn, tag in ((-1, "L"), (1, "R")):
            self.cy("EarCup" + tag, 0.115, 0.09, (sgn * 0.285, -0.01, 1.74), hm, axis="X", segs=24)
            self.cy("EarCupDalam" + tag, 0.070, 0.10, (sgn * 0.29, -0.01, 1.74), am, axis="X", segs=22)
            self.bx("HeadbandSisi" + tag, (0.05, 0.11, 0.34), (sgn * 0.255, -0.01, 1.90), hm, bevel=0.025)

    def _acc_headphones_cat(self):
        hm = K.mat("M_Headphone_Putih", "#F6F6F6", 0.4, coat=0.35)
        am = K.mat("M_HeadphoneAksen", "#F4A6B8", 0.45, coat=0.3)
        self.bx("Headband", (0.06, 0.12, 0.44), (0, -0.01, 1.90), hm, bevel=0.03, segs=3)
        self.bx("HeadbandAtas", (0.50, 0.12, 0.06), (0, -0.01, 2.12), hm, bevel=0.03, segs=3)
        for sgn, tag in ((-1, "L"), (1, "R")):
            self.cy("EarCup" + tag, 0.115, 0.09, (sgn * 0.285, -0.01, 1.74), hm, axis="X", segs=24)
            self.cy("EarCupDalam" + tag, 0.070, 0.10, (sgn * 0.29, -0.01, 1.74), am, axis="X", segs=22)
            self.bx("HeadbandSisi" + tag, (0.05, 0.11, 0.34), (sgn * 0.255, -0.01, 1.90), hm, bevel=0.025)
            # telinga kucing segitiga (lebar, menghadap depan-belakang)
            for nm, rr, dep, mat, yy, dz in (("TelingaKucing", 0.105, 0.16, hm, -0.01, 0.0),
                                             ("TelingaKucingDalam", 0.060, 0.10, am, 0.022, -0.012)):
                ob = self.cy(nm + tag, rr, dep, (sgn * 0.185, yy, 2.14 + dz), mat, axis="Y",
                             rot=(0, R(0.18 * -sgn), 0), segs=3)
                ob.scale = (1.0, 1.0, 1.0)

    # == baju ==
    def _acc_hoodie_cross(self):
        # print salib perak di dada + resleting hoodie
        self.bx("HoodieZip", (0.018, 0.02, 0.48), (0, 0.152, 1.16), self.M.silver, bevel=0.004, segs=2)
        self.bx("HoodieSalibV", (0.038, 0.02, 0.17), (0.135, 0.152, 1.21), self.M.silver, bevel=0.006, segs=2)
        self.bx("HoodieSalibH", (0.115, 0.02, 0.036), (0.135, 0.152, 1.235), self.M.silver, bevel=0.006, segs=2)
        self.bx("HoodieKantong", (0.34, 0.05, 0.16), (0, 0.145, 1.02), self.M.black, bevel=0.025)
        self.bx("HoodieTaliL", (0.03, 0.03, 0.20), (-0.075, 0.165, 1.33), self.M.silver, bevel=0.008, segs=2)
        self.bx("HoodieTaliR", (0.03, 0.03, 0.20), (0.075, 0.165, 1.33), self.M.silver, bevel=0.008, segs=2)

    def _acc_cross_chain(self):
        self.cy("Kalung", 0.125, 0.022, (0, 0.035, 1.40), self.M.silver, segs=20)
        self.bx("KalungSalibV", (0.030, 0.018, 0.12), (0, 0.175, 1.315), self.M.silver, bevel=0.004, segs=2)
        self.bx("KalungSalibH", (0.085, 0.018, 0.030), (0, 0.175, 1.330), self.M.silver, bevel=0.004, segs=2)

    def _acc_bow_chest(self):
        bm = K.mat("M_Pita_Abu", "#B8BAC0", 0.55, coat=0.2)
        self.sp("PitaKiri", 0.075, (-0.075, 0.158, 1.245), bm, scale=(1.0, 0.35, 0.85))
        self.sp("PitaKanan", 0.075, (0.075, 0.158, 1.245), bm, scale=(1.0, 0.35, 0.85))
        self.sp("PitaTengah", 0.032, (0, 0.165, 1.245), bm, scale=(1, 0.5, 1))
        # garis-garis knit (tekstur rajutan)
        for i in range(6):
            self.bx("Rajut%02d" % i, (0.50, 0.018, 0.020), (0, 0.152, 0.96 + i * 0.085),
                    K.mat("M_Rajut", "#E4E0D6", 0.9, noise=0.4), bevel=0.005, segs=2)

    def _acc_knit_set(self):
        self.cy("KerahKnit", 0.155, 0.06, (0, 0.0, 1.42), self.M.top, segs=22)

    def _acc_star_chest(self):
        self._star_chest("#0F0F12")

    def _acc_star_chest_black(self):
        self._star_chest("#0F0F12")

    def _star_chest(self, hexc):
        sm = K.mat("M_BintangDada", hexc, 0.5, coat=0.2)
        z = 1.215
        self.bx("BintangV", (0.036, 0.02, 0.135), (0, 0.155, z), sm, bevel=0.005, segs=2)
        self.bx("BintangH", (0.135, 0.02, 0.036), (0, 0.155, z), sm, bevel=0.005, segs=2)
        self.bx("BintangD1", (0.10, 0.02, 0.026), (0, 0.153, z), sm, rot=(0, R(45), 0), bevel=0.004, segs=2)
        self.bx("BintangD2", (0.10, 0.02, 0.026), (0, 0.153, z), sm, rot=(0, R(-45), 0), bevel=0.004, segs=2)

    def _acc_tee_print(self):
        tm = K.mat("M_KaosPutih", "#F7F2F0", 0.8, noise=0.2)
        self.bx("KaosDada", (0.40, 0.035, 0.34), (0, 0.152, 1.20), tm, bevel=0.03)
        # gambar kelinci/beruang kecil: kepala putih + telinga + pita
        pm = K.mat("M_PrintPink", "#F2A6B8", 0.6)
        self.sp("PrintKepala", 0.062, (0, 0.176, 1.235), K.mat("M_PrintPutih", "#FFFFFF", 0.6),
                scale=(1.05, 0.3, 1.0))
        for sgn, tag in ((-1, "L"), (1, "R")):
            self.sp("PrintTelinga" + tag, 0.026, (sgn * 0.045, 0.176, 1.29),
                    K.mat("M_PrintPutih", "#FFFFFF", 0.6), scale=(0.8, 0.3, 1.4))
            self.sp("PrintBola" + tag, 0.015, (sgn * 0.030, 0.185, 1.26), pm)
        self.sp("PrintHidung", 0.012, (0, 0.188, 1.235), pm)
        self.sp("PrintPita", 0.030, (0, 0.176, 1.16), pm, scale=(1.4, 0.3, 0.8))

    def _acc_skirt(self):
        sk = K.mat("M_Rok_%s" % self.name, "#F4F1EE", 0.72, coat=0.1, noise=0.3, noise_scale=240)
        self.cy("Rok", 0.245, 0.26, (0, 0, 0.78), sk, radius2=0.205, segs=26)
        self.cy("RokTepi", 0.252, 0.035, (0, 0, 0.665), sk, segs=26)

    def _acc_knee_socks(self):
        sm = K.mat("M_KausKaki", "#F7F7F7", 0.85, coat=0.05, noise=0.35, noise_scale=260)
        bm = K.mat("M_Pita_KausKaki", "#F4A6B8", 0.55, coat=0.2)
        for sgn, tag in ((-1, "L"), (1, "R")):
            self.cy("KausKaki" + tag, 0.108, 0.30, (sgn * 0.145, 0, 0.23), sm, segs=20)
            self.cy("KausKakiTepi" + tag, 0.112, 0.035, (sgn * 0.145, 0, 0.385), sm, segs=20)
            self.sp("PitaKK1" + tag, 0.030, (sgn * 0.145 - 0.032, 0.108, 0.375), bm, scale=(1.0, 0.4, 0.8))
            self.sp("PitaKK2" + tag, 0.030, (sgn * 0.145 + 0.032, 0.108, 0.375), bm, scale=(1.0, 0.4, 0.8))

    def _acc_bow_head(self):
        bm = K.mat("M_Pita_Pink", "#F4A6B8", 0.5, coat=0.25)
        self.sp("PitaRambutKiri", 0.085, (0.185, 0.03, 2.01), bm, scale=(1.1, 0.45, 0.9), rot=(0, R(-20), 0))
        self.sp("PitaRambutKanan", 0.085, (0.285, 0.03, 2.01), bm, scale=(1.1, 0.45, 0.9), rot=(0, R(20), 0))
        self.sp("PitaRambutTengah", 0.036, (0.235, 0.045, 2.01), bm, scale=(1, 0.5, 1))

    def _acc_hoodie(self):
        self.bx("HoodieKerah", (0.44, 0.22, 0.13), (0, -0.03, 1.44), self.M.top, bevel=0.05, segs=4)
        self.bx("HoodieKantong", (0.32, 0.05, 0.15), (0, 0.148, 1.00), K.mat("M_KantongD", "#C2C4CA", 0.75),
                bevel=0.025)
        for sgn, tag in ((-1, "L"), (1, "R")):
            self.bx("HoodieTali" + tag, (0.028, 0.028, 0.17), (sgn * 0.075, 0.158, 1.32), self.M.white,
                    bevel=0.008, segs=2)

    def _acc_cargo(self):
        cm = K.mat("M_Cargo", "#1D1D23", 0.8, noise=0.3)
        for sgn, tag in ((-1, "L"), (1, "R")):
            self.bx("KantongCargo" + tag, (0.085, 0.24, 0.17), (sgn * 0.245, 0.0, 0.58), cm, bevel=0.03)
            self.bx("CargoTali" + tag, (0.10, 0.05, 0.03), (sgn * 0.245, 0.125, 0.51), self.M.silver,
                    bevel=0.008, segs=2)

    def _acc_backpack(self):
        self.bx("Tas", (0.38, 0.20, 0.44), (0, -0.25, 1.18), self.M.pants, bevel=0.07, segs=4)
        self.bx("TasKantong", (0.24, 0.08, 0.16), (0, -0.37, 1.06), self.M.pants, bevel=0.03)
        for sgn, tag in ((-1, "L"), (1, "R")):
            self.bx("TasTali" + tag, (0.055, 0.32, 0.42), (sgn * 0.235, 0.02, 1.26), self.M.black, bevel=0.02)

    def _acc_chain_pants(self):
        self.cy("RantaiPinggang", 0.115, 0.020, (0.16, 0.075, 0.86), self.M.silver, segs=20)
        self.bx("RantaiGantung", (0.020, 0.020, 0.16), (0.245, 0.115, 0.79), self.M.silver, rot=(0, R(10), 0),
                bevel=0.004, segs=2)

    def _acc_belt(self):
        self.cy("IkatPinggang", 0.215, 0.06, (0, 0, 0.885), self.M.black, segs=26)
        self.bx("KepalaSabuk", (0.10, 0.03, 0.075), (0, 0.155, 0.885), self.M.silver, bevel=0.012, segs=2)

    def _acc_cracks_red(self):
        self._cracks("#EF4444", 1.5)

    def _acc_cracks_blue(self):
        self._cracks("#3B82F6", 1.5)

    def _acc_cracks_white(self):
        self._cracks("#F2F2F2", 0.45)

    def _cracks(self, hexc, emit):
        cm = K.mat("M_Retakan_%s" % hexc.strip("#"), hexc, 0.3, coat=0.3, emission=hexc, emit=emit)
        pats = [(-0.10, 1.30, 28), (0.07, 1.12, -34), (-0.02, 0.99, 50), (0.15, 1.31, -18), (-0.17, 1.16, 12)]
        for i, (x, z, rot) in enumerate(pats):
            self.bx("RetakanDada%02d" % i, (0.022, 0.016, 0.30), (x, 0.153, z), cm, rot=(0, R(rot), 0),
                    bevel=0.003, segs=2)
        for sgn, tag in ((-1, "L"), (1, "R")):
            self.bx("RetakanLenganA" + tag, (0.020, 0.016, 0.34), (sgn * 0.345, 0.098, 1.16), cm,
                    rot=(R(22 * sgn), R(32 * sgn), 0), bevel=0.003, segs=2)
            self.bx("RetakanLenganB" + tag, (0.018, 0.016, 0.26), (sgn * 0.36, 0.092, 0.88), cm,
                    rot=(R(-26 * sgn), R(-24 * sgn), 0), bevel=0.003, segs=2)
        for i, (x, z, rot) in enumerate(((-0.30, 1.28, 16), (0.22, 1.05, -22), (-0.18, 0.94, 32))):
            self.bx("RetakanPunggung%02d" % i, (0.022, 0.016, 0.28), (x, -0.152, z), cm, rot=(0, R(rot), 0),
                    bevel=0.003, segs=2)
        for sgn, tag in ((-1, "L"), (1, "R")):
            self.bx("RetakanKaki" + tag, (0.020, 0.016, 0.26), (sgn * 0.145, 0.108, 0.50), cm,
                    rot=(0, R(20 * sgn), 0), bevel=0.003, segs=2)

    def _acc_plaid_pants(self):
        pm = K.mat("M_KotakKotak", "#E9DCC8", 0.8, noise=0.3)
        for sgn, tag in ((-1, "L"), (1, "R")):
            for i in range(4):
                self.cy("KotakVert" + tag + str(i), 0.112, 0.012, (sgn * 0.145, 0, 0.22 + i * 0.14), pm, segs=20)

    def _acc_plush_white(self):
        # boneka kelinci putih di tangan kiri (lihat foto Nana)
        pm = K.mat("M_BonekaPutih", "#F8F8F8", 0.85, noise=0.4, noise_scale=300)
        par = self.parts["handL"]
        self.sp("BonekaBadan", 0.075, (-0.40, 0.06, 0.63), pm, scale=(1, 0.9, 1.1))
        self.sp("BonekaKepala", 0.085, (-0.40, 0.06, 0.75), pm)
        for sgn, tag in ((-1, "L"), (1, "R")):
            self.cap("BonekaTelinga" + tag, 0.022, 0.16, (-0.40 + sgn * 0.035, 0.05, 0.88), pm,
                     rot=(0, R(12 * sgn), 0))
        self.sp("BonekaHidung", 0.014, (-0.40, 0.135, 0.75), K.mat("M_BonekaPink", "#F4A6B8", 0.6))


# ------------------------------------------------------------------ teddy & kacamata Zane
def build_teddy(tag, color="#B07A45", scale=1.0, col=None):
    bm = K.mat("M_Teddy_%s" % color.strip("#"), color, 0.85, coat=0.05, noise=0.45, noise_scale=320)
    lm = K.mat("M_TeddyPerut", "#E8C9A0", 0.85, noise=0.4)
    em = K.mat("M_TeddyMata", "#15151A", 0.25, coat=0.4)
    root = bpy.data.objects[tag] if tag in bpy.data.objects else None
    if root is not None:
        for c in list(root.children_recursive):
            bpy.data.objects.remove(c, do_unlink=True)
        bpy.data.objects.remove(root, do_unlink=True)
    root = K.empty(tag, col=col, size=0.14)
    s = scale
    K.sph(tag + "_Badan", 0.11 * s, (0, 0, 0.16 * s), bm, scale=(1.0, 0.85, 1.15), parent=root, col=col)
    K.sph(tag + "_Perut", 0.07 * s, (0, 0.055 * s, 0.15 * s), lm, scale=(1.0, 0.55, 1.05), parent=root, col=col)
    K.sph(tag + "_Kepala", 0.10 * s, (0, 0, 0.37 * s), bm, scale=(1.05, 0.95, 1.0), parent=root, col=col)
    for sgn, t in ((-1, "L"), (1, "R")):
        K.cyl(tag + "_Telinga" + t, 0.045 * s, 0.035 * s, (sgn * 0.075 * s, 0, 0.465 * s), bm,
              axis="Y", parent=root, col=col, segs=14)
        K.cyl(tag + "_TelingaDalam" + t, 0.024 * s, 0.038 * s, (sgn * 0.075 * s, 0.004 * s, 0.465 * s), lm,
              axis="Y", parent=root, col=col, segs=12)
        K.capsule(tag + "_Tangan" + t, 0.045 * s, 0.16 * s, (sgn * 0.135 * s, 0.01 * s, 0.21 * s), bm, "Z", (0, 0, 0), root, col)
        K.capsule(tag + "_Kaki" + t, 0.05 * s, 0.13 * s, (sgn * 0.075 * s, 0.03 * s, 0.055 * s), bm, "Z", (0, 0, 0), root, col)
    K.sph(tag + "_Hidung", 0.022 * s, (0, 0.098 * s, 0.355 * s), em, scale=(1.3, 0.8, 0.8), parent=root, col=col)
    for sgn, t in ((-1, "L"), (1, "R")):
        K.sph(tag + "_Mata" + t, 0.014 * s, (sgn * 0.045 * s, 0.088 * s, 0.395 * s), em, parent=root, col=col)
    return root


def build_sunglasses_zane(col):
    gm = K.mat("M_KacamataZane", "#0C0C10", 0.18, coat=0.7)
    lm = K.mat("M_LensaZane", "#14141E", 0.06, coat=0.95, spec=0.9, emission="#3B82F6", emit=0.35)
    old = bpy.data.objects.get("C05_Sunglasses")
    if old is not None:
        for c in list(old.children_recursive):
            bpy.data.objects.remove(c, do_unlink=True)
        bpy.data.objects.remove(old, do_unlink=True)
    root = K.empty("C05_Sunglasses", (0, 0.19, 1.905), col=col, size=0.12)
    for sgn, t in ((-1, "L"), (1, "R")):
        K.box("C05_Sunglasses_Lensa" + t, (0.15, 0.05, 0.075), (sgn * 0.095, 0.01, 0), gm, parent=root,
              col=col, bevel=0.025, segs=3)
        K.box("C05_Sunglasses_Kaca" + t, (0.115, 0.02, 0.05), (sgn * 0.095, 0.035, 0), lm, parent=root,
              col=col, bevel=0.012, segs=2)
        K.box("C05_Sunglasses_Tangkai" + t, (0.018, 0.28, 0.022), (sgn * 0.215, -0.12, 0), gm, parent=root,
              col=col, bevel=0.006, segs=2)
    K.box("C05_Sunglasses_Jembatan", (0.085, 0.045, 0.022), (0, 0.012, 0.012), gm, parent=root, col=col,
          bevel=0.008, segs=2)
    return root


# ------------------------------------------------------------------ entry point
def build_all(col=None):
    col = col or bpy.context.scene.collection
    avatars = {}
    for nm in CHAR_NAMES:
        av = Avatar(nm, PAL[nm], col)
        avatars[nm] = av
    # properti
    tp = build_teddy("Teddy_Prop", "#B07A45", 1.0, col)
    tp.parent = avatars["C06_Penjaga"].root
    tp.location = Vector((0.0, 0.55, 1.10))
    ct = build_teddy("C10_Teddy", "#C9925C", 0.82, col)
    ct.parent = avatars["C10_Bibi"].root
    ct.location = Vector((-0.46, 0.22, 0.72))
    sg = build_sunglasses_zane(col)
    sg.parent = avatars["C05_Zane"].root
    print("[characters] 10 avatar + Teddy_Prop + C10_Teddy + C05_Sunglasses dibuat (%d objek)" % len(bpy.data.objects))
    return avatars
