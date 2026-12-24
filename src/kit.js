import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const scene = new THREE.Scene();
export const damp = (a, b, speed, dt) => a + (b - a) * (1 - Math.exp(-speed * dt));
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const mats = new Map();
export function mat(color, roughness = 0.7, metalness = 0) {
  const key = color + roughness + metalness;
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness, metalness }));
  return mats.get(key);
}
export function mesh(geo, material, x = 0, y = 0, z = 0, parent = scene) {
  const m = new THREE.Mesh(geo, typeof material === 'string' ? mat(material) : material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export const box = (w, h, d, material, x, y, z, parent, r = 0.006) =>
  mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), material, x, y, z, parent);
export const cyl = (r1, r2, h, material, x, y, z, parent, open = false) =>
  mesh(new THREE.CylinderGeometry(r1, r2, h, 36, 1, open), material, x, y, z, parent);
export const glow = (color, power = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) });
export function group(x = 0, y = 0, z = 0, parent = scene) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
/** Pręt między dwoma punktami. */
export function rod(a, b, r, material, parent) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
  const m = cyl(r, r, from.distanceTo(to), material, 0, 0, 0, parent);
  m.position.copy(from).lerp(to, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
  return m;
}

/** Tekstura rysowana na canvasie. texture.paint() rysuje ją ponownie. */
export function paint(w, h, draw, { color = true, repeat } = {}) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  if (repeat) { texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(...repeat); }
  texture.paint = (...args) => { draw(ctx, w, h, ...args); texture.needsUpdate = true; };
  texture.paint();
  return texture;
}
// Stałe ziarno: pokój wygląda zawsze tak samo.
let seed = 7;
export const rnd = (min = 0, max = 1) => {
  seed = (seed * 16807) % 2147483647;
  return min + (seed / 2147483647) * (max - min);
};

export const wood = (base, repeat) => paint(2048, 1024, (c, w, h) => {
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 620; i++) {
    const y = rnd(0, h), wave = rnd(2, 10), phase = rnd(0, 6);
    c.strokeStyle = rnd() > 0.45 ? `rgba(20,8,2,${rnd(0.04, 0.2)})` : `rgba(255,190,120,${rnd(0.02, 0.08)})`;
    c.lineWidth = rnd(0.6, 3);
    c.beginPath();
    for (let x = 0; x <= w; x += 32) c.lineTo(x, y + Math.sin(x / 170 + phase) * wave);
    c.stroke();
  }
}, { repeat });
export const grain = (base, dots, spread, repeat, size = 2) => paint(512, 512, (c, w, h) => {
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < dots; i++) {
    c.fillStyle = rnd() > 0.5 ? `rgba(255,225,180,${rnd(0, spread)})` : `rgba(20,8,0,${rnd(0, spread)})`;
    c.fillRect(rnd(0, w), rnd(0, h), rnd(1, size), rnd(1, size));
  }
}, { repeat });
