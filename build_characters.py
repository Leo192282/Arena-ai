"""
build_characters.py — Membuat 10 avatar Roblox prosedural untuk "HANTU SEKOLAH JAM 12 MALAM".

Menyesuaikan tabel C (nama, ciri visual, peran) + foto referensi:
  1 Raka   : rambut hitam acak-acakan, kacamata bulat, hoodie hitam, kalung salib
  2 Luna   : topi beruang putih, rambut pirang panjang, baju putih pita
  3 Kael   : tanduk merah, masker hitam, outfit hitam retakan merah menyala
  4 Mika   : headphone putih, pita pink, kaus putih motif, rok putih, kaus kaki pita pink
  5 Zane   : rambut putih, kacamata hitam di dahi, jaket putih grafis, kalung salib
  6 Penjaga: topi hitam, wajah gelap, mata putih menyala (material EyeGlow), jas malam
  7 Nana   : headphone telinga kucing, rambut pink, baju pink, kaus kaki pita
  8 Dimas  : rambut hitam, hoodie abu-abu bintang, celana cargo gelap, tas punggung
  9 Noel   : tanduk biru, masker hitam, outfit hitam retakan biru, rantai perak
 10 Bibi   : topi beruang putih, rambut pirang panjang, mata biru, tas teddy

Objek yang dibuat:
  - Empty root  : C01_Raka ... C10_Bibi  (rotasi 0, scale 1, menghadap +Y, tinggi ~1.8 m)
  - Child mesh  : bagian tubuh & aksesori (di-parent ke root)
  - Teddy_Prop  : teddy di tangan Penjaga (child C06_Penjaga, lokal (0, 0.55, 1.1))
  - C10_Teddy   : teddy milik Bibi (child C10_Bibi)
  - C05_Sunglasses : kacamata Zane, objek terpisah (child C05_Zane)
  - material EyeGlow : Principled BSDF, Emission putih

Idempotent: semua root + child + properti lama dihapus dulu sebelum dibuat ulang.
Cara pakai: Blender -> Tab Scripting -> Open -> build_characters.py -> Run Script.
"""
import bpy
import math
from mathutils import Vector

CH_NAMES = ["C01_Raka", "C02_Luna", "C03_Kael", "C04_Mika", "C05_Zane",
            "C06_Penjaga", "C07_Nana", "C08_Dimas", "C09_Noel", "C10_Bibi"]
EXTRAS = ["C05_Sunglasses", "Teddy_Prop", "C10_Teddy"]
SKIN = "#F2C9A0"

# ------------------------------------------------------------------ util dasar
def _hex(c):
    c = c.lstrip("#")
    out = []
    for i in (0, 2, 4):
        v = int(c[i:i + 2], 16) / 255.0
        out.append(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4)
    return (out[0], out[1], out[2], 1.0)


def _set_in(node, names, value):
    for n in names:
        if n in node.inputs:
            node.inputs[n].default_value = value
            return True
    return False


def mat(name, hexcol, rough=0.55, metal=0.0, emit=0.0):
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf is None:
        for n in m.node_tree.nodes:
            if n.type == "BSDF_PRINCIPLED":
                bsdf = n
                break
    if bsdf is not None:
        col = _hex(hexcol)
        _set_in(bsdf, ["Base Color"], col)
        _set_in(bsdf, ["Roughness"], rough)
        _set_in(bsdf, ["Metallic"], metal)
        if emit > 0:
            _set_in(bsdf, ["Emission Color", "Emission"], col)
            _set_in(bsdf, ["Emission Strength"], emit)
    m.diffuse_color = _hex(hexcol)
    return m


def ensure_eyeglow():
    m = bpy.data.materials.get("EyeGlow")
    if m is None:
        m = bpy.data.materials.new("EyeGlow")
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf is None:
        for n in m.node_tree.nodes:
            if n.type == "BSDF_PRINCIPLED":
                bsdf = n
                break
    if bsdf is not None:
        _set_in(bsdf, ["Base Color"], (1, 1, 1, 1))
        _set_in(bsdf, ["Emission Color", "Emission"], (1, 1, 1, 1))
        _set_in(bsdf, ["Emission Strength"], 15.0)
    m.diffuse_color = (1, 1, 1, 1)
    return m


def _box_mesh(sx, sy, sz):
    x, y, z = sx / 2.0, sy / 2.0, sz / 2.0
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z),
         (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f


def _cyl_mesh(radius, depth, segs=16, radius2=None):
    """silinder/kerucut sumbu Z; radius2 = radius atas (default = radius)."""
    r2 = radius if radius2 is None else radius2
    v, f = [], []
    for i in range(segs):
        a = 2 * math.pi * i / segs
        c, s = math.cos(a), math.sin(a)
        v.append((c * radius, s * radius, -depth / 2.0))
        v.append((c * r2, s * r2, depth / 2.0))
    for i in range(segs):
        a = 2 * i
        b = 2 * ((i + 1) % segs)
        f.append((a, b, b + 1, a + 1))
    f.append(tuple(2 * i for i in range(segs))[::-1])
    f.append(tuple(2 * i + 1 for i in range(segs)))
    return v, f


def _sphere_mesh(radius, segs=12, rings=8):
    v, f = [], []
    v.append((0, 0, radius))
    for r in range(1, rings):
        th = math.pi * r / rings
        for s in range(segs):
            ph = 2 * math.pi * s / segs
            v.append((radius * math.sin(th) * math.cos(ph), radius * math.sin(th) * math.sin(ph), radius * math.cos(th)))
    v.append((0, 0, -radius))
    for s in range(segs):
        f.append((0, 1 + s, 1 + (s + 1) % segs))
    for r in range(0, rings - 2):
        for s in range(segs):
            a = 1 + r * segs + s
            b = 1 + r * segs + (s + 1) % segs
            f.append((a, a + segs, b + segs, b))
    last = len(v) - 1
    start = 1 + (rings - 2) * segs
    for s in range(segs):
        f.append((last, start + (s + 1) % segs, start + s))
    return v, f


def _new_obj(name, verts, faces, material, loc, rot=(0, 0, 0), parent=None, bevel=0.0):
    old = bpy.data.objects.get(name)
    if old is not None:
        bpy.data.objects.remove(old, do_unlink=True)
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if material is not None:
        me.materials.append(material)
    ob.location = loc
    ob.rotation_euler = rot
    if parent is not None:
        ob.parent = parent
    if bevel > 0.0:
        md = ob.modifiers.new("Bevel", "BEVEL")
        md.width = bevel
        md.segments = 2
        if hasattr(md, "limit_method"):
            md.limit_method = "ANGLE"
            md.angle_limit = math.radians(50)
    return ob


# ------------------------------------------------------------------ builder karakter
class Avatar:
    """Helper pembuat bagian tubuh + aksesori untuk satu root Empty."""

    def __init__(self, name, skin=SKIN, shirt="#141418", sleeve=None, pants="#101014",
                 shoes="#E6E6E6", head_mat=None, face_y=0.215):
        self.name = name
        self.root = None
        old = bpy.data.objects.get(name)
        if old is not None:
            # hapus child lama dulu lalu root
            for ch in list(old.children):
                bpy.data.objects.remove(ch, do_unlink=True)
            bpy.data.objects.remove(old, do_unlink=True)
        # hapus sisa child bernama awalan ini
        for ob in list(bpy.data.objects):
            if ob.name.startswith(name + "_"):
                bpy.data.objects.remove(ob, do_unlink=True)
        self.root = bpy.data.objects.new(name, None)
        self.root.empty_display_size = 0.2
        bpy.context.scene.collection.objects.link(self.root)
        self.skin = mat("%s_Skin" % name, skin, 0.55)
        self.shirt = mat("%s_Shirt" % name, shirt, 0.62)
        self.sleeve = mat("%s_Sleeve" % name, sleeve or shirt, 0.62)
        self.pants = mat("%s_Pants" % name, pants, 0.68)
        self.shoes = mat("%s_Shoes" % name, shoes, 0.55)
        self.face_y = face_y
        self._n = 0
        self._build_body()

    # ---------- bagian dasar (semua koordinat LOKAL terhadap root, root di z=0)
    def _part(self, tag, verts, faces, material, loc, rot=(0, 0, 0), parent=None, bevel=0.0):
        self._n += 1
        return _new_obj("%s_%s_%03d" % (self.name, tag, self._n), verts, faces, material, loc, rot,
                        parent or self.root, bevel)

    def box(self, tag, size, loc, material, rot=(0, 0, 0), parent=None, bevel=0.0):
        v, f = _box_mesh(*size)
        return self._part(tag, v, f, material, loc, rot, parent, bevel)

    def cyl(self, tag, radius, depth, loc, material, rot=(0, 0, 0), parent=None, radius2=None, segs=16):
        v, f = _cyl_mesh(radius, depth, segs, radius2)
        return self._part(tag, v, f, material, loc, rot, parent)

    def sph(self, tag, radius, loc, material, parent=None, segs=12, rings=8):
        v, f = _sphere_mesh(radius, segs, rings)
        return self._part(tag, v, f, material, loc, (0, 0, 0), parent)

    def _build_body(self):
        sk, sh, sl, pa, so = self.skin, self.shirt, self.sleeve, self.pants, self.shoes
        # ukuran: total ~1.84 m. kaki 0..0.78, torso 0.78..1.50, leher, kepala 1.52..1.86
        self.box("KakiL", (0.25, 0.27, 0.74), (-0.165, 0, 0.41), pa, bevel=0.03)
        self.box("KakiR", (0.25, 0.27, 0.74), (0.165, 0, 0.41), pa, bevel=0.03)
        self.box("SepatuL", (0.27, 0.36, 0.10), (-0.165, 0.04, 0.05), so, bevel=0.02)
        self.box("SepatuR", (0.27, 0.36, 0.10), (0.165, 0.04, 0.05), so, bevel=0.02)
        self.box("Torso", (0.62, 0.34, 0.72), (0, 0, 1.14), sh, bevel=0.045)
        self.box("LenganL", (0.22, 0.25, 0.70), (-0.44, 0, 1.16), sl, rot=(0, math.radians(-4), 0), bevel=0.035)
        self.box("LenganR", (0.22, 0.25, 0.70), (0.44, 0, 1.16), sl, rot=(0, math.radians(4), 0), bevel=0.035)
        self.box("TanganL", (0.19, 0.20, 0.13), (-0.47, 0, 0.77), sk, bevel=0.03)
        self.box("TanganR", (0.19, 0.20, 0.13), (0.47, 0, 0.77), sk, bevel=0.03)
        self.box("Leher", (0.20, 0.20, 0.08), (0, 0, 1.51), sk)
        self.head = self.box("Kepala", (0.46, 0.42, 0.34), (0, 0, 1.71), sk, bevel=0.07)
        self._face()

    # ---------- wajah (menghadap +Y)
    def _face(self):
        fy = self.face_y
        self.eye_l = self.box("MataL", (0.055, 0.03, 0.062), (-0.105, fy, 1.735), mat("M_MataHitam", "#0A0A0C", 0.15))
        self.eye_r = self.box("MataR", (0.055, 0.03, 0.062), (0.105, fy, 1.735), mat("M_MataHitam", "#0A0A0C", 0.15))

    def eyes_style(self, style="normal", color=None, glow=False):
        """normal | marah | sedih | senang | tutup | putih | biru"""
        eyecol = color or "#0A0A0C"
        if glow:
            em = ensure_eyeglow()
        else:
            em = mat("M_Mata_%s" % eyecol.strip("#"), eyecol, 0.15)
        # hapus mata lama
        for ob in list(self.root.children):
            if ob.name.startswith(self.name + "_Mata") or ob.name.startswith(self.name + "_Alis") \
               or ob.name.startswith(self.name + "_Kedip"):
                bpy.data.objects.remove(ob, do_unlink=True)
        fy = self.face_y
        for tag, x in (("MataL", -0.105), ("MataR", 0.105)):
            if style == "senang":
                # "^ ^" : dua bilah miring
                self.box(tag + "A", (0.085, 0.03, 0.022), (x - 0.02, fy, 1.745), em, rot=(0, math.radians(30), 0))
                self.box(tag + "B", (0.085, 0.03, 0.022), (x + 0.02, fy, 1.745), em, rot=(0, math.radians(-30), 0))
            elif style == "tutup":
                self.box(tag, (0.10, 0.03, 0.024), (x, fy, 1.72), em)
            elif style == "putih":
                self.box(tag, (0.075, 0.03, 0.05), (x, fy, 1.735), em)
            elif style == "biru":
                self.box(tag, (0.06, 0.03, 0.07), (x, fy, 1.735), mat("M_Mata_Biru", "#3B82F6", 0.1, emit=2.0))
            else:
                self.box(tag, (0.055, 0.03, 0.062), (x, fy, 1.735), em)
                # catchlight
                self.box(tag + "Kilau", (0.018, 0.012, 0.018), (x - 0.014, fy + 0.012, 1.752),
                         mat("M_MataKilau", "#FFFFFF", 0.1, emit=1.0))
        # alis
        if style == "marah":
            self.box("AlisL", (0.10, 0.03, 0.022), (-0.105, fy, 1.79), mat("M_Alis", "#111114"), rot=(0, math.radians(18), 0))
            self.box("AlisR", (0.10, 0.03, 0.022), (0.105, fy, 1.79), mat("M_Alis", "#111114"), rot=(0, math.radians(-18), 0))
        elif style == "sedih":
            self.box("AlisL", (0.10, 0.03, 0.02), (-0.105, fy, 1.79), mat("M_Alis", "#111114"), rot=(0, math.radians(-14), 0))
            self.box("AlisR", (0.10, 0.03, 0.02), (0.105, fy, 1.79), mat("M_Alis", "#111114"), rot=(0, math.radians(14), 0))
        else:
            self.box("AlisL", (0.095, 0.03, 0.02), (-0.105, fy, 1.785), mat("M_Alis", "#111114"))
            self.box("AlisR", (0.095, 0.03, 0.02), (0.105, fy, 1.785), mat("M_Alis", "#111114"))

    def mouth(self, style="datar", color="#0A0A0C"):
        m = mat("M_Mulut", color, 0.3)
        if style == "datar":
            self.box("Mulut", (0.085, 0.03, 0.016), (0, self.face_y, 1.625), m)
        elif style == "senyum":
            self.box("Mulut", (0.10, 0.03, 0.018), (0, self.face_y, 1.62), m)
            self.box("MulutL", (0.04, 0.03, 0.018), (-0.068, self.face_y, 1.635), m, rot=(0, math.radians(35), 0))
            self.box("MulutR", (0.04, 0.03, 0.018), (0.068, self.face_y, 1.635), m, rot=(0, math.radians(-35), 0))
        elif style == "terbuka":
            self.box("Mulut", (0.085, 0.03, 0.055), (0, self.face_y, 1.62), mat("M_MulutBuka", "#3A0E14", 0.3))
        elif style == "sedih":
            self.box("Mulut", (0.075, 0.03, 0.018), (0, self.face_y, 1.615), m)
            self.box("MulutL", (0.04, 0.03, 0.018), (-0.055, self.face_y, 1.603), m, rot=(0, math.radians(-30), 0))
            self.box("MulutR", (0.04, 0.03, 0.018), (0.055, self.face_y, 1.603), m, rot=(0, math.radians(30), 0))
        elif style == "o":
            self.box("Mulut", (0.06, 0.03, 0.06), (0, self.face_y, 1.62), mat("M_MulutBuka", "#3A0E14", 0.3))

    def blush(self, color="#F4A6A6"):
        b = mat("M_Blush", color, 0.8)
        self.box("PipiL", (0.06, 0.02, 0.03), (-0.165, self.face_y - 0.02, 1.69), b)
        self.box("PipiR", (0.06, 0.02, 0.03), (0.165, self.face_y - 0.02, 1.69), b)

    # ---------- rambut
    def hair(self, style, color="#111114", mat_obj=None):
        hm = mat_obj or mat("M_Rambut_%s" % color.strip("#"), color, 0.45)
        if style == "spiky":
            self.box("RambutAtas", (0.50, 0.46, 0.16), (0, 0.0, 1.88), hm, bevel=0.03)
            self.box("RambutBelakang", (0.48, 0.10, 0.30), (0, -0.17, 1.74), hm, bevel=0.03)
            self.box("RambutSampingL", (0.07, 0.32, 0.20), (-0.225, -0.02, 1.80), hm)
            self.box("RambutSampingR", (0.07, 0.32, 0.20), (0.225, -0.02, 1.80), hm)
            # poni acak-acakan
            for i, (x, r) in enumerate(((-0.16, 18), (-0.05, -12), (0.07, 10), (0.17, -20))):
                self.box("Poni%d" % i, (0.13, 0.24, 0.05), (x, 0.20, 1.86), hm, rot=(math.radians(r), 0, 0))
            self.box("RambutJambul", (0.14, 0.20, 0.16), (0.0, -0.02, 1.98), hm, rot=(math.radians(-20), 0, 0))
        elif style == "white_spiky":
            self.hair("spiky", color, hm)
            for i, x in enumerate((-0.18, 0.0, 0.18)):
                self.box("RambutTanduk%d" % i, (0.12, 0.18, 0.20), (x, -0.04, 1.99), hm, rot=(math.radians(-25), 0, 0))
        elif style == "long":
            self.box("RambutAtas", (0.52, 0.48, 0.18), (0, 0.0, 1.88), hm, bevel=0.03)
            self.box("RambutBelakang", (0.50, 0.14, 0.78), (0, -0.20, 1.56), hm, bevel=0.04)
            self.box("RambutDepanL", (0.14, 0.10, 0.72), (-0.25, 0.16, 1.58), hm, bevel=0.03)
            self.box("RambutDepanR", (0.14, 0.10, 0.72), (0.25, 0.16, 1.58), hm, bevel=0.03)
            self.box("RambutSisiL", (0.10, 0.34, 0.78), (-0.29, -0.02, 1.55), hm, bevel=0.03)
            self.box("RambutSisiR", (0.10, 0.34, 0.78), (0.29, -0.02, 1.55), hm, bevel=0.03)
            self.box("Poni", (0.40, 0.10, 0.16), (0, 0.21, 1.83), hm)
        elif style == "bob":
            self.box("RambutAtas", (0.52, 0.48, 0.16), (0, 0.0, 1.88), hm, bevel=0.03)
            self.box("RambutBelakang", (0.50, 0.14, 0.40), (0, -0.20, 1.72), hm, bevel=0.03)
            self.box("RambutSisiL", (0.10, 0.36, 0.40), (-0.28, -0.02, 1.70), hm, bevel=0.03)
            self.box("RambutSisiR", (0.10, 0.36, 0.40), (0.28, -0.02, 1.70), hm, bevel=0.03)
            self.box("Poni", (0.42, 0.10, 0.14), (0, 0.21, 1.84), hm)

    # ---------- aksesori kepala
    def bear_hat(self, color="#F4F4F4", ear_in="#E8B4BC"):
        hm = mat("M_TopiBeruang_%s" % color.strip("#"), color, 0.7)
        self.box("Topi", (0.52, 0.48, 0.24), (0, -0.01, 1.90), hm, bevel=0.06)
        for tag, x in (("TelingaL", -0.20), ("TelingaR", 0.20)):
            self.cyl(tag, 0.085, 0.06, (x, -0.02, 2.06), hm, rot=(math.radians(90), 0, 0))
            self.cyl(tag + "Dalam", 0.05, 0.065, (x, -0.015, 2.06), mat("M_TopiDalam", ear_in, 0.7),
                     rot=(math.radians(90), 0, 0))
        # wajah beruang kecil di depan topi
        sm = mat("M_TopiHidung", "#2A2A2E", 0.4)
        self.box("TopiMataL", (0.03, 0.02, 0.03), (-0.07, 0.235, 1.94), sm)
        self.box("TopiMataR", (0.03, 0.02, 0.03), (0.07, 0.235, 1.94), sm)
        self.box("TopiHidung", (0.05, 0.02, 0.035), (0, 0.24, 1.90), sm)
        self.cyl("TopiMoncong", 0.055, 0.03, (0, 0.235, 1.875), hm, rot=(math.radians(90), 0, 0))

    def cap(self, color="#15151A", logo="#D8D8DC"):
        cm = mat("M_Topi_%s" % color.strip("#"), color, 0.6)
        self.box("Topi", (0.50, 0.46, 0.17), (0, -0.01, 1.92), cm, bevel=0.05)
        self.box("TopiBrim", (0.46, 0.26, 0.05), (0, 0.29, 1.86), cm, bevel=0.02)
        self.box("TopiLogo", (0.10, 0.02, 0.05), (0, 0.235, 1.94), mat("M_TopiLogo", logo, 0.4))

    def horns(self, color="#E11D48", emissive=2.5, glow_mat=False):
        hm = mat("EyeGlow") if glow_mat else mat("M_Tanduk_%s" % color.strip("#"), color, 0.35, emit=emissive)
        for tag, x in (("L", -0.17), ("R", 0.17)):
            self.cyl("Tanduk" + tag, 0.075, 0.30, (x, -0.02, 2.05), hm, rot=(math.radians(-8), math.radians(14 if x > 0 else -14), 0), radius2=0.012)
            self.cyl("TandukIsi" + tag, 0.035, 0.16, (x - 0.02 if x < 0 else x + 0.02, -0.01, 1.99), hm,
                     rot=(math.radians(-8), math.radians(30 if x > 0 else -30), 0), radius2=0.008)

    def mask(self, color="#111114"):
        mm = mat("M_Masker_%s" % color.strip("#"), color, 0.7)
        self.box("Masker", (0.44, 0.06, 0.20), (0, 0.20, 1.63), mm, bevel=0.02)
        self.box("MaskerAtas", (0.40, 0.05, 0.08), (0, 0.205, 1.755), mm)

    def headphones(self, color="#F4F4F4", accent="#F4A6B8", cat_ears=False):
        hm = mat("M_Headphone_%s" % color.strip("#"), color, 0.45)
        am = mat("M_HeadphoneAksen_%s" % accent.strip("#"), accent, 0.5)
        self.box("Headband", (0.50, 0.10, 0.07), (0, -0.01, 2.03), hm, bevel=0.02)
        for tag, x in (("L", -0.30), ("R", 0.30)):
            self.cyl("EarCup" + tag, 0.115, 0.10, (x, 0.0, 1.72), hm, rot=(0, math.radians(90), 0))
            self.cyl("EarCupDalam" + tag, 0.07, 0.115, (x, 0.0, 1.72), am, rot=(0, math.radians(90), 0))
        if cat_ears:
            for tag, x in (("L", -0.20), ("R", 0.20)):
                self.cyl("KucingTelinga" + tag, 0.09, 0.22, (x, 0.0, 2.12), hm, radius2=0.01,
                         rot=(0, math.radians(12 if x > 0 else -12), 0))
                self.cyl("KucingTelingaDalam" + tag, 0.05, 0.14, (x, 0.02, 2.10), am, radius2=0.01,
                         rot=(0, math.radians(12 if x > 0 else -12), 0))

    def bow(self, loc, rot=(0, 0, 0), color="#F4A6B8", size=1.0, parent=None):
        bm = mat("M_Pita_%s" % color.strip("#"), color, 0.5)
        s = size
        self.box("PitaL", (0.13 * s, 0.05 * s, 0.10 * s), (loc[0] - 0.075 * s, loc[1], loc[2]), bm, rot=rot, parent=parent, bevel=0.015)
        self.box("PitaR", (0.13 * s, 0.05 * s, 0.10 * s), (loc[0] + 0.075 * s, loc[1], loc[2]), bm, rot=rot, parent=parent, bevel=0.015)
        self.box("PitaTengah", (0.05 * s, 0.06 * s, 0.06 * s), loc, bm, parent=parent)

    # ---------- aksesori badan
    def glasses(self, style="round", color="#111114", lens="#B91C1C", lens_emit=3.0):
        gm = mat("M_Kacamata_%s" % color.strip("#"), color, 0.35)
        lm = mat("M_Lensa_%s" % lens.strip("#"), lens, 0.15, emit=lens_emit)
        fy = self.face_y + 0.02
        for tag, x in (("L", -0.105), ("R", 0.105)):
            if style == "round":
                self.cyl("Kacamata" + tag, 0.072, 0.035, (x, fy, 1.735), gm, rot=(math.radians(90), 0, 0))
                self.cyl("Lensa" + tag, 0.058, 0.04, (x, fy + 0.004, 1.735), lm, rot=(math.radians(90), 0, 0))
            else:
                self.box("Kacamata" + tag, (0.15, 0.045, 0.085), (x, fy, 1.735), gm, bevel=0.01)
                self.box("Lensa" + tag, (0.12, 0.03, 0.06), (x, fy + 0.014, 1.735), lm)
        self.box("KacamataJembatan", (0.08, 0.04, 0.03), (0, fy, 1.745), gm)
        self.box("KacamataBingkaiL", (0.03, 0.28, 0.03), (-0.235, fy - 0.12, 1.745), gm)
        self.box("KacamataBingkaiR", (0.03, 0.28, 0.03), (0.235, fy - 0.12, 1.745), gm)

    def shades_on_head(self):
        gm = mat("M_Kacamata_Hitam", "#0C0C10", 0.25)
        for tag, x in (("L", -0.105), ("R", 0.105)):
            self.box("KacamataAtas" + tag, (0.15, 0.05, 0.075), (x, 0.19, 1.93), gm, bevel=0.01)
        self.box("KacamataAtasJembatan", (0.08, 0.045, 0.03), (0, 0.19, 1.94), gm)

    def cross_chain(self, color="#D4D4D8"):
        cm = mat("M_Kalung", color, 0.3, metal=0.9)
        self.box("Kalung", (0.30, 0.10, 0.03), (0, 0.17, 1.44), cm)
        self.box("KalungSalibV", (0.045, 0.03, 0.14), (0, 0.185, 1.35), cm)
        self.box("KalungSalibH", (0.11, 0.03, 0.04), (0, 0.185, 1.37), cm)

    def shirt_logo(self, kind="bintang", color="#111114", bg=None, loc=(0, 0.181, 1.20)):
        cm = mat("M_Logo_%s" % color.strip("#"), color, 0.5)
        x, y, z = loc
        if bg:
            self.box("LogoBg", (0.26, 0.02, 0.26), (x, y - 0.01, z), mat("M_LogoBg_%s" % bg.strip("#"), bg, 0.6))
        if kind == "bintang":
            self.box("LogoC", (0.16, 0.025, 0.06), (x, y, z), cm)
            self.box("LogoV", (0.06, 0.025, 0.17), (x, y, z), cm)
            self.box("LogoD1", (0.13, 0.025, 0.05), (x, y, z), cm, rot=(0, math.radians(45), 0))
            self.box("LogoD2", (0.13, 0.025, 0.05), (x, y, z), cm, rot=(0, math.radians(-45), 0))
        elif kind == "pita":
            self.box("LogoLV", (0.10, 0.025, 0.12), (x - 0.06, y, z), cm)
            self.box("LogoRV", (0.10, 0.025, 0.12), (x + 0.06, y, z), cm)
            self.box("LogoC", (0.04, 0.025, 0.05), (x, y, z), cm)
        elif kind == "silang":
            self.box("LogoV", (0.045, 0.025, 0.22), (x, y, z), cm)
            self.box("LogoH", (0.15, 0.025, 0.045), (x, y, z + 0.03), cm)
        elif kind == "grafis":
            for i, (dx, dz, w, h) in enumerate(((-0.08, 0.05, 0.05, 0.20), (-0.02, 0.0, 0.05, 0.26),
                                                (0.05, 0.03, 0.05, 0.20), (0.10, -0.02, 0.03, 0.14))):
                self.box("Logo%d" % i, (w, 0.025, h), (x + dx, y, z + dz), cm)
        elif kind == "beruang":
            self.box("LogoKepala", (0.16, 0.03, 0.15), (x, y, z), cm, bevel=0.03)
            self.cyl("LogoTelingaL", 0.045, 0.03, (x - 0.08, y, z + 0.09), cm, rot=(math.radians(90), 0, 0))
            self.cyl("LogoTelingaR", 0.045, 0.03, (x + 0.08, y, z + 0.09), cm, rot=(math.radians(90), 0, 0))
            self.box("LogoHidung", (0.04, 0.03, 0.03), (x, y + 0.01, z - 0.02), mat("M_LogoHidung", "#F4F4F4", 0.4))
        elif kind == "awaman":
            for i in range(4):
                self.box("Logo%d" % i, (0.34, 0.02, 0.03), (x, y, z - 0.11 + i * 0.075), cm)

    def hoodie_details(self, color="#F4F4F4"):
        hm = mat("M_TaliHoodie", color, 0.6)
        self.box("HoodiTaliL", (0.03, 0.03, 0.18), (-0.07, 0.185, 1.36), hm)
        self.box("HoodiTaliR", (0.03, 0.03, 0.18), (0.07, 0.185, 1.36), hm)
        self.box("HoodKerah", (0.44, 0.14, 0.10), (0, -0.02, 1.50), self.shirt, bevel=0.03)

    def belt(self, color="#15151A", buckle="#D4D4D8"):
        bm = mat("M_IkatPinggang_%s" % color.strip("#"), color, 0.5)
        self.box("IkatPinggang", (0.64, 0.36, 0.07), (0, 0, 0.80), bm)
        self.box("KepalaSabuk", (0.10, 0.03, 0.08), (0, 0.185, 0.80), mat("M_KepalaSabuk", buckle, 0.3, metal=0.8))

    def cracks(self, color="#EF4444", emit=3.0, seed=0):
        cm = mat("M_Retakan_%s" % color.strip("#"), color, 0.3, emit=emit)
        # strip tipis menyilang di torso + lengan (pola retakan)
        for i, (x, z, rot, w) in enumerate(((-0.10, 1.28, 25, 0.036), (0.06, 1.10, -32, 0.030),
                                             (-0.02, 0.98, 48, 0.026), (0.16, 1.34, -18, 0.024))):
            self.box("RetakanT%d" % i, (w, 0.012, 0.34), (x, 0.178, z), cm, rot=(0, math.radians(rot), 0))
        for tag, sx in (("L", -0.44), ("R", 0.44)):
            self.box("RetakanLengan" + tag, (0.024, 0.012, 0.42), (sx, 0.132, 1.18), cm, rot=(0, math.radians(30 if sx > 0 else -30), 0))
            self.box("RetakanLenganB" + tag, (0.020, 0.012, 0.30), (sx + (0.05 if sx > 0 else -0.05), 0.132, 1.02), cm,
                     rot=(0, math.radians(-24 if sx > 0 else 24), 0))
        for i, (x, z, rot) in enumerate(((-0.30, 1.30, 14), (0.22, 1.05, -20), (-0.18, 0.92, 30))):
            self.box("RetakanB%d" % i, (0.03, 0.012, 0.30), (x, -0.176, z), cm, rot=(0, math.radians(rot), 0))
        for i, (x, z, rot) in enumerate(((-0.165, 0.55, 20), (0.165, 0.40, -25), (0.165, 0.62, 32))):
            self.box("RetakanKaki%d" % i, (0.03, 0.012, 0.28), (x, 0.142, z), cm, rot=(0, math.radians(rot), 0))

    def backpack(self, color="#2A2A2E", strap="#1A1A1E"):
        bm = mat("M_Tas_%s" % color.strip("#"), color, 0.7)
        self.box("Tas", (0.42, 0.18, 0.46), (0, -0.26, 1.20), bm, bevel=0.04)
        self.box("TasKantong", (0.28, 0.08, 0.16), (0, -0.37, 1.08), bm, bevel=0.02)
        for tag, x in (("L", -0.24), ("R", 0.24)):
            self.box("TasTali" + tag, (0.06, 0.30, 0.44), (x, 0.02, 1.28), mat("M_TasTali_%s" % strap.strip("#"), strap, 0.7))

    def skirt(self, color="#F4F4F4"):
        self.box("Rok", (0.70, 0.42, 0.26), (0, 0, 0.72), mat("M_Rok_%s" % color.strip("#"), color, 0.6), bevel=0.05)

    def socks(self, color="#F4F4F4", bow_color="#F4A6B8", length=0.24):
        sm = mat("M_KausKaki_%s" % color.strip("#"), color, 0.75)
        for tag, x in (("L", -0.165), ("R", 0.165)):
            self.box("KausKaki" + tag, (0.27, 0.29, length), (x, 0, 0.10 + length / 2.0), sm, bevel=0.02)
            self.bow((x, 0.155, 0.11 + length), color=bow_color, size=0.6)

    def coat_guard(self, color="#0E1626", button="#C9A227", badge="#D4D4D8"):
        cm = mat("M_Jas_%s" % color.strip("#"), color, 0.6)
        self.box("Jas", (0.68, 0.40, 0.86), (0, 0, 1.16), cm, bevel=0.05)
        self.box("JasKerah", (0.34, 0.42, 0.10), (0, 0, 1.56), cm, bevel=0.03)
        for i in range(3):
            self.cyl("Kancing%d" % i, 0.028, 0.03, (0.0, 0.205, 1.32 - i * 0.16), mat("M_Kancing", button, 0.3, metal=0.9),
                     rot=(math.radians(90), 0, 0))
        self.box("Lencana", (0.10, 0.025, 0.10), (0.20, 0.20, 1.36), mat("M_Lencana", badge, 0.3, metal=0.8))
        # lengan jas
        for tag, x in (("L", -0.44), ("R", 0.44)):
            self.box("JasLengan" + tag, (0.26, 0.30, 0.74), (x, 0, 1.16), cm, rot=(0, math.radians(-4 if x < 0 else 4), 0), bevel=0.03)

# ------------------------------------------------------------------ 10 karakter
def build_all():
    eye_glow = ensure_eyeglow()

    # ---------------- 1. RAKA — ketua tim: rambut hitam, kacamata, hoodie hitam salib
    r = Avatar("C01_Raka", shirt="#17171B", sleeve="#17171B", pants="#101014", shoes="#F0F0F0")
    r.eyes_style("normal")
    r.mouth("datar")
    r.hair("spiky", "#101014")
    r.glasses("round", "#141418", lens="#3B1F14", lens_emit=0.4)
    r.cross_chain("#E4E4E8")
    r.shirt_logo("silang", "#E4E4E8", loc=(0.17, 0.179, 1.26))
    r.hoodie_details("#E4E4E8")
    r.belt("#0C0C10", "#E4E4E8")

    # ---------------- 2. LUNA — wakil ketua: topi beruang putih, rambut pirang panjang
    r = Avatar("C02_Luna", shirt="#F4F1EA", sleeve="#F4F1EA", pants="#EDE9DF", shoes="#F4F4F4")
    r.eyes_style("senang")
    r.mouth("senyum")
    r.blush()
    r.hair("long", "#E8C98A")
    r.bear_hat("#F4F4F4")
    r.shirt_logo("pita", "#C9B6A0", loc=(0, 0.181, 1.26))
    r.box("KerahPutih", (0.50, 0.36, 0.06), (0, 0, 1.49), mat("M_KerahPutih", "#FFFFFF", 0.7))

    # ---------------- 3. KAEL — pemberani: tanduk merah, masker, outfit retakan merah
    r = Avatar("C03_Kael", shirt="#111114", sleeve="#111114", pants="#0C0C10", shoes="#E8E8E8")
    r.eyes_style("marah")
    r.mouth("datar")
    r.hair("spiky", "#101014")
    r.horns("#E11D48", emissive=3.0)
    r.mask("#101014")
    r.cracks("#EF4444", emit=4.0)
    r.belt("#1A1A1E", "#C9A227")

    # ---------------- 4. MIKA — tukang rekam: headphone putih, pita pink, kaus Hello Kitty
    r = Avatar("C04_Mika", shirt="#F6F1EE", sleeve="#F2A6B8", pants="#F0F0F2", shoes="#F4A6B8")
    r.eyes_style("senang")
    r.mouth("terbuka")
    r.blush("#F7B7C4")
    r.hair("long", "#6B4423")
    r.headphones("#F4F4F4", "#F4A6B8")
    r.bow((0.24, 0.0, 1.98), rot=(0, math.radians(20), 0), color="#F4A6B8", size=1.2)
    r.box("KausDada", (0.44, 0.03, 0.36), (0, 0.172, 1.24), mat("M_KausDada", "#F4DCE2", 0.6))
    r.shirt_logo("beruang", "#F4F4F4", loc=(0, 0.19, 1.27))
    r.bow((0, 0.19, 1.16), color="#F4A6B8", size=0.8)
    r.skirt("#F4F4F4")
    r.socks("#F4F4F4", "#F4A6B8")

    # ---------------- 5. ZANE — sok keren: rambut putih, kacamata hitam
    r = Avatar("C05_Zane", shirt="#E8E8EA", sleeve="#E8E8EA", pants="#15151A", shoes="#F0F0F0")
    r.eyes_style("normal")
    r.mouth("senyum")
    r.hair("white_spiky", "#E8E8EA")
    r.shirt_logo("grafis", "#111114", loc=(0.0, 0.179, 1.22))
    r.box("JaketBukaan", (0.10, 0.03, 0.70), (0, 0.178, 1.14), mat("M_JaketBukaan", "#111114", 0.6))
    r.cross_chain("#D4D4D8")
    r.box("LenganStarL", (0.14, 0.03, 0.14), (-0.44, 0.131, 1.30), mat("M_BintangLengan", "#111114", 0.5))
    r.box("LenganStarR", (0.14, 0.03, 0.14), (0.44, 0.131, 1.30), mat("M_BintangLengan", "#111114", 0.5))
    r.belt("#E4E4E8", "#D4D4D8")

    # ---------------- 6. PENJAGA MALAM — topi hitam, wajah gelap, mata putih menyala
    r = Avatar("C06_Penjaga", skin="#1A1F2E", shirt="#0E1626", sleeve="#0E1626", pants="#0B1220", shoes="#06080E")
    r.eyes_style("putih", glow=True)
    r.mouth("datar", color="#0A0C14")
    r.box("WajahGelap", (0.40, 0.06, 0.30), (0, 0.195, 1.70), mat("M_WajahGelap", "#0A0E18", 0.85))
    r.eyes_style("putih", glow=True)
    r.hair("bob", "#0A0A0E")
    r.cap("#12161F", "#8FA3C4")
    r.coat_guard("#0E1626", "#C9A227")
    r.belt("#06080E", "#C9A227")

    # ---------------- 7. NANA — pendengar: headphone telinga kucing, rambut pink
    r = Avatar("C07_Nana", shirt="#F7B7C4", sleeve="#F4DCE2", pants="#F4F1EA", shoes="#F4A6B8")
    r.eyes_style("senang")
    r.mouth("senyum")
    r.blush("#F79AB0")
    r.hair("long", "#F2A6B8")
    r.headphones("#F4F4F4", "#F2A6B8", cat_ears=True)
    r.shirt_logo("pita", "#F4F4F4", loc=(0, 0.181, 1.26))
    r.box("KerahRenda", (0.50, 0.36, 0.06), (0, 0, 1.49), mat("M_KerahRenda", "#F4F4F4", 0.7))
    r.skirt("#F4F4F4")
    r.socks("#F4F4F4", "#F4A6B8")

    # ---------------- 8. DIMAS — penakut: hoodie abu bintang, celana cargo
    r = Avatar("C08_Dimas", shirt="#C9CBD1", sleeve="#C9CBD1", pants="#15151A", shoes="#F0F0F0")
    r.eyes_style("sedih")
    r.mouth("terbuka")
    r.hair("spiky", "#101014")
    r.shirt_logo("bintang", "#111114", loc=(0, 0.181, 1.26))
    r.hoodie_details("#111114")
    r.box("KantongHoodie", (0.34, 0.04, 0.16), (0, 0.175, 1.00), mat("M_KantongHoodie", "#B9BBC2", 0.65))
    r.backpack("#EDEDEF", "#D4D4D8")
    r.box("KantongCargoL", (0.10, 0.29, 0.16), (-0.30, 0.0, 0.55), mat("M_Cargo", "#1E1E24", 0.7))
    r.box("KantongCargoR", (0.10, 0.29, 0.16), (0.30, 0.0, 0.55), mat("M_Cargo", "#1E1E24", 0.7))

    # ---------------- 9. NOEL — teknisi: tanduk biru, masker, outfit petir biru
    r = Avatar("C09_Noel", shirt="#0E1420", sleeve="#0E1420", pants="#0A1018", shoes="#DCE6F4")
    r.eyes_style("normal")
    r.mouth("datar")
    r.hair("spiky", "#101014")
    r.horns("#3B82F6", emissive=3.5)
    r.mask("#0A0E18")
    r.cracks("#3B82F6", emit=4.0)
    r.belt("#060A12", "#9FB4D4")
    r.box("RantaiPinggang", (0.36, 0.04, 0.05), (0.14, 0.20, 0.74), mat("M_Rantai", "#C9CED8", 0.3, metal=0.9))

    # ---------------- 10. BIBI — pemilik teddy: topi beruang, mata biru, tas teddy
    r = Avatar("C10_Bibi", shirt="#F7F1E6", sleeve="#F4E4D2", pants="#F0E6D8", shoes="#F4A6B8")
    r.eyes_style("biru")
    r.mouth("sedih")
    r.blush("#F4A6B8")
    r.hair("long", "#E8C98A")
    r.bear_hat("#F4F4F4")
    r.shirt_logo("pita", "#D9B8A0", loc=(0, 0.181, 1.26))
    r.shirt_logo("beruang", "#E8C9A0", loc=(0, 0.181, 1.08))
    r.box("TasTeddy", (0.26, 0.14, 0.30), (0.50, 0.16, 1.00), mat("M_TasTeddy", "#E8D8C4", 0.75), bevel=0.03)
    r.box("TasTeddyTali", (0.05, 0.05, 0.46), (0.44, 0.16, 1.34), mat("M_TasTeddyTali", "#C9A227", 0.5))
    r.socks("#F4F4F4", "#F4A6B8", length=0.20)

    # ---------------- properti tambahan (wajib ada di scene)
    # Teddy_Prop : child C06_Penjaga, posisi lokal (0, 0.55, 1.1)
    penjaga = bpy.data.objects["C06_Penjaga"]
    tr = penjaga_avatar_teddy(penjaga)

    # C10_Teddy : teddy milik Bibi (child C10_Bibi) — terpisah dari dekorasi tas
    bibi = bpy.data.objects["C10_Bibi"]
    bibi_teddy = bibi_avatar_teddy(bibi)

    # C05_Sunglasses : kacamata Zane, objek terpisah (child C05_Zane), di dahi
    zane = bpy.data.objects["C05_Zane"]
    old = bpy.data.objects.get("C05_Sunglasses")
    if old is not None:
        for c in list(old.children):
            bpy.data.objects.remove(c, do_unlink=True)
        bpy.data.objects.remove(old, do_unlink=True)
    for ob in list(bpy.data.objects):
        if ob.name.startswith("C05_Sunglasses_"):
            bpy.data.objects.remove(ob, do_unlink=True)
    sg_root = bpy.data.objects.new("C05_Sunglasses", None)
    sg_root.empty_display_size = 0.1
    bpy.context.scene.collection.objects.link(sg_root)
    sg_root.parent = zane
    sg_root.location = (0.0, 0.19, 1.93)
    gm = mat("M_Kacamata_Hitam", "#0C0C10", 0.25)
    for tag, x in (("L", -0.105), ("R", 0.105)):
        v, f = _box_mesh(0.16, 0.06, 0.085)
        _new_obj("C05_Sunglasses_Lensa%s" % tag, v, f, gm, (x, 0.0, 0.0), parent=sg_root, bevel=0.01)
    v, f = _box_mesh(0.09, 0.055, 0.035)
    _new_obj("C05_Sunglasses_Jembatan", v, f, gm, (0.0, 0.0, 0.005), parent=sg_root)
    for tag, x in (("L", -0.245), ("R", 0.245)):
        v, f = _box_mesh(0.03, 0.30, 0.035)
        _new_obj("C05_Sunglasses_Bingkai%s" % tag, v, f, gm, (x, -0.13, 0.0), parent=sg_root)

    # ---------------- laporan
    print("=" * 62)
    print(" 10 AVATAR PROSEDURAL SELESAI DIBANGUN")
    for nm in CH_NAMES:
        ob = bpy.data.objects.get(nm)
        if ob is None:
            print("  [MASALAH] %s tidak ada" % nm)
            continue
        kids = len(ob.children)
        print("  [OK] %-12s  child=%2d  lokasi=(%.2f, %.2f, %.2f)" % (nm, kids, ob.location.x, ob.location.y, ob.location.z))
    for nm in EXTRAS:
        ob = bpy.data.objects.get(nm)
        print("  [%s] %-16s %s" % ("OK" if ob else "MASALAH", nm,
                                   ("parent=%s lokasi_lokal=(%.2f, %.2f, %.2f)" % (
                                       ob.parent.name if ob.parent else "-", ob.location.x, ob.location.y, ob.location.z)) if ob else "tidak ada"))
    print(" material EyeGlow : %s" % ("ada" if bpy.data.materials.get("EyeGlow") else "HILANG"))
    print("=" * 62)


def penjaga_avatar_teddy(penjaga):
    """Teddy_Prop: child C06_Penjaga di posisi lokal (0, 0.55, 1.1)."""
    old = bpy.data.objects.get("Teddy_Prop")
    if old is not None:
        for c in list(old.children):
            bpy.data.objects.remove(c, do_unlink=True)
        bpy.data.objects.remove(old, do_unlink=True)
    for ob in list(bpy.data.objects):
        if ob.name.startswith("Teddy_Prop_"):
            bpy.data.objects.remove(ob, do_unlink=True)
    root = bpy.data.objects.new("Teddy_Prop", None)
    root.empty_display_size = 0.12
    bpy.context.scene.collection.objects.link(root)
    root.parent = penjaga
    root.location = (0.0, 0.55, 1.1)
    _fill_teddy(root, "Teddy_Prop", 1.0, "#B07A45")
    return root


def bibi_avatar_teddy(bibi):
    """C10_Teddy: child C10_Bibi, teddy yang dibawa Bibi di tangan kiri."""
    old = bpy.data.objects.get("C10_Teddy")
    if old is not None:
        for c in list(old.children):
            bpy.data.objects.remove(c, do_unlink=True)
        bpy.data.objects.remove(old, do_unlink=True)
    for ob in list(bpy.data.objects):
        if ob.name.startswith("C10_Teddy_"):
            bpy.data.objects.remove(ob, do_unlink=True)
    root = bpy.data.objects.new("C10_Teddy", None)
    root.empty_display_size = 0.12
    bpy.context.scene.collection.objects.link(root)
    root.parent = bibi
    root.location = (-0.50, 0.26, 0.86)
    _fill_teddy(root, "C10_Teddy", 0.8, "#C9925C")
    return root


def _fill_teddy(root, tname, scale, color):
    bm = mat("M_Teddy_%s" % color.strip("#"), color, 0.8)
    lm = mat("M_TeddyPerut", "#E8C9A0", 0.8)
    em = mat("M_TeddyMata", "#15151A", 0.3)
    s = scale

    def tb(nm, size, l, m=bm):
        v, f = _box_mesh(size[0] * s, size[1] * s, size[2] * s)
        _new_obj("%s_%s" % (tname, nm), v, f, m, (l[0] * s, l[1] * s, l[2] * s), parent=root, bevel=0.01)

    tb("Badan", (0.22, 0.16, 0.24), (0, 0, 0.16))
    tb("Perut", (0.12, 0.03, 0.13), (0, 0.076, 0.15), lm)
    tb("Kepala", (0.20, 0.18, 0.17), (0, 0, 0.37))
    for tag, x in (("L", -0.075), ("R", 0.075)):
        tv, tf = _cyl_mesh(0.05 * s, 0.05 * s, 10)
        _new_obj("%s_Telinga%s" % (tname, tag), tv, tf, bm, (x * s, 0, 0.46 * s), rot=(math.radians(90), 0, 0), parent=root)
        tb("Tangan" + tag, (0.07, 0.09, 0.14), (x * 1.9, 0.01, 0.20))
        tb("Kaki" + tag, (0.09, 0.12, 0.10), (x * 1.2, 0.02, 0.05))
    tb("Hidung", (0.05, 0.03, 0.035), (0, 0.10, 0.35), lm)
    for tag, x in (("L", -0.05), ("R", 0.05)):
        tb("Mata" + tag, (0.025, 0.02, 0.025), (x, 0.095, 0.39), em)


if __name__ == "__main__":
    build_all()
