// Kółko i krzyżyk na kartce. Ołówek sam rysuje ruchy gracza i bota.
import * as THREE from 'three';
import { calm, cyl, group, mat, mesh, paint, rnd } from './kit.js';

export const PAPER = { x: 0.9, y: 0.752, z: 0.225, w: 0.19, h: 0.22 };
const PX = 1100, PY = Math.round(PX * PAPER.h / PAPER.w); // rozmiar tekstury
const CELL = 270, LEFT = (PX - CELL * 3) / 2, TOP = 330;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const BLUE = '#1f49b6', RED = '#c9301c', GREY = '#3a3f3d';

export const game = { cells: Array(9).fill(''), turn: 'X', result: null, score: { X: 0, O: 0 }, level: 'easy', onchange() {} };
let starter = 'X', think = 0, title = '';

/* ---------- Rysowanie ---------- */
const done = [];  // gotowe kreski
const queue = []; // kreski, które ołówek dopiero narysuje
const wobble = (n) => (Math.random() - 0.5) * n;
const center = (i) => [LEFT + CELL * (i % 3 + 0.5), TOP + CELL * (Math.floor(i / 3) + 0.5)];
function line(x1, y1, x2, y2, color, width = 13) {
  const bend = [wobble(16), wobble(16)];
  return { color, width, speed: 2600, points: Array.from({ length: 24 }, (_, i) => {
    const t = i / 23, b = Math.sin(t * Math.PI);
    return [x1 + (x2 - x1) * t + bend[0] * b + wobble(2), y1 + (y2 - y1) * t + bend[1] * b + wobble(2)];
  }) };
}
function circle(x, y, r, color) {
  const start = -1.8 + wobble(0.5), k = 1 + wobble(0.12);
  return { color, width: 13, speed: 2600, points: Array.from({ length: 46 }, (_, i) => {
    const a = start - (i / 45) * (Math.PI * 2 + 0.25), rr = r * (1 + i / 45 * 0.05);
    return [x + Math.cos(a) * rr * k, y + Math.sin(a) * rr + wobble(2)];
  }) };
}
const measure = (s) => { s.length = s.points.reduce((sum, p, i, a) => sum + (i ? Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) : 0), 0); s.drawn = 0; return s; };
function stroke(c, s) {
  let left = s.drawn, tip = s.points[0];
  c.strokeStyle = s.color; c.lineWidth = s.width; c.lineCap = c.lineJoin = 'round';
  c.beginPath(); c.moveTo(...tip);
  for (let i = 1; i < s.points.length && left > 0; i++) {
    const a = s.points[i - 1], b = s.points[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.min(1, left / d);
    tip = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    c.lineTo(...tip);
    left -= d;
  }
  c.stroke();
  return tip;
}
const map = paint(PX, PY, (c, w, h) => {
  c.fillStyle = '#f8f3e6'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#a9c3d6'; c.lineWidth = 2.5;
  c.beginPath();
  for (let x = 50; x < w; x += 50) { c.moveTo(x, 0); c.lineTo(x, h); }
  for (let y = 24; y < h; y += 50) { c.moveTo(0, y); c.lineTo(w, y); }
  c.stroke();
  c.fillStyle = GREY; c.font = "700 128px 'Caveat Variable', cursive"; c.textAlign = 'center';
  c.fillText(title, w / 2, 190, w - 80);
  for (const s of done) stroke(c, s);
  if (queue[0]) tip = stroke(c, queue[0]);
});
let tip = null;

function board() {
  for (const k of [1, 2]) {
    done.push(line(LEFT + CELL * k, TOP, LEFT + CELL * k, TOP + CELL * 3, GREY, 9), line(LEFT, TOP + CELL * k, LEFT + CELL * 3, TOP + CELL * k, GREY, 9));
  }
  done.forEach((s) => { measure(s); s.drawn = s.length; });
}

/* ---------- Zasady i bot ---------- */
const winner = (c) => LINES.find(([a, b, d]) => c[a] && c[a] === c[b] && c[a] === c[d]);
const free = (c) => c.flatMap((v, i) => (v ? [] : [i]));
function minimax(c, who) {
  if (winner(c)) return { score: who === 'O' ? -10 : 10 };
  const options = free(c);
  if (!options.length) return { score: 0 };
  let best = null;
  for (const i of options) {
    const s = minimax(c.with(i, who), who === 'O' ? 'X' : 'O').score * 0.9; // szybsza wygrana jest lepsza
    if (!best || (who === 'O' ? s > best.score : s < best.score)) best = { i, score: s };
  }
  return best;
}
function botMove() {
  const options = free(game.cells);
  // Łatwy bot co drugi ruch strzela na ślepo. Trudnego nie da się pokonać.
  if (game.level === 'easy' && Math.random() < 0.5) return options[Math.floor(Math.random() * options.length)];
  return options.length === 9 ? [0, 2, 4, 6, 8][Math.floor(Math.random() * 5)] : minimax(game.cells, 'O').i;
}
function mark(i, who) {
  game.cells[i] = who;
  const [x, y] = center(i), r = 82;
  const add = who === 'X' ? [line(x - r, y - r, x + r, y + r, BLUE), line(x + r, y - r, x - r, y + r, BLUE)] : [circle(x, y, r, RED)];
  const win = winner(game.cells);
  if (win) {
    const [a, b] = [center(win[0]), center(win[2])], d = Math.hypot(b[0] - a[0], b[1] - a[1]), ex = (b[0] - a[0]) / d * 95, ey = (b[1] - a[1]) / d * 95;
    add.push(line(a[0] - ex, a[1] - ey, b[0] + ex, b[1] + ey, GREY, 17));
    game.result = who;
    game.score[who]++;
  } else if (!free(game.cells).length) game.result = 'draw';
  queue.push(...add.map(measure));
  game.turn = game.result ? null : who === 'X' ? 'O' : 'X';
  if (game.turn === 'O') think = 0.45;
  game.onchange();
}
export function play(i) {
  if (game.turn === 'X' && !queue.length && !game.cells[i]) mark(i, 'X');
}
export function restart() {
  if (game.cells.some(Boolean)) starter = starter === 'X' ? 'O' : 'X'; // zaczynacie na zmianę
  game.cells = Array(9).fill('');
  game.result = null;
  game.turn = starter;
  if (starter === 'O') think = 0.7;
  queue.length = done.length = 0;
  tip = null;
  board();
  map.paint();
  game.onchange();
}
export function setTitle(text) { title = text; map.paint(); }

/* ---------- Kartka i ołówek ---------- */
export const paper = group(PAPER.x, PAPER.y, PAPER.z);
paper.rotation.y = -0.07;
paper.userData.action = 'game';
{
  const under = mesh(new THREE.BoxGeometry(PAPER.w, 0.003, PAPER.h), mat('#e6dcc6', 0.9), 0.004, 0, 0.003, paper);
  under.rotation.y = 0.03;
  const sheet = mesh(new THREE.PlaneGeometry(PAPER.w, PAPER.h), new THREE.MeshStandardMaterial({ map, roughness: 0.9, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.12 }), 0, 0.0022, 0, paper);
  sheet.rotation.x = -Math.PI / 2;
  sheet.castShadow = false;
}
const pencil = group(0, 0, 0, paper);
{
  const body = mat('#f0b32e', 0.4);
  cyl(0.0042, 0.0042, 0.125, body, 0, 0.0785, 0, pencil);
  cyl(0.0042, 0.0012, 0.013, mat('#e8c79a', 0.8), 0, 0.0095, 0, pencil);
  cyl(0.0012, 0.0002, 0.003, mat('#222222', 0.5), 0, 0.0015, 0, pencil);
  cyl(0.0044, 0.0044, 0.01, mat('#c0c4c4', 0.3, 0.8), 0, 0.146, 0, pencil);
  cyl(0.0041, 0.0041, 0.01, mat('#d8635a', 0.8), 0, 0.156, 0, pencil);
}
const rest = { pos: new THREE.Vector3(0.112, 0.0045, 0.085), rot: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.12)) };
const writing = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.55, 0, -0.65));
pencil.position.copy(rest.pos);
pencil.quaternion.copy(rest.rot);
/** Punkt na teksturze jako miejsce na kartce. */
export const spot = (x, y, out = new THREE.Vector3()) => out.set((x / PX - 0.5) * PAPER.w, 0.0025, (y / PY - 0.5) * PAPER.h);
/** Dwa rogi pola w układzie świata. */
export const cellCorners = (i, a, b) => {
  const [x, y] = center(i);
  return [paper.localToWorld(spot(x - CELL / 2, y - CELL / 2, a)), paper.localToWorld(spot(x + CELL / 2, y + CELL / 2, b))];
};
export const middle = paper.localToWorld(spot(PX / 2, TOP + CELL * 1.2));

const target = new THREE.Vector3();
let idle = 1;
/** Zwraca true, gdy ołówek się rusza (trzeba odświeżyć cienie). */
export function updateGame(dt) {
  if (think > 0 && !queue.length && (think -= dt) <= 0) mark(botMove(), 'O');
  const s = queue[0];
  if (s) {
    idle = 0;
    // Ołówek najpierw dolatuje do początku kreski, potem rysuje.
    spot(...(s.drawn && tip ? tip : s.points[0]), target);
    if (!s.drawn && !calm && pencil.position.distanceTo(target) > 0.004) target.y += 0.001;
    else {
      s.drawn = calm ? s.length : Math.min(s.length, s.drawn + s.speed * dt);
      map.paint();
      if (tip) spot(...tip, target);
      if (s.drawn >= s.length) { done.push(queue.shift()); if (!queue.length) game.onchange(); }
    }
  } else {
    idle += dt;
    if (idle > 0.5 && think <= 0) target.copy(rest.pos); else target.y = 0.02;
  }
  const lying = !s && idle > 0.5 && think <= 0;
  const k = calm ? 1 : 1 - Math.exp(-(s?.drawn ? 60 : 13) * dt);
  const moved = pencil.position.distanceTo(target) > 0.0006;
  if (!moved && lying && pencil.quaternion.angleTo(rest.rot) < 0.01) return false;
  pencil.position.lerp(target, k);
  pencil.quaternion.slerp(lying ? rest.rot : writing, calm ? 1 : 1 - Math.exp(-10 * dt));
  return true;
}
board();
