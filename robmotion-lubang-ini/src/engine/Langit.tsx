// RobMotion — langit gradasi + cahaya lingkungan dari langit yang sama.
// Kubah langit digambar dengan shader sederhana (zenit → cakrawala → tanah, pendar matahari,
// cakram matahari). Peta lingkungan (pantulan & cahaya isi) dibuat dari kubah itu lewat PMREM,
// jadi warna pantulan pada plastik selalu cocok dengan langit di belakangnya.
import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { BackSide, Color, Mesh, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, Vector3, type Texture } from "three";
import type { V3 } from "./Panggung.tsx";

export type SkyColors = { zenith: string; horizon: string; glow: string; halo: string; ground: string; sunDisk: number };

const lin = (hex: string, k = 1) => new Color(hex).multiplyScalar(k);

const skyMaterial = (sun: V3, c: SkyColors, k: number, disk: boolean) =>
  new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSun: { value: new Vector3(...sun).normalize() },
      uZen: { value: lin(c.zenith, k) },
      uHor: { value: lin(c.horizon, k) },
      uGlow: { value: lin(c.glow, k) },
      uHalo: { value: lin(c.halo, k) },
      uGnd: { value: lin(c.ground, k) },
      uDisk: { value: disk ? c.sunDisk : 0 },
    },
    vertexShader: /* glsl */ `varying vec3 vDir;
      void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uSun, uZen, uHor, uGlow, uHalo, uGnd; uniform float uDisk; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float y = d.y;
        vec3 col = y >= 0.0 ? mix(uHor, uZen, pow(clamp(y, 0.0, 1.0), 0.55)) : mix(uHor, uGnd, clamp(-y * 6.0, 0.0, 1.0));
        float m = max(dot(d, uSun), 0.0);
        col += uGlow * pow(m, 6.0) * 0.45 * (1.0 - clamp(y, 0.0, 1.0) * 0.5);
        col += uHalo * pow(m, 90.0) * 0.8;
        if (uDisk > 0.0) col += uHalo * smoothstep(1.0 - 0.0006 * uDisk, 1.0 - 0.0004 * uDisk, m) * 6.0;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

/** Kubah langit yang terlihat di latar. */
export const SkyDome: React.FC<{ sun: V3; colors: SkyColors }> = ({ sun, colors }) => {
  const mesh = useMemo(() => {
    const m = new Mesh(new SphereGeometry(1500, 48, 24), skyMaterial(sun, colors, 1, true));
    m.frustumCulled = false;
    m.renderOrder = -10;
    return m;
  }, [sun, colors]);
  return <primitive object={mesh} />;
};

const envCache = new Map<string, Texture>();

/** Peta lingkungan dari langit yang sama (dibuat sekali per look). */
export const useSkyEnvironment = (sun: V3, colors: SkyColors, intensity = 1): Texture => {
  const gl = useThree((s) => s.gl);
  return useMemo(() => {
    const key = JSON.stringify([sun, colors, intensity]);
    const hit = envCache.get(key);
    if (hit) return hit;
    const sc = new Scene();
    const mat = skyMaterial(sun, colors, intensity, false);
    sc.add(new Mesh(new SphereGeometry(10, 32, 16), mat));
    const pm = new PMREMGenerator(gl);
    const tex = pm.fromScene(sc, 0.02).texture;
    pm.dispose();
    envCache.set(key, tex);
    return tex;
  }, [gl, sun, colors, intensity]);
};
