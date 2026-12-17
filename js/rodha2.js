/* Rodha 2: the cover comes alive (eyes follow you, the saw spins), and a short race with the real skins. */
import { scene, pic, ok, mix, clamp, rnd, calm } from './art.js';
const TAU = Math.PI * 2, { sin, cos, PI, min, max, abs, floor, hypot } = Math;

/* ---------- the saw, drawn once and then only turned ---------- */
function makeSaw(glow) {
  const S = 420, c0 = document.createElement('canvas'); c0.width = c0.height = S * 2; const c = c0.getContext('2d'); c.translate(S, S); c.scale(S / 1.1, S / 1.1);
  const n = 24, st = TAU / n, p = (r, a) => [cos(a) * r, sin(a) * r];
  c.beginPath();
  for (let i = 0; i < n; i++) { const a = i * st; c[i ? 'lineTo' : 'moveTo'](...p(1, a)); c.quadraticCurveTo(...p(.87, a + st * .3), ...p(.815, a + st * 1.06)); }
  c.closePath(); c.fillStyle = '#000';
  if (glow) { c.shadowColor = '#12d8ff'; c.shadowBlur = 30; c.fill(); c.fill(); c.shadowBlur = 10; c.fill(); }
  c.fill(); c.shadowBlur = 0;
  c.lineWidth = .12; c.strokeStyle = '#ff1207'; c.shadowColor = '#ff1207'; c.shadowBlur = glow ? 26 : 0; c.beginPath(); c.arc(0, 0, .595, 0, TAU); c.stroke(); c.shadowBlur = 0;
  c.fillStyle = '#071a33'; c.beginPath(); c.arc(0, 0, .32, 0, TAU); c.fill();
  for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#05e2ff' : '#1a9bff'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, .275, i * TAU / 8, (i + 1) * TAU / 8 + .01); c.fill(); }
  c.fillStyle = '#000'; c.beginPath(); c.arc(0, 0, .146, 0, TAU); c.fill(); c.fillStyle = '#05e2ff'; c.beginPath(); c.arc(0, 0, .045, 0, TAU); c.fill();
  return c0;
}
const putSaw = (c, img, x, y, r, a) => { c.save(); c.translate(x, y); c.rotate(a); c.drawImage(img, -r * 1.1, -r * 1.1, r * 2.2, r * 2.2); c.restore(); };

/* ---------- the cover ---------- */
const SIZES = {
  wide: { w: 1920, h: 1080, saw: [1031, 1062, 396, 367], patch: ['r2-patch', 579, 610], eyes: [[471, 700.5, 64, '#2bfa41'], [871, 537, 81, '#feed01'], [1372, 419, 105, '#19b5fd']] },
  tall: { w: 800, h: 1200, saw: [400, 1157, 287, 277], patch: ['r2-patch-tall', 76, 833], eyes: [[165.5, 726.5, 46.5, '#23fa44'], [393, 586, 56, '#feec01'], [635.5, 455.5, 66.5, '#1db7fd']] }
};
function cover(canvas) {
  const img = canvas.parentElement.querySelector('img'), saw = makeSaw(true), art = {}, look = [[.31, -.06], [.31, -.06], [.31, -.06]];
  const get = k => art[k] ||= pic(SIZES[k].patch[0]);
  scene(canvas, (c, W, H, t, dt, ptr) => {
    if (!ok(img)) return;
    const k = img.currentSrc.includes('tall') ? 'tall' : 'wide', d = SIZES[k], patch = get(k); if (!ok(patch)) return;
    const s = max(W / d.w, H / d.h); c.translate((W - d.w * s) * .5, (H - d.h * s) * .3); c.scale(s, s);
    c.drawImage(patch, d.patch[1], d.patch[2]);
    const [sx, sy, rx, ry] = d.saw; c.save(); c.translate(sx, sy); c.scale(1, ry / rx); putSaw(c, saw, 0, 0, rx, -t * .9); c.restore();
    const px = (ptr.x - (W - d.w * s) * .5) / s, py = (ptr.y - (H - d.h * s) * .3) / s;
    d.eyes.forEach(([x, y, r, col], i) => {
      let gx = .31, gy = -.06; const n = floor(t / 2.6 + i * .37), f = t / 2.6 + i * .37 - n;
      if (ptr.on) { const a = Math.atan2(py - y, px - x), q = min(.4, hypot(px - x, py - y) / r * .3); gx = cos(a) * q; gy = sin(a) * q; }
      else if (!calm && n % 2) { gx = (rnd(n + i * 9) - .5) * .7; gy = (rnd(n * 3 + i) - .5) * .5; }
      const l = look[i], e = 1 - Math.exp(-dt * 11); l[0] += (gx - l[0]) * e; l[1] += (gy - l[1]) * e;
      c.fillStyle = col; c.beginPath(); c.arc(x, y, r * .985, 0, TAU); c.fill();
      const shut = !calm && n % 3 === 1 && f < .09 ? .1 : 1;
      c.fillStyle = '#000'; c.beginPath(); c.ellipse(x + l[0] * r, y + l[1] * r, r * .49, r * .49 * shut, 0, 0, TAU); c.fill();
    });
  }, { pics: [img, get('wide'), get('tall')] });
}

/* ---------- the race ---------- */
const FACES = ['Big eye', 'Smile', 'Star', 'Sunglasses', 'In love', 'Excited', 'Sparkle', 'Robot', 'Angry', 'Dizzy', 'Maddy', 'Croco', 'Equal', 'Blank'];
const TINT = ['#ffe311', '#2bd5ff', '#37f04d', '#ff5a4f', '#ff8ad8', '#ffa531', '#c39bff', '#e8edf5', '#ff5a4f', '#37f04d', '#2bd5ff', '#37f04d', '#ffe311', '#ffffff'];
const R = .46, SPEED = 8, G = 45, JUMP = 15, FONT = '"Bagel Fat One","Arial Black",sans-serif';
const PLAN = 'saw gap saw high saw pad gap saw high saw gap saw pad saw high gap saw saw'.split(' ');

function makeCourse() {
  const segs = [{ a: -30, b: 0, y: 0 }], obs = []; let x = 13, y = 0;
  PLAN.forEach((k, i) => {
    if (k === 'gap' || k === 'pad') {
      const w = k === 'pad' ? 5.4 : 3; segs.at(-1).b = x; if (k === 'pad') obs.push({ k, a: x - 1.9, b: x - .5, x: x - 4, y });
      else obs.push({ k, a: x, b: x + w, x, y }); y = clamp(y + [.8, -.8, .6, -.9, .7][i % 5], -1, 1.2); segs.push({ a: x + w, b: 0, y }); x += w + 8.4;
    } else { obs.push({ k, x, y: k === 'saw' ? y : y + 3, r: k === 'saw' ? .95 : 1.05, a: x - 1, b: x + 1 }); x += 8.4; }
  });
  segs.at(-1).b = x + 60; return { segs, obs, end: x + 1 };
}

function race(root, play) {
  const canvas = root.querySelector('canvas'), picker = root.querySelector('.faces'), sheet = pic('r2-faces'), saw = makeSaw(false), course = makeCourse();
  let mine = 0, state = 'demo', clock = 0, cam = -4, bits = [], runs = 0, racers = [], asked = 0, lastCount = 0;
  const seg = x => course.segs.find(s => x >= s.a && x <= s.b);
  const others = () => { const o = []; let i = runs * 5 + 1; while (o.length < 3) { const f = i++ % 14; if (f !== mine && !o.includes(f)) o.push(f); } return o; };
  function line() { runs++; racers = [mine, ...others()].map((face, i) => ({ i, face, x: -i * 1.25, y: R, vy: 0, v: 0, top: SPEED * (i ? [1, .985, .975, .99][i] : 1), on: true, dead: 0, next: 0, plan: 0, spin: 0, trail: [], done: 0, slips: 0 })); bits = []; cam = -4; }
  const pop = (r, n = 14) => { for (let i = 0; i < n; i++) bits.push({ x: r.x, y: r.y, vx: (Math.random() - .5) * 12, vy: Math.random() * 11, c: TINT[r.face], s: .1 + Math.random() * .2, t: .8 }); };
  const hop = r => { if (r.on && !r.dead) { r.vy = JUMP; r.on = false; if (!r.i && state === 'run') play('jump'); return true; } };
  function fail(r) {
    pop(r); if (!r.i && state === 'run') play('die'); r.dead = .65; r.slips++;
    const o = course.obs.find(q => r.x < q.b + .6) || course.obs.at(-1); let x = o.x - 4.6; const s = seg(x); if (!s) x = course.segs.filter(q => q.b < x).at(-1).b - 2; r.back = min(x, r.x);
  }
  function think(r) {       // the other balls, and yours until you tap
    const o = course.obs[r.next]; if (!o) return; if (r.x > o.b + .3) { r.next++; r.plan = 0; return; }
    if (o.k === 'high' || o.k === 'pad') return;
    if (!r.plan) r.plan = Math.random() < (r.i ? .15 : .04) && r.slips < 4 ? .2 : o.k === 'saw' ? 1.9 + Math.random() * 1.6 : .3 + Math.random() * 1.5;
    if (r.x > o.x - r.plan && r.on) hop(r);
  }
  function step(dt) {
    clock += dt; const moving = state !== 'count';
    for (const r of racers) {
      if (r.dead) { r.dead -= dt; if (r.dead <= 0) { r.dead = 0; r.x = r.back; r.y = (seg(r.x)?.y ?? 0) + R; r.vy = 0; r.v = SPEED * .5; r.on = true; r.trail = []; r.next = course.obs.findIndex(o => r.x < o.b + .3); r.plan = 0; } continue; }
      if (moving) r.v = min(r.top, r.v + dt * 22); if (r.done) r.v = max(0, r.v - dt * (26 + r.i * 2));
      if (r.i || state === 'demo' || r.done) think(r); else if (asked > 0 && hop(r)) asked = 0;
      const was = r.y; r.vy -= G * dt; r.y += r.vy * dt; r.x += r.v * dt; r.spin += r.v * dt / R * .12;
      const s = seg(r.x); r.on = false;
      if (s && r.y <= s.y + R) { if (was >= s.y + R - .35) { r.y = s.y + R; r.vy = 0; r.on = true; } else if (r.y > s.y - .5) { fail(r); continue; } }
      if (r.y < -7) { fail(r); continue; }
      for (const o of course.obs) { if (abs(o.x - r.x) > 6) continue;
        if (o.k === 'pad' && r.on && r.x > o.a && r.x < o.b) { r.vy = 22; r.on = false; o.hit = clock; if (!r.i && state === 'run') play('jump'); }
        if (o.r && hypot(r.x - o.x, r.y - o.y) < o.r + R * .62) { fail(r); break; } }
      if (!r.done && r.x > course.end) { r.done = 1 + racers.filter(q => q.done).length; if (!r.i && state === 'run') { state = 'done'; clock = 0; play(r.done === 1 ? 'win' : 'coin'); if (r.done === 1) for (let n = 0; n < 4; n++) pop({ x: r.x + n * 2 - 2, y: 3, face: n }, 16); } }
    }
    asked -= dt; if (state === 'demo' && racers.every(r => r.done && !r.v)) line();
    if (state === 'count' && clock > 2.1) { state = 'run'; clock = 0; }
  }
  function go() { if (state === 'run') { asked = .13; return; } if (state === 'count' || (state === 'done' && clock < .7)) return; line(); state = 'count'; clock = 0; lastCount = 0; play('click'); api.go(); }

  /* a ball with its skin. r is in pixels */
  const ball = (c, x, y, r, face, tilt = 0) => { c.save(); c.translate(x, y); c.rotate(tilt); c.fillStyle = TINT[face]; c.beginPath(); c.arc(0, 0, r * .99, 0, TAU); c.fill(); const k = r / 43.9, cy = face > 9 && face < 13 ? 92.75 : 86; if (ok(sheet)) c.drawImage(sheet, face % 7 * 160, floor(face / 7) * 160, 160, 160, -79.75 * k, -cy * k, 160 * k, 160 * k); c.restore(); };
  let acc = 0;
  const api = scene(canvas, (c, W, H, t, dt) => {
    for (acc += dt; acc > 0; acc -= 1 / 120) step(1 / 120);
    const me = racers[0], u = min(H / 9.6, W / 13.5), base = H * .68; cam += (me.x - cam) * (1 - Math.exp(-dt * 9)); const X = x => (x - cam) * u + W * (W < 700 ? .2 : .3), Y = y => base - y * u;
    /* the game's glowing background */
    c.fillStyle = '#3a04b4'; c.fillRect(0, 0, W, H);
    const bx = W * (.46 + sin(t * .3) * .03), by = H * .45, br = max(W * .5, H * .9); c.save(); c.translate(bx, by); c.scale(1, min(1, H / br * .85)); const g = c.createRadialGradient(0, 0, 0, 0, 0, br);
    [[0, '#ffffff'], [.14, '#e4ffff'], [.34, '#33f3f2'], [.46, '#22eff3'], [.6, '#a9ecff'], [.72, '#a99bff'], [.86, '#4a6fe0'], [1, 'rgba(58,4,180,0)']].forEach(q => g.addColorStop(...q)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, br, 0, TAU); c.fill(); c.restore();
    for (let i = 0; i < 34; i++) { const z = .12 + rnd(i) * .3, x = ((rnd(i + 50) * W * 1.2 - cam * u * z) % (W * 1.2) + W * 1.2) % (W * 1.2) - W * .1, y = rnd(i + 90) * H; c.globalAlpha = .75; c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 1.5 + z * 7, 0, TAU); i % 3 ? c.fill() : c.stroke(); } c.globalAlpha = 1;
    /* the big word in the back */
    const count = state === 'count' ? (clock < 2.1 ? String(3 - floor(clock / .7)) : '') : '', place = state === 'run' ? 1 + racers.filter(r => r.i && (r.done || r.x > me.x)).length : me.done;
    const nth = n => n + ['', 'st', 'nd', 'rd', 'th'][n], word = state === 'demo' ? 'TAP TO RACE' : state === 'count' ? count : state === 'done' ? (me.done === 1 ? 'YOU WON!' : nth(me.done) + ' PLACE') : clock < .6 ? 'GO!' : nth(place);
    if (count && count !== lastCount) { lastCount = count; play('click'); }
    let fs = min(H * .3, W * .15); if (state === 'count') fs *= 1.35 - (clock % .7) * .5; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${fs}px ${FONT}`; c.fillStyle = state === 'run' && clock > .6 ? 'rgba(24,10,92,.2)' : '#180a5c'; c.fillText(word, W / 2, H * .27);
    if (state === 'done') { c.font = `${max(19, fs * .24)}px ${FONT}`; c.fillText('Tap to race again', W / 2, H * .27 + fs * .72); }
    /* saws behind the floor */
    for (const o of course.obs) { const x = X(o.x); if (x < -u * 6 || x > W + u * 6) continue;
      if (o.k === 'high') { c.strokeStyle = 'rgba(20,20,40,.28)'; c.lineWidth = u * .09; for (const q of [-.1, .1]) { c.beginPath(); c.moveTo(x + q * u, 0); c.lineTo(x + q * u, Y(o.y)); c.stroke(); } }
      if (o.r) putSaw(c, saw, x, Y(o.y), o.r * u, (o.k === 'high' ? 1 : -1) * t * 4.5);
      if (o.k === 'pad') { const up = clamp(1 - (clock - (o.hit ?? -9)) * 4) * .5, w = (o.b - o.a) * u, px = X(o.a), py = Y(o.y + .22 + up); const gg = c.createLinearGradient(0, py - u * 1.5, 0, py); gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(1, 'rgba(255,255,255,.85)'); c.fillStyle = gg; c.beginPath(); c.moveTo(px, py); c.lineTo(px - u * .3, py - u * 1.5); c.lineTo(px + w + u * .3, py - u * 1.5); c.lineTo(px + w, py); c.fill(); c.fillStyle = '#141414'; c.beginPath(); c.roundRect(px, py, w, u * .26 + up * u, u * .1); c.fill(); } }
    for (const s of course.segs) { const a = max(-40, X(s.a)), b = min(W + 40, X(s.b)); if (b < -30 || a > W + 30) continue; const y = Y(s.y); c.fillStyle = 'rgba(40,40,90,.35)'; c.fillRect(a, y + u * .2, b - a, u * .24); c.fillStyle = '#141414'; c.fillRect(a, y, b - a, u * .24); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(a, y - 1, b - a, max(1.5, u * .035)); }
    /* finish */
    { const x = X(course.end), q = u * .34; if (x < W + 60 && x > -80) { const gy = Y(course.segs.at(-1).y); for (let i = 0; i < 2; i++) for (let j = 0; j < floor(gy / q) + 1; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : '#141414'; c.fillRect(x + i * q, gy - (j + 1) * q, q + .5, q + .5); } } }
    /* racers, yours on top */
    for (const r of [...racers].reverse()) {
      if (!r.dead && dt) { r.trail.push([r.x, r.y]); if (r.trail.length > 16) r.trail.shift(); } const n = r.trail.length;
      if (n > 2 && !r.dead) { c.fillStyle = TINT[r.face]; c.globalAlpha = .6; c.beginPath(); r.trail.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](X(x), Y(y) - u * R * .62 * i / n)); for (let i = n - 1; i >= 0; i--) c.lineTo(X(r.trail[i][0]), Y(r.trail[i][1]) + u * R * .62 * i / n); c.fill(); c.globalAlpha = 1; }
      if (!r.dead) ball(c, X(r.x), Y(r.y), u * (r.i ? R : R * 1.12), r.face, r.on ? sin(r.spin * 5) * .12 : clamp(-r.vy * .022, -.35, .35));
    }
    if (!me.dead && state !== 'demo') { const x = X(me.x), y = Y(me.y + 1.25) + sin(t * 8) * 2; c.fillStyle = '#180a5c'; c.beginPath(); c.moveTo(x - u * .2, y - u * .26); c.lineTo(x + u * .2, y - u * .26); c.lineTo(x, y); c.fill(); }
    bits = bits.filter(b => (b.t -= dt) > 0); for (const b of bits) { b.vy -= 26 * dt; b.x += b.vx * dt; b.y += b.vy * dt; c.globalAlpha = min(1, b.t * 3); c.fillStyle = b.c; c.beginPath(); c.arc(X(b.x), Y(b.y), b.s * u, 0, TAU); c.fill(); } c.globalAlpha = 1;
    /* how far everybody is */
    const pw = min(W * .7, 620), x0 = (W - pw) / 2, py = H - 30; c.fillStyle = '#141414'; c.beginPath(); c.roundRect(x0, py - 3, pw, 6, 3); c.fill(); for (const r of [...racers].reverse()) ball(c, x0 + clamp(r.x / course.end) * pw, py, r.i ? 10 : 14, r.face);
  }, { still: 2, pics: [sheet] });

  picker.append(...FACES.map((name, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', !i); b.style.cssText = `--c:${TINT[i]};--x:${i % 7};--y:${floor(i / 7)}`; if (i > 9 && i < 13) b.className = 'low'; b.addEventListener('click', () => { mine = i; for (const q of picker.children) q.setAttribute('aria-pressed', q === b); const twin = racers.find(r => r.i && r.face === i); if (twin) twin.face = racers[0].face; racers[0].face = i; play('coin'); api.paint(); }); return b; }));
  canvas.addEventListener('pointerdown', e => { if (e.button) return; if (e.pointerType === 'mouse') go(); else if (state === 'run') asked = .13; });
  canvas.addEventListener('click', e => { if (e.pointerType !== 'mouse' && state !== 'run') go(); });
  canvas.addEventListener('keydown', e => { if ([' ', 'Enter', 'ArrowUp', 'w'].includes(e.key) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); if (!e.repeat) go(); } });
  line(); if (calm) for (const r of racers) r.x += 6;
  return { get state() { return state; }, racers: () => racers, course, go };
}

export function startRodha2(play) { cover(document.querySelector('#rodha-2 .live')); return race(document.querySelector('#race'), play); }
