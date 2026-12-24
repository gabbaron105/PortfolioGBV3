// Pokój: ściany, okno z deszczem, biurko i wszystko, co na nim stoi.
import * as THREE from 'three';
import { projects } from './content.js';
import { box, calm, cyl, damp, glow, grain, group, mat, mesh, paint, rnd, rod, scene, wood } from './kit.js';

const shots = import.meta.glob('./shots/*.jpg', { eager: true, import: 'default' });
const FONT = "'Familjen Grotesk Variable', sans-serif";
const DESK = 0.75;
const tick = [];
export const moving = { toy: false };
export const updateRoom = (dt, t) => tick.forEach((f) => f(dt, t));

/** Oznacza przedmiot jako klikalny. */
const hot = (object, action) => { object.userData.action = action; return object; };

/* Światło */
scene.background = new THREE.Color('#050a0a');
scene.add(new THREE.HemisphereLight('#6f93a8', '#4a2f1c', 0.6));
function spot(color, power, angle, from, to) {
  const l = new THREE.SpotLight(color, power, 6, angle, 0.7, 1.6);
  l.position.set(...from);
  l.target.position.set(...to);
  l.castShadow = true;
  l.shadow.mapSize.set(2048, 2048);
  l.shadow.camera.near = 0.05;
  l.shadow.bias = -0.0006;
  l.shadow.normalBias = 0.01;
  l.shadow.radius = 4;
  scene.add(l, l.target);
  return l;
}
/** Miękka poświata bez cieni (dużo tańsza niż światło powierzchniowe). */
function haze(color, power, reach, x, y, z) {
  const l = new THREE.PointLight(color, power, reach, 1.5);
  l.position.set(x, y, z);
  scene.add(l);
}
haze('#8ab6da', 0.95, 3.5, 1.02, 1.5, 0.05);

/* Ściany i podłoga */
{
  const plaster = grain('#ffffff', 26000, 0.09, [4, 3]);
  const paintMat = new THREE.MeshStandardMaterial({ color: '#2b5a50', map: plaster, roughness: 0.92 });
  // Tylna ściana z otworem na okno
  const s = new THREE.Shape().moveTo(-2.6, 0).lineTo(2.6, 0).lineTo(2.6, 2.8).lineTo(-2.6, 2.8);
  s.holes.push(new THREE.Path().moveTo(0.47, 0.95).lineTo(0.47, 2.15).lineTo(1.57, 2.15).lineTo(1.57, 0.95));
  mesh(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false }), paintMat, 0, 0, -0.6);
  for (const side of [-1, 1]) {
    const w = mesh(new THREE.PlaneGeometry(6, 2.8), paintMat, side * 2.6, 1.4, 2.4);
    w.rotation.y = -side * Math.PI / 2;
  }
  mesh(new THREE.PlaneGeometry(5.2, 6), mat('#24433d', 1), 0, 2.8, 2.4).rotation.x = Math.PI / 2;
  const floor = mesh(new THREE.PlaneGeometry(5.2, 6), new THREE.MeshStandardMaterial({ map: wood('#6b4128', [2, 5]), roughness: 0.55 }), 0, 0, 2.4);
  floor.rotation.x = -Math.PI / 2;
  box(5.2, 0.12, 0.03, '#e8dcc6', 0, 0.06, -0.445);
  const rug = cyl(1.05, 1.05, 0.012, new THREE.MeshStandardMaterial({ map: grain('#a8452f', 30000, 0.2, [3, 3]), roughness: 1 }), 0.1, 0.008, 1);
  rug.castShadow = false;
}

/* Okno: miasto w deszczu */
{
  const city = paint(1024, 1024, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0c1a2a'); sky.addColorStop(0.7, '#38566c'); sky.addColorStop(1, '#6d6a66');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    [['#2a4256', 0.42, 0.25], ['#1a2c3b', 0.55, 0.4], ['#0d1822', 0.72, 0.5]].forEach(([color, top, lit], layer) => {
      for (let x = -40; x < w;) {
        const bw = rnd(70, 170), y = h * (top + rnd(-0.12, 0.12));
        c.fillStyle = color;
        c.fillRect(x, y, bw, h);
        if (rnd() > 0.7) c.fillRect(x + bw / 2, y - 50, 4, 50);
        const step = 16 + layer * 5;
        for (let wy = y + 14; wy < h; wy += step * 1.3) for (let wx = x + 10; wx < x + bw - 14; wx += step) {
          if (rnd() > lit) continue;
          c.fillStyle = ['#ffc978', '#ffe2b0', '#ff9d5c', '#bfe0f2'][Math.floor(rnd(0, 3.99))];
          c.globalAlpha = rnd(0.35, 1);
          c.fillRect(wx, wy, step * 0.5, step * 0.62);
          c.globalAlpha = 1;
        }
        x += bw + rnd(-6, 14);
      }
    });
  });
  const glass = new THREE.ShaderMaterial({
    uniforms: { city: { value: city }, time: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      uniform sampler2D city; uniform float time; varying vec2 v;
      vec3 hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .11369, .13787)); q += dot(q, q.yzx + 19.19); return fract(vec3((q.x+q.y)*q.z, (q.x+q.z)*q.y, (q.y+q.z)*q.x)); }
      float running(vec2 uv, float t){
        vec2 grid = vec2(9., 2.2);
        uv.y += t * .06;
        float col = floor(uv.x * grid.x);
        uv.y += hash(vec2(col, 3.)).x;
        vec2 id = floor(uv * grid), st = fract(uv * grid) - vec2(.5, 0.);
        vec3 n = hash(id + 11.);
        float x = (n.x - .5) * .6 + sin(uv.y * 24.) * .06;
        float p = fract(t * .16 + n.z);
        float y = (smoothstep(0., .85, p) * smoothstep(1., .85, p) - .5) * .8 + .5;
        float drop = smoothstep(.34, 0., length((st - vec2(x, y)) * grid.yx * vec2(1., .55)));
        float r = sqrt(smoothstep(1., y, st.y));
        float trail = smoothstep(.16 * r, .02, abs(st.x - x)) * smoothstep(-.02, .02, st.y - y) * r;
        return (drop + trail * .35) * step(.35, n.y);
      }
      float still(vec2 uv, float t){
        uv *= 34.; vec2 id = floor(uv); vec3 n = hash(id);
        float fade = smoothstep(0., .1, fract(t * .1 + n.z)) * smoothstep(1., .3, fract(t * .1 + n.z));
        return smoothstep(.32, 0., length(fract(uv) - .5 - (n.xy - .5) * .6)) * step(.45, n.z) * fade;
      }
      float rain(vec2 uv){ return running(uv, time) + running(uv * 1.7 + 4., time * 1.2) * .8 + still(uv, time) * .7; }
      void main(){
        float c = rain(v);
        vec2 bend = vec2(dFdx(c) / max(dFdx(v.x), 1e-5), dFdy(c) / max(dFdy(v.y), 1e-5)) * .002;
        bend = clamp(bend, -.5, .5);
        float wet = smoothstep(.05, .35, c);
        vec3 col = texture2D(city, v - bend * .22, mix(3.2, .6, wet)).rgb;
        gl_FragColor = vec4(col * mix(1.15, 1.7, wet) + dot(bend, vec2(.12, .3)), 1.);
      }`,
  });
  const pane = mesh(new THREE.PlaneGeometry(1.12, 1.22), glass, 1.02, 1.55, -0.55);
  pane.castShadow = pane.receiveShadow = false;
  if (calm) glass.uniforms.time.value = 20; else tick.push((dt) => { glass.uniforms.time.value += dt; });

  const frame = '#e8dcc6';
  for (const x of [0.49, 1.02, 1.55]) box(0.05, 1.2, 0.06, frame, x, 1.55, -0.51);
  for (const y of [0.97, 1.72, 2.13]) box(1.1, 0.05, 0.06, frame, 1.02, y, -0.51);
  box(1.3, 0.035, 0.2, frame, 1.02, 0.945, -0.4);
  // Zasłony
  rod([0.2, 2.3, -0.36], [1.86, 2.3, -0.36], 0.012, mat('#a8783c', 0.35, 0.8));
  for (const x of [0.36, 1.7]) {
    const geo = new THREE.PlaneGeometry(0.3, 1.62, 70, 12);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 125) * 0.02 * (1.15 - p.getY(i) * 0.3));
    geo.computeVertexNormals();
    mesh(geo, new THREE.MeshStandardMaterial({ color: '#b3512f', roughness: 0.95, side: THREE.DoubleSide }), x, 1.5, -0.36);
  }
}

/* Biurko */
{
  const grainMap = wood('#8a5230', [1, 1]);
  const top = new THREE.MeshStandardMaterial({ map: grainMap, bumpMap: grainMap, bumpScale: 0.6, roughness: 0.42 });
  box(2.5, 0.045, 0.86, top, 0.05, DESK - 0.0225, -0.02, scene, 0.012);
  for (const x of [-1.1, 1.2]) for (const z of [-0.36, 0.32]) rod([x, 0, z], [x * 0.95, DESK - 0.04, z], 0.022, mat('#1a1d1c', 0.4, 0.6));
  box(0.5, 0.2, 0.6, top, -0.8, DESK - 0.15, -0.04);
  box(0.44, 0.14, 0.02, '#74432a', -0.8, DESK - 0.15, 0.265);
  mesh(new THREE.SphereGeometry(0.014, 16, 12), mat('#c99a4b', 0.3, 0.9), -0.8, DESK - 0.15, 0.285);
}

/* Miękkie cienie kontaktowe: przedmioty mocniej siedzą na blacie */
{
  const soft = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 8, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(0.55, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.clearRect(0, 0, 128, 128); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
  const m = new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  for (const [x, z, w, d] of [[0.1, -0.19, 0.42, 0.32], [0.08, 0.165, 0.56, 0.24], [-0.38, 0.16, 0.14, 0.14], [-0.6, -0.26, 0.36, 0.28], [-0.98, -0.2, 0.26, 0.26], [1.06, -0.16, 0.4, 0.58], [0.63, 0.21, 0.18, 0.17], [0.385, 0.17, 0.12, 0.16], [0.9, 0.23, 0.25, 0.28]]) {
    const s = mesh(new THREE.PlaneGeometry(w, d), m, x, DESK + 0.0008, z);
    s.rotation.x = -Math.PI / 2;
    s.castShadow = s.receiveShadow = false;
  }
}

/* Tablica korkowa */
export const BOARD = { x: -0.86, y: 1.65, z: -0.44, w: 1.2, h: 0.84 };
export const board = hot(group(BOARD.x, BOARD.y, BOARD.z), 'projects');
export const cards = [];
{
  const cork = new THREE.MeshStandardMaterial({ map: grain('#b98652', 42000, 0.35, [2, 1.4], 4), roughness: 1 });
  box(BOARD.w, BOARD.h, 0.02, cork, 0, 0, 0, board);
  const frame = new THREE.MeshStandardMaterial({ map: wood('#5d3820', [1, 0.1]), roughness: 0.5 });
  for (const s of [-1, 1]) {
    box(BOARD.w + 0.07, 0.035, 0.04, frame, 0, s * (BOARD.h / 2 + 0.017), 0.008, board);
    box(0.035, BOARD.h, 0.04, frame, s * (BOARD.w / 2 + 0.017), 0, 0.008, board);
  }
  const loader = new THREE.ImageLoader();
  projects.forEach((p, i) => {
    const W = 0.27, H = 0.325;
    const card = group((i % 3 - 1) * 0.375 + rnd(-0.012, 0.012), (i < 3 ? 1 : -1) * 0.2 + rnd(-0.01, 0.01), 0.016, board);
    card.rotation.z = rnd(-0.07, 0.07);
    hot(card, `project:${p.id}`);
    let photo = null;
    const map = paint(1000, 1204, (c, w, h) => {
      c.fillStyle = '#f6efe2';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#2a2f2d';
      c.fillRect(56, 56, w - 112, w - 112);
      if (photo) c.drawImage(photo, 56, 56, w - 112, w - 112);
      c.fillStyle = '#1c211f';
      c.font = "700 172px 'Caveat Variable', cursive";
      c.textAlign = 'center';
      c.fillText(p.name, w / 2, h - 84, w - 90);
    });
    loader.load(shots[`./shots/${p.id}.jpg`], (img) => { photo = img; map.paint(); });
    const face = new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.05 });
    const white = mat('#e9e0cf');
    mesh(new THREE.BoxGeometry(W, H, 0.003), [white, white, white, white, face, white], 0, 0, 0, card);
    const pin = group(0, H / 2 - 0.012, 0.004, card);
    const color = mat(['#d8432e', '#e9a23b', '#2f6f8f'][i % 3], 0.3);
    cyl(0.009, 0.011, 0.012, color, 0, 0, 0.008, pin).rotation.x = Math.PI / 2;
    mesh(new THREE.SphereGeometry(0.0095, 16, 12), color, 0, 0, 0.016, pin);
    cards.push({ id: p.id, card, pin, face, W, H, pos: card.position.clone(), rot: card.rotation.z, open: 0, lift: 0 });
  });
  // Kinkiet nad tablicą
  const brass = mat('#b98a45', 0.3, 0.9);
  rod([-0.86, 2.22, -0.45], [-0.86, 2.26, -0.28], 0.008, brass);
  const bar = rod([-1.12, 2.26, -0.28], [-0.6, 2.26, -0.28], 0.02, brass);
  bar.castShadow = false;
  mesh(new THREE.BoxGeometry(0.48, 0.008, 0.018), glow('#ffd9a0', 3), -0.86, 2.242, -0.278).castShadow = false;
}
export const boardLight = spot('#ffc27d', 7, 0.8, [-0.86, 2.5, 0.75], [-0.86, 1.55, -0.45]);

/* Monitor */
export const SCREEN = { x: 0.1, y: DESK + 0.37, z: -0.158, w: 0.62, h: 0.3875 };
export const monitor = hot(group(SCREEN.x, 0, 0), 'about');
let screenLines = [];
const screenMap = paint(1240, 775, (c, w, h, typed = 0, cursor = true) => {
  c.fillStyle = '#10211e';
  c.fillRect(0, 0, w, h);
  let left = Math.floor(typed), end = [70, 130];
  c.textBaseline = 'alphabetic';
  screenLines.forEach(([text, size, color, y]) => {
    if (left <= 0) return;
    c.font = `${size > 60 ? 700 : 500} ${size}px ${FONT}`;
    c.fillStyle = color;
    const part = text.slice(0, left);
    c.fillText(part, 70, y);
    end = [70 + c.measureText(part).width + 12, y];
    left -= text.length;
  });
  if (cursor) { c.fillStyle = '#ffb35c'; c.fillRect(end[0], end[1] - 34, 20, 42); }
});
{
  const dark = mat('#171a1a', 0.35, 0.4);
  box(SCREEN.w + 0.026, SCREEN.h + 0.026, 0.026, dark, 0, SCREEN.y, SCREEN.z - 0.0145, monitor, 0.01);
  box(0.3, 0.2, 0.04, dark, 0, SCREEN.y, SCREEN.z - 0.04, monitor, 0.015);
  const face = mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), new THREE.MeshBasicMaterial({ map: screenMap }), 0, SCREEN.y, SCREEN.z, monitor);
  face.castShadow = face.receiveShadow = false;
  box(0.05, 0.24, 0.03, dark, 0, DESK + 0.12, -0.215, monitor);
  box(0.26, 0.012, 0.18, dark, 0, DESK + 0.006, -0.19, monitor);
  // Karteczki na ramce
  box(0.06, 0.06, 0.002, '#e9a23b', SCREEN.w / 2 - 0.05, SCREEN.y - SCREEN.h / 2 - 0.03, SCREEN.z + 0.004, monitor, 0.001).rotation.z = 0.08;
}
haze('#8fd0bd', 0.16, 1.4, SCREEN.x, SCREEN.y - 0.05, SCREEN.z + 0.16);
let typed = calm ? 999 : 0, lastPaint = -1;
tick.push((dt, t) => {
  typed += dt * 22;
  const cursor = calm || t % 1.1 < 0.6;
  const key = Math.min(Math.floor(typed), 200) * 2 + cursor;
  if (key === lastPaint) return;
  lastPaint = key;
  screenMap.paint(typed, cursor);
});

/* Klawiatura: reaguje na prawdziwe klawisze */
const keyRows = ['1234567890-=', 'QWERTYUIOP[]', "ASDFGHJKL;'", 'ZXCVBNM,./'];
const pressed = new Map();
{
  const kb = group(0.08, DESK, 0.16);
  kb.rotation.x = 0.05;
  box(0.43, 0.02, 0.145, mat('#e4d8c3', 0.6), 0, 0.012, 0, kb, 0.008);
  const geo = box(0.026, 0.014, 0.024, '#fff', 0, 0, 0, group(0, -9, 0), 0.004).geometry;
  const caps = new THREE.InstancedMesh(geo, mat('#f3e9d8', 0.55), 60);
  caps.castShadow = caps.receiveShadow = true;
  kb.add(caps);
  const slots = [];
  const code = (ch) => (/[A-Z]/.test(ch) ? `Key${ch}` : /\d/.test(ch) ? `Digit${ch}` : { '-': 'Minus', '=': 'Equal', '[': 'BracketLeft', ']': 'BracketRight', ';': 'Semicolon', "'": 'Quote', ',': 'Comma', '.': 'Period', '/': 'Slash' }[ch]);
  keyRows.forEach((row, r) => [...row].forEach((ch, i) => slots.push({ code: code(ch), x: -0.175 + r * 0.008 + i * 0.0305, z: -0.045 + r * 0.028, w: 1, dip: 0 })));
  slots.push({ code: 'Enter', x: 0.19, z: 0.011, w: 1.25, dip: 0 }, { code: 'Backspace', x: 0.192, z: -0.045, w: 1.1, dip: 0 }, { code: 'ShiftLeft', x: -0.185, z: 0.039, w: 1.1, dip: 0 }, { code: 'ShiftRight', x: 0.17, z: 0.039, w: 2.3, dip: 0 }, { code: 'Space', x: 0, z: 0.064, w: 5.4, dip: 0, d: 0.7 });
  caps.count = slots.length;
  const m = new THREE.Matrix4();
  const accents = { Enter: '#d8432e', Space: '#2b5a50', Backspace: '#e9a23b' };
  slots.forEach((s, i) => caps.setColorAt(i, new THREE.Color(accents[s.code] ?? '#ffffff')));
  let settle = true;
  tick.push((dt) => {
    if (!settle && !pressed.size) return;
    settle = false;
    slots.forEach((s, i) => {
      const goal = pressed.has(s.code) ? 1 : 0;
      s.dip = damp(s.dip, goal, 30, dt);
      if (Math.abs(s.dip - goal) > 0.01) settle = true;
      m.makeScale(s.w, 1, s.d ?? 1).setPosition(s.x, 0.028 - s.dip * 0.008, s.z);
      caps.setMatrixAt(i, m);
    });
    caps.instanceMatrix.needsUpdate = true;
  });
  addEventListener('keydown', (e) => { pressed.set(e.code, 1); settle = true; });
  addEventListener('keyup', (e) => { pressed.delete(e.code); settle = true; });
  addEventListener('blur', () => { pressed.clear(); settle = true; });
  const mouse = mesh(new THREE.SphereGeometry(0.032, 28, 18), mat('#e4d8c3', 0.4), 0.385, DESK + 0.006, 0.17);
  mouse.scale.set(0.95, 0.75, 1.55);
}

/* Telefon */
export const PHONE = { w: 0.086, h: 0.178 };
export const phone = hot(group(0.63, DESK + 0.118, 0.2), 'contact');
phone.rotation.set(-0.3, -0.28, 0);
export const phoneRest = { pos: phone.position.clone(), rot: phone.quaternion.clone() };
let ping = ['', ''];
const phoneMap = paint(430, 890, (c, w, h) => {
  const bg = c.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#d8532e'); bg.addColorStop(1, '#f0a94a');
  c.fillStyle = bg;
  c.fillRect(0, 0, w, h);
  const now = new Date();
  c.fillStyle = '#fff4e2';
  c.textAlign = 'center';
  c.font = `700 128px ${FONT}`;
  c.fillText(`${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`, w / 2, 230);
  c.fillStyle = 'rgba(28,33,31,.88)';
  c.beginPath(); c.roundRect(24, 330, w - 48, 150, 28); c.fill();
  c.textAlign = 'left';
  c.fillStyle = '#ffb35c'; c.font = `700 30px ${FONT}`; c.fillText(`Gabriel, ${ping[1]}`, 50, 388);
  c.fillStyle = '#f3e9d8'; c.font = `500 34px ${FONT}`; c.fillText(ping[0], 50, 440, w - 100);
});
{
  box(PHONE.w + 0.006, PHONE.h + 0.006, 0.009, mat('#141716', 0.25, 0.6), 0, 0, -0.0048, phone, 0.004);
  const face = mesh(new THREE.PlaneGeometry(PHONE.w, PHONE.h), new THREE.MeshBasicMaterial({ map: phoneMap }), 0, 0, 0.0002, phone);
  face.castShadow = face.receiveShadow = false;
  const stand = group(0.63, DESK, 0.2);
  stand.rotation.y = -0.28;
  box(0.1, 0.012, 0.09, mat('#8a5230', 0.5), 0, 0.006, 0.01, stand);
  box(0.1, 0.02, 0.01, mat('#8a5230', 0.5), 0, 0.02, 0.043, stand);
  box(0.05, 0.15, 0.008, mat('#8a5230', 0.5), 0, 0.08, -0.028, stand).rotation.x = -0.3;
}

/* Lampka: klik gasi i zapala */
export const deskLight = spot('#ffb35c', 0, 1.05, [-0.785, DESK + 0.375, -0.135], [-0.6, DESK, 0.02]);
export const lamp = { on: true, power: 0 };
{
  const g = hot(group(-0.98, DESK, -0.2), 'lamp');
  const brass = mat('#c4924a', 0.28, 0.9), red = new THREE.MeshStandardMaterial({ color: '#c23f28', roughness: 0.35, side: THREE.DoubleSide });
  cyl(0.075, 0.085, 0.022, red, 0, 0.011, 0, g);
  rod([0, 0.02, 0], [-0.07, 0.25, 0], 0.007, brass, g);
  rod([-0.07, 0.25, 0], [0.17, 0.42, 0.06], 0.007, brass, g);
  mesh(new THREE.SphereGeometry(0.014, 16, 12), brass, -0.07, 0.25, 0, g);
  const head = group(0.19, 0.405, 0.065, g);
  head.rotation.z = 0.35;
  const shade = cyl(0.028, 0.085, 0.1, red, 0, 0, 0, head, true);
  shade.castShadow = false;
  cyl(0.02, 0.03, 0.03, red, 0, 0.06, 0, head);
  const bulbMat = glow('#ffcf8a', 1);
  const bulb = mesh(new THREE.SphereGeometry(0.03, 20, 16), bulbMat, 0, -0.025, 0, head);
  bulb.castShadow = false;
  const light = deskLight;
  const fill = new THREE.PointLight('#ff9d4a', 0, 3.5, 1.8);
  fill.position.set(-0.72, DESK + 0.3, 0.05);
  scene.add(fill);
  tick.push((dt) => {
    lamp.power = damp(lamp.power, lamp.on ? 1 : 0, calm ? 99 : 9, dt);
    light.intensity = lamp.power * 5.5;
    fill.intensity = lamp.power * 0.55;
    boardLight.intensity = 1.6 + lamp.power * 3.6;
    bulbMat.color.set('#ffcf8a').multiplyScalar(0.1 + lamp.power * 5);
  });
}

/* Drobiazgi */
{
  // Kubek i para
  const mug = group(-0.38, DESK, 0.16);
  cyl(0.038, 0.034, 0.088, mat('#e9a23b', 0.35), 0, 0.044, 0, mug);
  cyl(0.033, 0.033, 0.002, mat('#2a130a', 0.15), 0, 0.0885, 0, mug);
  mesh(new THREE.TorusGeometry(0.024, 0.0065, 10, 24), mat('#e9a23b', 0.35), 0.044, 0.046, 0, mug);
  const puff = paint(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  });
  if (!calm) for (let i = 0; i < 6; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false }));
    mug.add(s);
    tick.push((dt, t) => {
      const p = (t * 0.16 + i / 6) % 1;
      s.position.set(Math.sin(p * 6 + i) * 0.012, 0.1 + p * 0.16, 0);
      s.scale.setScalar(0.03 + p * 0.05);
      s.material.opacity = Math.sin(p * Math.PI) * 0.22;
    });
  }

  // Książki i zegar
  let y = DESK;
  for (const [w, h, color, r] of [[0.24, 0.034, '#2f6f8f', 0.1], [0.22, 0.026, '#e8dcc6', -0.08], [0.2, 0.03, '#b3512f', 0.16]]) {
    const b = box(w, h, 0.16, color, -0.6, y + h / 2, -0.26, scene, 0.003);
    b.rotation.y = r;
    box(w - 0.008, h - 0.008, 0.004, '#efe6d3', 0, 0, 0.0795, b, 0.001);
    y += h;
  }
  const clock = group(-0.6, y + 0.036, -0.25);
  clock.rotation.y = 0.12;
  box(0.17, 0.072, 0.06, mat('#171a1a', 0.4), 0, 0, 0, clock, 0.012);
  let shown = '';
  const time = paint(320, 128, (c, w, h) => {
    c.fillStyle = '#0d0f0f'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ff8a4a'; c.font = `700 104px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(shown, w / 2, h / 2 + 6);
  });
  mesh(new THREE.PlaneGeometry(0.15, 0.056), new THREE.MeshBasicMaterial({ map: time }), 0, 0, 0.0305, clock).castShadow = false;
  tick.push(() => {
    const d = new Date(), text = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    if (text !== shown) { shown = text; time.paint(); phoneMap.paint(); }
  });

  // Komputer z podświetlonymi wentylatorami
  const pc = group(1.06, DESK, -0.16);
  pc.rotation.y = -0.22;
  box(0.2, 0.42, 0.4, mat('#171a1a', 0.35, 0.5), 0, 0.21, 0, pc, 0.012);
  const fans = [0.11, 0.24, 0.355].map((fy) => {
    mesh(new THREE.TorusGeometry(0.046, 0.0035, 10, 48), glow('#ff9d4a', 1.6), 0, fy, 0.203, pc).castShadow = false;
    const fan = group(0, fy, 0.202, pc);
    for (let i = 0; i < 7; i++) {
      const arm = group(0, 0, 0, fan);
      arm.rotation.z = i * Math.PI * 2 / 7;
      box(0.012, 0.036, 0.002, mat('#4a5553', 0.4), 0, 0.022, 0, arm, 0.001).rotation.y = 0.5;
    }
    return fan;
  });
  if (!calm) tick.push((dt) => { for (const f of fans) f.rotation.z -= dt * 5; });

  // Roślina
  const pot = group(1.75, 0, 0.1);
  cyl(0.19, 0.14, 0.36, mat('#b3512f', 0.8), 0, 0.18, 0, pot);
  cyl(0.175, 0.175, 0.01, mat('#1d120b', 1), 0, 0.358, 0, pot);
  const leafShape = new THREE.Shape().moveTo(0, 0).bezierCurveTo(0.13, 0.1, 0.12, 0.3, 0, 0.42).bezierCurveTo(-0.12, 0.3, -0.13, 0.1, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 14);
  const lp = leafGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) lp.setZ(i, -(lp.getY(i) ** 2) * 0.9 + Math.abs(lp.getX(i)) * 0.35);
  leafGeo.computeVertexNormals();
  const leafMat = new THREE.MeshStandardMaterial({ color: '#4c8a4a', roughness: 0.5, side: THREE.DoubleSide });
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, h = 0.5 + (i / 13) * 0.75, r = 0.07 + rnd(0, 0.08);
    rod([0, 0.35, 0], [Math.sin(a) * r, h, Math.cos(a) * r], 0.005, mat('#3c6b38'), pot);
    const leaf = mesh(leafGeo, leafMat, Math.sin(a) * r, h, Math.cos(a) * r, pot);
    leaf.rotation.set(0.75 + rnd(-0.25, 0.25), a, 0, 'YXZ');
  }
}

/* Autko: pamiątka po pierwszej wersji portfolio */
{
  const toy = hot(group(-0.2, DESK, 0.3), 'toy');
  const body = group(0, 0, 0, toy);
  body.scale.setScalar(0.042);
  box(1.9, 0.6, 3.3, mat('#e3342b', 0.3), 0, 0.72, 0, body, 0.25);
  box(1.6, 0.62, 1.6, mat('#fff4e6', 0.4), 0, 1.28, 0.25, body, 0.22);
  box(1.64, 0.36, 1.1, mat('#1d1a3a', 0.2), 0, 1.3, 0.25, body, 0.05);
  box(1.35, 0.36, 1.64, mat('#1d1a3a', 0.2), 0, 1.3, 0.25, body, 0.05);
  box(1.2, 0.12, 0.9, mat('#ffc93c', 0.4), 0, 1.66, 0.25, body, 0.05);
  for (const x of [-0.65, 0.65]) mesh(new THREE.SphereGeometry(0.19, 16, 12), glow('#ffe9a8', 1.6), x, 0.82, -1.6, body);
  for (const x of [-0.95, 0.95]) for (const z of [-1.05, 1.05]) cyl(0.42, 0.42, 0.36, mat('#1a1a1f', 0.8), x, 0.42, z, body).rotation.z = Math.PI / 2;
  // Tor: owal dookoła klawiatury i myszki
  const track = new THREE.CatmullRomCurve3([[-0.2, 0.3], [0.1, 0.33], [0.42, 0.32], [0.51, 0.2], [0.47, 0.03], [0.3, -0.03], [0.05, -0.03], [-0.18, 0], [-0.26, 0.15]].map(([x, z]) => new THREE.Vector3(x, DESK, z)), true);
  let run = 1;
  toy.userData.run = () => { if (run >= 1) run = 0; };
  const place = (k) => {
    track.getPointAt(k % 1, toy.position);
    const d = track.getTangentAt(k % 1);
    toy.rotation.y = Math.atan2(-d.x, -d.z);
  };
  place(0);
  tick.push((dt) => {
    moving.toy = run < 1;
    if (run >= 1) return;
    run = Math.min(1, run + dt / 4);
    place(run * run * (3 - 2 * run));
  });
}

/* Kurz w świetle lampki */
if (!calm) {
  const N = 90, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) pos.set([rnd(-1.4, 0.6), rnd(0.8, 2.1), rnd(-0.3, 0.9)], i * 3);
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffcf94', size: 0.0045, transparent: true, opacity: 0.4, depthWrite: false }));
  scene.add(dust);
  tick.push((dt, t) => { dust.position.set(Math.sin(t * 0.09) * 0.08, Math.sin(t * 0.13) * 0.05, 0); dust.material.opacity = 0.08 + lamp.power * 0.32; });
}

export function translateRoom(w) {
  screenLines = [['~ $ whoami', 40, '#8fb3a8', 130], ['Gabriel Baron', 128, '#f3e9d8', 290], ['full-stack developer', 58, '#ffb35c', 375], ['~ $ ls ./life', 40, '#8fb3a8', 520], [`${w.about}   ${w.tech}`, 46, '#f3e9d8', 590]];
  ping = [w.ping, w.now];
  phoneMap.paint();
  lastPaint = -1;
}
