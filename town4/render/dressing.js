// Clip-specific dressing for "Karma" (town4-video): floating numbers, scene titles,
// backdrop city row, gate bars, shop front, giant board trim, drain grate, glow bursts,
// kitten visibility window, night warmth. Built per segment by buildScene(seg, kit).
// kit: { THREE, scene, rigs, bake, convB, box, stdMat, grp, makeTextSprite,
//        studTexture, voxelPine, blockHouse, JS_PROPS, rng, look, night, loadTex }
// Returns { group, update(t, rigs, frame) }.

const TITLES = [
  'Angkamu = harga dirimu',
  'Nol harus pergi',
  'Semua menjauh',
  'Tak ada yang peduli',
  'Angkanya tetap nol',
  'Bukan demi angka',
  'Kevin makin parah',
  'Waktunya habis',
  'Perpisahan',
  'Siapa kucing itu?',
  'Ternyata bukan NOL',
  'Karma datang',
  'Keputusan di tangan Leo',
  'Kamu pilih apa?',
];

function radialTex(THREE) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  return t;
}

function paintFill(api, text, color, size) {
  // redraw the glyph fill over the thick stroke so numbers stay bright (stroke eats the fill at big sizes)
  const g = api.canvas.getContext('2d');
  g.font = `900 ${size}px 'Arial Black', Arial, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, api.canvas.width / 2, api.canvas.height / 2 + 2);
  api.tex.needsUpdate = true;
}

export function buildScene(seg, kit) {
  const { THREE, scene, rigs, bake, convB, box, stdMat, grp, makeTextSprite, rng, night, voxelPine } = kit;
  const group = new THREE.Group();
  const updaters = [];
  const R = rng(9000 + seg * 131);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------- shared helpers ----------
  const visAt = (vis, t) => {
    if (!vis || !vis.length) return true;
    let on = vis[0][1];
    for (const [tv, v] of vis) if (t >= tv) on = v;
    return on;
  };
  const easeOutBack = (k) => { const c1 = 1.70158, c3 = c1 + 1; const u = k - 1; return 1 + c3 * u * u * u + c1 * u * u; };
  const clamp01 = (x) => Math.max(0, Math.min(1, x));

  function burstSprite(color, big = false) {
    const m = new THREE.SpriteMaterial({ map: radialTex(THREE), color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const s = new THREE.Sprite(m);
    s.userData.big = big;
    s.renderOrder = 900;
    group.add(s);
    return s;
  }
  function driveBurst(s, age) {
    const big = s.userData.big;
    const dur = big ? 0.85 : 0.45;
    const k = age / dur;
    if (age < 0 || k > 1) { s.material.opacity = 0; s.visible = false; return; }
    s.visible = true;
    const sc = (big ? 4 : 2.6) + k * (big ? 7.5 : 5);
    s.scale.set(sc, sc, 1);
    s.material.opacity = (big ? 0.55 : 0.85) * (1 - k) * (k < 0.12 ? k / 0.12 : 1);
  }

  // ---------- backdrop city row (three -z == behind the actors) ----------
  {
    const paletteDay = ['#cbb894', '#c9d4e8', '#e3c8b8', '#cfe0c8', '#d8cfae', '#b9c6d8'];
    const palette = night ? ['#2c3550', '#333d5c', '#2a2f47', '#37415e', '#2e3249', '#313a55'] : paletteDay;
    const winDay = new THREE.MeshStandardMaterial({ color: 0xa8d4ee, roughness: 0.35 });
    const winNight = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffbe6e, emissiveIntensity: 1.7, roughness: 0.5 });
    for (let x = -52; x <= 52; x += 8.5 + R() * 3) {
      const h = 6 + R() * 7, w = 6.5 + R() * 3, d = 5 + R() * 2;
      const z = -17 - R() * 7;
      const b = box(w, h, d, palette[Math.floor(R() * palette.length)], x, h / 2, z, { rough: 0.92 });
      b.castShadow = false;
      group.add(b);
      for (let wy = 1.6; wy < h - 1; wy += 2.3) for (let wx = -w / 2 + 1.4; wx < w / 2 - 1; wx += 2.2) {
        if (night && R() > 0.5) continue;
        if (!night && R() > 0.75) continue;
        const wm = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.35), night ? winNight : winDay);
        wm.position.set(x + wx, wy, z + d / 2 + 0.05);
        group.add(wm);
      }
    }
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const t = voxelPine(1.0 + R() * 0.5);
        t.position.set(sx * (17 + i * 8 + R() * 3), 0, -12 - R() * 4);
        group.add(t);
      }
    }
  }

  // ---------- move foreground voxel pines out of the lens (wide shots) ----------
  scene.traverse(o => {
    if (o.isGroup && o.position.z > 4 && Math.abs(o.scale.x - 1) > 0.05) {
      o.position.z = -13 - Math.abs(o.position.x) * 0.08;
      o.position.x *= 1.35;
    }
  });

  // ---------- hide buildSet backdrop buildings placed on the camera side ----------
  // buildSet puts its city row at three z +24..38 (camera side for wide shots);
  // the dressing backdrop row at z -52 already provides the background.
  scene.traverse(o => {
    if (o.isMesh && o.position.z > 18 && o.position.y > 1.2) o.visible = false;
  });

  // ---------- driveway: move the camera-side house behind ----------
  if (bake.set === 'driveway') {
    scene.traverse(o => {
      if (o.isGroup && Math.abs(o.position.x + 3) < 0.01 && Math.abs(o.position.z - 17) < 0.01) {
        o.position.set(-18, 0, -20); o.rotation.y = 0.55;
      }
    });
  }

  // ---------- night warmth: lamp posts + warm key light ----------
  if (night) {
    const poleMat = stdMat({ color: 0x3a4152, roughness: 0.5, metalness: 0.6 });
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffe2ae, emissive: 0xffc978, emissiveIntensity: 2.6, roughness: 0.4 });
    for (const sx of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 4.6, 8), poleMat);
      pole.position.set(sx * 6.8, 2.3, -5.6); group.add(pole);
      const arm = box(1.3, 0.12, 0.12, '#3a4152', sx * 6.15, 4.55, -5.6); group.add(arm);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), bulbMat);
      bulb.position.set(sx * 5.6, 4.42, -5.6); group.add(bulb);
    }
    const warm = new THREE.PointLight(0xffd2a0, 85, 42, 1.8);
    warm.position.set(0, 7.5, 2.5);
    group.add(warm);
    const amb = new THREE.AmbientLight(0x33415e, 0.4);
    group.add(amb);
  }

  // ---------- floating number signs (bake props kind=sign) ----------
  const signs = (bake.props || []).filter(p => p.kind === 'sign');
  for (const s of signs) {
    const api = makeTextSprite(320, 200);
    api.set(s.text, { color: s.color || '#ffffff', glow: s.color || '#7dd3fc', size: 128 });
    paintFill(api, s.text, s.color || '#ffffff', 128);
    const baseW = (s.size || 1.3) * 3.1, baseH = baseW * 200 / 320;
    api.sprite.scale.set(baseW, baseH, 1);
    api.sprite.renderOrder = 800;
    api.sprite.material.depthTest = false;
    group.add(api.sprite);
    // match actor: nearest actor loc at show time
    const fIdx = Math.max(0, Math.min(bake.frames.length - 1, Math.round((s.show || 0) * (bake.fps || 24))));
    const fr0 = bake.frames[fIdx];
    let follow = null, bestD = 1.6;
    for (const [nm, st] of Object.entries((fr0 && fr0.actors) || {})) {
      if (!st.loc) continue;
      const dd = Math.hypot(st.loc[0] - s.pos[0], st.loc[1] - s.pos[1]);
      if (dd < bestD) { bestD = dd; follow = nm; }
    }
    const fixedPos = convB(s.pos || [0, 0, 6.4]);
    // show transition time (last false->true flip)
    let tShow = 0, prev = false;
    for (const [tv, v] of (s.vis || [])) { if (v && !prev) tShow = tv; prev = v; }
    const burst = burstSprite(new THREE.Color(s.text === '∞' ? '#ffd76a' : (s.color || '#ffffff')), s.text === '∞');
    const phase = R() * 6.28;
    updaters.push((t, frame) => {
      const on = visAt(s.vis, t);
      api.sprite.visible = on;
      if (!on) { burst.visible = false; return; }
      let px, py, pz;
      if (follow && rigs[follow]) {
        const rp = rigs[follow].root.position;
        px = rp.x; py = rp.y + 6.7; pz = rp.z;
      } else { px = fixedPos.x; py = fixedPos.y; pz = fixedPos.z; }
      // crack-shake for the "0" right before it becomes infinity (seg 10)
      let jx = 0;
      if (seg === 10 && s.text === '0') {
        const hideT = (s.vis.find(k => !k[1] && k[0] > 0) || [0])[0];
        if (hideT && t > hideT - 0.4 && t < hideT) jx = Math.sin(t * 75) * 0.07 * ((t - (hideT - 0.4)) / 0.4);
      }
      api.sprite.position.set(px + jx, py + Math.sin(t * 2.1 + phase) * 0.09, pz);
      const pk = clamp01((t - tShow) / 0.38);
      const pop = 0.55 + 0.45 * easeOutBack(pk);
      let distF = 1;
      if (frame && frame.cam && frame.cam.pos) {
        const cp = convB(frame.cam.pos);
        const dd = Math.hypot(cp.x - px, cp.y - py, cp.z - pz);
        distF = Math.max(0.42, Math.min(1.2, dd * 0.085));
      }
      api.sprite.scale.set(baseW * pop * distF, baseH * pop * distF, 1);
      burst.position.set(px, py, pz);
      driveBurst(burst, t - tShow);
    });
  }

  // ---------- scene title (top of screen, camera-locked) ----------
  {
    const title = TITLES[seg] || '';
    if (title) {
      const api = makeTextSprite(1024, 150);
      api.set(title, { color: '#ffffff', glow: 'rgba(255,178,64,0.95)', size: 84, stroke: 'rgba(8,10,24,0.92)' });
      { // shrink font so long titles fit the canvas
        const g = api.canvas.getContext('2d');
        g.font = `900 84px 'Arial Black', Arial, sans-serif`;
        const tw = g.measureText(title).width;
        if (tw > 990) api.set(title, { color: '#ffffff', glow: 'rgba(255,178,64,0.95)', size: Math.floor(84 * 990 / tw), stroke: 'rgba(8,10,24,0.92)' });
      }
      api.sprite.material.depthTest = false;
      api.sprite.renderOrder = 999;
      group.add(api.sprite);
      updaters.push((t, frame) => {
        if (!frame || !frame.cam || !frame.cam.pos) return;
        const camPos = convB(frame.cam.pos);
        const tgt = frame.cam.target ? convB(frame.cam.target) : camPos.clone().add(V3(0, 0, -1));
        const fwd = tgt.sub(camPos).normalize();
        const right = new THREE.Vector3().crossVectors(fwd, V3(0, 1, 0));
        if (right.lengthSq() < 1e-6) right.set(1, 0, 0); else right.normalize();
        const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
        const D = 15;
        const fovR = THREE.MathUtils.degToRad((frame.cam.fov || 60) / 2);
        const tanV = Math.tan(fovR);
        const w = D * tanV * (9 / 16) * 2 * 0.94;
        api.sprite.scale.set(w, w * 150 / 1024, 1);
        api.sprite.position.copy(camPos).addScaledVector(fwd, D).addScaledVector(up, D * tanV * 0.8);
        const fade = clamp01(t / 0.35) * clamp01((9 - t) / 0.4);
        api.sprite.material.opacity = fade;
        api.sprite.visible = fade > 0.01;
      });
    }
  }

  // ---------- seg 9: kitten glow burst + visibility window ----------
  if (seg === 9) {
    const tk = (bake.props || []).find(p => p.kind === 'turkey');
    let tHide = 99;
    if (tk && tk.vis) for (const [tv, v] of tk.vis) if (!v) tHide = tv;
    const anchor = convB([1.2, 0.2, 2.0]);
    const glow = burstSprite(new THREE.Color('#ffd76a'), true);
    glow.position.copy(anchor);
    const glowLight = new THREE.PointLight(0xffd9a0, 0, 30, 1.8);
    glowLight.position.copy(anchor).y += 1.2;
    group.add(glowLight);
    const cats = [];
    scene.traverse(o => { if (o.userData && o.userData.parts && o.userData.parts.tail) cats.push(o); });
    updaters.push((t) => {
      driveBurst(glow, t - 3.5);
      glowLight.intensity = 90 * Math.exp(-Math.pow((t - 4.15) / 0.55, 2)) + 25 * Math.exp(-Math.pow((t - 4.9) / 0.8, 2));
      const vis = t < tHide;
      for (const c of cats) c.visible = vis;
    });
  }

  // ---------- gate bars (segs 7,8,9) ----------
  if (seg >= 7 && seg <= 9) {
    const gate = new THREE.Group();
    const iron = stdMat({ color: 0x454e5e, roughness: 0.45, metalness: 0.65 });
    for (let i = 0; i < 9; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 5.3, 8), iron);
      bar.position.set(-2.4 + i * 0.6, 2.65, 0);
      bar.castShadow = false;
      gate.add(bar);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.4, 8), iron);
      tip.position.set(-2.4 + i * 0.6, 5.5, 0);
      gate.add(tip);
    }
    gate.add(box(5.3, 0.3, 0.18, '#454e5e', 0, 1.15, 0));
    gate.add(box(5.3, 0.3, 0.18, '#454e5e', 0, 4.35, 0));
    const gsign = makeTextSprite(512, 110);
    gsign.set('GERBANG KOTA', { color: '#fde68a', glow: 'rgba(255,190,64,0.9)', size: 62 });
    paintFill(gsign, 'GERBANG KOTA', '#fde68a', 62);
    gsign.sprite.scale.set(4.8, 1.03, 1);
    gsign.sprite.position.set(0, 6.35, 0.2);
    gate.add(gsign.sprite);
    gate.position.set(seg === 7 ? -3.6 : 0, 0, -4.02);
    group.add(gate);
    if (seg === 7) {
      const gp = (bake.props || []).find(p => p.name === 'gerbang');
      const keys = (gp && gp.path) || [];
      const xAt = (t) => {
        if (!keys.length) return 0;
        if (t <= keys[0][0]) return keys[0][1];
        for (let i = 0; i < keys.length - 1; i++) {
          const a = keys[i], b = keys[i + 1];
          if (t >= a[0] && t <= b[0]) { const k = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 0; return a[1] + (b[1] - a[1]) * k; }
        }
        return keys[keys.length - 1][1];
      };
      updaters.push((t) => { gate.position.x = xAt(t); });
    }
  }

  // ---------- seg 1: giant board trim ----------
  if (seg === 1) {
    const gold = stdMat({ color: 0xd4a017, roughness: 0.35, metalness: 0.55, emissive: 0x6b4e00, emissiveIntensity: 0.35 });
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(14.2, 10.1), stdMat({ color: 0x111c33, roughness: 0.85 }));
    panel.position.set(0, 5.5, -7.04); group.add(panel);
    const mkBar = (w, h, x, y) => { const b = box(w, h, 0.2, '#d4a017', x, y, -7.0, { mat: gold }); group.add(b); };
    mkBar(15.5, 0.55, 0, 10.95); mkBar(15.5, 0.55, 0, 0.28);
    mkBar(0.55, 11.2, -7.55, 5.6); mkBar(0.55, 11.2, 7.55, 5.6);
  }

  // ---------- seg 2: shop front ----------
  if (seg === 2) {
    const facade = box(11.4, 5.4, 0.4, '#9a4a12', -3.0, 2.7, -3.58, { rough: 0.9 }); group.add(facade);
    group.add(box(0.6, 5.1, 0.6, '#5f3410', -1.78, 2.55, -3.28));
    group.add(box(0.6, 5.1, 0.6, '#5f3410', 1.98, 2.55, -3.28));
    group.add(box(4.4, 0.75, 0.65, '#5f3410', 0.1, 5.05, -3.28));
    const awning = box(4.8, 0.16, 1.9, '#b91c1c', 0.1, 4.45, -2.72, { rx: 0.42 }); group.add(awning);
    for (let i = 0; i < 5; i++) group.add(box(0.5, 0.06, 1.92, '#f8ecd8', -1.9 + i * 1.0, 4.45, -2.72, { rx: 0.42 }));
    const shopSign = makeTextSprite(512, 110);
    shopSign.set('TOKO ROTI', { color: '#ffe9b8', glow: 'rgba(255,170,60,0.95)', size: 66 });
    paintFill(shopSign, 'TOKO ROTI', '#ffe9b8', 66);
    shopSign.sprite.scale.set(3.8, 0.82, 1);
    shopSign.sprite.position.set(0.1, 5.95, -3.05);
    group.add(shopSign.sprite);
    const winMat = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb45e, emissiveIntensity: 0.9, roughness: 0.3 });
    const win = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.1), winMat);
    win.position.set(-4.4, 2.6, -3.16); group.add(win);
    group.add(box(3.7, 0.18, 0.12, '#5f3410', -4.4, 3.72, -3.12));
    group.add(box(3.7, 0.18, 0.12, '#5f3410', -4.4, 1.48, -3.12));
    group.add(box(4.6, 0.28, 1.1, '#8d8578', 0.1, 0.14, -2.65));
  }

  // ---------- seg 3: drain grate + curb ----------
  if (seg === 3) {
    const gp = convB([3.5, -0.9, 0.05]);
    group.add(box(3.0, 0.14, 2.1, '#2f3742', gp.x, 0.07, gp.z, { rough: 0.6, metal: 0.4 }));
    for (let i = 0; i < 5; i++) group.add(box(3.0, 0.07, 0.26, '#67707e', gp.x, 0.16, gp.z - 0.72 + i * 0.36, { rough: 0.5, metal: 0.5 }));
    group.add(box(30, 0.22, 0.45, '#9aa0a8', 1.0, 0.11, -1.7, { rough: 0.95 }));
  }

  return {
    group,
    update(t, rigsNow, frame) {
      for (const u of updaters) u(t, frame);
    },
  };
}
