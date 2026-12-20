// RobMotion — Panggung: lensa kamera, matahari + bayangan, dan rantai warna akhir.
//
// Matahari memakai satu lampu arah dengan kotak bayangan TETAP per set (tidak ikut kamera),
// jadi bayangan tidak bergetar antar-frame. Rantai akhir tiap frame:
//   render (MSAA, half-float) → oklusi kontak (GTAO) → DOF opsional → bloom tipis
//   → tone map → grading "game showcase" (saturasi sedikit naik, kontras lembut, vinyet, grain halus).
import React, { useLayoutEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Color, DirectionalLight, FogExp2, HalfFloatType, NeutralToneMapping, Object3D, PerspectiveCamera, Vector2, Vector3, WebGLRenderTarget, type Camera, type Texture } from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { BokehPass } from "three/examples/jsm/postprocessing/BokehPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import type { Pass } from "three/examples/jsm/postprocessing/Pass.js";

export type V3 = [number, number, number];

/** Layer untuk efek bercahaya/transparan (kilatan, partikel): ikut dirender, tapi dilewati AO & DOF. */
export const FX_LAYER = 3;

export type Shot = { pos: V3; target: V3; fov: number; roll?: number; near: number; far: number; focus?: number; aperture?: number; maxBlur?: number };

export type Look = {
  sun: V3 | null;
  sunColor: string;
  sunI: number;
  exposure: number;
  fog: { color: string; density: number } | null;
  background: string;
  environment: Texture | null;
  envIntensity?: number;
  ao: number;
  bloom: number;
  vignette: number;
  /** 1 = netral; >1 warna lebih "pop" seperti cuplikan game. */
  saturation?: number;
};

export type ShadowBox = { min: V3; max: V3; mapWidth: number; sun: V3 };

const skipFx = <P extends Pass>(pass: P, cam: Camera): P => {
  const orig = pass.render.bind(pass);
  pass.render = (...args: Parameters<Pass["render"]>) => {
    cam.layers.disable(FX_LAYER);
    try {
      orig(...args);
    } finally {
      cam.layers.enable(FX_LAYER);
    }
  };
  return pass;
};

const VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// Buang piksel NaN/Inf sebelum bloom (satu piksel rusak bisa menghitamkan seluruh frame).
const SafeShader = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: VERT,
  fragmentShader: /* glsl */ `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv);
      bool bad = c.r != c.r || c.g != c.g || c.b != c.b || abs(c.r) > 1e4 || abs(c.g) > 1e4 || abs(c.b) > 1e4;
      gl_FragColor = bad ? vec4(0.0, 0.0, 0.0, 1.0) : min(c, vec4(48.0)); }`,
};

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSat: { value: 1.08 },
    uVig: { value: 0.2 },
    uSeed: { value: 0 },
    uRes: { value: new Vector2(540, 960) },
  },
  vertexShader: VERT,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uSat; uniform float uVig; uniform float uSeed; uniform vec2 uRes;
    varying vec2 vUv;
    float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, uSat);                         // warna lebih hidup
      c = mix(c, smoothstep(0.0, 1.0, c), 0.12);           // kontras lembut
      c += vec3(0.008, 0.004, -0.006) * smoothstep(0.5, 1.0, l); // sorot hangat
      vec2 q = (vUv - 0.5) * vec2(1.0, 1.15);
      c *= 1.0 - uVig * smoothstep(0.38, 0.98, length(q));
      c += (rnd(vUv * uRes) - 0.5) * 0.01;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

const suns = new Map<ShadowBox | null, { light: DirectionalLight; aim: Object3D }>();
const makeSun = (box: ShadowBox | null) => {
  const aim = new Object3D();
  const light = new DirectionalLight("#ffffff", 3);
  light.target = aim;
  light.castShadow = !!box;
  if (box) {
    const mn = new Vector3(...box.min), mx = new Vector3(...box.max);
    const center = mn.clone().add(mx).multiplyScalar(0.5);
    const radius = mx.clone().sub(mn).length() / 2;
    aim.position.copy(center);
    light.position.copy(center).addScaledVector(new Vector3(...box.sun).normalize(), radius * 2 + 50);
    const sc = light.shadow.camera;
    sc.left = -radius;
    sc.right = radius;
    sc.top = radius;
    sc.bottom = -radius;
    sc.near = 1;
    sc.far = radius * 4 + 100;
    sc.updateProjectionMatrix();
    light.shadow.mapSize.set(box.mapWidth, box.mapWidth);
    light.shadow.bias = -0.00025;
    light.shadow.normalBias = 0.025;
    light.shadow.radius = 1.5;
  }
  return { light, aim };
};

export const Stage: React.FC<{ shot: Shot; look: Look; shadowBox: ShadowBox | null; frame: number; children: React.ReactNode }> = ({ shot, look, shadowBox, frame, children }) => {
  const { gl, scene, camera, size } = useThree();

  const sun = useMemo(() => {
    let s = suns.get(shadowBox);
    if (!s) suns.set(shadowBox, (s = makeSun(shadowBox)));
    return s;
  }, [shadowBox]);

  const fx = useMemo(() => {
    const { width: w, height: h } = size;
    const composer = new EffectComposer(gl, new WebGLRenderTarget(w, h, { type: HalfFloatType, samples: 4 }));
    composer.setPixelRatio(1);
    composer.setSize(w, h);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new ShaderPass(SafeShader));
    const ao = new GTAOPass(scene, camera, w, h);
    ao.updateGtaoMaterial({ radius: 1.5, distanceExponent: 1.3, thickness: 1.5, scale: 1, samples: 16, distanceFallOff: 1, screenSpaceRadius: false });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4, rings: 2, samples: 16 });
    composer.addPass(skipFx(ao, camera));
    const dof = skipFx(new BokehPass(scene, camera, { focus: 20, aperture: 0, maxblur: 0 }), camera);
    composer.addPass(dof);
    const bloom = new UnrealBloomPass(new Vector2(w, h), 0.12, 0.5, 0.9);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    const grade = new ShaderPass(GradeShader);
    (grade.uniforms.uRes.value as Vector2).set(w, h);
    composer.addPass(grade);
    return { composer, ao, dof, bloom, grade };
  }, [gl, scene, camera, size]);

  useLayoutEffect(() => {
    const cam = camera as PerspectiveCamera;
    const roll = shot.roll ?? 0;
    cam.position.set(...shot.pos);
    cam.up.set(Math.sin(roll), Math.cos(roll), 0);
    cam.lookAt(...shot.target);
    cam.fov = shot.fov;
    cam.near = shot.near;
    cam.far = shot.far;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    cam.layers.enable(FX_LAYER);

    gl.toneMapping = NeutralToneMapping;
    gl.toneMappingExposure = look.exposure;
    scene.background = new Color(look.background);
    scene.environment = look.environment;
    scene.environmentIntensity = look.envIntensity ?? 1;
    scene.fog = look.fog ? new FogExp2(look.fog.color, look.fog.density) : null;

    sun.light.visible = !!look.sun;
    if (look.sun) {
      const d = sun.light.position.distanceTo(sun.aim.position) || 1000;
      sun.light.position.copy(sun.aim.position).addScaledVector(new Vector3(...look.sun).normalize(), d);
    }
    sun.light.color.set(look.sunColor);
    sun.light.intensity = look.sunI;

    fx.ao.enabled = look.ao > 0;
    fx.ao.blendIntensity = look.ao;
    const ap = shot.aperture ?? 0;
    const du = fx.dof.uniforms as unknown as Record<string, { value: number }>;
    fx.dof.enabled = ap > 0 && (shot.maxBlur ?? 0) > 0;
    du.focus.value = shot.focus ?? 20;
    du.aperture.value = ap;
    du.maxblur.value = shot.maxBlur ?? 0;
    fx.bloom.strength = look.bloom;
    const g = fx.grade.uniforms;
    g.uSat.value = look.saturation ?? 1.08;
    g.uVig.value = look.vignette;
    g.uSeed.value = (frame % 613) * 0.37;
  }, [shot, look, camera, gl, scene, sun, fx, frame]);

  // Ambil alih render: komposer yang menggambar frame, bukan render bawaan.
  useFrame(() => fx.composer.render(), 1);

  return (
    <>
      <primitive object={sun.aim} />
      <primitive object={sun.light} />
      {children}
    </>
  );
};
