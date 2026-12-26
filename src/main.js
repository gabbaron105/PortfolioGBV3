import '@fontsource-variable/familjen-grotesk';
import '@fontsource-variable/caveat';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import photo from './photo.jpg';
import { projects, skills, jobs, schools, words } from './content.js';
import { rain } from './rain.js';

const $ = (id) => document.getElementById(id);
const store = (key, value) => { try { return value === undefined ? localStorage.getItem(key) : localStorage.setItem(key, value); } catch { return null; } };
let lang = store('lang') ?? (navigator.language.startsWith('pl') ? 'pl' : 'en');
let w = words[lang];

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

/* ---------- Treść paneli ---------- */
function fillProject(p) {
  const i = projects.indexOf(p);
  const step = (d) => go(`project:${projects[(i + d + projects.length) % projects.length].id}`);
  const parts = [
    el('h2', { tabIndex: -1 }, p.name), el('p', {}, p[lang]), el('p', { className: 'tech' }, p.tech),
    el('div', { className: 'row' }, el('a', { className: 'btn', href: p.url, target: '_blank', rel: 'noopener' }, w.code),
      el('div', { className: 'steps' }, el('button', { onclick: () => step(-1) }, w.prev), el('button', { onclick: () => step(1) }, w.next))),
  ];
  parts.forEach((n, k) => n.style.setProperty('--i', k));
  $('project').replaceChildren(...parts);
}
function fillAbout() {
  const list = el('dl');
  for (const [name, items] of skills) list.append(el('dt', {}, name[lang] ?? name), el('dd', {}, items));
  const timeline = (items) => el('ul', { className: 'cv' }, ...items.map((x) => el('li', {},
    el('strong', {}, x[lang][0]), el('span', {}, x.where), el('span', {}, x.when[lang]), ...x[lang].slice(1).map((t) => el('p', {}, t)))));
  $('about').replaceChildren(el('div', { className: 'cols' },
    el('div', {}, el('img', { src: photo, alt: 'Gabriel Baron' }), el('h2', { tabIndex: -1 }, w.about), ...w.bio.map((t) => el('p', {}, t)),
      el('h3', {}, w.jobs), timeline(jobs)),
    el('div', {}, el('h3', {}, w.schools), timeline(schools), el('h3', {}, w.tech), list, el('h3', {}, w.langs), el('p', {}, w.speak))));
}
const draft = {};
function fillContact() {
  const field = (name, type, max, auto) => {
    const input = el(type === 'area' ? 'textarea' : 'input', { id: `f-${name}`, name, required: true, maxLength: max, autocomplete: auto, value: draft[name] ?? '', oninput: (e) => { draft[name] = e.target.value; } });
    if (type !== 'area') input.type = type;
    return el('label', {}, w[name], input);
  };
  const note = el('p', { className: 'note' });
  note.setAttribute('role', 'status');
  const send = el('button', { className: 'btn', type: 'submit' }, w.send);
  const trap = el('input', { className: 'trap', name: 'website', tabIndex: -1, autocomplete: 'off' });
  trap.setAttribute('aria-hidden', 'true');
  const form = el('form', {}, field('name', 'text', 80, 'name'), field('email', 'email', 160, 'email'), field('message', 'area', 4000, 'off'), trap, send, note);
  form.onsubmit = async (e) => {
    e.preventDefault();
    send.disabled = true;
    send.textContent = w.sending;
    note.textContent = '';
    let code = 'send';
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      code = (await res.json()).code;
    } catch { /* brak sieci albo serwera: zostaje komunikat o błędzie */ }
    send.disabled = false;
    send.textContent = w.send;
    note.className = code === 'ok' ? 'note' : 'note bad';
    note.textContent = code === 'ok' ? w.sent : w[code] ?? w.fail;
    if (code === 'ok') { form.reset(); for (const k in draft) delete draft[k]; }
  };
  $('contact').replaceChildren(el('h2', { tabIndex: -1 }, w.write), form);
}

/* ---------- Nawigacja: adres strony = miejsce w pokoju ---------- */
const PATHS = { home: '', projects: 'projekty', about: 'o-mnie', contact: 'kontakt', game: 'gra' };
const toHash = (view) => (view.startsWith('project:') ? `#projekty/${view.slice(8)}` : PATHS[view] ? `#${PATHS[view]}` : '#');
function fromHash() {
  const [a, b] = location.hash.slice(1).split('/');
  if (a === 'projekty' && projects.some((p) => p.id === b)) return `project:${b}`;
  return Object.keys(PATHS).find((k) => PATHS[k] === a) ?? 'home';
}
function go(view) {
  toggleMenu(false);
  if (toHash(view) === (location.hash || '#')) return;
  if (view === 'home') { history.pushState(null, '', location.pathname + location.search); show(); } else location.hash = toHash(view);
}
let show = () => {};
let peek = () => {};
let toggleMenu = () => {};

/* ---------- Bez WebGL: ta sama treść jako zwykła strona ---------- */
function flat() {
  document.documentElement.classList.add('flat');
  $('role').textContent = w.role.split('.')[0];
  fillAbout();
  fillContact();
  for (const p of projects) {
    fillProject(p);
    $('project').querySelector('.steps').remove();
    $('about').before(el('section', { className: 'panel' }, ...$('project').childNodes));
  }
  $('project').remove();
  for (const id of ['about', 'contact']) $(id).hidden = false;
}

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('scene'), powerPreference: 'high-performance' }); } catch { flat(); }
if (renderer) await start();

async function start() {
  await Promise.all([document.fonts.load("700 60px 'Familjen Grotesk Variable'", 'Aąę'), document.fonts.load("700 60px 'Caveat Variable'", 'Aą')]).catch(() => {});
  const { calm, damp, scene } = await import('./kit.js');
  const { BOARD, PHONE, SCREEN, board, boardLight, deskLight, cards, lamp, moving, phone, phoneRest, translateRoom, updateRoom } = await import('./room.js');
  const { PAPER, cellCorners, game, middle, play, restart, setTitle, updateGame } = await import('./game.js');
  const canvas = $('scene');

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  for (const l of [boardLight, deskLight]) l.shadow.autoUpdate = false; // cienie liczymy tylko, gdy coś się rusza
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.13;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.03, 30);
  // Wyostrzanie: podbija krawędzie, ale nie wychodzi poza jasność sąsiadów.
  const sharpenShader = {
    uniforms: { tDiffuse: { value: null }, px: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 px; varying vec2 v;
      void main(){
        vec3 c = texture2D(tDiffuse, v).rgb;
        vec3 n = texture2D(tDiffuse, v + vec2(0., px.y)).rgb, s = texture2D(tDiffuse, v - vec2(0., px.y)).rgb;
        vec3 e = texture2D(tDiffuse, v + vec2(px.x, 0.)).rgb, w = texture2D(tDiffuse, v - vec2(px.x, 0.)).rgb;
        vec3 lo = min(c, min(min(n, s), min(e, w))), hi = max(c, max(max(n, s), max(e, w)));
        gl_FragColor = vec4(clamp(c + (c * 4. - n - s - e - w) * .3, lo, hi), 1.);
      }`,
  };
  // Dwa gotowe zestawy: ostry (kamera stoi) i lekki (kamera w ruchu). Przełączanie nic nie kosztuje.
  function makeView(samples) {
    const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples }));
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.26, 0.55, 1.35);
    const sharpen = new ShaderPass(sharpenShader);
    for (const pass of [new RenderPass(scene, camera), bloom, new OutputPass(), sharpen]) composer.addPass(pass);
    return {
      render: (dt) => composer.render(dt),
      size(w0, h0, ratio) {
        composer.setPixelRatio(ratio);
        composer.setSize(w0, h0);
        bloom.setSize(w0 * ratio / 2, h0 * ratio / 2);
        sharpen.uniforms.px.value.set(1 / (w0 * ratio), 1 / (h0 * ratio));
      },
    };
  }
  const crisp = makeView(4), light = makeView(2);

  /* ---------- Kamera ---------- */
  let view = 'home', W = 1, H = 1, tall = false, pan = 0;
  const cam = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
  const from = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
  let progress = 1, duration = 1;
  const tan = () => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  /** Odległość, z której prostokąt w×h mieści się w danej części ekranu. */
  const fit = (w0, h0, share) => Math.max(h0 / share / 2 / tan(), w0 / share / 2 / tan() / camera.aspect);

  function goal(v) {
    if (v === 'projects' || v.startsWith('project:')) {
      const d = fit(BOARD.w + 0.12, BOARD.h + 0.12, tall ? 0.96 : 0.86);
      return [[BOARD.x, BOARD.y, BOARD.z + d], [BOARD.x, BOARD.y, BOARD.z]];
    }
    if (v === 'about') {
      const d = fit(SCREEN.w, SCREEN.h, tall ? 1.15 : 0.84);
      const drop = tall ? 0 : SCREEN.h * 0.03;
      return [[SCREEN.x, SCREEN.y + drop, SCREEN.z + d], [SCREEN.x, SCREEN.y + drop, SCREEN.z]];
    }
    if (v === 'game') {
      const d = tall ? fit(PAPER.w, PAPER.h, 0.86) * 1.05 : fit(PAPER.w * 2.1, PAPER.h, 0.84);
      const x = middle.x + (tall ? 0 : d * tan() * camera.aspect * 0.42), z = middle.z - 0.008 + (tall ? d * tan() * 0.42 : 0);
      return [[x, PAPER.y + d, z + d * 0.06], [x, PAPER.y, z]];
    }
    if (v === 'contact') return [[0.55, 1.12, 1.15], [0.5, 1.02, -0.4]];
    if (tall) return [[-0.1 + pan, 1.42, 3.3], [-0.1 + pan, 1.3, -0.4]];
    return [[0.08 + pan, 1.47, 2.4], [0.08 + pan, 1.27, -0.4]];
  }
  function travel(seconds) {
    from.pos.copy(cam.pos);
    from.look.copy(cam.look);
    progress = 0;
    duration = calm ? 0.01 : seconds;
  }
  let quality = 1; // spada sama na słabszych komputerach, ale tylko w ruchu
  let sharp = false; // kamera stoi: pełna rozdzielczość, za to ok. 30 klatek
  function resize() {
    W = innerWidth; H = innerHeight;
    camera.aspect = W / H;
    tall = camera.aspect < 1;
    camera.fov = tall ? 50 : 38;
    camera.updateProjectionMatrix();
    const ratio = Math.min(Math.max(devicePixelRatio, 1.25), tall ? 2 : 1.5);
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    crisp.size(W, H, ratio);
    light.size(W, H, ratio * quality);
  }
  addEventListener('resize', resize);
  resize();

  /* ---------- Widoki ---------- */
  const panels = { project: $('project'), about: $('about'), contact: $('contact'), game: $('game') };
  const panelOf = (v) => (v.startsWith('project:') ? 'project' : panels[v] ? v : null);
  let focused = true;
  show = () => {
    const next = fromHash();
    if (next === view) return;
    const sameKind = view.startsWith('project') && next.startsWith('project');
    view = next;
    focused = false;
    if (!sameKind) travel(next === 'home' ? 1.5 : 1.7);
    for (const p of Object.values(panels)) p.classList.remove('on');
    $('cells').classList.remove('on');
    if (view.startsWith('project:')) fillProject(projects.find((p) => p.id === view.slice(8)));
    if (view === 'about') $('about').scrollTop = 0;
    document.body.classList.toggle('inside', view !== 'home');
    $('home').textContent = view.startsWith('project:') ? w.board : w.back;
    marks();
  };
  addEventListener('hashchange', () => show());
  addEventListener('popstate', () => show());
  const back = () => go(view.startsWith('project:') ? 'projects' : 'home');
  $('home').onclick = back;

  /* ---------- Menu ---------- */
  let menu = false, peekAt = null;
  toggleMenu = (on) => {
    if (on === menu) return;
    menu = on;
    peekAt = null;
    document.body.classList.toggle('menu', on);
    $('menu').inert = !on;
    $('burger').setAttribute('aria-expanded', on);
    $('burger').setAttribute('aria-label', on ? w.close : w.menu);
  };
  $('burger').onclick = () => toggleMenu(!menu);
  peek = (v) => { peekAt = v; };
  function marks() {
    const place = view.startsWith('project:') ? 'projects' : view;
    for (const b of $('links').querySelectorAll('button')) b.setAttribute('aria-current', b.dataset.view === place);
  }

  /* ---------- Znaczniki przy przedmiotach ---------- */
  const spots = [
    { view: 'projects', at: new THREE.Vector3(BOARD.x, BOARD.y - BOARD.h / 2 - 0.045, BOARD.z + 0.05) },
    { view: 'about', at: new THREE.Vector3(SCREEN.x, SCREEN.y + SCREEN.h / 2 + 0.07, SCREEN.z) },
    { view: 'contact', at: new THREE.Vector3(phoneRest.pos.x, phoneRest.pos.y + 0.13, phoneRest.pos.z) },
    { view: 'game', at: new THREE.Vector3(PAPER.x + 0.02, PAPER.y + 0.05, PAPER.z - 0.1) },
  ];
  for (const s of spots) {
    s.button = el('button', { onclick: () => go(s.view), onpointerenter: () => { hover = s.view; }, onpointerleave: () => { hover = null; } });
    $('spots').append(s.button);
  }

  /* ---------- Gra ---------- */
  const cells = Array.from({ length: 9 }, (_, i) => el('button', { onclick: () => play(i) }));
  $('cells').append(...cells);
  const status = el('p', { className: 'status' });
  status.setAttribute('role', 'status');
  function fillGame() {
    const level = (id) => {
      const b = el('button', { className: 'lvl', onclick: () => { if (game.level !== id) { game.level = id; restart(); fillGame(); } } }, w[id]);
      b.setAttribute('aria-pressed', game.level === id);
      return b;
    };
    const parts = [el('h2', { tabIndex: -1 }, w.tictac), status,
      el('div', { className: 'score' }, el('div', {}, el('b', { id: 'sx' }), w.you), el('div', {}, el('b', { id: 'so' }), w.bot)),
      el('div', { className: 'row' }, el('button', { className: 'btn', onclick: restart }, w.again), el('div', { className: 'steps' }, level('easy'), level('hard')))];
    parts.forEach((n, k) => n.style.setProperty('--i', k));
    $('game').replaceChildren(...parts);
    game.onchange();
  }
  game.onchange = () => {
    status.textContent = w[game.result ?? (game.turn === 'X' ? 'yours' : 'bots')];
    $('sx').textContent = game.score.X;
    $('so').textContent = game.score.O;
    cells.forEach((b, i) => {
      b.disabled = Boolean(game.cells[i]) || game.turn !== 'X';
      b.setAttribute('aria-label', `${w.cell} ${i + 1}: ${game.cells[i] || w.empty}`);
    });
  };

  /* ---------- Język ---------- */
  let raining = false;
  function translate() {
    w = words[lang];
    document.documentElement.lang = lang;
    $('role').textContent = w.role;
    $('burger').setAttribute('aria-label', menu ? w.close : w.menu);
    $('home').textContent = view.startsWith('project:') ? w.board : w.back;
    for (const s of spots) s.button.textContent = w[s.view];
    $('links').replaceChildren(...['home', 'projects', 'about', 'contact', 'game'].map((v, i) => {
      const b = el('button', { onclick: () => go(v), onpointerenter: () => peek(v), onfocus: () => peek(v) }, w[v]);
      b.dataset.view = v;
      b.style.setProperty('--i', i);
      return el('li', {}, b);
    }));
    $('extras').replaceChildren(
      el('button', { onclick: () => { lang = lang === 'pl' ? 'en' : 'pl'; store('lang', lang); translate(); } }, w.other),
      el('button', { onclick: () => { raining = !raining; rain(raining); translate(); } }, raining ? w.rainOff : w.rainOn),
      el('button', { onclick: () => { lamp.on = !lamp.on; translate(); } }, lamp.on ? w.lampOff : w.lampOn),
      el('a', { href: 'https://github.com/gabbaron105', target: '_blank', rel: 'noopener' }, 'GitHub'));
    marks();
    fillAbout();
    fillContact();
    fillGame();
    setTitle(w.tictac);
    if (view.startsWith('project:')) fillProject(projects.find((p) => p.id === view.slice(8)));
    translateRoom(w);
  }

  /* ---------- Mysz i palec ---------- */
  const mouse = new THREE.Vector2(), aim = new THREE.Vector2(), ray = new THREE.Raycaster();
  let hover = null, down = null, moved = false;
  function pick(e) {
    aim.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2);
    ray.setFromCamera(aim, camera);
    let o = ray.intersectObjects(scene.children, true).find((h) => h.object.isMesh)?.object;
    const chain = [];
    for (; o; o = o.parent) if (o.userData.action) chain.push(o);
    // Z daleka zdjęcie na tablicy znaczy "podejdź do tablicy".
    const hit = view === 'home' ? chain.at(-1) : chain[0];
    if (!hit) return null;
    const action = hit.userData.action;
    if (view === 'home') return hit;
    if (view.startsWith('project')) return action.startsWith('project:') ? hit : null;
    return null;
  }
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, pan }; moved = false; canvas.setPointerCapture(e.pointerId); });
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') mouse.set(e.clientX / W * 2 - 1, e.clientY / H * 2 - 1);
    if (down) {
      const dx = e.clientX - down.x;
      if (Math.abs(dx) > 8) moved = true;
      if (moved && view === 'home') pan = THREE.MathUtils.clamp(down.pan - dx / W * (tall ? 1.6 : 1), tall ? -0.85 : -0.4, tall ? 0.95 : 0.4);
    } else if (e.target === canvas && e.pointerType === 'mouse') {
      const hit = pick(e);
      hover = hit?.userData.action ?? null;
      canvas.classList.toggle('hit', Boolean(hit));
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    down = null;
    if (moved) return;
    if (menu) return toggleMenu(false);
    const hit = pick(e);
    hover = null;
    canvas.classList.remove('hit');
    if (!hit) { if (view !== 'home' && view !== 'game') back(); return; }
    const action = hit.userData.action;
    if (action === 'lamp') { lamp.on = !lamp.on; translate(); } else if (action === 'toy') hit.userData.run(); else if (action === view) back(); else go(action);
  });
  canvas.addEventListener('pointercancel', () => { down = null; });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (menu) { toggleMenu(false); $('burger').focus(); } else if (view !== 'home') back(); }
    if (view.startsWith('project:') && !menu && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      const i = projects.findIndex((p) => p.id === view.slice(8)), d = e.key === 'ArrowRight' ? 1 : -1;
      go(`project:${projects[(i + d + projects.length) % projects.length].id}`);
    }
  });

  /* ---------- Pętla ---------- */
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), qa = new THREE.Quaternion(), e1 = new THREE.Euler();
  const ease = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
  const smooth = (t) => t * t * (3 - 2 * t);
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: '#060c0b', transparent: true, opacity: 0, depthWrite: false }));
    veil.raycast = () => {};
  scene.add(veil);
  let phoneOpen = 0, sway = { x: 0, y: 0 }, lean = 0, breathing = 0;

  /** Kładzie panel HTML dokładnie na prostokącie w scenie. */
  function pin(panel, corner1, corner2, min) {
    const a = corner1.project(camera), b = corner2.project(camera);
    let x = (a.x + 1) / 2 * W, y = (1 - a.y) / 2 * H, ww = (b.x - a.x) / 2 * W, hh = (a.y - b.y) / 2 * H;
    if (ww < min) { x = 14; ww = W - 28; y = 84; hh = H - 104; } // na telefonie monitor jest za mały na tekst
    Object.assign(panel.style, { left: `${x}px`, top: `${y}px`, width: `${ww}px`, height: `${hh}px` });
  }

  let before = performance.now(), time = 0;
  const slow = [];
  let still = 0, odd = false;
  const stirred = { board: true, desk: true };
  function frame(now) {
    if (sharp && quality < 1 && now - before < 28) { requestAnimationFrame(frame); return; }
    const dt = Math.min((now - before) / 1000, 0.1);
    before = now;
    time += dt;

    // Kamera
    const [gp, gl] = goal(view);
    progress = Math.min(1, progress + dt / duration);
    const k = ease(progress);
    cam.pos.lerpVectors(from.pos, v1.set(...gp), k);
    cam.look.lerpVectors(from.look, v2.set(...gl), k);
    cam.pos.z += Math.sin(progress * Math.PI) * 0.12; // lekki łuk w trakcie przelotu
    const loose = view === 'home' ? 1 : view === 'projects' ? 0.35 : 0;
    breathing = damp(breathing, calm ? 0 : loose, 3, dt);
    sway.x = damp(sway.x, mouse.x, 3, dt);
    sway.y = damp(sway.y, mouse.y, 3, dt);
    const target = menu && peekAt && peekAt !== 'home' && !calm ? 1 : 0;
    lean = damp(lean, target, 3, dt);
    camera.position.copy(cam.pos);
    camera.position.x += (sway.x * 0.16 + Math.sin(time * 0.3) * 0.012) * breathing;
    camera.position.y += (-sway.y * 0.07 + Math.sin(time * 0.43) * 0.008) * breathing;
    v2.copy(cam.look);
    if (menu && peekAt && peekAt !== 'home' && view === 'home') {
      const s = spots.find((o) => o.view === peekAt);
      peekLook.lerp(v1.copy(s.at).setX(s.at.x + (tall ? 0 : 0.35)), 1 - Math.exp(-4 * dt));
    }
    if (view === 'home') { v2.lerp(peekLook, lean * 0.7); camera.position.lerp(v1.set(peekLook.x, peekLook.y, peekLook.z + 1.7), lean * 0.4); }
    camera.lookAt(v2);
    camera.updateMatrixWorld();

    updateRoom(dt, time);
    const pencilMoves = updateGame(view === 'game' && progress > 0.9 ? dt : Math.min(dt, 0.001));
    if (view === 'game') cells.forEach((b, i) => {
      const [a, c] = cellCorners(i, v1, v2).map((p) => p.project(camera));
      const x = (a.x + 1) / 2 * W, y = (1 - a.y) / 2 * H;
      Object.assign(b.style, { left: `${x}px`, top: `${y}px`, width: `${(c.x - a.x) / 2 * W}px`, height: `${(a.y - c.y) / 2 * H}px` });
    });

    // Zdjęcia z tablicy
    let anyOpen = 0, stir = false;
    const vh = 2 * tan();
    for (const c of cards) {
      const open = view === `project:${c.id}`;
      c.open = calm ? +open : THREE.MathUtils.clamp(c.open + (open ? 1 : -1) * dt / 0.85, 0, 1);
      c.lift = damp(c.lift, hover === `project:${c.id}` && !open ? 1 : 0, 12, dt);
      const o = smooth(c.open);
      anyOpen = Math.max(anyOpen, o);
      if ((c.open > 0 && c.open < 1) || Math.abs(c.lift - (hover === `project:${c.id}` && !open)) > 0.02) stir = true;
      // Miejsce przed kamerą, po lewej (na telefonie u góry)
      const d = tall ? Math.max(c.H / 0.4 / vh, c.W / 0.72 / vh / camera.aspect) : Math.max(c.H / 0.7 / vh, c.W / 0.38 / vh / camera.aspect);
      v1.set(tall ? 0 : -d * vh * camera.aspect * 0.23, tall ? d * vh * 0.2 : 0, -d).applyMatrix4(camera.matrixWorld);
      if (open) veil.position.set(camera.position.x, camera.position.y, camera.position.z - d - 0.06);
      board.worldToLocal(v1);
      c.card.position.lerpVectors(c.pos, v1, o);
      c.card.position.z += c.lift * 0.03 + Math.sin(c.open * Math.PI) * 0.04;
      qa.setFromEuler(e1.set(0, 0, c.rot * (1 - c.lift)));
      q1.setFromEuler(e1.set(calm ? 0 : sway.y * 0.12, calm ? 0 : sway.x * 0.2, -0.03));
      c.card.quaternion.slerpQuaternions(qa, q1, o);
      if (c.open > 0 && c.open < 1) c.card.rotateY(o * Math.PI * 2); // obrót w locie
      c.pin.visible = c.open < 0.03;
      c.face.emissiveIntensity = 0.05 + o * 0.75 + c.lift * 0.12;
    }
    veil.material.opacity = anyOpen * 0.97;
    veil.visible = anyOpen > 0;

    // Telefon wędruje do ręki
    phoneOpen = calm ? +(view === 'contact') : THREE.MathUtils.clamp(phoneOpen + (view === 'contact' ? 1 : -1) * dt / 1.25, 0, 1);
    const hold = ease(phoneOpen);
    const pd = Math.max(PHONE.h / 0.8 / vh, PHONE.w / 0.9 / vh / camera.aspect);
    v1.set(0, tall ? -pd * vh * 0.035 : 0, -pd).applyMatrix4(camera.matrixWorld);
    phone.position.lerpVectors(phoneRest.pos, v1, hold);
    phone.position.y += Math.sin(phoneOpen * Math.PI) * 0.05 + (hover === 'contact' && view === 'home' ? 0.012 : 0);
    phone.quaternion.slerpQuaternions(phoneRest.rot, camera.quaternion, hold);
    phone.updateMatrixWorld();

    // Panele HTML na ekranach
    if (view === 'about') {
      const p = SCREEN;
      pin(panels.about, v1.set(p.x - p.w / 2, p.y + p.h / 2, p.z), v2.set(p.x + p.w / 2, p.y - p.h / 2, p.z), 600);
    }
    if (view === 'contact') {
      pin(panels.contact, phone.localToWorld(v1.set(-PHONE.w / 2, PHONE.h / 2, 0)), phone.localToWorld(v2.set(PHONE.w / 2, -PHONE.h / 2, 0)), 0);
    }
    const name = panelOf(view);
    const arrived = progress >= 1 && (view !== 'contact' || phoneOpen >= 1) && (name !== 'project' || cards.find((c) => view.endsWith(c.id)).open > 0.6);
    if (name && arrived && !focused) {
      focused = true;
      panels[name].classList.add('on');
      if (name === 'game') $('cells').classList.add('on');
      panels[name].querySelector('h2').focus({ preventScroll: true });
    }

    // Znaczniki
    if (view === 'home') for (const s of spots) {
      v1.copy(s.at).project(camera);
      const half = s.button.offsetWidth / 2;
      const x = THREE.MathUtils.clamp((v1.x + 1) / 2 * W, half + 10, W - half - 10), y = (1 - v1.y) / 2 * H;
      s.button.style.transform = `translate(${Math.round(x - half)}px, ${Math.round(y - 22)}px)`;
      s.button.classList.toggle('on', hover === s.view);
    }
    // Co druga klatka wystarczy, a na końcu ruchu cienie i tak są dokładne.
    const deskStir = pencilMoves || moving.toy || (phoneOpen > 0 && phoneOpen < 1);
    odd = !odd;
    if (odd || !stir) { if (stir || stirred.board) boardLight.shadow.needsUpdate = true; stirred.board = stir; }
    if (odd || !deskStir) { if (deskStir || stirred.desk) deskLight.shadow.needsUpdate = true; stirred.desk = deskStir; }

    // Za wolno? Zmniejsz rozdzielczość sceny (tekst HTML zostaje ostry).
    const swaying = view !== 'about' && view !== 'contact' && view !== 'game' && Math.abs(mouse.x - sway.x) + Math.abs(mouse.y - sway.y) > 0.015;
    const motion = progress < 1 || stir || moving.toy || (phoneOpen > 0 && phoneOpen < 1) || swaying || down || Math.abs(lean - target) > 0.02;
    still = motion ? 0 : still + dt;
    const want = still > 0.25;
    if (want !== sharp) { sharp = want; slow.length = 0; }
    if (time > 0.8 && !sharp) slow.push(dt);
    if (slow.length >= 12) {
      const typical = slow.sort((a, b) => a - b)[6]; // mediana: pojedyncze zacięcie nic nie zmienia
      if (typical > 1 / 40 && quality > 0.4) { quality = Math.max(0.4, quality - (typical > 1 / 24 ? 0.2 : 0.1)); light.size(W, H, renderer.getPixelRatio() * quality); }
      slow.length = 0;
    }
    (sharp ? crisp : light).render(dt);
    requestAnimationFrame(frame);
  }

  /* ---------- Wejście ---------- */
  const peekLook = new THREE.Vector3(0.1, 1.3, -0.4);
  for (const p of Object.values(panels)) p.hidden = false;
  translate();
  view = fromHash();
  if (view.startsWith('project:')) fillProject(projects.find((p) => p.id === view.slice(8)));
  document.body.classList.toggle('inside', view !== 'home');
  $('home').textContent = view.startsWith('project:') ? w.board : w.back;
  marks();
  focused = view === 'home';
  cam.pos.set(0.5, 1.9, tall ? 4.6 : 4.2);
  cam.look.set(0.1, 1.2, -0.4);
  travel(2.6);
  lamp.on = calm;
  if (!calm) setTimeout(() => { lamp.on = true; translate(); }, 900);
  // Pierwsza klatka kompiluje wszystkie materiały, żeby później nic nie zacinało.
  veil.visible = true;
  for (const l of [boardLight, deskLight]) l.shadow.needsUpdate = true;
  resize();
  camera.position.copy(cam.pos);
  camera.lookAt(cam.look);
  crisp.render(0);
  light.render(0);
  requestAnimationFrame((t) => { before = t; frame(t); document.body.classList.add('ready'); });
  if (import.meta.env.DEV) window.dev = { get sharp() { return sharp; }, go, game, scene, get quality() { return quality; }, camera, renderer, lamp, get view() { return view; }, get busy() { return progress < 1; } };
}
