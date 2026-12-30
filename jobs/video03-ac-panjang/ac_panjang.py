"""ac_panjang.py - video03: AC parts tour, extended cut (~1:49). Same no-subtitle visual
storytelling as video02 plus a beat-by-beat component tour (evaporator, filter, sensor,
compressor, condenser, expansion valve, drain drips), audience question + like/subscribe
ending with fridge tease. Renders at 12 fps native (job.env) and is minterpolate-
upconverted to 30 fps at finish (see README in this folder). Preview 540x960 SPP2,
upscaled to 1080x1920. Final delivered file = clean master picture + vo_final (SFX mix).
"""
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from kitjob import FPS, OFFSET, WORDS, DUR
exec(open(os.path.join(HERE, 'explainer_kit.py'), encoding='utf8').read())
exec(open(os.path.join(HERE, 'scene_extras.py'), encoding='utf8').read())

# ---------------------------------------------------------------- cues (seconds, from words.json via T)
T_OVEN=T('S01','oven'); T_KERINGAT=T('S01','keringat'); T_MARATON=T('S01','maraton'); T_S01E=T('S01',end=True)
T_KOTAK=T('S02','kotak'); T_EVAP=T('S02','evaporator'); T_BLOWER=T('S02','blower'); T_S02E=T('S02',end=True); T_PIPA2=T('S02','evaporator')
T_FILTERNYA=T('S03','filternya'); T_SENSOR=T('S03','sensor'); T_S03E=T('S03',end=True)
T_KOMP=T('S04','kompresor'); T_PIPA3=T('S04','pipa'); T_S04E=T('S04',end=True)
T_KOND=T('S05','kondensor'); T_DIBUANG=T('S05','dibuang'); T_KELUAR=T('S05','keluar'); T_S05E=T('S05',end=True)
T_EKSPANSI=T('S06','ekspansi'); T_NYURI=T('S06','nyuri'); T_S06E=T('S06',end=True)
T_DINGIN=T('S07','dingin'); T_MINDAHIN=T('S07','mindahin'); T_PANAS3=T('S07','panas'); T_S07E=T('S07',end=True)
T_NETES=T('S08','netes'); T_S08E=T('S08',end=True)
T_DICUCI=T('S09','dicuci'); T_S09E=T('S09',end=True)
T_ADEM=T('S10','adem'); T_S10E=T('S10',end=True)
T_BERAPA=T('S11','berapa'); T_KOMEN=T('S11','komen'); T_S11E=T('S11',end=True)
T_LIKE=T('S12','Like'); T_SUB=T('S12','subscribe'); T_KULKAS=T('S12','kulkas'); T_END=T('S12',end=True)
T_ON = T_KOTAK                     # remote click: fan spins up, LED blinks, refrigerant starts moving

# ---------------------------------------------------------------- materials
M_wall     = new_mat('wall', (0.93, 0.89, 0.81), 0.9)
M_floor    = new_mat('floor', (0.76, 0.60, 0.40), 0.8)
M_unit     = new_mat('ac_unit', (0.94, 0.95, 0.96), 0.35, spec=0.4)
M_unitdark = new_mat('ac_dark', (0.28, 0.32, 0.38), 0.5, spec=0.3)
M_copper   = new_mat('copper', (0.72, 0.45, 0.28), 0.35, spec=0.7)
M_pipeins  = new_mat('pipe_insul', (0.22, 0.27, 0.34), 0.6)
M_hotflow  = new_mat('flow_hot', (1.0, 0.38, 0.12), 0.4, emit=1.2)
M_coldflow = new_mat('flow_cold', (0.25, 0.80, 1.0), 0.4, emit=1.2)
M_heat     = new_mat('heat_arrow', (1.0, 0.48, 0.14), 0.5, emit=0.9)
M_sun      = new_mat('sun', (1.0, 0.78, 0.22), 0.4, emit=1.6)
M_sweat    = new_mat('sweat', (0.45, 0.80, 1.0), 0.25, emit=0.3, alpha=0.9)
M_coldair  = new_mat('coldair', (0.55, 0.85, 1.0), 0.3, emit=0.25, alpha=0.22)
M_glass    = new_mat('glass', (0.85, 0.95, 1.0), 0.15, spec=0.5, alpha=0.35)
M_redcol   = new_mat('thermo_red', (0.92, 0.20, 0.15), 0.4, emit=0.5)
M_redtxt   = new_mat('txt_red', (0.95, 0.25, 0.18), 0.5, emit=0.9)
M_bluetxt  = new_mat('txt_blue', (0.20, 0.55, 1.0), 0.5, emit=0.9)
M_led      = new_mat('led', (1.0, 0.25, 0.15), 0.4, emit=2.0)
M_rug      = new_mat('rug', (0.20, 0.55, 0.60), 0.95)
M_sofa     = new_mat('sofa', (0.32, 0.44, 0.72), 0.9)
M_shirt    = new_mat('shirt', (0.90, 0.32, 0.26), 0.85)
M_snow     = new_mat('snow', (0.95, 0.98, 1.0), 0.4, emit=0.6)

# ---------------------------------------------------------------- set: room (left) | wall | yard (right)
box('ENV_floor', -30, 1.8, -0.2, 1.8, -0.25, 0.0, M_floor)
box('ENV_lawn',    2.35, 30, -0.2, 1.8, -0.25, 0.015, M_grass)
box('ENV_skirt', -14, 14, -0.2, 1.8, -4.2, -0.26, M_soil)   # earth cutaway under the floor/lawn
box('WALL', 1.8, 2.35, 0.0, 1.8, 0.0, 4.3, M_wall)
box('WALL_cap', 1.65, 2.5, -0.15, 1.95, 4.3, 4.5, M_wood)
box('WALL_window', 1.88, 2.27, -0.06, 0.02, 2.35, 3.45, M_ink)
box('WALL_winbar_v', 2.05, 2.09, -0.09, -0.05, 2.35, 3.45, M_white)
box('WALL_winbar_h', 1.88, 2.27, -0.09, -0.05, 2.86, 2.90, M_white)

# rug + sofa + side table (room dressing, behind the mascot)
box('RUG', -1.95, -0.35, -0.55, 0.95, 0.0, 0.035, M_rug)
box('SOFA_base', -2.45, -1.05, 0.55, 1.55, 0.18, 0.75, M_sofa)
box('SOFA_back', -2.45, -1.05, 1.35, 1.55, 0.75, 1.45, M_sofa)
box('SOFA_armL', -2.45, -2.15, 0.45, 1.55, 0.75, 1.12, M_sofa)
box('SOFA_armR', -1.35, -1.05, 0.45, 1.55, 0.75, 1.12, M_sofa)
cyl('TABLE_leg', (-0.72, 0.95, 0.0), 0.04, 0.5, M_wood, seg=8)
cyl('TABLE_top', (-0.72, 0.95, 0.5), 0.30, 0.05, M_wood, seg=14)

# ---------------------------------------------------------------- indoor unit (on the room side of the wall)
box('INDOOR_body', 1.02, 1.86, -0.18, 0.95, 2.92, 3.52, M_unit)
box('INDOOR_panel', 1.08, 1.80, -0.28, -0.18, 3.02, 3.42, M_unitdark)
for i in range(5):  # coil fins on the front panel
    fx = 1.18 + i * 0.13
    box(f'INDOOR_fin{i}', fx, fx + 0.05, -0.31, -0.27, 3.06, 3.38, M_steel)
for i in range(4):  # vent slots under the front lip
    box(f'INDOOR_vent{i}', 1.15, 1.73, -0.30, -0.24, 2.86 + i * 0.015, 2.90 + i * 0.015, M_unitdark)
led = sphere('INDOOR_led', (1.70, -0.32, 3.36), 0.035, M_led, seg=10)
for tt, ss in ((0.0, 1.0), (T_ON - 0.05, 1.0), (T_ON + 0.18, 2.6), (T_ON + 0.35, 1.0),
               (T_LIKE - 0.05, 1.0), (T_LIKE + 0.18, 2.6), (T_LIKE + 0.35, 1.0)):
    key(led, 'scale', tt, (ss, ss, ss))

# ---------------------------------------------------------------- outdoor unit + spinning fan (front, facing camera)
box('OUT_legL', 2.95, 3.05, 0.1, 0.7, 0.0, 0.5, M_steel)
box('OUT_legR', 3.85, 3.95, 0.1, 0.7, 0.0, 0.5, M_steel)
box('OUT_body', 2.85, 4.05, -0.05, 0.95, 0.5, 1.85, M_unit)
box('OUT_topband', 2.95, 3.95, -0.10, -0.04, 1.62, 1.85, M_unitdark)
komp_dome = sphere('OUT_compressor', (3.92, -0.13, 0.72), 0.14, M_copper, sz=0.8, seg=10)
pulse(komp_dome, T_KOMP, T_KOND, period=0.4, ip='BEZIER')
fanback = cyl('OUT_fanback', (3.45, 0.06, 1.18), 0.52, 0.06, M_unitdark, seg=24)
fanback.rotation_euler = (math.radians(90), 0, 0)   # axis along -Y (toward camera)
fan_root = empty('FAN_root', (3.45, -0.10, 1.18))
sphere('FAN_hub', (0, -0.03, 0), 0.12, M_unitdark, seg=12, parent=fan_root)
for k in range(5):
    piv = empty(f'FAN_piv{k}', (0, 0, 0), parent=fan_root)
    piv.rotation_euler = (0, math.radians(k * 72), 0)
    box(f'FAN_blade{k}', -0.085, 0.085, -0.025, 0.025, 0.14, 0.50, M_steel, parent=piv)
box('OUT_grill_v', 3.43, 3.47, -0.18, -0.14, 0.66, 1.70, M_unitdark)
box('OUT_grill_h', 2.93, 3.97, -0.18, -0.14, 1.16, 1.20, M_unitdark)

def fan_theta(t):
    dt = t - T_ON
    if dt <= 0: return 0.0
    rev_s, ramp = 3.5, 1.2
    rev = rev_s * dt * dt / (2 * ramp) if dt < ramp else rev_s * ramp / 2 + rev_s * (dt - ramp)
    return math.tau * rev
key(fan_root, 'rotation_euler', 0.0, 0.0, index=1)
tt = T_ON
while tt <= DUR:
    key(fan_root, 'rotation_euler', tt, fan_theta(tt), index=1, ip='LINEAR')
    tt += 0.25
key(fan_root, 'rotation_euler', DUR, fan_theta(DUR), index=1, ip='LINEAR')

# ---------------------------------------------------------------- component tour props
# sliding dust filter on the indoor unit front (slides out at S03, back in when 'washed' at S09)
M_filterm = new_mat('filter_mesh', (0.55, 0.58, 0.60), 0.9, alpha=0.55)
filt = box('FILTER_mesh', 1.12, 1.76, -0.34, -0.29, 3.30, 3.44, M_filterm)
travel(filt, [(0.0, (1.44, -0.315, 3.30)), (T_FILTERNYA - 0.05, (1.44, -0.315, 3.30)), (T_FILTERNYA + 0.7, (1.44, -0.85, 3.02)),
              (T_DICUCI - 0.05, (1.44, -0.85, 3.02)), (T_DICUCI + 0.7, (1.44, -0.315, 3.30)), (DUR, (1.44, -0.315, 3.30))])
# temperature sensor eye on the indoor unit (blinks at its cue and when 24C is reached)
box('SENSOR_eye', 1.78, 1.86, -0.30, -0.22, 3.36, 3.44, M_unitdark)
sens_dot = sphere('SENSOR_dot', (1.82, -0.32, 3.40), 0.028, M_led, seg=8)
for tt, ss in ((0.0, 1.0), (T_SENSOR - 0.05, 1.0), (T_SENSOR + 0.18, 2.4), (T_SENSOR + 0.4, 1.0),
               (T_DINGIN - 0.05, 1.0), (T_DINGIN + 0.18, 2.4), (T_DINGIN + 0.4, 1.0)):
    key(sens_dot, 'scale', tt, (ss, ss, ss))
# expansion valve on the hot pipe where it enters the indoor unit (+ cold spray puff at its cue)
valve = cyl('VALVE_body', (2.02, -0.32, 3.22), 0.09, 0.16, M_steel, seg=10)
valve.rotation_euler = (math.radians(90), 0, 0)
for i in range(5):
    sp = sphere(f'VALVE_spray{i}', (2.02 - 0.04 * i, -0.34, 3.22 - 0.05 * i), 0.035, M_snow, seg=6)
    show(sp, T_EKSPANSI + 0.1 * i, T_EKSPANSI + 0.1 * i + 0.55)
# condenser fins along the outdoor unit top band
for i in range(6):
    box(f'COND_fin{i}', 3.02 + i * 0.15, 3.08 + i * 0.15, -0.09, -0.05, 1.64, 1.83, M_copper)
# drain hose + drips (the 'proof' gag): drops fall left of the outdoor unit, puddle grows
tube('PIPE_drain', [(1.86, -0.05, 2.75), (2.20, -0.05, 2.60), (2.55, -0.20, 2.20), (2.60, -0.35, 1.15)], 0.045, M_pipeins)
puddle = cyl('DRAIN_puddle', (2.60, -0.35, 0.02), 0.30, 0.03, M_sweat, seg=14)
key(puddle, 'scale', 0.0, (0.01, 0.01, 1.0)); key(puddle, 'scale', T_NETES, (0.01, 0.01, 1.0))
key(puddle, 'scale', T_NETES + 3.0, (1.0, 1.0, 1.0), ip='LINEAR'); key(puddle, 'scale', DUR, (1.15, 1.15, 1.0))
for i in range(7):
    per = 0.60 + (i % 3) * 0.09
    t_start = T_NETES + (i % 4) * 0.14
    dr = sphere(f'DRAIN_drop{i}', (2.60, -0.35, 1.08), 0.045, M_sweat, seg=8)
    cyc = 0
    while True:
        t0 = t_start + cyc * per
        if t0 > T_DICUCI - 0.5: break
        show(dr, t0, min(t0 + per, T_DICUCI - 0.2))
        travel(dr, [(t0, (2.60, -0.35, 1.08)), (t0 + per, (2.60, -0.38, 0.07))])
        cyc += 1

# ---------------------------------------------------------------- refrigerant pipes + flow dots
PIPE_HOT = [(1.86, -0.15, 3.22), (2.60, -0.15, 3.22), (2.60, -0.15, 2.05), (3.45, -0.15, 2.05), (3.45, -0.15, 1.45)]
PIPE_COLD = [(3.05, -0.15, 0.85), (2.30, -0.15, 0.85), (2.30, -0.15, 2.75), (1.86, -0.15, 2.75)]
tube('PIPE_hot', PIPE_HOT, 0.075, M_copper)
tube('PIPE_cold', PIPE_COLD, 0.075, M_pipeins)
flow('FLOW_hot', front(PIPE_HOT, y=-0.30), T_ON + 0.2, T_END - 0.3, speed=2.2, gap=0.55, r=0.05, m=M_hotflow)
flow('FLOW_cold', front(PIPE_COLD, y=-0.30), T_ON + 0.8, T_END - 0.3, speed=2.2, gap=0.55, r=0.05, m=M_coldflow)

# heat stolen inside (arrow into the indoor unit), heat dumped outside (waves over the outdoor unit)
hin = arrow('ARROW_heat_in', (0.45, -0.42, 2.15), (1.25, -0.42, 2.72), m=M_heat)
pop(hin, T_NYURI); pulse(hin, T_NYURI + 0.3, T_DINGIN, ip='BEZIER'); vanish(hin, T_DINGIN + 0.8)
for i, (a, b) in enumerate((((3.15, -0.40, 1.95), (3.30, -0.40, 2.75)),
                            ((3.50, -0.40, 2.00), (3.75, -0.40, 2.85)),
                            ((3.85, -0.40, 1.90), (4.15, -0.40, 2.60)))):
    w = arrow(f'ARROW_heat_out{i}', a, b, m=M_heat)
    pop(w, T_DIBUANG + 0.25 * i); pulse(w, T_DIBUANG + 0.3 + 0.25 * i, T_DINGIN + 1.0, ip='BEZIER'); vanish(w, T_DINGIN + 1.2)

# ---------------------------------------------------------------- thermometer (32 -> 24, falls as the heat leaves)
box('THERMO_board', 0.17, 0.53, 0.55, 0.68, 1.45, 3.15, M_sign)
box('THERMO_legL', 0.20, 0.26, 0.55, 0.68, 0.0, 1.45, M_wood)
box('THERMO_legR', 0.44, 0.50, 0.55, 0.68, 0.0, 1.45, M_wood)
cyl('THERMO_tube', (0.35, 0.48, 1.60), 0.075, 1.35, M_glass, seg=12)
tcol = cyl('THERMO_col', (0.35, 0.47, 1.60), 0.038, 1.32, M_redcol, seg=10)
sphere('THERMO_bulb', (0.35, 0.47, 1.52), 0.115, M_redcol, seg=12)
key(tcol, 'scale', 0.0, (1, 1, 1))
key(tcol, 'scale', T_DIBUANG, (1, 1, 1))
key(tcol, 'scale', T_DINGIN, (1, 1, 0.36), ip='LINEAR')
key(tcol, 'scale', DUR, (1, 1, 0.36))
tag = label('TEMP_hot', [('32°', 0.30, M_redtxt)], pos=(0.35, -0.35, 3.42), billboard=True)
pop(tag, T_OVEN); vanish(tag, T_DINGIN - 0.1)
tag = label('TEMP_cold', [('24°', 0.30, M_bluetxt)], pos=(0.35, -0.35, 3.42), billboard=True)
pop(tag, T_DINGIN)

# ---------------------------------------------------------------- sun (rays shrink when its heat is 'stolen')
sun_root = empty('SUN_root', (3.65, -0.25, 3.95))
sphere('SUN_ball', (0, 0, 0), 0.40, M_sun, seg=16, parent=sun_root)
for k in range(8):
    piv = empty(f'SUN_piv{k}', (0, 0, 0), parent=sun_root)
    piv.rotation_euler = (0, math.radians(k * 45 + 12), 0)
    cyl(f'SUN_ray{k}', (0, 0, 0.52), 0.055, 0.32, M_sun, seg=8, r2=0.0, parent=piv)
key(sun_root, 'scale', 0.0, (1, 1, 1))
key(sun_root, 'scale', T_MINDAHIN, (1, 1, 1))
key(sun_root, 'scale', T_MINDAHIN + 0.5, (0.78, 0.78, 0.78))
key(sun_root, 'scale', T_PANAS3 + 0.5, (0.88, 0.88, 0.88))

# ---------------------------------------------------------------- cold air: streams + snowflakes + wind streaks
for i, x in enumerate((1.15, 1.45, 1.75)):
    c = cyl(f'COLD_stream{i}', (x, -0.42, 2.88), 0.25, 1.15, M_coldair, seg=14, r2=0.13)
    c.rotation_euler = (math.pi, 0, 0)
    pop(c, T_DINGIN - 0.6 + 0.15 * i); pulse(c, T_DINGIN - 0.2, T_LIKE + 1.5, ip='BEZIER')
for i in range(14):
    x0 = -0.55 + (i % 7) * 0.36 + ((i * 37) % 10) * 0.02
    z0 = 2.78 - (i // 7) * 0.75
    y0 = -0.48 - ((i * 13) % 5) * 0.05
    per = 1.5 + ((i * 7) % 5) * 0.22
    t_start = T_DINGIN - 0.6 + ((i * 29) % 10) / 10.0 * per
    flk = sphere(f'SNOW_{i}', (x0, y0, z0), 0.055, M_snow, seg=6)
    for cyc in range(16):
        t0 = t_start + cyc * per
        if t0 > T_LIKE + 2.0: break
        show(flk, t0, min(t0 + per, T_LIKE + 2.4))
        travel(flk, [(t0, (x0, y0, z0)), (t0 + per, (x0 - 0.55, y0, z0 - 1.55))])
for i, z0 in enumerate((2.45, 2.10, 1.75, 1.45)):
    st = box(f'WIND_{i}', -0.275, 0.275, -0.52, -0.48, -0.02, 0.02, M_coldair)
    st.location = (1.7, -0.5, z0)
    per = 1.1 + i * 0.13
    t_start = T_DINGIN - 0.4 + i * 0.27
    for cyc in range(14):
        t0 = t_start + cyc * per
        if t0 > T_BERAPA - 0.5: break
        show(st, t0, min(t0 + per, T_BERAPA - 0.2))
        travel(st, [(t0, (1.7, -0.5, z0)), (t0 + per, (-0.9, -0.5, z0 - 0.45))])

# ---------------------------------------------------------------- mascot + remote + flying sweat
mascot, arm_l, arm_r = make_char('MASCOT', (-1.15, -0.35, 0.02), vest=M_shirt, helmet=False)
box('REMOTE', 0.22, 0.38, -0.24, -0.10, 0.70, 0.92, M_ink, parent=mascot)
sphere('REMOTE_btn', (0.30, -0.26, 0.88), 0.025, M_led, seg=8, parent=mascot)
MX, MY = -1.15, -0.35
for i in range(6):
    side = -1 if i < 3 else 1
    lane = i % 3
    d = sphere(f'SWEAT_{i}', (MX + side * 0.16, MY - 0.06, 1.80), 0.06, M_sweat, seg=8)
    for cyc in range(3):
        t0 = T_KERINGAT + lane * 0.18 + cyc * 1.55
        if t0 > T_KOTAK - 0.6: continue
        show(d, t0, t0 + 0.85)
        travel(d, [(t0, (MX + side * 0.16, MY - 0.06, 1.80)),
                   (t0 + 0.40, (MX + side * 0.38, MY - 0.10, 1.98)),
                   (t0 + 0.85, (MX + side * 0.52, MY - 0.14, 1.55))])
raise_arms((arm_l, None), T_KERINGAT, T_KERINGAT + 1.3, deg=125)          # fanning while sweating
raise_arms((arm_l, arm_r), T_DINGIN + 0.15, T_DINGIN + 2.0)               # celebrate the cold
raise_arms((arm_l, arm_r), T_LIKE, DUR - 0.05)                           # CTA finale

# yard dressing
tree(5.2, 1.3, 2.2)
sphere('BUSH_1', (2.75, 0.9, 0.35), 0.35, M_leaf, seg=8, smooth=False)
sphere('BUSH_2', (4.35, 1.15, 0.28), 0.28, M_leaf, seg=8, smooth=False)

# ---------------------------------------------------------------- comic tags (the 'no subtitles' storytelling)
tag = label('TAG_panas', [('KAMAR PANAS!', 0.30, M_white), ('MENDIDIH!', 0.30, M_yellow)], pos=(-1.2, -0.55, 2.55), billboard=True)
pop(tag, T_OVEN + 0.1); vanish(tag, T_KOTAK + 0.8)
tag = label('TAG_evap', [('EVAPORATOR', 0.26, M_white), ('KOIL DINGIN!', 0.26, M_yellow)], pos=(1.45, -0.55, 4.05), billboard=True)
pop(tag, T_EVAP); vanish(tag, T_FILTERNYA - 0.3)
tag = label('TAG_filter', [('FILTER', 0.26, M_white), ('NYARING DEBU!', 0.24, M_yellow)], pos=(1.45, -0.55, 4.05), billboard=True)
pop(tag, T_FILTERNYA); vanish(tag, T_SENSOR - 0.25)
tag = label('TAG_sensor', [('SENSOR SUHU!', 0.26, M_yellow)], pos=(1.85, -0.55, 3.85), billboard=True)
pop(tag, T_SENSOR); vanish(tag, T_KOMP - 0.3)
tag = label('TAG_komp', [('KOMPRESOR', 0.26, M_white), ('JANTUNG AC!', 0.26, M_yellow)], pos=(3.45, -0.55, 3.05), billboard=True)
pop(tag, T_KOMP); vanish(tag, T_KOND - 0.25)
tag = label('TAG_kond', [('KONDENSOR', 0.26, M_white), ('BUANG PANAS!', 0.26, M_yellow)], pos=(3.45, -0.55, 3.05), billboard=True)
pop(tag, T_KOND); vanish(tag, T_DIBUANG - 0.15)
tag = label('TAG_buang', [('DIBUANG', 0.28, M_white), ('KELUAR!', 0.28, M_yellow)], pos=(3.45, -0.55, 2.95), billboard=True)
pop(tag, T_DIBUANG); vanish(tag, T_EKSPANSI - 0.2)
tag = label('TAG_ekspansi', [('KATUP EKSPANSI!', 0.26, M_yellow)], pos=(2.35, -0.55, 3.70), billboard=True)
pop(tag, T_EKSPANSI); vanish(tag, T_NYURI - 0.2)
burst = empty('BURST', (1.25, -0.40, 2.60))
for k in range(8):
    piv = empty(f'BURST_piv{k}', (0, 0, 0), parent=burst)
    piv.rotation_euler = (0, math.radians(k * 45 + 10), 0)
    box(f'BURST_ray{k}', -0.028, 0.028, -0.02, 0.02, 0.30, 0.95, M_yellow, parent=piv)
pop(burst, T_MINDAHIN); vanish(burst, T_NETES - 0.3)
tag = label('TAG_punch', [('BUKAN BIKIN DINGIN!', 0.19, M_white), ('MINDAHIN PANAS!', 0.24, M_yellow)], pos=(1.25, -0.60, 2.62), billboard=True)
pop(tag, T_MINDAHIN); vanish(tag, T_NETES - 0.3)
tag = label('TAG_nyuri', [('DIAM-DIAM', 0.28, M_white), ('NYURI PANAS!', 0.28, M_yellow)], pos=(1.45, -0.55, 3.95), billboard=True)
pop(tag, T_NYURI); vanish(tag, T_MINDAHIN - 0.4)
tag = label('TAG_netes', [('AIR NETES?!', 0.26, M_white), ('BUKAN BOCOR!', 0.26, M_yellow)], pos=(2.60, -0.60, 1.80), billboard=True)
pop(tag, T_NETES); vanish(tag, T_DICUCI - 0.3)
tag = label('TAG_cuci', [('FILTER DICUCI!', 0.26, M_yellow)], pos=(1.45, -0.60, 3.95), billboard=True)
pop(tag, T_DICUCI); vanish(tag, T_ADEM + 1.2)
tag = label('TAG_soal', [('AC KAMARMU', 0.25, M_white), ('BERAPA DERAJAT?!', 0.25, M_yellow)], pos=(0.0, -0.60, 2.90), billboard=True)
pop(tag, T_BERAPA); vanish(tag, T_LIKE - 0.15)
qmark = label('TAG_tanya', [('?', 0.55, M_yellow)], pos=(1.55, -0.62, 3.35), billboard=True)
pop(qmark, T_BERAPA); pulse(qmark, T_BERAPA + 0.3, T_LIKE - 0.2, period=0.45, ip='BEZIER'); vanish(qmark, T_LIKE - 0.15)
tag = label('TAG_cta', [('LIKE & SUBSCRIBE!', 0.30, M_yellow), ('CERITA LUCU BERIKUTNYA!', 0.22, M_white)], pos=(0.2, -0.60, 2.70), billboard=True)
pop(tag, T_LIKE)

# ---------------------------------------------------------------- camera
# next-episode tease: the fridge pops in on the last line's punch word
fridge = empty('FRIDGE_root', (-1.95, 0.05, 0.0))
box('FRIDGE_body', -0.34, 0.34, -0.30, 0.30, 0.0, 1.95, M_unit, parent=fridge)
box('FRIDGE_line', -0.34, 0.34, -0.32, -0.28, 1.32, 1.36, M_unitdark, parent=fridge)
box('FRIDGE_handle1', -0.30, -0.24, -0.36, -0.30, 1.05, 1.28, M_steel, parent=fridge)
box('FRIDGE_handle2', -0.30, -0.24, -0.36, -0.30, 0.55, 1.22, M_steel, parent=fridge)
pop(fridge, T_KULKAS)
tag = label('TAG_kulkas', [('KULKAS JUGA?!', 0.24, M_yellow)], pos=(-1.95, -0.55, 2.30), billboard=True)
pop(tag, T_KULKAS + 0.15); pulse(tag, T_KULKAS + 0.4, DUR - 0.5, ip='BEZIER')

P_WIDE = orbit(88, 7, 12.5, (0.9, 0.4, 1.75))
shot(0.0, T_KOTAK - 0.3, P_WIDE, cut=True)
shot(T_KOTAK - 0.3, T_KOMP - 0.3, orbit(90, 6, 9.5, (1.15, 0.4, 2.50)), mv=1.0)
shot(T_KOMP - 0.3, T_EKSPANSI - 0.3, orbit(90, 6, 9.5, (3.05, 0.4, 1.75)), mv=1.0)
shot(T_EKSPANSI - 0.3, T_MINDAHIN - 0.2, orbit(90, 7, 9.0, (1.60, 0.4, 2.70)), mv=1.0)
shot(T_MINDAHIN - 0.2, T_NETES - 0.3, orbit(90, 7, 10.5, (1.20, 0.4, 2.00)), mv=1.0)
shot(T_NETES - 0.3, T_BERAPA - 0.3, orbit(88, 8, 12.5, (0.5, 0.4, 1.70)), mv=1.2)
shot(T_BERAPA - 0.3, T_LIKE - 0.3, orbit(88, 8, 12.0, (0.7, 0.4, 1.80)), mv=1.2)
shot(T_LIKE - 0.3, DUR, orbit(89, 7, 12.5, (-0.2, 0.4, 1.95)), mv=1.0)
if MODE == 'none':
    for nm, p in (('evaporator', (1.45, 0, 3.25)), ('filter', (1.44, -0.3, 3.37)), ('outdoor fan', (3.45, 0, 1.18)),
                  ('thermo top', (0.35, 0, 3.1)), ('sun', (3.65, -0.25, 3.95)), ('drain drip', (2.60, -0.35, 1.1)),
                  ('fridge', (-1.95, 0.05, 1.0))):
        print(nm, 'on screen (x, y):', project(P_WIDE, p))
render_main()
