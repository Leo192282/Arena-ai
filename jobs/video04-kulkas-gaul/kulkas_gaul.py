"""kulkas_gaul.py - video04: fridge parts tour, extended cut (~2:10). Midnight-snack hook
(door opens, lamp on), component tour inside the fridge (evaporator, thermostat, lamp)
and at its back (compressor, condenser, capillary tube), condensate proof gag, audience
question + like/subscribe ending with microwave tease. No burned subtitles: visual tags
per component. Renders at 12 fps native (job.env), minterpolate-upconverted to 30 fps at
finish. Preview 540x960 SPP2, upscaled 1080x1920. Final = clean master + vo_final (SFX mix).
"""
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from kitjob import FPS, OFFSET, WORDS, DUR
exec(open(os.path.join(HERE, 'explainer_kit.py'), encoding='utf8').read())
exec(open(os.path.join(HERE, 'scene_extras.py'), encoding='utf8').read())

# ---------------------------------------------------------------- cues (seconds, from words.json via T)
T_NYALA=T('S01','nyala'); T_NYURI1=T('S01','nyuri'); T_S01E=T('S01',end=True)
T_EVAP=T('S02','evaporator'); T_NYEDOT=T('S02','nyedot'); T_S02E=T('S02',end=True)
T_THERMO=T('S03','thermostat'); T_LAMPU=T('S03','lampu'); T_S03E=T('S03',end=True)
T_KOMP=T('S04','kompresor'); T_PIPA3=T('S04','pipa'); T_S04E=T('S04',end=True)
T_KOND=T('S05','kondensor'); T_DIBUANG=T('S05','dibuang'); T_S05E=T('S05',end=True)
T_KAPILER=T('S06','kapiler'); T_NYURI2=T('S06','nyuri'); T_S06E=T('S06',end=True)
T_DINGIN=T('S07','dingin'); T_MINDAHIN=T('S07','mindahin'); T_PANAS3=T('S07','panas'); T_S07E=T('S07',end=True)
T_NGEMBUN=T('S08','ngembun'); T_NETES=T('S08','netes'); T_S08E=T('S08',end=True)
T_MULU=T('S09','mulu'); T_AMAN=T('S09','aman'); T_S09E=T('S09',end=True)
T_SEMUA=T('S10','semuanya'); T_GAJIAN=T('S10','gajian'); T_S10E=T('S10',end=True)
T_CEPET=T('S11','cepet'); T_KOMEN=T('S11','komen'); T_S11E=T('S11',end=True)
T_LIKE=T('S12','Like'); T_SUB=T('S12','subscribe'); T_MICRO=T('S12','microwave'); T_END=T('S12',end=True)
T_ON = T_NYALA                     # door opens: lamp on, fan spins up, refrigerant starts moving

# ---------------------------------------------------------------- materials
M_wall     = new_mat('wall', (0.93, 0.89, 0.81), 0.9)
M_floor    = new_mat('floor', (0.76, 0.60, 0.40), 0.8)
M_unit     = new_mat('fridge_body', (0.94, 0.95, 0.96), 0.35, spec=0.4)
M_unitdark = new_mat('fridge_dark', (0.28, 0.32, 0.38), 0.5, spec=0.3)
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
M_komp     = new_mat('comp_dark', (0.15, 0.15, 0.18), 0.45, spec=0.4)
M_lamp     = new_mat('lamp', (1.0, 0.85, 0.50), 0.4, emit=2.2)
M_cake     = new_mat('cake', (0.95, 0.55, 0.65), 0.6)
M_melon    = new_mat('melon', (0.25, 0.65, 0.30), 0.55)
M_juice    = new_mat('juice', (1.0, 0.60, 0.15), 0.5)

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

# ---------------------------------------------------------------- the fridge (hero, room side of the wall)
box('FRIDGE_sideL', 0.65, 0.71, -0.15, 0.75, 0.12, 2.72, M_unit)
box('FRIDGE_sideR', 1.74, 1.80, -0.15, 0.75, 0.12, 2.72, M_unit)
box('FRIDGE_back', 0.65, 1.80, 0.69, 0.75, 0.12, 2.72, M_unit)
box('FRIDGE_top', 0.65, 1.80, -0.15, 0.75, 2.66, 2.72, M_unit)
box('FRIDGE_bottom', 0.65, 1.80, -0.15, 0.75, 0.12, 0.18, M_unit)
box('FRIDGE_mid', 0.71, 1.74, -0.15, 0.69, 2.02, 2.08, M_unitdark)      # freezer floor divider
box('FRIDGE_liner', 0.71, 1.74, 0.63, 0.69, 0.18, 2.66, M_unit)
box('FRIDGE_footL', 0.72, 0.88, -0.05, 0.25, 0.0, 0.12, M_unitdark)
box('FRIDGE_footR', 1.57, 1.73, -0.05, 0.25, 0.0, 0.12, M_unitdark)
# shelves + food
box('SHELF_glass1', 0.75, 1.70, -0.05, 0.55, 1.74, 1.78, M_glass)
box('SHELF_glass2', 0.75, 1.70, -0.05, 0.55, 1.28, 1.32, M_glass)
box('FOOD_milk', 0.84, 1.00, 0.08, 0.26, 1.78, 2.00, M_white)
box('FOOD_milkcap', 0.88, 0.96, 0.12, 0.22, 2.00, 2.05, M_bluetxt)
cyl('FOOD_plate', (1.32, 0.28, 1.79), 0.20, 0.03, M_white, seg=14)
cyl('FOOD_cake', (1.32, 0.28, 1.86), 0.16, 0.13, M_cake, seg=14)
sphere('FOOD_cherry', (1.32, 0.28, 1.96), 0.045, M_redcol, seg=8)
box('FOOD_eggtray', 0.84, 1.10, 0.32, 0.52, 1.78, 1.84, M_yellow)
for i, ex in enumerate((0.90, 0.98, 1.06)):
    sphere(f'FOOD_egg{i}', (ex, 0.42, 1.88), 0.05, M_white, seg=8)
sphere('FOOD_melon', (0.98, 0.28, 1.47), 0.16, M_melon, seg=12, sz=0.85)
cyl('FOOD_bottle1', (1.38, 0.30, 1.46), 0.055, 0.28, M_redcol, seg=10)
cyl('FOOD_bottle2', (1.50, 0.30, 1.46), 0.055, 0.28, M_redcol, seg=10)
box('FOOD_juice', 1.56, 1.68, 0.18, 0.34, 1.32, 1.58, M_juice)
box('FOOD_storebox', 0.80, 1.30, 0.15, 0.55, 0.18, 0.62, M_unitdark)
cyl('FOOD_bigbottle', (1.52, 0.35, 0.45), 0.09, 0.50, M_sweat, seg=12)
# freezer tubs
box('FOOD_tub1', 0.80, 1.02, 0.10, 0.34, 2.08, 2.30, M_cake)
box('FOOD_tub2', 1.08, 1.30, 0.10, 0.34, 2.08, 2.30, M_yellow)
box('FOOD_tub3', 1.36, 1.58, 0.10, 0.34, 2.08, 2.30, M_bluetxt)
# evaporator coil + fins on the freezer back liner
tube('EVAP_coil', [(1.66, 0.58, 2.18), (1.66, 0.58, 2.32), (0.84, 0.58, 2.32), (0.84, 0.58, 2.44),
                   (1.66, 0.58, 2.44), (1.66, 0.58, 2.56), (0.86, 0.58, 2.56)], 0.05, M_copper)
for i in range(8):
    fx = 0.82 + i * 0.11
    box(f'EVAP_fin{i}', fx, fx + 0.04, 0.60, 0.63, 2.16, 2.58, M_copper)
# thermostat box on the interior right wall (+ blinking dot)
box('THERMO_box', 1.66, 1.74, 0.30, 0.48, 1.88, 2.02, M_unitdark)
thermo_dot = sphere('THERMO_dot', (1.655, 0.39, 1.95), 0.028, M_led, seg=8)
for tt, ss in ((0.0, 1.0), (T_THERMO - 0.05, 1.0), (T_THERMO + 0.18, 2.4), (T_THERMO + 0.4, 1.0),
               (T_DINGIN - 0.05, 1.0), (T_DINGIN + 0.18, 2.4), (T_DINGIN + 0.4, 1.0)):
    key(thermo_dot, 'scale', tt, (ss, ss, ss))
# interior lamp (pops on when the door opens, off when it finally closes)
box('LAMP_shade', 1.14, 1.26, 0.24, 0.36, 2.56, 2.62, M_unitdark)
lamp_bulb = sphere('LAMP_bulb', (1.20, 0.30, 2.53), 0.045, M_lamp, seg=10)
pop(lamp_bulb, T_NYALA); vanish(lamp_bulb, T_AMAN + 1.15)
# the door (hinged at the right edge; swings open toward camera, waggles at S09, shuts at the end)
door_piv = empty('DOOR_piv', (1.80, -0.18, 0.0))
box('DOOR_panel', -1.15, 0.0, -0.01, 0.05, 0.16, 2.68, M_unit, parent=door_piv)
box('DOOR_bin1', -1.05, -0.80, 0.05, 0.16, 1.80, 1.95, M_glass, parent=door_piv)
box('DOOR_bin2', -1.05, -0.80, 0.05, 0.16, 1.00, 1.15, M_glass, parent=door_piv)
box('DOOR_handle', -1.13, -1.07, -0.06, -0.01, 1.45, 1.85, M_steel, parent=door_piv)
for tt, vv, ip in ((0.0, 0.0, 'BEZIER'), (T_NYALA - 0.05, 0.0, 'BEZIER'), (T_NYALA + 0.7, 1.85, 'BEZIER'),
                   (T_MULU - 0.05, 1.85, 'LINEAR'), (T_MULU + 0.35, 0.0, 'LINEAR'), (T_MULU + 0.8, 1.85, 'LINEAR'),
                   (T_MULU + 1.15, 0.0, 'LINEAR'), (T_MULU + 1.55, 1.85, 'LINEAR'),
                   (T_AMAN + 0.3, 1.85, 'BEZIER'), (T_AMAN + 1.1, 0.0, 'BEZIER'), (DUR, 0.0, 'BEZIER')):
    key(door_piv, 'rotation_euler', tt, vv, index=2, ip=ip)

# ---------------------------------------------------------------- back of the fridge (in the yard, like the AC outdoor unit)
box('BACK_legL', 2.95, 3.05, 0.1, 0.7, 0.0, 0.5, M_steel)
box('BACK_legR', 3.85, 3.95, 0.1, 0.7, 0.0, 0.5, M_steel)
box('BACK_panel', 2.85, 4.05, -0.05, 0.95, 0.5, 1.85, M_unitdark)
box('BACK_topband', 2.95, 3.95, -0.10, -0.04, 1.62, 1.85, M_unitdark)
komp_dome = sphere('BACK_compressor', (3.92, -0.13, 0.72), 0.14, M_komp, sz=0.8, seg=12)
pulse(komp_dome, T_KOMP, T_KOND, period=0.4, ip='BEZIER')
fanback = cyl('BACK_fanback', (3.45, 0.06, 0.92), 0.40, 0.06, M_unit, seg=24)
fanback.rotation_euler = (math.radians(90), 0, 0)   # axis along -Y (toward camera)
fan_root = empty('FAN_root', (3.45, -0.10, 0.92))
sphere('FAN_hub', (0, -0.03, 0), 0.10, M_unitdark, seg=12, parent=fan_root)
for k in range(5):
    piv = empty(f'FAN_piv{k}', (0, 0, 0), parent=fan_root)
    piv.rotation_euler = (0, math.radians(k * 72), 0)
    box(f'FAN_blade{k}', -0.07, 0.07, -0.02, 0.02, 0.12, 0.34, M_steel, parent=piv)
box('BACK_grill_v', 3.43, 3.47, -0.18, -0.14, 0.58, 1.26, M_steel)
box('BACK_grill_h', 2.93, 3.97, -0.18, -0.14, 0.90, 0.94, M_steel)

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

# ---------------------------------------------------------------- component tour props (back panel)
# condenser fins behind the coil (upper band of the back panel)
for i in range(6):
    box(f'COND_fin{i}', 3.02 + i * 0.15, 3.08 + i * 0.15, -0.09, -0.05, 1.32, 1.86, M_copper)
# capillary valve where the hot pipe re-enters the fridge (+ cold spray puff at its cue)
valve = cyl('VALVE_body', (2.02, 0.38, 2.16), 0.09, 0.18, M_steel, seg=10)
valve.rotation_euler = (0, math.radians(90), 0)
for i in range(5):
    sp = sphere(f'VALVE_spray{i}', (1.95 - 0.05 * i, 0.42 + 0.03 * i, 2.16 - 0.02 * i), 0.05, M_snow, seg=6)
    show(sp, T_KAPILER + 0.1 * i, T_KAPILER + 0.1 * i + 0.55)
# condensate droplets on the interior back wall + mini drips off the divider lip (the S08 'proof' gag)
for i, (dx, dz) in enumerate(((0.85, 1.85), (1.05, 1.60), (1.30, 1.80), (1.50, 1.50), (0.95, 1.35), (1.58, 1.88))):
    d = sphere(f'COND_drop{i}', (dx, 0.58, dz), 0.06, M_sweat, seg=8)
    pop(d, T_NGEMBUN + 0.15 * i + 0.1); vanish(d, T_MULU - 0.2)
for i, dx in enumerate((0.80, 0.88, 0.96)):
    per = 0.38 + (i % 2) * 0.07
    t_start = T_NETES + i * 0.13
    dr = sphere(f'COND_drip{i}', (dx, -0.08, 2.00), 0.032, M_sweat, seg=8)
    cyc = 0
    while True:
        t0 = t_start + cyc * per
        if t0 > T_MULU - 0.4: break
        show(dr, t0, min(t0 + per, T_MULU - 0.2))
        travel(dr, [(t0, (dx, -0.08, 2.00)), (t0 + per, (dx, -0.08, 1.80))])
        cyc += 1

# ---------------------------------------------------------------- refrigerant pipes + flow dots
PIPE_HOT = [(3.92, -0.12, 0.88), (3.90, -0.14, 1.38), (3.02, -0.14, 1.38), (3.02, -0.14, 1.58),
            (3.90, -0.14, 1.58), (3.90, -0.14, 1.78), (3.02, -0.14, 1.78), (3.02, -0.14, 1.90),
            (3.90, -0.14, 1.90), (2.60, -0.14, 1.94), (2.40, 0.08, 2.02), (2.05, 0.36, 2.16), (1.70, 0.50, 2.18)]
PIPE_COLD = [(0.86, 0.58, 2.56), (1.45, 0.58, 2.58), (1.78, 0.45, 2.45), (2.05, 0.05, 2.20),
             (2.25, -0.22, 1.80), (2.25, -0.25, 1.30), (2.60, -0.22, 0.95), (3.20, -0.20, 0.82), (3.80, -0.16, 0.80)]
tube('PIPE_hot', PIPE_HOT, 0.07, M_copper)
tube('PIPE_cold', PIPE_COLD, 0.075, M_pipeins)
flow('FLOW_hot', [(x, y - 0.12, z) for x, y, z in PIPE_HOT], T_ON + 0.2, T_END - 0.3, speed=2.2, gap=0.55, r=0.05, m=M_hotflow)
flow('FLOW_cold', [(x, y - 0.13, z) for x, y, z in PIPE_COLD], T_ON + 0.8, T_END - 0.3, speed=2.2, gap=0.55, r=0.05, m=M_coldflow)

# heat stolen from the food (arrow into the evaporator), heat dumped at the back (waves over the panel)
hin = arrow('ARROW_heat_in', (1.05, -0.35, 1.70), (1.30, 0.40, 2.28), m=M_heat)
pop(hin, T_NYURI1); pulse(hin, T_NYURI1 + 0.3, T_DINGIN, ip='BEZIER'); vanish(hin, T_DINGIN + 0.8)
for i, (a, b) in enumerate((((3.15, -0.40, 1.95), (3.30, -0.40, 2.75)),
                            ((3.50, -0.40, 2.00), (3.75, -0.40, 2.85)),
                            ((3.85, -0.40, 1.90), (4.15, -0.40, 2.60)))):
    w = arrow(f'ARROW_heat_out{i}', a, b, m=M_heat)
    pop(w, T_DIBUANG + 0.25 * i); pulse(w, T_DIBUANG + 0.3 + 0.25 * i, T_DINGIN + 1.0, ip='BEZIER'); vanish(w, T_DINGIN + 1.2)

# ---------------------------------------------------------------- thermometer (20 -> 4, falls as the evaporator works)
box('THERMO_board', 0.17, 0.53, 0.55, 0.68, 1.45, 3.15, M_sign)
box('THERMO_legL', 0.20, 0.26, 0.55, 0.68, 0.0, 1.45, M_wood)
box('THERMO_legR', 0.44, 0.50, 0.55, 0.68, 0.0, 1.45, M_wood)
cyl('THERMO_tube', (0.35, 0.48, 1.60), 0.075, 1.35, M_glass, seg=12)
tcol = cyl('THERMO_col', (0.35, 0.47, 1.60), 0.038, 1.32, M_redcol, seg=10)
sphere('THERMO_bulb', (0.35, 0.47, 1.52), 0.115, M_redcol, seg=12)
key(tcol, 'scale', 0.0, (1, 1, 1))
key(tcol, 'scale', T_EVAP, (1, 1, 1))
key(tcol, 'scale', T_THERMO, (1, 1, 0.22), ip='LINEAR')
key(tcol, 'scale', DUR, (1, 1, 0.22))
tag = label('TEMP_hot', [('20°', 0.30, M_redtxt)], pos=(0.35, -0.35, 3.42), billboard=True)
pop(tag, T_NYALA); vanish(tag, T_THERMO - 0.05)
tag = label('TEMP_cold', [('4°', 0.30, M_bluetxt)], pos=(0.35, -0.35, 3.42), billboard=True)
pop(tag, T_THERMO)

# ---------------------------------------------------------------- sun (rays shrink at the punchline)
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

# ---------------------------------------------------------------- cold air: streams out of the door + snowflakes + wind streaks
for i, x in enumerate((0.85, 1.15, 1.45)):
    c = cyl(f'COLD_stream{i}', (x, -0.30, 2.00), 0.22, 1.45, M_coldair, seg=14, r2=0.11)
    c.rotation_euler = (math.pi, 0, 0)
    pop(c, T_EVAP - 0.2 + 0.15 * i); pulse(c, T_EVAP, T_LIKE + 1.5, ip='BEZIER')
for i in range(14):
    x0 = 0.78 + (i % 7) * 0.14 + ((i * 37) % 10) * 0.01
    z0 = 1.95 - (i // 7) * 0.65
    y0 = -0.38 - ((i * 13) % 5) * 0.05
    per = 1.5 + ((i * 7) % 5) * 0.22
    t_start = T_EVAP - 0.3 + ((i * 29) % 10) / 10.0 * per
    flk = sphere(f'SNOW_{i}', (x0, y0, z0), 0.055, M_snow, seg=6)
    for cyc in range(16):
        t0 = t_start + cyc * per
        if t0 > T_LIKE + 2.0: break
        show(flk, t0, min(t0 + per, T_LIKE + 2.4))
        travel(flk, [(t0, (x0, y0, z0)), (t0 + per, (x0 - 0.30, y0, z0 - 1.30))])
for i, z0 in enumerate((1.85, 1.55, 1.25, 0.95)):
    st = box(f'WIND_{i}', -0.275, 0.275, -0.52, -0.48, -0.02, 0.02, M_coldair)
    st.location = (1.35, -0.5, z0)
    per = 1.1 + i * 0.13
    t_start = T_EVAP - 0.1 + i * 0.27
    for cyc in range(14):
        t0 = t_start + cyc * per
        if t0 > T_CEPET - 0.5: break
        show(st, t0, min(t0 + per, T_CEPET - 0.2))
        travel(st, [(t0, (1.35, -0.5, z0)), (t0 + per, (-0.95, -0.5, z0 - 0.45))])

# ---------------------------------------------------------------- mascot + midnight cake grab
mascot, arm_l, arm_r = make_char('MASCOT', (-0.55, -0.50, 0.02), vest=M_shirt, helmet=False)
cake_root = empty('CAKE_root', (0, 0, 0), parent=mascot)
cyl('CAKE_slice', (0.34, -0.22, 0.82), 0.09, 0.07, M_cake, seg=10, parent=cake_root)
sphere('CAKE_cherry', (0.34, -0.22, 0.89), 0.03, M_redcol, seg=8, parent=cake_root)
pop(cake_root, T_NYALA + 0.9)
raise_arms((None, arm_r), T_NYALA, T_NYALA + 1.6, deg=110)               # gasp-reach when the lamp pops on
raise_arms((arm_l, arm_r), T_MINDAHIN + 0.15, T_MINDAHIN + 2.2)          # celebrate the punchline
raise_arms((arm_l, arm_r), T_LIKE, DUR - 0.05)                           # CTA finale

# yard dressing
tree(5.2, 1.3, 2.2)
sphere('BUSH_1', (2.75, 0.9, 0.35), 0.35, M_leaf, seg=8, smooth=False)
sphere('BUSH_2', (4.35, 1.15, 0.28), 0.28, M_leaf, seg=8, smooth=False)

# ---------------------------------------------------------------- comic tags (the 'no subtitles' storytelling)
tag = label('TAG_hook', [('LAMPUNYA NYALA!', 0.28, M_white), ('KETAUAN NGEMIL?!', 0.28, M_yellow)], pos=(0.35, -0.55, 3.15), billboard=True)
pop(tag, T_NYALA); vanish(tag, T_EVAP - 0.3)
tag = label('TAG_evap', [('EVAPORATOR', 0.26, M_white), ('KOIL DINGIN!', 0.26, M_yellow)], pos=(1.20, -0.55, 3.15), billboard=True)
pop(tag, T_EVAP); vanish(tag, T_THERMO - 0.25)
tag = label('TAG_thermo', [('THERMOSTAT!', 0.26, M_white), ('JAGA SUHU!', 0.26, M_yellow)], pos=(1.20, -0.55, 3.15), billboard=True)
pop(tag, T_THERMO); vanish(tag, T_LAMPU - 0.2)
tag = label('TAG_lampu', [('LAMPU KULKAS!', 0.26, M_white), ('BUAT PAMER ISI!', 0.26, M_yellow)], pos=(1.20, -0.55, 3.15), billboard=True)
pop(tag, T_LAMPU); vanish(tag, T_KOMP - 0.3)
tag = label('TAG_komp', [('KOMPRESOR', 0.26, M_white), ('JANTUNG KULKAS!', 0.26, M_yellow)], pos=(3.45, -0.55, 3.05), billboard=True)
pop(tag, T_KOMP); vanish(tag, T_KOND - 0.25)
tag = label('TAG_kond', [('KONDENSOR!', 0.26, M_white), ('KOIL ANGAT!', 0.26, M_yellow)], pos=(3.45, -0.55, 3.05), billboard=True)
pop(tag, T_KOND + 1.0); vanish(tag, T_KAPILER - 0.2)
tag = label('TAG_buang', [('PANAS DIBUANG!', 0.26, M_white), ('KE BELAKANG!', 0.26, M_yellow)], pos=(3.45, -0.55, 2.95), billboard=True)
pop(tag, T_DIBUANG); vanish(tag, T_KOND + 0.9)
tag = label('TAG_kapiler', [('PIPA KAPILER!', 0.26, M_yellow)], pos=(2.15, -0.55, 3.45), billboard=True)
pop(tag, T_KAPILER); vanish(tag, T_NYURI2 - 0.2)
burst = empty('BURST', (1.20, -0.40, 2.60))
for k in range(8):
    piv = empty(f'BURST_piv{k}', (0, 0, 0), parent=burst)
    piv.rotation_euler = (0, math.radians(k * 45 + 10), 0)
    box(f'BURST_ray{k}', -0.028, 0.028, -0.02, 0.02, 0.30, 0.95, M_yellow, parent=piv)
pop(burst, T_MINDAHIN); vanish(burst, T_NETES - 0.3)
tag = label('TAG_punch', [('BUKAN BIKIN DINGIN!', 0.19, M_white), ('MINDAHIN PANAS!', 0.24, M_yellow)], pos=(1.20, -0.60, 2.63), billboard=True)
pop(tag, T_MINDAHIN); vanish(tag, T_NETES - 0.3)
tag = label('TAG_nyuri2', [('NYURI PANAS', 0.28, M_white), ('LAGI!', 0.28, M_yellow)], pos=(1.20, -0.55, 3.15), billboard=True)
pop(tag, T_NYURI2); vanish(tag, T_DINGIN - 0.3)
tag = label('TAG_netes', [('NGEMBUN!', 0.28, M_white), ('SAMPAI NETES!', 0.26, M_yellow)], pos=(1.20, -0.60, 2.85), billboard=True)
pop(tag, T_NGEMBUN); vanish(tag, T_MULU - 0.3)
tag = label('TAG_waggle', [('JANGAN BUKA TUTUP!', 0.26, M_yellow)], pos=(1.20, -0.60, 2.90), billboard=True)
pop(tag, T_MULU); vanish(tag, T_AMAN + 1.2)
tag = label('TAG_24jam', [('KERJA 24 JAM!', 0.26, M_white), ('NGGAK LIBUR!', 0.26, M_yellow)], pos=(1.85, -0.60, 3.15), billboard=True)
pop(tag, T_SEMUA); vanish(tag, T_CEPET - 0.3)
tag = label('TAG_soal', [('ISI KULKASMU', 0.25, M_white), ('APA YANG PALING', 0.25, M_white), ('CEPET HABIS?!', 0.25, M_yellow)], pos=(0.15, -0.60, 3.05), billboard=True)
pop(tag, T_CEPET); vanish(tag, T_LIKE - 0.15)
qmark = label('TAG_tanya', [('?', 0.55, M_yellow)], pos=(1.80, -0.62, 3.35), billboard=True)
pop(qmark, T_CEPET); pulse(qmark, T_CEPET + 0.3, T_LIKE - 0.2, period=0.45, ip='BEZIER'); vanish(qmark, T_LIKE - 0.15)
tag = label('TAG_cta', [('LIKE & SUBSCRIBE!', 0.30, M_yellow), ('CERITA LUCU BERIKUTNYA!', 0.22, M_white)], pos=(0.35, -0.60, 2.80), billboard=True)
pop(tag, T_LIKE)

# ---------------------------------------------------------------- camera
# next-episode tease: the microwave pops in on the last line's punch word
micro = empty('MICRO_root', (2.80, -0.30, 0.0))
box('MICRO_body', -0.38, 0.38, -0.22, 0.22, 0.06, 0.52, M_unitdark, parent=micro)
box('MICRO_window', -0.30, -0.02, -0.26, -0.22, 0.16, 0.42, M_ink, parent=micro)
box('MICRO_panel', 0.08, 0.32, -0.26, -0.22, 0.16, 0.42, M_unit, parent=micro)
box('MICRO_handle', -0.04, 0.02, -0.28, -0.24, 0.14, 0.44, M_steel, parent=micro)
sphere('MICRO_btn1', (0.20, -0.28, 0.36), 0.025, M_led, seg=8, parent=micro)
sphere('MICRO_btn2', (0.20, -0.28, 0.26), 0.025, M_unitdark, seg=8, parent=micro)
pop(micro, T_MICRO)
tag = label('TAG_micro', [('MICROWAVE JUGA?!', 0.24, M_yellow)], pos=(2.80, -0.55, 1.55), billboard=True)
pop(tag, T_MICRO + 0.15); pulse(tag, T_MICRO + 0.4, DUR - 0.5, ip='BEZIER')

P_WIDE = orbit(88, 7, 12.5, (0.9, 0.4, 1.70))
shot(0.0, T_EVAP - 0.3, P_WIDE, cut=True)
shot(T_EVAP - 0.3, T_KOMP - 0.3, orbit(90, 6, 9.5, (1.20, 0.4, 1.80)), mv=1.0)
shot(T_KOMP - 0.3, T_KAPILER - 0.3, orbit(90, 6, 9.5, (3.45, 0.4, 1.40)), mv=1.0)
shot(T_KAPILER - 0.3, T_MINDAHIN - 0.2, orbit(90, 7, 9.0, (1.85, 0.4, 2.35)), mv=1.0)
shot(T_MINDAHIN - 0.2, T_NETES - 0.3, orbit(90, 7, 10.5, (1.20, 0.4, 2.00)), mv=1.0)
shot(T_NETES - 0.3, T_CEPET - 0.3, orbit(88, 8, 12.5, (0.6, 0.4, 1.65)), mv=1.2)
shot(T_CEPET - 0.3, T_LIKE - 0.3, orbit(88, 8, 12.0, (0.7, 0.4, 1.75)), mv=1.2)
shot(T_LIKE - 0.3, DUR, orbit(89, 7, 12.5, (0.0, 0.4, 1.85)), mv=1.0)
if MODE == 'none':
    for nm, p in (('evaporator', (1.20, 0.58, 2.45)), ('thermostat', (1.70, 0.39, 1.95)), ('condenser', (3.45, -0.14, 1.60)),
                  ('thermo top', (0.35, 0, 3.1)), ('sun', (3.65, -0.25, 3.95)), ('door free edge', (2.12, -1.29, 1.4)),
                  ('microwave', (2.80, -0.30, 0.3))):
        print(nm, 'on screen (x, y):', project(P_WIDE, p))
render_main()
