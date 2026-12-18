import bpy, math
from mathutils import Vector

# ================= KONFIG =================
FPS = 30; END = 2700
WALK = 1.4/FPS; SLOW = 1.0/FPS; RUN = 3.5/FPS
TURN = 15; MIN_DIST = 1.2; WALL_X = 4.3
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
sc = bpy.context.scene
sc.render.fps = FPS; sc.frame_start = 1; sc.frame_end = END
sc.render.resolution_x = 1080; sc.render.resolution_y = 1920

CH = {"RAKA":"C01_Raka","LUNA":"C02_Luna","KAEL":"C03_Kael","MIKA":"C04_Mika",
      "ZANE":"C05_Zane","SHADOW":"C06_Penjaga","NANA":"C07_Nana","DIMAS":"C08_Dimas",
      "NOEL":"C09_Noel","BIBI":"C10_Bibi"}
ST = {}

# ================= FUNGSI GERAK =================
def O(k): return bpy.data.objects[CH[k]]
def heading(dx, dy): return math.atan2(dy, dx) - math.pi/2   # model menghadap +Y saat rz=0

def unwrap(k, rz):
    prev = ST[k]["rz"]
    while rz - prev > math.pi: rz -= 2*math.pi
    while rz - prev < -math.pi: rz += 2*math.pi
    return rz

def key(k, f, x, y, rz, z=0.0):
    o = O(k); o.location = (x, y, z); o.rotation_euler = (0, 0, rz)
    o.keyframe_insert("location", frame=f); o.keyframe_insert("rotation_euler", frame=f)
    ST[k].update(x=x, y=y, rz=rz)

def place(k, x, y, face=(0, 1)):
    ST[k] = {"x": x, "y": y, "rz": heading(*face)}
    key(k, 1, x, y, ST[k]["rz"])

def hold(k, f):
    s = ST[k]; key(k, f, s["x"], s["y"], s["rz"])

def face(k, f0, dx, dy, dur=TURN):
    s = ST[k]; hold(k, f0)
    key(k, f0+dur, s["x"], s["y"], unwrap(k, heading(dx, dy)))
    return f0+dur

def walk(k, f0, x, y, speed=WALK):
    s = ST[k]; x0, y0, old = s["x"], s["y"], s["rz"]
    dx, dy = x-x0, y-y0; dist = math.hypot(dx, dy)
    new = unwrap(k, heading(dx, dy))
    key(k, f0, x0, y0, old); t0 = f0
    if abs(new-old) > 0.1:
        t0 = f0+TURN; key(k, t0, x0, y0, new)
    f1 = t0 + max(1, round(dist/speed))
    slow = speed <= WALK*1.01
    stp, amp = (14, 0.05) if slow else (8, 0.10)      # efek goyang jalan
    o = O(k)
    for i, ff in enumerate(range(t0+stp//2, f1-stp//2, stp)):
        o.location = (x0, y0, amp if i % 2 == 0 else 0.0)
        o.keyframe_insert("location", index=2, frame=ff)
    key(k, f1, x, y, new)
    return f1

def step(k, f0, f1, dx, dy):                           # geser tanpa berputar
    s = ST[k]; x0, y0, rz = s["x"], s["y"], s["rz"]
    key(k, f0, x0, y0, rz); key(k, f1, x0+dx, y0+dy, rz)

def shake(k, f0, f1, amp=0.08):                        # gemetar ketakutan
    s = ST[k]; x, y, rz = s["x"], s["y"], s["rz"]
    for i, ff in enumerate(range(f0, f1, 3)):
        key(k, ff, x, y, rz + (amp if i % 2 else -amp))
    key(k, f1, x, y, rz)

def show(name, f, vis):
    o = bpy.data.objects.get(name)
    if not o: print("[SKIP]", name); return
    o.hide_render = not vis; o.hide_viewport = not vis
    o.keyframe_insert("hide_render", frame=f); o.keyframe_insert("hide_viewport", frame=f)

def eyes(f, strength):
    m = bpy.data.materials.get("EyeGlow")
    if not m: print("[SKIP] EyeGlow"); return
    i = m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
    i.default_value = strength; i.keyframe_insert("default_value", frame=f)

def flicker(f0, f1, base=800):
    L = bpy.data.lights.get("LIGHT_Lorong")
    if not L: print("[SKIP] LIGHT_Lorong"); return
    pat = [1, .1, 1, .3, 1, 0, 1, 1]
    for i, ff in enumerate(range(f0, f1, 4)):
        L.energy = base*pat[i % 8]; L.keyframe_insert("energy", frame=ff)

# ================= KAMERA =================
CAMS = []
def cam_add(f, pos, look, lens=28, end=None):
    i = len(CAMS)
    cd = bpy.data.cameras.new(f"CAM_{i:02d}"); cd.lens = lens
    co = bpy.data.objects.new(f"CAM_{i:02d}", cd); sc.collection.objects.link(co); co.location = pos
    t = bpy.data.objects.new(f"TGT_{i:02d}", None); sc.collection.objects.link(t); t.location = look
    c = co.constraints.new('TRACK_TO'); c.target = t
    c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
    CAMS.append(dict(f=f, cam=co, end=end))

def cu(k, f0, f1, dist=3.0, side=0.0, h=1.55, lens=50):   # close-up otomatis di depan karakter
    sc.frame_set((f0+f1)//2)
    o = O(k); p = o.matrix_world.translation.copy(); rz = o.rotation_euler.z
    fwd = Vector((-math.sin(rz), math.cos(rz), 0)); right = Vector((math.cos(rz), math.sin(rz), 0))
    pos = p + fwd*dist + right*side; pos.z = h
    for n in CH:
        if n != k and (O(n).matrix_world.translation.xy - pos.xy).length < 0.7:
            print(f"[WARN] kamera terlalu dekat {n} di frame {f0}, ubah dist/side")
    cam_add(f0, tuple(pos), (p.x, p.y, h-0.1), lens)

def finish_cams():
    CAMS.sort(key=lambda c: c["f"])
    for i, c in enumerate(CAMS):
        nxt = CAMS[i+1]["f"]-1 if i+1 < len(CAMS) else END
        m = sc.timeline_markers.new(f"shot{i:02d}", frame=c["f"]); m.camera = c["cam"]
        if c["end"]:
            c["cam"].keyframe_insert("location", frame=c["f"])
            c["cam"].location = c["end"]; c["cam"].keyframe_insert("location", frame=nxt)
    sc.camera = CAMS[0]["cam"]

# ================= VALIDASI =================
def validate(step_f=5):
    names = list(CH); bad = []
    for f in range(1, END+1, step_f):
        sc.frame_set(f)
        P = {n: O(n).matrix_world.translation.copy() for n in names}
        for i, a in enumerate(names):
            pa = P[a]
            if pa.y >= 0 and abs(pa.x) > WALL_X: bad.append((f, a, "TEMBUS DINDING"))
            if pa.y > 30 or pa.y < -25: bad.append((f, a, "KELUAR SET"))
            if abs(pa.z) > 0.2: bad.append((f, a, "MELAYANG/TENGGELAM"))
            for b in names[i+1:]:
                if (pa-P[b]).xy.length < MIN_DIST: bad.append((f, f"{a}x{b}", "TABRAKAN"))
    print("=== VALIDASI:", "AMAN ✅" if not bad else f"{len(bad)} MASALAH ❌")
    for b in bad[:30]: print(b)
    sc.frame_set(1)

# ================= DIALOG / SUBTITLE =================
DIALOG = [
 (100,145,"SHADOW","...Akhirnya ada yang datang.",None),
 (160,230,"LUNA","Bibi, kamu kenapa dari tadi murung?",None),
 (240,330,"BIBI","Teddy aku ketinggalan di kelas... hiks.","cu"),
 (340,400,"DIMAS","Hah?! Sekarang? Jam 12 malam?!","cu"),
 (410,480,"RAKA","Teddy itu penting buat Bibi. Kita ambil sekarang.","cu"),
 (490,560,"ZANE","Santai. Gue pakai kacamata hitam, anti takut.","cu"),
 (570,630,"KAEL","Di tempat gelap malah gak kelihatan, Zane.","cu"),
 (640,710,"MIKA","Aku rekam ya! Konten malam nih!","cu"),
 (1050,1130,"NANA","Ssst... kalian dengar? Ada suara langkah...","cu"),
 (1140,1195,"NOEL","Kok lampunya kedip-kedip sendiri?","cu"),
 (1380,1440,"DIMAS","AAAA! ADA HANTUUU!","cu"),
 (1450,1510,"KAEL","Mundur! Aku di depan.","cu"),
 (1560,1620,"RAKA","Tunggu... dia nggak menyerang.","cu"),
 (1630,1720,"SHADOW","...Ini punya siapa?",dict(side=2.0)),
 (1730,1790,"BIBI","TEDDY AKU!!","cu"),
 (1860,1940,"SHADOW","Tadi siang jatuh di tangga. Aku Penjaga Malam, bukan hantu.",dict(side=2.0)),
 (1950,2020,"DIMAS","Terus kenapa matamu menyala?!",dict(dist=2.0,side=-0.9)),
 (2030,2090,"SHADOW","...Itu senter. Baterainya bocor.",dict(side=2.0)),
 (2100,2190,"LUNA","Zane, coba buka kacamata kamu.",dict(dist=2.2,side=0.8)),
 (2200,2270,"ZANE","...Pantesan dari tadi gelap banget.","cu"),
 (2290,2350,"MIKA","Konten aman! Nggak ada hantu!",dict(side=-1.0)),
 (2420,2500,"SHADOW","Besok jangan ketinggalan lagi ya... atau kusimpan.",None),
]
def write_srt():
    t = lambda f: "%02d:%02d:%02d,%03d" % (f/FPS//3600, f/FPS%3600//60, f/FPS%60, (f/FPS%1)*1000)
    with open(bpy.path.abspath("//subtitle.srt"), "w", encoding="utf-8") as fh:
        for i, (a, b, who, txt, _) in enumerate(DIALOG, 1):
            fh.write(f"{i}\n{t(a)} --> {t(b)}\n{txt}\n\n")

# ================= FORMASI AWAL (menghadap kamera = -Y) =================
START = {  # baris depan y=-8.5, baris belakang y=-7.0 (selang-seling, tidak saling menutupi)
 "MIKA":(-2.8,-8.5), "LUNA":(-1.4,-8.5), "BIBI":(0,-8.5), "NANA":(1.4,-8.5), "DIMAS":(2.8,-8.5),
 "ZANE":(-3.5,-7.0), "KAEL":(-2.1,-7.0), "RAKA":(2.1,-7.0), "NOEL":(3.5,-7.0)}
for k, (x, y) in START.items(): place(k, x, y, (0, -1))
place("SHADOW", 0, 24, (0, -1))
GROUP = list(START)

# Visibilitas awal
show("Teddy_Prop", 1, False); show("C10_Teddy", 1, False)

# ================= ADEGAN 1: HOOK (1-150) =================
eyes(1, 0); eyes(70, 0); eyes(80, 15)
flicker(1, 150)

# ================= ADEGAN 3: MARCH LURUS (720-1035) =================
# Semua jalan +14 m, kecepatan sama, mulai bersamaan -> dijamin tidak tabrakan
ends = [walk(k, 720, ST[k]["x"], ST[k]["y"]+14) for k in GROUP]
assert len(set(ends)) == 1, "Semua harus selesai di frame yang sama!"
flicker(1036, 1200, 600)

# ================= ADEGAN 4: PENAMPAKAN (1200-1560) =================
f_sh = walk("SHADOW", 1200, 0, 12.5, SLOW)            # selesai ~frame 1545
show("Teddy_Prop", f_sh, True)
flicker(1200, 1545, 500)
shake("DIMAS", 1290, 1380)
step("DIMAS", 1380, 1400, 0, -1.2)                    # mundur lurus
step("KAEL", 1440, 1460, 0, 1.0)                      # maju lurus
step("RAKA", 1530, 1550, 0, 0.8)                      # maju pelan

# ================= ADEGAN 5: TWIST (1560-2200) =================
fb = walk("BIBI", 1790, 0, 11.2, RUN)                 # lari lurus, x=0
show("Teddy_Prop", 1845, False); show("C10_Teddy", 1845, True)
eyes(1850, 4)                                         # mata melembut
show("C05_Sunglasses", 2220, False)                   # Zane buka kacamata

# ================= ADEGAN 6: ENDING (2290-2700) =================
fe = walk("SHADOW", 2360, 0, 22)                      # pergi lurus ke +Y
face("SHADOW", fe+6, 0, -1)                           # menoleh ke kamera
eyes(2600, 25)

# ================= KAMERA =================
cam_add(1,   (0,15,1.5),   (0,24,1.4),  28, (0,13.5,1.5))     # hook lebar (push-in)
cam_add(91,  (0,21,1.7),   (0,24,1.7),  50)                   # close-up mata
cam_add(151, (0,-20,1.8),  (0,-7.8,1.3),24, (0,-18.5,1.8))    # gerbang lebar
cam_add(711, (0,-14,1.7),  (0,10,1.4),  28, (0,-3,1.7))       # ikut rombongan
cam_add(1201,(0,2.0,1.7),  (0,14,1.4),  35, (0,3.0,1.7))      # dari belakang tim
cam_add(1511,(0,2.5,1.7),  (0,14,1.4),  35)
cam_add(1791,(0,2.0,1.5),  (0,10,1.4),  35)                   # Bibi berlari
cam_add(2351,(0,2.5,1.7),  (0,16,1.4),  35)                   # Penjaga pergi
cam_add(2601,(0,19.5,1.7), (0,22,1.7),  50)                   # mata menyala (ending)

for k in CH: hold(k, END)
for (a, b, who, txt, shot) in DIALOG:
    if shot: cu(who, a, b, **({} if shot == "cu" else shot))

finish_cams(); write_srt(); sc.frame_set(1); validate()
