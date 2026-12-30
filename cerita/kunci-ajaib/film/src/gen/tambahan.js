// Tambahan kecil untuk film: kunci ajaib + papan tulis (dipakai lintas set)
import {THREE,M,mesh,blok} from './util.js';

// Kunci emas berkilau (12cm). Dikembalikan sebagai Group; animasi (putar, panas) diurus scene.
export function buatKunci() {
  const g = new THREE.Group();
  const emas = M('#f2b632', {roughness: .25, metalness: .85});
  const emasGelap = M('#c8912a', {roughness: .35, metalness: .8});
  // gagang (ring)
  const ring = mesh(new THREE.TorusGeometry(.042, .013, 10, 28), emas, g, 0, .055, 0);
  ring.castShadow = true;
  // batang
  const batang = mesh(new THREE.CylinderGeometry(.011, .011, .13, 12), emas, g, 0, -.02, 0);
  batang.castShadow = true;
  // gerigi
  for (const [y, w] of [[-.052, .034], [-.074, .026]]) {
    blok(g, w, .018, .016, .005, emasGelap, w / 2 + .008, y, 0);
  }
  // kilap kecil (sprite-like disc) untuk efek berkilau
  const kilap = mesh(new THREE.SphereGeometry(.008, 8, 8), M('#fff8d0', {emissive: '#ffea90', emissiveIntensity: 1.4, roughness: .2}), g, .046, .058, .012);
  kilap.castShadow = false;
  g.userData.kilap = kilap;
  return g;
}

// Papan nama kecil (label) di atas karakter atau objek — canvas texture dengan teks
export function papanTeks(teks, lebar = .8, tinggi = .2, warnaBg = '#1f5c4b', warnaTeks = '#fff7df') {
  const kanvas = document.createElement('canvas'); kanvas.width = 512; kanvas.height = 128;
  const x = kanvas.getContext('2d');
  x.fillStyle = warnaBg; x.fillRect(0, 0, 512, 128);
  x.fillStyle = warnaTeks; x.font = 'bold 64px F, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(teks, 256, 68);
  const t = new THREE.CanvasTexture(kanvas); t.colorSpace = THREE.SRGBColorSpace;
  const m = mesh(new THREE.PlaneGeometry(lebar, tinggi), M('#fff', {map: t, roughness: .7}), new THREE.Group(), 0, 0, 0);
  return m;
}
