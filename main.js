'use strict';
/* =========================================================
   Merry Christmas – món quà Giáng Sinh 💝
   ========================================================= */
const $ = s => document.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const PASSWORD = '2010';
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
const easeSine = p => -(Math.cos(Math.PI * p) - 1) / 2;
let W = innerWidth, H = innerHeight, prevW = 0;
let mainActive = false;
let now = 0;

function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function setupCanvas(c) {
  c.width = Math.max(1, Math.round(W * DPR));
  c.height = Math.max(1, Math.round(H * DPR));
  const x = c.getContext('2d');
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  return x;
}

/* ---------------- sprites ---------------- */
function makeFlakeSprite(size) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'); x.translate(size / 2, size / 2);
  x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineWidth = size * 0.065;
  x.shadowColor = 'rgba(170,215,255,.95)'; x.shadowBlur = size * 0.12;
  const R = size * 0.36;
  for (let i = 0; i < 6; i++) {
    x.save(); x.rotate(i * Math.PI / 3); x.beginPath();
    x.moveTo(0, 0); x.lineTo(0, -R);
    x.moveTo(0, -R * .55); x.lineTo(-R * .24, -R * .78); x.moveTo(0, -R * .55); x.lineTo(R * .24, -R * .78);
    x.moveTo(0, -R * .28); x.lineTo(-R * .16, -R * .42); x.moveTo(0, -R * .28); x.lineTo(R * .16, -R * .42);
    x.stroke(); x.restore();
  }
  x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, size * .06, 0, 7); x.fill();
  return c;
}
function makeDot(size, inner) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'); const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner || 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(220,235,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, size, size); return c;
}
const FLAKE = makeFlakeSprite(64);
const DOT = makeDot(32);
const GOLDDOT = makeDot(32, 'rgba(255,236,160,1)');

function heartPath(ctx, x, y, s) {
  y -= s * .5; ctx.beginPath();
  ctx.moveTo(x, y + s * .3);
  ctx.bezierCurveTo(x, y, x - s * .5, y, x - s * .5, y + s * .3);
  ctx.bezierCurveTo(x - s * .5, y + s * .6, x, y + s * .8, x, y + s);
  ctx.bezierCurveTo(x, y + s * .8, x + s * .5, y + s * .6, x + s * .5, y + s * .3);
  ctx.bezierCurveTo(x + s * .5, y, x, y, x, y + s * .3);
  ctx.closePath();
}
function star4(ctx, x, y, r) {
  ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
}

/* =========================================================
   TUYẾT RƠI (canvas phía trước – dùng cho cả màn khóa)
   ========================================================= */
const snowC = $('#snowCanvas'); let snowX;
let flakes = [];
const fxFront = [];
const fxBack = [];
function pushFx(list, item) {
  if (list.length >= 180) list.shift();
  list.push(item);
}
function newFlake(top) {
  const r = Math.pow(Math.random(), 1.6) * 2.6 + 0.8;
  return { x: rand(0, W), y: top ? rand(-H, 0) : rand(0, H), r, vy: 12 + r * 9 + rand(0, 8), amp: rand(8, 26), fr: rand(.3, .9),
    ph: rand(0, 6.28), rot: rand(0, 6.28), vr: rand(-.6, .6), a: rand(.55, .95) };
}
function initSnow() {
  snowX = setupCanvas(snowC);
  const n = clamp(Math.round(W * H / 6500), 45, 170);
  if (flakes.length > n) flakes.length = n;
  while (flakes.length < n) flakes.push(newFlake(false));
}
function drawFx(ctx, list, dt) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i]; p.life += dt;
    if (p.life >= p.max) { list.splice(i, 1); continue; }
    p.vx *= Math.pow(p.drag || 1, dt * 60); p.vy = p.vy * Math.pow(p.drag || 1, dt * 60) + (p.g || 0) * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    const k = p.life / p.max; const a = (k < .15 ? k / .15 : 1 - (k - .15) / .85) * (p.alpha || 1);
    ctx.globalAlpha = Math.max(0, a);
    if (p.type === 'heart') { ctx.fillStyle = p.color; heartPath(ctx, p.x + Math.sin(p.life * 4 + p.ph) * 6, p.y, p.s); ctx.fill(); }
    else if (p.type === 'flake') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.life * p.vr); ctx.drawImage(FLAKE, -p.s / 2, -p.s / 2, p.s, p.s); ctx.restore(); }
    else if (p.type === 'gold') { ctx.drawImage(GOLDDOT, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
    else { ctx.drawImage(DOT, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
  }
  ctx.globalAlpha = 1;
}
function updateSnow(dt, t) {
  const x = snowX; x.clearRect(0, 0, W, H);
  for (const f of flakes) {
    f.y += f.vy * dt; f.rot += f.vr * dt;
    const fx = f.x + Math.sin(t * f.fr + f.ph) * f.amp;
    if (f.y > H + 10) { Object.assign(f, newFlake(true)); f.y = rand(-40, -10); }
    x.globalAlpha = f.a;
    if (f.r > 2.3) {
      const s = f.r * 5.2; x.save(); x.translate(fx, f.y); x.rotate(f.rot); x.drawImage(FLAKE, -s / 2, -s / 2, s, s); x.restore();
    } else { const s = f.r * 3.4; x.drawImage(DOT, fx - s / 2, f.y - s / 2, s, s); }
  }
  x.globalAlpha = 1;
  drawFx(x, fxFront, dt);
}

/* =========================================================
   BẦU TRỜI: sao lấp lánh + sao băng
   ========================================================= */
const skyC = $('#skyCanvas'); let skyX;
let stars = [], meteors = [], nextMeteor = 2;
function initSky(forceRegen) {
  skyX = setupCanvas(skyC);
  const n = clamp(Math.round(W * H / 3800), 80, 320);
  if (forceRegen || !stars.length) {
    stars = [];
    for (let i = 0; i < n; i++) {
      stars.push({ nx: Math.random(), ny: Math.pow(Math.random(), 1.3) * .72, r: rand(.4, 1.5), ph: rand(0, 6.28), sp: rand(.8, 2.6), big: Math.random() < .06 });
    }
  }
}
function spawnMeteor() {
  const ang = rand(Math.PI * .78, Math.PI * .88);
  const sp = rand(1100, 1600);
  meteors.push({ x: rand(W * .35, W * 1.1), y: rand(-20, H * .3), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, len: rand(90, 180), life: 0, max: rand(.55, .85) });
}
function updateSky(dt, t) {
  const x = skyX; x.clearRect(0, 0, W, H);
  for (const s of stars) {
    const sx = s.nx * W, sy = s.ny * H;
    const a = .25 + .75 * (.5 + .5 * Math.sin(t * s.sp + s.ph));
    x.globalAlpha = a;
    if (s.big) { x.fillStyle = '#fff8e0'; star4(x, sx, sy, s.r * 3.2); }
    else { x.fillStyle = '#fff'; x.beginPath(); x.arc(sx, sy, s.r, 0, 7); x.fill(); }
  }
  x.globalAlpha = 1;
  if (t > nextMeteor) { spawnMeteor(); nextMeteor = t + rand(2.2, 5.5); }
  for (let i = meteors.length - 1; i >= 0; i--) {
    const m = meteors[i]; m.life += dt; m.x += m.vx * dt; m.y += m.vy * dt;
    if (m.life > m.max) { meteors.splice(i, 1); continue; }
    const k = m.life / m.max; const a = k < .2 ? k / .2 : 1 - (k - .2) / .8;
    const sp = Math.hypot(m.vx, m.vy); const tx = m.x - m.vx / sp * m.len, ty = m.y - m.vy / sp * m.len;
    const g = x.createLinearGradient(m.x, m.y, tx, ty);
    g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.3, `rgba(190,220,255,${a * .5})`); g.addColorStop(1, 'rgba(160,200,255,0)');
    x.strokeStyle = g; x.lineWidth = 1.4; x.lineCap = 'round';
    x.beginPath(); x.moveTo(m.x, m.y); x.lineTo(tx, ty); x.stroke();
    x.globalAlpha = a; x.drawImage(DOT, m.x - 4, m.y - 4, 8, 8); x.globalAlpha = 1;
  }
  drawFx(x, fxBack, dt);
}

/* =========================================================
   CÂY THÔNG + QUÀ + TRANG TRÍ (SVG)
   ========================================================= */
const scene = $('#scene'), defs = $('#sceneDefs'), root = $('#sceneRoot');
const lights = [];
let lastLightT = -1;
function linGrad(id, stops, a) {
  const g = el('linearGradient', Object.assign({ id }, a || { x1: 0, y1: 0, x2: 0, y2: 1 }), defs);
  stops.forEach(([o, c, op]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op == null ? 1 : op }, g));
}
function radGrad(id, stops, a) {
  const g = el('radialGradient', Object.assign({ id }, a || {}), defs);
  stops.forEach(([o, c, op]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op == null ? 1 : op }, g));
}
function smil(parent, type, values, dur, extra) {
  return el('animateTransform', Object.assign({ attributeName: 'transform', type, values, dur: dur + 's', repeatCount: 'indefinite', begin: (-Math.random() * dur).toFixed(2) + 's', additive: 'sum' }, extra || {}), parent);
}
function anim(parent, attr, values, dur) {
  return el('animate', { attributeName: attr, values, dur: dur + 's', repeatCount: 'indefinite', begin: (-Math.random() * dur).toFixed(2) + 's' }, parent);
}

const BALL = {
  red: ['#ff8a8a', '#d62839', '#6e0b18'], gold: ['#fff3b5', '#f2b51d', '#8a5c00'], blue: ['#b6e0ff', '#2b7bd9', '#0d326b'],
  silver: ['#ffffff', '#c9d3e0', '#6f7c90'], pink: ['#ffd6e6', '#ff5d9e', '#93104a'], purple: ['#e7d0ff', '#9b5de5', '#43177e']
};
const TIERS = [
  { top: 315, bot: 482, hw: 172 }, { top: 215, bot: 374, hw: 138 }, { top: 130, bot: 270, hw: 100 }, { top: 80, bot: 180, hw: 64 }
];
const CX = 250;
const edgeX = (T, y, side) => CX + side * T.hw * clamp((y - T.top) / (T.bot - T.top), 0, 1) * .93;

function buildScene() {
  /* ---- gradients ---- */
  linGrad('gTree', [[0, '#3fae63'], [.45, '#1f7d40'], [1, '#0d4a26']], { x1: 0, y1: 0, x2: 1, y2: .25 });
  linGrad('gTreeShade', [[0, '#000', 0], [.6, '#00220f', 0], [1, '#00220f', .4]]);
  linGrad('gTrunk', [[0, '#4a2a12'], [.45, '#8a5a2e'], [1, '#3e220e']], { x1: 0, y1: 0, x2: 1, y2: 0 });
  radGrad('gStar', [[0, '#fffbe0'], [.45, '#ffd84a'], [1, '#e89a00']], { cx: .45, cy: .4, r: .7 });
  radGrad('gStarGlow', [[0, '#fff2a8', .9], [.4, '#ffd34d', .35], [1, '#ffd34d', 0]]);
  radGrad('gLantern', [[0, '#fff3c4', 1], [.5, '#ffc94d', .9], [1, '#ff9a1f', .6]]);
  radGrad('gLanternGlow', [[0, '#ffcf6b', .55], [1, '#ffb347', 0]]);
  radGrad('gMound', [[0, '#ffffff', 1], [.7, '#eef4ff', .9], [1, '#e3ecfb', 0]]);
  radGrad('gShadow', [[0, '#3a4f80', .45], [1, '#3a4f80', 0]]);
  for (const k in BALL) radGrad('b_' + k, [[0, BALL[k][0]], [.5, BALL[k][1]], [1, BALL[k][2]]], { cx: .35, cy: .3, r: .8 });

  /* ---- mặt tuyết dưới gốc ---- */
  el('ellipse', { cx: 250, cy: 588, rx: 240, ry: 34, fill: 'url(#gMound)' }, root);

  /* ---- người tuyết ---- */
  buildSnowman(root);
  /* ---- đèn lồng + kẹo gậy ---- */
  buildLantern(root);

  /* ---- cây ---- */
  const tree = el('g', { id: 'tree' }, root);
  smil(tree, 'rotate', '-0.7 250 532;0.7 250 532;-0.7 250 532', 8);
  el('ellipse', { cx: 250, cy: 534, rx: 62, ry: 9, fill: 'url(#gShadow)' }, tree);
  el('rect', { x: 231, y: 468, width: 38, height: 66, rx: 4, fill: 'url(#gTrunk)' }, tree);
  el('path', { d: 'M241 478 q3 20 -1 46 M258 482 q-3 18 2 44 M249 500 q2 10 0 20', stroke: '#3a1f0c', 'stroke-width': 1.6, fill: 'none', opacity: .55 }, tree);
  el('path', { d: 'M214 536 q36 -14 72 0 q-36 8 -72 0z', fill: '#f4f8ff' }, tree);

  TIERS.forEach((T, ti) => {
    const h = T.bot - T.top, n = Math.max(4, Math.round(T.hw / 21)), bw = 2 * T.hw / n;
    let d = `M${CX},${T.top} C${CX - T.hw * .22},${T.top + h * .35} ${CX - T.hw * .72},${T.top + h * .8} ${CX - T.hw},${T.bot} `;
    for (let i = 0; i < n; i++) { const x0 = CX - T.hw + i * bw; d += `Q${x0 + bw / 2},${T.bot + 13} ${x0 + bw},${T.bot} `; }
    d += `C${CX + T.hw * .72},${T.top + h * .8} ${CX + T.hw * .22},${T.top + h * .35} ${CX},${T.top}Z`;
    el('path', { d, fill: 'url(#gTree)', stroke: '#0b3d1f', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, tree);
    el('path', { d, fill: 'url(#gTreeShade)' }, tree);
    let br = '';
    for (let i = 1; i < n; i++) {
      const xj = CX - T.hw + i * bw, sx = CX + (xj - CX) * .4, sy = T.top + h * .5;
      br += `M${sx.toFixed(1)},${sy.toFixed(1)} Q${(sx + (xj - sx) * .3).toFixed(1)},${(T.bot - h * .15).toFixed(1)} ${xj.toFixed(1)},${T.bot + 2} `;
    }
    el('path', { d: br, stroke: '#0a3a1c', 'stroke-width': 1.4, fill: 'none', opacity: .45 }, tree);
    el('path', { d: `M${CX - 6},${T.top + 14} C${CX - T.hw * .25},${T.top + h * .4} ${CX - T.hw * .55},${T.top + h * .7} ${CX - T.hw * .8},${T.bot - 6}`, stroke: '#7fe09a', 'stroke-width': 2, fill: 'none', opacity: .35, 'stroke-linecap': 'round' }, tree);
    for (let i = 0; i < n; i++) {
      if ((i + ti) % 2 && i !== 0 && i !== n - 1) continue;
      const x0 = CX - T.hw + i * bw, xm = x0 + bw / 2;
      el('path', { d: `M${x0 + 2},${T.bot + 1} Q${xm},${T.bot + 14} ${x0 + bw - 2},${T.bot + 1} Q${xm},${T.bot + 6} ${x0 + 2},${T.bot + 1}Z`, fill: '#f2f7ff', opacity: .95 }, tree);
    }
  });

  /* ---- dây kim tuyến hạt vàng ---- */
  [[1, .66, 14], [2, .66, 16], [0, .74, 18]].forEach(([ti, f, droop]) => {
    const T = TIERS[ti], y = T.top + (T.bot - T.top) * f;
    const d = `M${edgeX(T, y, -1)},${y} Q${CX},${y + droop * 2} ${edgeX(T, y, 1)},${y}`;
    el('path', { d, stroke: '#a8740a', 'stroke-width': 4.2, 'stroke-dasharray': '0 7', 'stroke-linecap': 'round', fill: 'none', transform: 'translate(0.6 0.8)' }, tree);
    el('path', { d, stroke: '#ffd560', 'stroke-width': 3.6, 'stroke-dasharray': '0 7', 'stroke-linecap': 'round', fill: 'none' }, tree);
  });

  /* ---- dây đèn LED ---- */
  const strings = [[3, -1, .42, .82], [2, 1, .42, .86], [1, -1, .44, .86], [0, 1, .5, .9]];
  const lightLayer = el('g', {}, tree);
  strings.forEach(([ti, dir, a, b]) => {
    const T = TIERS[ti], h = T.bot - T.top, y1 = T.top + h * a, y2 = T.top + h * b;
    const x1 = edgeX(T, y1, dir), x2 = edgeX(T, y2, -dir);
    const p = el('path', { d: `M${x1},${y1} Q${CX},${(y1 + y2) / 2 + h * .14} ${x2},${y2}`, stroke: '#123a1f', 'stroke-width': 1.1, fill: 'none', opacity: .8 }, lightLayer);
    const len = p.getTotalLength(), step = 19, cnt = Math.floor(len / step);
    for (let i = 0; i <= cnt; i++) {
      const pt = p.getPointAtLength(clamp(i * step + (len - cnt * step) / 2, 0, len));
      const g = el('g', { transform: `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})` }, lightLayer);
      const glow = el('circle', { r: 9, opacity: .4 }, g);
      el('rect', { x: -1.6, y: -6, width: 3.2, height: 3, rx: .8, fill: '#2a3a2a' }, g);
      const core = el('ellipse', { rx: 3.4, ry: 4.2 }, g);
      el('circle', { cx: -1.1, cy: -1.5, r: 1.1, fill: '#fff', opacity: .85 }, g);
      lights.push({ glow, core, i: lights.length });
    }
  });

  /* ---- đồ trang trí ---- */
  const orn = el('g', {}, tree);
  [['ball', 228, 152, 7, 'red'], ['heart', 268, 160, 12, 'pink'], ['ball', 252, 126, 5.5, 'gold'],
   ['ball', 196, 240, 8, 'blue'], ['ball', 304, 236, 8, 'gold'], ['candy', 232, 206], ['bow', 274, 202], ['ball', 258, 254, 6.5, 'purple'],
   ['ball', 160, 352, 9, 'red'], ['heart', 206, 320, 14, 'red'], ['ball', 250, 300, 7, 'silver'], ['ball', 300, 332, 9, 'blue'],
   ['ball', 342, 358, 8, 'gold'], ['candy', 196, 292], ['bow', 306, 294],
   ['ball', 122, 462, 9, 'gold'], ['ball', 176, 426, 9, 'red'], ['heart', 250, 442, 18, 'red'], ['ball', 222, 398, 7, 'purple'],
   ['ball', 330, 440, 9, 'blue'], ['ball', 380, 466, 9, 'red'], ['candy', 290, 396], ['bow', 206, 470], ['ball', 278, 474, 6.5, 'silver'],
   ['ball', 150, 474, 6.5, 'pink'], ['ball', 356, 410, 6, 'silver'], ['bow', 136, 418]
  ].forEach(o => {
    if (o[0] === 'ball') ball(orn, o[1], o[2], o[3], o[4]);
    else if (o[0] === 'heart') heartOrn(orn, o[1], o[2], o[3], o[4]);
    else if (o[0] === 'candy') candy(orn, o[1], o[2]);
    else bow(orn, o[1], o[2], 1, '#d62839');
  });

  /* ---- ngôi sao ---- */
  const st = el('g', { transform: 'translate(250 64)' }, tree);
  const glow = el('circle', { r: 46, fill: 'url(#gStarGlow)' }, st);
  anim(glow, 'r', '40;54;40', 3); anim(glow, 'opacity', '.75;1;.75', 3);
  const rays = el('g', { opacity: .55 }, st);
  for (let i = 0; i < 12; i++) el('polygon', { points: `0,${i % 2 ? -44 : -58} 2.4,0 -2.4,0`, fill: '#fff4b8', transform: `rotate(${i * 30})`, opacity: i % 2 ? .5 : .8 }, rays);
  el('animateTransform', { attributeName: 'transform', type: 'rotate', values: '0;360', dur: '26s', repeatCount: 'indefinite' }, rays);
  const sg = el('g', {}, st);
  smil(sg, 'scale', '1;1.07;1', 2.4);
  const pts = (R, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; return `${(Math.cos(a) * rr).toFixed(2)},${(Math.sin(a) * rr).toFixed(2)}`; }).join(' ');
  el('polygon', { points: pts(27, 11.5), fill: 'url(#gStar)', stroke: '#fff3b0', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, sg);
  el('polygon', { points: pts(14, 6), fill: '#fffbe6', opacity: .55 }, sg);

  /* ---- hộp quà ---- */
  const gifts = el('g', { id: 'giftsLayer' }, root);
  const GIFT_DEFS = [
    { t: 'box', x: 212, base: 572, w: 34, h: 32, body: '#f7f7f7', dark: '#c9d1de', top: '#ffffff', rib: '#d62839', pat: 'stripes' },
    { t: 'cyl', cx: 302, base: 580, w: 60, h: 46, body: '#8e44ad', dark: '#5e2378', top: '#b276d1', rib: '#ffd34d' },
    { t: 'box', x: 112, base: 582, w: 72, h: 58, body: '#d62839', dark: '#9b1427', top: '#ef5466', rib: '#ffd34d', pat: 'dots' },
    { t: 'box', x: 336, base: 594, w: 54, h: 54, body: '#f2b51d', dark: '#b37f05', top: '#ffd862', rib: '#d62839', pat: 'stars' },
    { t: 'box', x: 82, base: 598, w: 36, h: 84, body: '#2b7bd9', dark: '#1a4f96', top: '#64a8f2', rib: '#ffffff', pat: 'dots' },
    { t: 'box', x: 152, base: 606, w: 72, h: 26, body: '#1f8a4c', dark: '#13603a', top: '#3cb56c', rib: '#ff6f9b' },
    { t: 'heart', cx: 270, base: 608, s: 48, body: '#ff5d9e', dark: '#c2276b', rib: '#ffffff' },
    { t: 'box', x: 300, base: 612, w: 30, h: 24, body: '#2ec4b6', dark: '#1a8c82', top: '#66e3d8', rib: '#ffffff' }
  ];
  window.GIFT_DEFS = GIFT_DEFS;
  window.GIFT_NODES = [];
  GIFT_DEFS.forEach((g, i) => gift(gifts, g, i));
  updateLights(0);
}

function ball(p, x, y, r, col) {
  const g = el('g', { transform: `translate(${x} ${y})` }, p);
  const s = el('g', {}, g);
  smil(s, 'rotate', `-6 0 ${-r - 7};6 0 ${-r - 7};-6 0 ${-r - 7}`, rand(2.6, 4));
  el('line', { x1: 0, y1: -r - 8, x2: 0, y2: -r - 1, stroke: '#f3dc8f', 'stroke-width': 1 }, s);
  el('rect', { x: -2.4, y: -r - 3, width: 4.8, height: 3.4, rx: .8, fill: '#e2b23a' }, s);
  el('circle', { r, fill: `url(#b_${col})` }, s);
  el('path', { d: `M${-r * .92},${-r * .1} Q0,${r * .35} ${r * .92},${-r * .1}`, stroke: '#fff', 'stroke-width': .9, fill: 'none', opacity: .45 }, s);
  el('ellipse', { cx: -r * .35, cy: -r * .38, rx: r * .3, ry: r * .18, fill: '#fff', opacity: .75, transform: `rotate(-35 ${-r * .35} ${-r * .38})` }, s);
}
function heartD(s) { const h = s / 2; return `M0,${h * .9} C${-h * 1.6},${-h * .1} ${-h * .9},${-h * 1.3} 0,${-h * .45} C${h * .9},${-h * 1.3} ${h * 1.6},${-h * .1} 0,${h * .9}Z`; }
function heartOrn(p, x, y, s, col) {
  const g = el('g', { transform: `translate(${x} ${y})` }, p);
  const w = el('g', {}, g);
  smil(w, 'rotate', `-8 0 ${-s * .6};8 0 ${-s * .6};-8 0 ${-s * .6}`, rand(3, 4.2));
  el('line', { x1: 0, y1: -s * .75, x2: 0, y2: -s * .22, stroke: '#f3dc8f', 'stroke-width': 1 }, w);
  el('path', { d: heartD(s), fill: `url(#b_${col})`, stroke: '#ffd0dc', 'stroke-width': .8 }, w);
  el('ellipse', { cx: -s * .2, cy: -s * .12, rx: s * .1, ry: s * .06, fill: '#fff', opacity: .7, transform: `rotate(-40 ${-s * .2} ${-s * .12})` }, w);
}
function candy(p, x, y) {
  const g = el('g', { transform: `translate(${x} ${y})` }, p);
  const w = el('g', {}, g); smil(w, 'rotate', '-7 4 -6;7 4 -6;-7 4 -6', rand(3, 4.5));
  const d = 'M0 14 L0 -1 A4.5 4.5 0 0 1 9 -1 L9 1';
  el('path', { d, stroke: '#fff', 'stroke-width': 3.6, fill: 'none', 'stroke-linecap': 'round' }, w);
  el('path', { d, stroke: '#e0233c', 'stroke-width': 3.6, fill: 'none', 'stroke-dasharray': '2.6 2.6' }, w);
}
function bow(p, x, y, sc, col) {
  const g = el('g', { transform: `translate(${x} ${y}) scale(${sc})` }, p);
  const w = el('g', {}, g); smil(w, 'rotate', '-5;5;-5', rand(2.5, 3.5));
  el('path', { d: 'M0 0 C-6 -8 -13 -5 -11 1 C-10 5 -4 3 0 0Z M0 0 C6 -8 13 -5 11 1 C10 5 4 3 0 0Z', fill: col, stroke: '#8a0c1e', 'stroke-width': .6 }, w);
  el('path', { d: 'M-1 1 L-5 11 L-2 9.5 L0 12 Z M1 1 L5 11 L2 9.5 L0 12Z', fill: col, stroke: '#8a0c1e', 'stroke-width': .5 }, w);
  el('circle', { r: 2.4, fill: '#ff4d63', stroke: '#8a0c1e', 'stroke-width': .5 }, w);
}
function bigBow(p, x, y, s, col) {
  const g = el('g', { transform: `translate(${x} ${y}) scale(${s})` }, p);
  const w = el('g', {}, g); smil(w, 'scale', '1;1.08;1', rand(2.2, 3.2));
  el('path', { d: 'M0 0 C-8 -14 -20 -10 -16 -1 C-13 4 -5 2 0 0Z', fill: col, stroke: 'rgba(0,0,0,.25)', 'stroke-width': .7 }, w);
  el('path', { d: 'M0 0 C8 -14 20 -10 16 -1 C13 4 5 2 0 0Z', fill: col, stroke: 'rgba(0,0,0,.25)', 'stroke-width': .7 }, w);
  el('path', { d: 'M-4 -5 C-8 -9 -13 -8 -13 -4', stroke: 'rgba(0,0,0,.2)', 'stroke-width': 1, fill: 'none' }, w);
  el('path', { d: 'M4 -5 C8 -9 13 -8 13 -4', stroke: 'rgba(0,0,0,.2)', 'stroke-width': 1, fill: 'none' }, w);
  el('ellipse', { rx: 3.6, ry: 3, fill: col, stroke: 'rgba(0,0,0,.3)', 'stroke-width': .7 }, w);
}
let clipId = 0;
function gift(p, o, idx) {
  const g = el('g', {
    class: 'tree-gift',
    'data-gift': idx,
    role: 'button',
    tabindex: '0',
    'aria-label': `Mở hộp quà số ${idx + 1}`
  }, p);
  smil(g, 'translate', '0 0;0 -1.6;0 0', rand(2.8, 4.2));
  const visual = el('g', { class: 'tree-gift-visual' }, g);
  let hx = 0, hy = 0, hw = 44, hh = 44;
  if (o.t === 'box') {
    const { x, base, w, h } = o, d = Math.max(8, w * .2), dy = d * .55, y = base - h;
    el('ellipse', { cx: x + w / 2 + d / 2, cy: base + 1, rx: w * .7, ry: 5, fill: 'url(#gShadow)' }, visual);
    el('polygon', { points: `${x + w},${y} ${x + w + d},${y - dy} ${x + w + d},${base - dy} ${x + w},${base}`, fill: o.dark }, visual);
    el('polygon', { points: `${x},${y} ${x + d},${y - dy} ${x + w + d},${y - dy} ${x + w},${y}`, fill: o.top }, visual);
    el('rect', { x, y, width: w, height: h, fill: o.body }, visual);
    const cid = 'gc' + (clipId++); const cp = el('clipPath', { id: cid }, defs); el('rect', { x, y, width: w, height: h }, cp);
    const pat = el('g', { 'clip-path': `url(#${cid})` }, visual);
    if (o.pat === 'dots') { for (let yy = y + 6; yy < base; yy += 11) for (let xx = x + 5 + ((yy - y) / 11 % 2) * 5.5; xx < x + w; xx += 11) el('circle', { cx: xx, cy: yy, r: 2.1, fill: '#fff', opacity: .38 }, pat); }
    if (o.pat === 'stripes') { for (let k = -h; k < w + h; k += 8) el('line', { x1: x + k, y1: base, x2: x + k + h, y2: y, stroke: '#e0233c', 'stroke-width': 3, opacity: .7 }, pat); }
    if (o.pat === 'stars') { for (let yy = y + 9; yy < base; yy += 16) for (let xx = x + 8 + ((yy - y) / 16 % 2) * 8; xx < x + w; xx += 16) el('path', { d: `M${xx} ${yy - 3.4} L${xx + 1} ${yy - 1} L${xx + 3.4} ${yy - 1} L${xx + 1.5} ${yy + .6} L${xx + 2.2} ${yy + 3.2} L${xx} ${yy + 1.7} L${xx - 2.2} ${yy + 3.2} L${xx - 1.5} ${yy + .6} L${xx - 3.4} ${yy - 1} L${xx - 1} ${yy - 1}Z`, fill: '#fff', opacity: .5 }, pat); }
    el('rect', { x, y, width: w, height: h, fill: 'url(#gTreeShade)', opacity: .5 }, visual);
    el('rect', { x: x - 1.5, y: y, width: w + 3, height: Math.min(9, h * .2), fill: o.top, opacity: .55 }, visual);
    const rw = Math.max(4, w * .14);
    el('rect', { x: x + w / 2 - rw / 2, y, width: rw, height: h, fill: o.rib }, visual);
    el('polygon', { points: `${x + w},${base - h / 2 - rw / 2} ${x + w + d},${base - h / 2 - rw / 2 - dy} ${x + w + d},${base - h / 2 + rw / 2 - dy} ${x + w},${base - h / 2 + rw / 2}`, fill: o.rib, opacity: .8 }, visual);
    el('polygon', { points: `${x + w / 2 - rw / 2},${y} ${x + w / 2 - rw / 2 + d},${y - dy} ${x + w / 2 + rw / 2 + d},${y - dy} ${x + w / 2 + rw / 2},${y}`, fill: o.rib }, visual);
    el('polygon', { points: `${x + d * .5},${y - dy * .5 - rw * .35} ${x + w + d * .5},${y - dy * .5 - rw * .35} ${x + w + d * .5},${y - dy * .5 + rw * .35} ${x + d * .5},${y - dy * .5 + rw * .35}`, fill: o.rib, opacity: .9 }, visual);
    bigBow(visual, x + w / 2 + d / 2, y - dy / 2, clamp(w / 60, .5, 1.05), o.rib);
    const cx0 = x + (w + d) / 2, cy0 = base - (h + dy) / 2;
    hw = Math.max(42, w + d + 6); hh = Math.max(42, h + dy + 12);
    hx = cx0 - hw / 2; hy = cy0 - hh / 2;
  } else if (o.t === 'cyl') {
    const { cx, base, w, h } = o, rx = w / 2, ry = w * .13, y = base - h;
    el('ellipse', { cx, cy: base + 1, rx: w * .65, ry: 5, fill: 'url(#gShadow)' }, visual);
    el('path', { d: `M${cx - rx},${y} V${base} A${rx} ${ry} 0 0 0 ${cx + rx},${base} V${y}Z`, fill: o.body }, visual);
    el('path', { d: `M${cx + rx * .35},${y} V${base + ry * .9} A${rx} ${ry} 0 0 0 ${cx + rx},${base} V${y}Z`, fill: o.dark, opacity: .6 }, visual);
    for (let k = 0; k < 4; k++) el('circle', { cx: cx - rx * .6 + k * rx * .38, cy: y + h * .55 + (k % 2) * 8, r: 2.2, fill: '#fff', opacity: .35 }, visual);
    el('rect', { x: cx - 3, y, width: 6, height: h + ry, fill: o.rib }, visual);
    el('path', { d: `M${cx - rx - 2},${y} V${y + 9} A${rx + 2} ${ry} 0 0 0 ${cx + rx + 2},${y + 9} V${y}Z`, fill: o.top }, visual);
    el('ellipse', { cx, cy: y, rx: rx + 2, ry, fill: o.top }, visual);
    el('ellipse', { cx, cy: y, rx: rx * .9, ry: ry * .8, fill: '#c999e6', opacity: .6 }, visual);
    el('rect', { x: cx - 3, y: y - ry, width: 6, height: ry * 2 + 9, fill: o.rib, opacity: .95 }, visual);
    bigBow(visual, cx, y - 2, .85, o.rib);
    hw = Math.max(46, w + 8); hh = Math.max(46, h + 18);
    hx = cx - hw / 2; hy = y - 12;
  } else if (o.t === 'heart') {
    const { cx, base, s } = o, cy = base - s * .45;
    el('ellipse', { cx, cy: base + 1, rx: s * .55, ry: 5, fill: 'url(#gShadow)' }, visual);
    const hg = el('g', { transform: `translate(${cx} ${cy})` }, visual);
    el('path', { d: heartD(s), fill: o.dark, transform: 'translate(2 3)' }, hg);
    el('path', { d: heartD(s), fill: o.body }, hg);
    el('path', { d: heartD(s * .82), fill: 'none', stroke: '#ffc2da', 'stroke-width': 1.4, 'stroke-dasharray': '3 3' }, hg);
    el('rect', { x: -2.6, y: -s * .4, width: 5.2, height: s * .85, fill: o.rib, opacity: .95 }, hg);
    el('ellipse', { cx: -s * .2, cy: -s * .15, rx: s * .08, ry: s * .05, fill: '#fff', opacity: .7, transform: `rotate(-40 ${-s * .2} ${-s * .15})` }, hg);
    bigBow(hg, 0, -s * .26, .75, o.rib);
    hw = Math.max(50, s * 1.35); hh = Math.max(50, s * 1.15);
    hx = cx - hw / 2; hy = cy - hh * .55;
  }
  el('rect', { class: 'gift-hit', x: hx.toFixed(1), y: hy.toFixed(1), width: hw.toFixed(1), height: hh.toFixed(1), rx: 8, fill: 'rgba(255,255,255,0.001)' }, g);
  window.GIFT_NODES.push({ idx, spec: o, el: g, visual });
}
function buildSnowman(p) {
  const g = el('g', { transform: 'translate(48 598)' }, p);
  el('ellipse', { cx: 2, cy: 1, rx: 32, ry: 6, fill: 'url(#gShadow)' }, g);
  const b = el('g', {}, g); smil(b, 'rotate', '-2 0 0;2 0 0;-2 0 0', 6);
  el('path', { d: 'M-14 -60 L-32 -75 M-27 -71 L-31 -80', stroke: '#5b3a1e', 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round' }, b);
  const arm = el('g', {}, b);
  smil(arm, 'rotate', '-14 14 -60;10 14 -60;-14 14 -60', 2.2);
  el('path', { d: 'M14 -60 L34 -78 M28 -72 L36 -72', stroke: '#5b3a1e', 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round' }, arm);
  el('circle', { cy: -24, r: 25, fill: '#fbfdff', stroke: '#c9d6ec', 'stroke-width': 1.5 }, b);
  el('circle', { cy: -62, r: 19, fill: '#fbfdff', stroke: '#c9d6ec', 'stroke-width': 1.5 }, b);
  el('circle', { cy: -92, r: 14, fill: '#fbfdff', stroke: '#c9d6ec', 'stroke-width': 1.5 }, b);
  el('path', { d: 'M-20 -14 A25 25 0 0 0 18 -6', stroke: '#c9d6ec', 'stroke-width': 4, fill: 'none', opacity: .7 }, b);
  el('path', { d: 'M-15 -80 Q0 -72 15 -80 L15 -75 Q0 -67 -15 -75Z', fill: '#d62839' }, b);
  el('path', { d: 'M7 -76 L13 -58 L6 -57 L3 -74Z', fill: '#b51d30' }, b);
  el('rect', { x: -15, y: -105, width: 30, height: 4, rx: 2, fill: '#2a2a3a' }, b);
  el('rect', { x: -10, y: -122, width: 20, height: 18, rx: 2, fill: '#2a2a3a' }, b);
  el('rect', { x: -10, y: -108, width: 20, height: 3.5, fill: '#d62839' }, b);
  el('circle', { cx: 6, cy: -106.5, r: 2.6, fill: '#2a8a4a' }, b);
  el('circle', { cx: -5, cy: -95, r: 1.8, fill: '#222' }, b); el('circle', { cx: 5, cy: -95, r: 1.8, fill: '#222' }, b);
  el('path', { d: 'M0 -91 L13 -88 L0 -87.5Z', fill: '#ff8c1a' }, b);
  el('path', { d: 'M-6 -85 Q0 -81 6 -85', stroke: '#333', 'stroke-width': 1.3, fill: 'none', 'stroke-linecap': 'round' }, b);
  el('circle', { cx: -9, cy: -88, r: 2.4, fill: '#ff9fb5', opacity: .7 }, b); el('circle', { cx: 9, cy: -88, r: 2.4, fill: '#ff9fb5', opacity: .7 }, b);
  const hh = el('g', { transform: 'translate(0 -60)' }, b);
  smil(hh, 'scale', '1;1.15;1', 1.6);
  el('path', { d: heartD(15), fill: 'url(#b_red)' }, hh);
  el('circle', { cy: -24, r: 2, fill: '#333' }, b); el('circle', { cy: -32, r: 2, fill: '#333' }, b); el('circle', { cy: -16, r: 2, fill: '#333' }, b);
}
function buildLantern(p) {
  const c = el('g', { transform: 'translate(474 598)' }, p);
  el('ellipse', { cx: 0, cy: 1, rx: 11, ry: 4, fill: 'url(#gShadow)' }, c);
  const cw = el('g', {}, c); smil(cw, 'rotate', '-2 0 0;2 0 0;-2 0 0', 5);
  const d = 'M0 0 L0 -54 A9 9 0 0 0 -18 -54 L-18 -50';
  el('path', { d, stroke: '#fff', 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }, cw);
  el('path', { d, stroke: '#e0233c', 'stroke-width': 6, fill: 'none', 'stroke-dasharray': '4 4' }, cw);
  el('path', { d: 'M-8 2 q8 -8 16 0z', fill: '#f4f8ff' }, c);

  const g = el('g', { transform: 'translate(436 600)' }, p);
  const glow = el('circle', { cx: 0, cy: -26, r: 42, fill: 'url(#gLanternGlow)' }, g);
  anim(glow, 'opacity', '.7;1;.8;.95;.7', 2.2);
  el('ellipse', { cx: 0, cy: 1, rx: 18, ry: 4, fill: 'url(#gShadow)' }, g);
  el('rect', { x: -14, y: -6, width: 28, height: 6, rx: 1.5, fill: '#2b2f3d' }, g);
  el('rect', { x: -11, y: -40, width: 22, height: 34, fill: 'url(#gLantern)' }, g);
  const fl = el('g', { transform: 'translate(0 -20)' }, g);
  el('rect', { x: -3, y: 0, width: 6, height: 12, fill: '#fff8e8' }, fl);
  const flame = el('path', { d: 'M0 -9 Q4 -3 0 0 Q-4 -3 0 -9Z', fill: '#ff7a1a' }, fl);
  smil(flame, 'scale', '1 1;0.9 1.15;1.05 0.92;1 1', .9);
  el('path', { d: 'M-11 -40 V-6 M11 -40 V-6 M0 -40 V-26 M-11 -23 H11', stroke: '#2b2f3d', 'stroke-width': 2.2, fill: 'none' }, g);
  el('path', { d: 'M-15 -40 L0 -54 L15 -40Z', fill: '#2b2f3d' }, g);
  el('circle', { cx: 0, cy: -58, r: 4, fill: 'none', stroke: '#2b2f3d', 'stroke-width': 2 }, g);
  el('path', { d: 'M-14 -41 Q0 -50 14 -41 Q0 -46 -14 -41Z', fill: '#f4f8ff' }, g);
  el('path', { d: 'M-10 2 q10 -9 20 0z', fill: '#f4f8ff' }, g);
}
function updateLights(t) {
  if (t - lastLightT < 0.04) return;
  lastLightT = t;
  for (const L of lights) {
    const hue = (L.i * 41 + t * 38) % 360;
    const b = .7 + .3 * Math.sin(t * 1.8 + L.i * 1.3);
    L.core.setAttribute('fill', `hsl(${hue.toFixed(0)},100%,${(58 + b * 14).toFixed(0)}%)`);
    L.glow.setAttribute('fill', `hsl(${hue.toFixed(0)},100%,62%)`);
    L.glow.setAttribute('opacity', (.22 + b * .3).toFixed(2));
  }
}

/* =========================================================
   CỖ XE TUẦN LỘC CỦA ÔNG GIÀ NOEL
   ========================================================= */
function reindeerSVG(x, y, lead, delay) {
  const leg = (lx, a, b) => `<path d="M${lx} 24 L${lx - 1} 38" stroke="#6e4220" stroke-width="3" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" values="${a} ${lx} 24;${b} ${lx} 24;${a} ${lx} 24" dur=".5s" begin="${delay}s" repeatCount="indefinite"/></path>`;
  return `<g transform="translate(${x} ${y})"><g><animateTransform attributeName="transform" type="translate" values="0 0;0 -2.5;0 0" dur=".5s" begin="${delay}s" repeatCount="indefinite"/>
  ${leg(12, -30, 22)}${leg(16, 22, -30)}${leg(32, 28, -24)}${leg(36, -24, 28)}
  <path d="M10 16 q-6 -3 -5 -8 q4 2 6 4z" fill="#f4e6cc"/>
  <ellipse cx="24" cy="19" rx="15.5" ry="7.5" fill="#a96a33"/>
  <ellipse cx="23" cy="23" rx="10" ry="3" fill="#e9cfa2" opacity=".7"/>
  <path d="M33 15 Q38 7 41 3 L47 6 Q43 13 37 21Z" fill="#a96a33"/>
  <ellipse cx="45.5" cy="4.5" rx="7" ry="4.6" fill="#a96a33" transform="rotate(14 45.5 4.5)"/>
  <ellipse cx="50.5" cy="6.6" rx="2.6" ry="2" fill="#c98b52"/>
  ${lead ? '<circle cx="52.6" cy="6.4" r="5" fill="#ff4d5e" opacity=".45"><animate attributeName="opacity" values=".2;.7;.2" dur="1.2s" repeatCount="indefinite"/></circle>' : ''}
  <circle cx="52.6" cy="6.4" r="${lead ? 2.7 : 1.8}" fill="${lead ? '#ff2338' : '#3a2214'}"/>
  <circle cx="45.5" cy="2.8" r="1.1" fill="#1b0f08"/>
  <path d="M41.5 0.5 l-5 -2.5 l5.5 -0.2z" fill="#6e4220"/>
  <path d="M43 -0.5 Q41 -8 36 -11 M40.5 -5.5 Q36.5 -5.5 34.5 -8.5 M46.5 -0.5 Q48.5 -8 53 -11 M48.3 -5.5 Q52 -6 53.5 -9" stroke="#6b4423" stroke-width="1.7" fill="none" stroke-linecap="round"/>
  <path d="M31 12 Q33.5 20 31 27" stroke="#b3122a" stroke-width="3.2" fill="none"/>
  <circle cx="31.5" cy="25" r="2" fill="#ffd34d"/><circle cx="32.6" cy="17.5" r="1.6" fill="#ffd34d"/>
  </g></g>`;
}
function sleighSVG() {
  return `<svg viewBox="-6 -18 208 86" xmlns="${NS}">
  <path d="M55 24 Q85 18 112 27 Q138 20 162 21" stroke="#e8c15a" stroke-width="1.2" fill="none"/>
  ${reindeerSVG(80, 12, false, 0)}${reindeerSVG(130, 6, true, -.25)}
  <path d="M8 30 Q3 9 18 6 Q31 8 29 30Z" fill="#8b5a2b"/>
  <path d="M14 11 Q18 5 24 9" stroke="#6b4423" stroke-width="1.4" fill="none"/>
  <rect x="11" y="0" width="9" height="8" fill="#2ec4b6"/><rect x="14.6" y="0" width="1.8" height="8" fill="#fff"/>
  <rect x="19" y="2" width="8" height="7" fill="#ff5d9e"/><rect x="22.2" y="2" width="1.6" height="7" fill="#ffd34d"/>
  <ellipse cx="38" cy="25" rx="11.5" ry="10.5" fill="#d62839"/>
  <circle cx="42" cy="11" r="6.6" fill="#ffd9bb"/>
  <path d="M35.2 12 Q36 25.5 42 25.5 Q48.5 25.5 49 12 Q46 15.5 42 14.6 Q38 15.5 35.2 12Z" fill="#fff"/>
  <path d="M38.5 15 Q42 13 45.5 15 Q42 16.8 38.5 15Z" fill="#f2f2f2" stroke="#ddd" stroke-width=".4"/>
  <circle cx="40" cy="10" r=".9" fill="#222"/><circle cx="44.6" cy="10" r=".9" fill="#222"/>
  <circle cx="38.6" cy="12.6" r="1.4" fill="#ff9f9f" opacity=".8"/><circle cx="46" cy="12.6" r="1.4" fill="#ff9f9f" opacity=".8"/>
  <path d="M35 8.5 Q37 -5 49 -2 Q54 0 57 7 L53 6.5 Q49 1.5 47 3.5 L48.5 8.5Z" fill="#d62839"/>
  <rect x="34" y="6.4" width="16" height="4" rx="2" fill="#fff"/><circle cx="57" cy="8" r="2.7" fill="#fff"/>
  <path d="M44 23 Q50 25 55 24" stroke="#d62839" stroke-width="5" stroke-linecap="round" fill="none"/>
  <circle cx="56" cy="24" r="2.9" fill="#2d6a4f"/>
  <path d="M2 30 L58 30 Q66 30 68 20 L77 22 Q75 48 55 50 L12 50 Q2 48 2 30Z" fill="#c1121f" stroke="#f2c14e" stroke-width="2"/>
  <path d="M10 38 Q20 32 30 38 T50 38" stroke="#f2c14e" stroke-width="1.3" fill="none"/>
  <circle cx="40" cy="43" r="2" fill="#f2c14e"/>
  <path d="M16 50 L15 60 M50 50 L50 60" stroke="#f2c14e" stroke-width="2.2"/>
  <path d="M2 60 L62 60 Q77 60 79 50 Q80 44 74 45" stroke="#f2c14e" stroke-width="3" fill="none" stroke-linecap="round"/>
  </svg>`;
}
const sleighs = [];
function buildSleighs() {
  const holder = $('#main');
  [{ phase: 0, yOff: -.04, sc: 1, period: 15 }, { phase: Math.PI, yOff: -.2, sc: .82, period: 15 }].forEach(cfg => {
    const d = document.createElement('div'); d.className = 'sleigh back'; d.innerHTML = sleighSVG();
    holder.appendChild(d); sleighs.push(Object.assign({ el: d, front: null, lastTrail: 0 }, cfg));
  });
}
function updateSleighs(dt, t) {
  const sw = clamp(LAY.sceneW * .3, 84, 170);
  for (const s of sleighs) {
    const wOrb = Math.PI * 2 / s.period;
    const th = t * wOrb + s.phase;
    const sn = Math.sin(th), cs = Math.cos(th);
    const cy = LAY.orbitCY + s.yOff * LAY.sceneH;
    const bobAmp = LAY.sceneH * .022;
    const bob = Math.sin(t * 2.3 + s.phase * 1.7) * bobAmp;
    const x = LAY.orbitCX + LAY.orbitRX * cs;
    const y = cy + LAY.orbitRY * sn + bob;
    const front = sn > 0;
    const scale = (.8 + .2 * sn) * s.sc;
    const face = front ? -1 : 1; // hướng bay: trước cây bay sang trái (-1), sau cây bay sang phải (+1)
    // xoay phối cảnh mượt ở 2 biên quỹ đạo
    const rawTurn = clamp(-sn / 0.16, -1, 1);
    const turn = Math.abs(rawTurn) < 0.14 ? (rawTurn < 0 ? -0.14 : 0.14) : rawTurn;
    // góc chúi/ngẩng theo vận tốc dọc thực tế (không nhân flip vì scaleX âm đã tự đối xứng góc xoay)
    const vy = LAY.orbitRY * wOrb * cs + Math.cos(t * 2.3 + s.phase * 1.7) * 2.3 * bobAmp;
    const vxAbs = Math.max(24, LAY.orbitRX * wOrb * Math.abs(sn));
    const tilt = clamp(Math.atan2(vy, vxAbs) * (180 / Math.PI) * 0.55, -8.5, 8.5);
    const w = sw, h = w * 86 / 208;
    s.el.style.width = w + 'px';
    s.el.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px,${(y - h / 2).toFixed(1)}px,0) scale(${(scale * turn).toFixed(3)},${scale.toFixed(3)}) rotate(${tilt.toFixed(2)}deg)`;
    s.el.style.opacity = (.82 + .18 * sn).toFixed(2);
    if (s.front !== front) { s.front = front; s.el.className = 'sleigh ' + (front ? 'front' : 'back'); }
    // vệt bụi sao trôi nhẹ về phía sau cỗ xe (chuyển ra lớp nền khi đang mở thiệp ảnh)
    s.lastTrail += dt;
    if (s.lastTrail > .045) {
      s.lastTrail = 0;
      const tx = x - turn * w * .42 * scale, ty = y + h * .28 * scale;
      const list = (front && !(window.CHRISTMAS_FX && window.CHRISTMAS_FX.modalOpen)) ? fxFront : fxBack;
      pushFx(list, { type: Math.random() < .6 ? 'gold' : 'dot', x: tx + rand(-3, 3), y: ty + rand(-3, 3), vx: -face * rand(8, 22), vy: rand(3, 16), s: rand(3, 7) * scale, life: 0, max: rand(.6, 1.05), alpha: .9 });
    }
  }
}

/* =========================================================
   BỐ CỤC
   ========================================================= */
const LAY = {};
function layout() {
  W = innerWidth; H = innerHeight;
  const portrait = W / H < 1;
  const bottom = H * .08;
  const sh = Math.min(H * (portrait ? .65 : .63), (W * 0.94) * 640 / 500);
  const sw = sh * 500 / 640;
  scene.style.height = sh + 'px';
  scene.style.width = sw + 'px';
  scene.style.bottom = bottom + 'px';
  const s = sh / 640;
  const sat = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0;
  Object.assign(LAY, { s, sceneW: sw, sceneH: sh, sceneTop: H - bottom - sh, sceneLeft: (W - sw) / 2, bottom });
  $('#ground').style.height = (bottom + (640 - 540) * s) + 'px';
  $('#hills').style.height = Math.min(H * .4, bottom + (640 - 540) * s + sh * .3) + 'px';
  LAY.orbitCX = W / 2;
  LAY.orbitCY = LAY.sceneTop + sh * .5;
  LAY.orbitRX = Math.min(W * .42, sw * .62);
  LAY.orbitRY = sh * .072;
  LAY.titleTop = Math.max(H < 500 ? 7 : 14, H * (H < 500 ? .02 : .032)) + sat;
  LAY.titleBottom = LAY.sceneTop + (H < 500 ? 6 : 28) * s;
}
function buildGroundDeco() {
  const d = $('#groundDeco'); d.innerHTML = '';
  for (let i = 0; i < 16; i++) {
    const sp = document.createElement('div'); sp.className = 'spark';
    sp.style.left = rand(3, 97) + '%'; sp.style.top = rand(30, 92) + '%';
    sp.style.animationDelay = (-rand(0, 3)).toFixed(2) + 's'; sp.style.animationDuration = rand(2.2, 4.2).toFixed(2) + 's';
    d.appendChild(sp);
  }
  const hw = Math.min(W * .2, LAY.sceneW * .24, LAY.bottom * 1.05, 96);
  const heart = document.createElement('div'); heart.className = 'snow-heart';
  heart.style.width = hw + 'px'; heart.style.bottom = Math.max(2, LAY.bottom * .1) + 'px';
  heart.innerHTML = `<svg viewBox="-60 -34 120 64" width="100%"><g transform="scale(1 .55)">
    <path d="M0 50 C-80 0 -50 -60 0 -25 C50 -60 80 0 0 50Z" fill="rgba(200,215,240,.45)" stroke="#a9bde0" stroke-width="5"/>
    <path d="M0 46 C-74 0 -48 -54 0 -21 C48 -54 74 0 0 46Z" fill="none" stroke="#ffffff" stroke-width="2.5" transform="translate(0 -3)"/>
    <path d="M0 30 C-40 4 -26 -28 0 -10 C26 -28 40 4 0 30Z" fill="#ff7fa3" opacity=".55"/></g></svg>`;
  d.appendChild(heart);
}

/* =========================================================
   DÒNG CHỮ "MERRY CHRISTMAS" HÌNH THÀNH TỪ BÔNG TUYẾT
   ========================================================= */
const titleC = $('#titleCanvas'); let titleX;
const TT = {
  lines: [], fs: 60, started: false, pendingStart: false, ready: false, done: false,
  segs: [], particles: [], t0: null, sprigA: 0, sprigCanvas: null, sprigW: 0, sprigH: 0,
  twinkles: [], nextTw: 0, dispersed: false
};

function makeSprigSprite(fs) {
  const fsd = fs * DPR;
  const cw = Math.max(4, Math.ceil(fsd * 2.6)), ch = Math.max(4, Math.ceil(fsd * 0.8));
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const x = c.getContext('2d');
  const cx = cw / 2, y = ch * 0.52;
  x.strokeStyle = '#f4c76b'; x.lineWidth = Math.max(1.5, fsd * .035); x.lineCap = 'round';
  x.shadowColor = 'rgba(255,200,100,.6)'; x.shadowBlur = fsd * .12;
  const W2 = fsd * 1.05, hh = fsd * .16;
  [-1, 1].forEach(side => {
    x.save(); x.translate(cx + side * fsd * .08, y); x.scale(side, 1);
    x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(W2 * .5, hh * .6, W2, -hh * .4); x.stroke();
    for (let k = 1; k <= 4; k++) {
      const tt = k / 4.6, px = W2 * tt, py = hh * .6 * 2 * tt * (1 - tt) + (-hh * .4) * tt * tt;
      [-1, 1].forEach(up => {
        x.save(); x.translate(px, py); x.rotate(up < 0 ? -.75 : .55);
        const L = fsd * .2, lw = fsd * .07;
        x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * .5, -lw * up, L, 0); x.quadraticCurveTo(L * .5, lw * up, 0, 0); x.stroke(); x.restore();
      });
    }
    x.restore();
  });
  x.fillStyle = '#ff4d63'; x.shadowColor = 'rgba(255,80,100,.6)';
  [[-.06, -.02], [.06, -.02], [0, -.1]].forEach(([dx, dy]) => { x.beginPath(); x.arc(cx + dx * fsd, y + dy * fsd, fsd * .045, 0, 7); x.fill(); });
  return { canvas: c, w: cw / DPR, h: ch / DPR };
}

function renderLine(text, fs) {
  const fsd = Math.max(16, fs * DPR);
  const meas = document.createElement('canvas').getContext('2d');
  meas.font = `${fsd}px Chewy, Coiny, sans-serif`;
  const tw = Math.max(20, meas.measureText(text).width);
  const cw = Math.max(32, Math.ceil(tw + fsd * .5)), ch = Math.max(32, Math.ceil(fsd * 1.5));
  const cx = cw / 2, cy = ch * .5;
  const mk = () => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const x = c.getContext('2d'); x.font = `${fsd}px Chewy, Coiny, sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    return [c, x];
  };

  // mặt nạ chữ đầy đủ + mặt nạ lòng chữ đã co viền (mọi điểm trong e đều nằm trọn trong lòng trắng, không bao giờ lẹm vào lỗ chữ e/a)
  const [m, mx] = mk(); mx.fillStyle = '#fff'; mx.fillText(text, cx, cy);
  const data = mx.getImageData(0, 0, cw, ch).data;
  const A = (x, y) => data[(y * cw + x) * 4 + 3];

  const lens = [];
  for (let y = 0; y < ch; y++) {
    let s = -1;
    for (let x = 0; x < cw; x++) {
      const on = A(x, y) > 140;
      if (on && s < 0) s = x; else if (!on && s >= 0) { lens.push(x - s); s = -1; }
    }
    if (s >= 0) lens.push(cw - s);
  }
  lens.sort((a, b) => a - b);
  const sw = lens.length ? lens[Math.floor(lens.length * .45)] : fsd * .15;

  const [e, ex] = mk(); ex.fillStyle = '#fff'; ex.fillText(text, cx, cy);
  ex.globalCompositeOperation = 'destination-out'; ex.lineWidth = sw * .19; ex.lineJoin = 'round'; ex.strokeStyle = '#000'; ex.strokeText(text, cx, cy);
  const eData = ex.getImageData(0, 0, cw, ch).data;
  const EA = (x, y) => eData[(y * cw + x) * 4 + 3];
  const esw = Math.max(2, sw * 0.81);

  // tách ranh giới ngang từng ký tự dựa trên khe trống thực tế (fallback sang vị trí đo chữ nếu 2 chữ chạm nhau)
  const colCnt = new Int32Array(cw);
  for (let x = 0; x < cw; x++) { let c = 0; for (let y = 0; y < ch; y++) if (A(x, y) > 140) c++; colCnt[x] = c; }
  const rawBoxes = [];
  for (let x = 0, s = -1; x <= cw; x++) {
    const on = x < cw && colCnt[x] > 0;
    if (on && s < 0) s = x; else if (!on && s >= 0) { if (x - s >= 3) rawBoxes.push({ x0: s, x1: x - 1 }); s = -1; }
  }
  const nonSpaceChars = [...text].filter(ch => ch !== ' ').length;
  let charBoxes = rawBoxes;
  if (rawBoxes.length !== nonSpaceChars) {
    const xLeft = cx - tw / 2;
    charBoxes = [];
    for (let i = 0; i < text.length; i++) {
      if (text[i] === ' ') continue;
      const w0 = meas.measureText(text.slice(0, i)).width;
      const w1 = meas.measureText(text.slice(0, i + 1)).width;
      const pad = Math.round(sw * 0.25);
      let bx0 = clamp(Math.round(xLeft + w0), 0, cw - 1), bx1 = clamp(Math.round(xLeft + w1), 0, cw - 1);
      let min0 = 1e9, best0 = bx0, min1 = 1e9, best1 = bx1;
      for (let xx = Math.max(0, bx0 - pad); xx <= Math.min(cw - 1, bx0 + pad); xx++) if (colCnt[xx] < min0) { min0 = colCnt[xx]; best0 = xx; }
      for (let xx = Math.max(0, bx1 - pad); xx <= Math.min(cw - 1, bx1 + pad); xx++) if (colCnt[xx] < min1) { min1 = colCnt[xx]; best1 = xx; }
      if (best1 > best0 + 2) charBoxes.push({ x0: best0, x1: best1 });
    }
  }

  const bestChains = [];
  for (const box of charBoxes) {
    let active = [], chains = [];
    for (let y = 0; y < ch; y++) {
      const runs = [];
      let s = -1;
      for (let x = box.x0; x <= box.x1; x++) {
        const on = EA(x, y) > 110;
        if (on && s < 0) s = x; else if (!on && s >= 0) { runs.push([s, x - 1]); s = -1; }
      }
      if (s >= 0) runs.push([s, box.x1]);

      const cands = [];
      for (const [a, b] of runs) {
        const len = b - a + 1;
        if (len < Math.max(1.5, esw * 0.28)) continue;
        if (len <= esw * 1.55) {
          cands.push((a + b) / 2);
        } else {
          cands.push(a + esw * 0.48);
          if (len <= esw * 2.4) cands.push((a + b) / 2);
          cands.push(b - esw * 0.48);
        }
      }

      const usedC = new Set();
      active.sort((u, v) => v.pts.length - u.pts.length);
      for (const c of active) {
        const n = c.pts.length;
        const last = c.pts[n - 1];
        if (last[1] < y - 3) continue;
        const prev = c.pts[Math.max(0, n - 4)];
        const predX = last[0] + (n >= 4 ? (last[0] - prev[0]) / Math.max(1, last[1] - prev[1]) * (y - last[1]) * 0.5 : 0);
        let bi = -1, bd = 1e9;
        for (let ci = 0; ci < cands.length; ci++) {
          if (usedC.has(ci)) continue;
          const dd = Math.abs(cands[ci] - predX);
          if (dd <= Math.max(2.5, sw * 0.62) && dd < bd) { bd = dd; bi = ci; }
        }
        if (bi >= 0) { c.pts.push([cands[bi], y]); usedC.add(bi); }
      }
      for (let ci = 0; ci < cands.length; ci++) {
        if (!usedC.has(ci)) active.push({ pts: [[cands[ci], y]] });
      }
      active = active.filter(c => {
        if (c.pts[c.pts.length - 1][1] < y - 3) { chains.push(c); return false; }
        return true;
      });
    }
    chains = chains.concat(active).filter(c => c.pts[c.pts.length - 1][1] - c.pts[0][1] >= sw * 1.1);
    if (!chains.length) continue;

    const bw = Math.max(1, box.x1 - box.x0);
    chains.sort((u, v) => {
      const spanU = u.pts[u.pts.length - 1][1] - u.pts[0][1];
      const spanV = v.pts[v.pts.length - 1][1] - v.pts[0][1];
      const mxU = u.pts.reduce((s, p) => s + p[0], 0) / u.pts.length;
      const mxV = v.pts.reduce((s, p) => s + p[0], 0) / v.pts.length;
      const leftBonusU = 1.16 - 0.16 * ((mxU - box.x0) / bw);
      const leftBonusV = 1.16 - 0.16 * ((mxV - box.x0) / bw);
      return spanV * leftBonusV - spanU * leftBonusU;
    });
    bestChains.push(chains[0]);
  }

  // vẽ dây leo + lá đối xứng bám theo tiếp tuyến đường cong của nét chữ
  const [v, vx] = mk();
  vx.strokeStyle = '#b01f3a'; vx.fillStyle = '#b01f3a'; vx.lineCap = 'round'; vx.lineJoin = 'round';
  vx.lineWidth = Math.max(1.1, sw * .08);
  bestChains.forEach((c, ci) => {
    const P = c.pts.map((p, i, arr) => {
      let sx = 0, n = 0;
      for (let k = -5; k <= 5; k++) { const q = arr[i + k]; if (q) { sx += q[0]; n++; } }
      return [sx / n, p[1]];
    });
    if (P.length < 4) return;
    const y0 = P[0][1], amp = sw * .07, per = sw * .92;
    const W2 = P.map(p => [p[0] + Math.sin((p[1] - y0) / per * Math.PI * 2 + ci) * amp, p[1]]);
    vx.beginPath();
    W2.forEach((p, i) => i ? vx.lineTo(p[0], p[1]) : vx.moveTo(p[0], p[1]));
    vx.stroke();

    const L = sw * .39, lw = sw * .15;
    let side = ci % 2 ? 1 : -1;
    let accD = 0, nextLeaf = sw * 0.32;
    for (let i = 1; i < W2.length; i++) {
      const dx = W2[i][0] - W2[i - 1][0], dy = W2[i][1] - W2[i - 1][1];
      accD += Math.hypot(dx, dy);
      if (accD >= nextLeaf && i < W2.length - 3) {
        nextLeaf += sw * 0.48;
        const pPrev = W2[Math.max(0, i - 3)], pNext = W2[Math.min(W2.length - 1, i + 3)];
        const tang = Math.atan2(pNext[1] - pPrev[1], pNext[0] - pPrev[0]);
        vx.save();
        vx.translate(W2[i][0], W2[i][1]);
        vx.rotate(tang - Math.PI / 2 + side * 0.92);
        vx.beginPath();
        vx.moveTo(0, 0);
        vx.quadraticCurveTo(lw, -L * .5, 0, -L);
        vx.quadraticCurveTo(-lw, -L * .5, 0, 0);
        vx.fill();
        vx.restore();
        side = -side;
      }
    }
  });

  // cắt gọn dây leo vào lòng chữ để viền trắng luôn sạch sẽ
  vx.globalCompositeOperation = 'destination-in'; vx.drawImage(e, 0, 0);

  // ghép chữ hoàn chỉnh
  const [o, ox] = mk();
  ox.save(); ox.shadowColor = 'rgba(255,170,200,.65)'; ox.shadowBlur = fsd * .24;
  ox.fillStyle = '#7d0f27'; ox.fillText(text, cx, cy + fsd * .045); ox.restore();
  ox.fillStyle = '#7d0f27'; ox.fillText(text, cx, cy + fsd * .045);
  const g = ox.createLinearGradient(0, cy - fsd * .5, 0, cy + fsd * .5); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f1f4ff');
  ox.fillStyle = g; ox.fillText(text, cx, cy);
  ox.drawImage(v, 0, 0);

  const pts = [];
  for (let k = 0; k < 1500 && pts.length < 80; k++) {
    const x = (Math.random() * cw) | 0, y = (Math.random() * ch) | 0;
    if (A(x, y) > 220) pts.push([x / DPR, y / DPR]);
  }
  return { canvas: o, w: cw / DPR, h: ch / DPR, tw: tw / DPR, pts };
}

function buildTitle() {
  titleX = setupCanvas(titleC);
  const lines = W / H < .95 ? ['Merry', 'Christmas'] : ['Merry Christmas'];
  const mctx = document.createElement('canvas').getContext('2d'); mctx.font = '100px Chewy, Coiny, sans-serif';
  const maxw = Math.max(10, ...lines.map(l => mctx.measureText(l).width));
  const areaH = Math.max(70, LAY.titleBottom - LAY.titleTop);
  const maxLineW = lines.length === 1 ? Math.min(W * .76, W - 160) : W * .88;
  const fs = clamp(Math.min(maxLineW / maxw * 100, areaH / (lines.length * 1.02 + (lines.length === 1 ? .66 : .52)), 165), 18, 165);
  const lineH = fs * 1.02, sprigH = fs * (lines.length === 1 ? .58 : .44), total = lines.length * lineH + sprigH;
  const startY = LAY.titleTop + Math.max(0, (areaH - total) / 2);
  TT.fs = fs;
  TT.lines = lines.map((t, i) => {
    const r = renderLine(t, fs);
    const cy = startY + i * lineH + lineH / 2;
    return Object.assign(r, { text: t, cy, x: W / 2 - r.w / 2, y: cy - r.h / 2, x0: W / 2 - r.tw / 2, x1: W / 2 + r.tw / 2, reveal: TT.done ? 1e9 : -1e9 });
  });
  TT.sprigY = startY + lines.length * lineH + sprigH * (lines.length === 1 ? .56 : .38);
  const sp = makeSprigSprite(fs);
  TT.sprigCanvas = sp.canvas; TT.sprigW = sp.w; TT.sprigH = sp.h;

  const R = fs * .52, pad = fs * .24;
  TT.R = R; TT.segs = [];
  TT.lines.forEach((L, i) => {
    const a = [L.x0 - pad, L.cy], b = [L.x1 + pad, L.cy];
    if (i === 0) {
      TT.segs.push({ type: 'grow', from: a, to: a, dur: .65 });
    } else {
      TT.segs.push({ type: 'move', from: TT.segs[TT.segs.length - 1].to, to: a, dur: .72 });
      TT.segs.push({ type: 'hold', from: a, to: a, dur: .18 });
    }
    TT.segs.push({ type: 'sweep', line: i, from: a, to: b, dur: 1.15 + (L.x1 - L.x0) / Math.max(W, 380) * 2.35 });
  });
  TT.total = TT.segs.reduce((s, g) => s + g.dur, 0);
}
function startTitle() {
  if (!TT.ready) { TT.pendingStart = true; return; }
  if (!TT.segs.length) buildTitle();
  if (!TT.segs.length) return;
  TT.started = true; TT.pendingStart = false; TT.t0 = null; TT.done = false; TT.dispersed = false; TT.sprigA = 0;
  TT.lines.forEach(L => L.reveal = -1e9);
  const N = clamp(Math.round(W / 2.5), 115, 200);
  const a0 = TT.segs[0].from;
  TT.particles = [];
  for (let i = 0; i < N; i++) {
    TT.particles.push({ x: a0[0], y: a0[1], a: rand(0, 6.28), r: Math.sqrt(Math.random()), w: rand(.9, 2.5) * (Math.random() < .5 ? -1 : 1),
      s: rand(5, 15) * clamp(TT.fs / 70, .7, 1.55), rot: rand(0, 6.28), vr: rand(-3, 3), k: rand(7.5, 13.5),
      sprite: Math.random() < .74 ? FLAKE : DOT, tw: rand(0, 6.28), vx: 0, vy: 0, al: 1 });
  }
}
function clusterAt(el) {
  if (!TT.segs.length) return { x: 0, y: 0, seg: null, segIdx: 0, p: 1 };
  let acc = 0;
  for (let idx = 0; idx < TT.segs.length; idx++) {
    const g = TT.segs[idx];
    if (el < acc + g.dur) {
      const p = (el - acc) / g.dur;
      const e = g.type === 'sweep' ? easeSine(p) * .15 + p * .85 : ease(p);
      return { x: g.from[0] + (g.to[0] - g.from[0]) * e, y: g.from[1] + (g.to[1] - g.from[1]) * e, seg: g, segIdx: idx, p };
    }
    acc += g.dur;
  }
  const g = TT.segs[TT.segs.length - 1];
  return { x: g.to[0], y: g.to[1], seg: null, segIdx: TT.segs.length, p: 1 };
}
function updateTitle(dt, t) {
  const x = titleX; if (!x) return; x.clearRect(0, 0, W, H);
  if (!TT.started || !TT.segs.length) return;
  if (TT.t0 === null) TT.t0 = t;
  const el = Math.max(0, t - TT.t0);
  const c = clusterAt(el);
  // đảm bảo mọi dòng đã quét qua đều được mở hết 100% mép phải
  for (let i = 0; i < c.segIdx; i++) {
    const sg = TT.segs[i];
    if (sg.type === 'sweep' && TT.lines[sg.line]) TT.lines[sg.line].reveal = 1e9;
  }
  if (c.seg && c.seg.type === 'sweep' && TT.lines[c.seg.line]) TT.lines[c.seg.line].reveal = c.x;
  if (!c.seg && !TT.done) { TT.done = true; TT.doneAt = t; TT.lines.forEach(L => L.reveal = 1e9); }
  const fl = TT.done ? Math.sin((t - TT.doneAt) * 1.3) * 2.5 : 0;

  // vẽ chữ
  for (const L of TT.lines) {
    const rx = L.reveal - L.x; if (rx <= 0) continue;
    if (rx >= L.w) { x.drawImage(L.canvas, L.x, L.y + fl, L.w, L.h); continue; }
    const sx = L.canvas.width / L.w;
    x.drawImage(L.canvas, 0, 0, rx * sx, L.canvas.height, L.x, L.y, rx, L.h);
    const fw = TT.fs * .12;
    [.55, .3, .12].forEach((al, k) => {
      const a0 = rx + k * fw; if (a0 >= L.w) return; const ww = Math.min(fw, L.w - a0);
      x.globalAlpha = al; x.drawImage(L.canvas, a0 * sx, 0, ww * sx, L.canvas.height, L.x + a0, L.y, ww, L.h);
    });
    x.globalAlpha = 1;
  }

  // ánh sáng lướt qua chữ + nhánh lá trang trí đã pre-render offscreen (0 shadowBlur mỗi frame)
  if (TT.done) {
    const ph = ((t - TT.doneAt) % 5.5) / 1.6;
    if (ph < 1) {
      const bx = -W * .3 + ph * W * 1.6;
      const g = x.createLinearGradient(bx - TT.fs, 0, bx + TT.fs, TT.fs * .6);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,240,200,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, W, LAY.titleBottom); x.restore();
    }
    TT.sprigA = Math.min(1, TT.sprigA + dt * .9);
    if (TT.sprigCanvas && TT.sprigA > 0) {
      const sc = .68 + .32 * ease(TT.sprigA);
      const sw = TT.sprigW * sc, sh = TT.sprigH;
      x.save(); x.globalAlpha = TT.sprigA;
      x.drawImage(TT.sprigCanvas, W / 2 - sw / 2, TT.sprigY + fl - sh * 0.52, sw, sh);
      x.restore();
    }
    if (t > TT.nextTw) {
      TT.nextTw = t + rand(.12, .35);
      const L = TT.lines[(Math.random() * TT.lines.length) | 0];
      const p = L && L.pts[(Math.random() * L.pts.length) | 0];
      if (p) TT.twinkles.push({ x: L.x + p[0], y: L.y + p[1], life: 0, max: rand(.6, 1.1), r: rand(3, 7) * clamp(TT.fs / 70, .7, 1.5) });
    }
    x.fillStyle = '#fff';
    for (let i = TT.twinkles.length - 1; i >= 0; i--) {
      const s = TT.twinkles[i]; s.life += dt;
      if (s.life > s.max) { TT.twinkles.splice(i, 1); continue; }
      const k = Math.sin(s.life / s.max * Math.PI); x.globalAlpha = k; star4(x, s.x, s.y + fl, s.r * k);
    }
    x.globalAlpha = 1;
  }

  // đám mây bông tuyết xoáy tạo chữ
  if (!TT.particles.length) return;
  let grow = 1;
  if (c.seg && c.seg.type === 'grow') grow = ease(c.p);
  const compact = c.seg && (c.seg.type === 'move' || c.seg.type === 'hold') ? 0.82 : 1;
  if (TT.done && !TT.dispersed) {
    TT.dispersed = true;
    for (const p of TT.particles) {
      const ang = rand(0, 6.28), sp = rand(40, 190);
      p.vx = Math.cos(ang) * sp + (p.x - c.x) * .8;
      p.vy = Math.sin(ang) * sp * .7 + (p.y - c.y) * .5;
      p.fade = rand(1.8, 3.6); p.life = 0;
    }
  }
  for (let i = TT.particles.length - 1; i >= 0; i--) {
    const p = TT.particles[i]; p.rot += p.vr * dt;
    if (!TT.dispersed) {
      p.a += p.w * dt;
      const R = TT.R * grow * compact * (1 + .12 * Math.sin(t * 3 + p.tw));
      const tx = c.x + Math.cos(p.a) * p.r * R * 1.32, ty = c.y + Math.sin(p.a) * p.r * R * .94;
      const k = 1 - Math.exp(-dt * p.k);
      p.x += (tx - p.x) * k; p.y += (ty - p.y) * k;
      p.al = .55 + .45 * Math.sin(t * 5 + p.tw);
    } else {
      p.life += dt; p.vx *= Math.pow(.96, dt * 60); p.vy = p.vy * Math.pow(.96, dt * 60) + 22 * dt;
      p.x += p.vx * dt + Math.sin(t * 1.5 + p.tw) * .3; p.y += p.vy * dt;
      p.al = Math.max(0, 1 - p.life / p.fade);
      if (p.al <= 0) { TT.particles.splice(i, 1); continue; }
    }
    x.globalAlpha = p.al * (grow < 1 ? grow : 1);
    const s = p.sprite === FLAKE ? p.s : p.s * .7;
    x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.drawImage(p.sprite, -s / 2, -s / 2, s, s); x.restore();
  }
  x.globalAlpha = 1;
}

/* =========================================================
   MÀN HÌNH KHÓA
   ========================================================= */
let code = '', busy = false, errMsgTimer = 0;
const dots = [...document.querySelectorAll('#dots span')];
const lockMsg = $('#lockMsg');
function renderDots() { dots.forEach((d, i) => d.classList.toggle('on', i < code.length)); }
function press(k) {
  if (busy) return;
  if (k === 'del') { code = code.slice(0, -1); renderDots(); return; }
  if (code.length >= 4) return;
  code += k; renderDots();
  if (navigator.vibrate) navigator.vibrate(12);
  if (code.length === 4) { busy = true; setTimeout(check, 240); }
}
function check() {
  if (code === PASSWORD) return unlock();
  const box = $('#dots'); box.classList.add('shake', 'err');
  clearTimeout(errMsgTimer);
  lockMsg.textContent = 'Sai mật mã rồi, thử lại nha ❄️'; lockMsg.classList.add('err');
  if (navigator.vibrate) navigator.vibrate([80, 60, 80]);
  setTimeout(() => { box.classList.remove('shake', 'err'); code = ''; renderDots(); busy = false; }, 620);
  errMsgTimer = setTimeout(() => {
    if (!mainActive) { lockMsg.textContent = 'Nhập mật mã để mở món quà nhé 💝'; lockMsg.classList.remove('err'); }
  }, 2100);
}
function burst(cx, cy, n) {
  const cols = ['#ff4d79', '#ff8fab', '#ffd34d', '#ffffff', '#ff6b9a'];
  for (let i = 0; i < n; i++) {
    const a = rand(0, 6.28), sp = rand(120, 410), heart = Math.random() < .55;
    pushFx(fxFront, { type: heart ? 'heart' : 'flake', x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, drag: .95, g: 65, s: heart ? rand(8, 18) : rand(10, 22), color: cols[(Math.random() * cols.length) | 0], vr: rand(-4, 4), ph: rand(0, 6), life: 0, max: rand(1.0, 1.65) });
  }
}
function unlock() {
  clearTimeout(errMsgTimer);
  lockMsg.textContent = 'Mở khóa thành công! 🎄💖'; lockMsg.classList.remove('err');
  dots.forEach((d, i) => setTimeout(() => d.classList.add('ok'), i * 80));
  const pl = $('#padlock'); pl.classList.add('open');
  if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
  const r = pl.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  setTimeout(() => burst(cx, cy, 68), 320);
  setTimeout(() => { const lk = $('#lock'); if (lk) lk.classList.add('unlocking'); }, 540);
  setTimeout(() => openMain(cx, cy), 960);
}
function openMain(cx, cy) {
  const main = $('#main'); main.classList.add('show'); main.setAttribute('aria-hidden', 'false');
  mainActive = true;
  const R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 20;
  if (main.animate) main.animate([{ clipPath: `circle(0px at ${cx}px ${cy}px)` }, { clipPath: `circle(${R}px at ${cx}px ${cy}px)` }], { duration: 1250, easing: 'cubic-bezier(.35,0,.25,1)' });
  $('#flash').classList.add('go');
  const lock = $('#lock');
  if (lock) { lock.classList.add('gone'); setTimeout(() => lock.remove(), 1100); }
  setTimeout(() => startTitle(), 1150);
}
document.querySelectorAll('#keypad button').forEach(b => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('press'); press(b.dataset.k); });
  b.addEventListener('click', e => { if (e.detail === 0) press(b.dataset.k); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => b.classList.remove('press')));
});
addEventListener('keydown', e => {
  if (!document.getElementById('lock')) return;
  if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('del');
});
$('#main').addEventListener('pointerdown', e => {
  if (!mainActive) return;
  const cols = ['#ff4d79', '#ff8fab', '#ff6b9a', '#ffd34d'];
  for (let i = 0; i < 7; i++) pushFx(fxFront, { type: i % 3 ? 'heart' : 'flake', x: e.clientX, y: e.clientY, vx: rand(-60, 60), vy: rand(-140, -60), drag: .97, g: -10, s: rand(9, 17), color: cols[i % cols.length], vr: rand(-3, 3), ph: rand(0, 6), life: 0, max: rand(1.3, 2) });
});

/* =========================================================
   VÒNG LẶP
   ========================================================= */
let last = performance.now();
function loop(ts) {
  const dt = Math.min(.05, (ts - last) / 1000); last = ts; now = ts / 1000;
  updateSnow(dt, now);
  if (mainActive) { updateSky(dt, now); updateLights(now); updateSleighs(dt, now); updateTitle(dt, now); }
  requestAnimationFrame(loop);
}
function onResize() {
  const oldW = prevW;
  layout();
  const widthChanged = Math.abs(W - oldW) >= 24;
  prevW = W;
  initSnow();
  initSky(widthChanged);
  buildGroundDeco();
  const fontReady = document.fonts
    ? Promise.all([document.fonts.load('80px Chewy'), document.fonts.load('36px Coiny')]).catch(() => {})
    : Promise.resolve();
  fontReady.then(() => {
    const wasDone = TT.done, wasStarted = TT.started;
    if (wasStarted && !wasDone && !widthChanged && TT.ready) return;
    buildTitle();
    TT.ready = true;
    if (TT.pendingStart || (wasStarted && !wasDone)) startTitle();
  });
}
let rzT; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(onResize, 180); });

buildScene(); buildSleighs(); onResize();
requestAnimationFrame(loop);
window.CHRISTMAS_FX = {
  burst,
  pushFx,
  fxFront,
  modalOpen: false,
  isMainActive: () => mainActive,
  isTitleDone: () => TT.done
};
if ((location.hostname === '127.0.0.1' || location.hostname === 'localhost') && /[?&]open=1/.test(location.search)) {
  setTimeout(() => { code = PASSWORD; renderDots(); unlock(); }, 350);
}
