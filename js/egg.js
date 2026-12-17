/* Eggcident: two birds, one stick, one egg. A small level with real physics. It plays itself until you take over. */
import { scene, pic, ok, mix, clamp, rnd, calm } from './art.js';
const TAU = Math.PI * 2, { sin, cos, min, max, abs, floor, hypot, atan2 } = Math;
const G = 25, GAP = 5, TOP = 4.6, INK = '#141414', FONT = '"Bagel Fat One","Arial Black",sans-serif';

/* y grows down, 0 is the normal floor. Every solid is a convex shape */
const box = (x, y, w, h = 1.5) => ({ p: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], box: [x, y, w, h] });
const LEVEL = [box(-8, 0, 10), box(2.35, 0, 1.5), box(4.2, 0, 8), { p: [[5.6, 0], [8.1, -.85], [10.6, 0]] }, box(12.5, .95, 1.4), box(14.2, .95, 1.4), box(15.9, 0, 6), box(22.2, -.8, 3.4, 2.3), box(25.9, 0, 12)];
const NEST = 31.4, WALLS = [-7.6, 37.5], CHECK = [-2.5, 7, 18.6];

/* closest point of a shape, and whether we are inside it */
function touch(p, x, y) {
  let best = 1e9, bx = 0, by = 0, inside = true;
  for (let i = 0; i < p.length; i++) { const [ax, ay] = p[i], [cx, cy] = p[(i + 1) % p.length], ex = cx - ax, ey = cy - ay, k = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)), qx = ax + ex * k, qy = ay + ey * k, d = hypot(x - qx, y - qy); if (ex * (y - ay) - ey * (x - ax) < 0) inside = false; if (d < best) { best = d; bx = qx; by = qy; } }
  return { d: best, x: bx, y: by, inside };
}

export function startEgg(root, play) {
  const canvas = root.querySelector('canvas'), art = { c1: pic('egg-cloud1'), c2: pic('egg-cloud2'), c3: pic('egg-cloud3'), nest: pic('egg-nest'), egg: pic('egg'), sign: pic('egg-sign') };
  let birds, egg, human = false, state = 'go', wait = 0, start = 0, cam = -2, stuck = 0, far = 0, bits = [], clock = 0, mood = 0, tries = 0; const held = { left: 0, right: 0 };
  function reset(from = 0) {
    start = from; const x = CHECK[from]; birds = [0, 1].map(i => ({ x: x + (i ? GAP / 2 : -GAP / 2), y: -2 - i * .4, vx: 0, vy: 0, a: 0, on: 0, plan: 0, squash: 0 }));
    egg = { x, y: -4.2, vx: 0, vy: 0, a: 0, va: 0, held: false, crack: 0 }; state = 'go'; wait = 0; stuck = 0; far = -99;
  }
  const say = n => human && play(n);
  function hop(i) { const b = birds[i]; if (state === 'go' && b.on > 0) { b.vy = -8.9; b.on = 0; b.squash = -.22; say('jump'); } }
  function lose() { if (state !== 'go') return; state = 'lost'; wait = 1.5; egg.crack = 1; tries++; say('die'); for (let i = 0; i < 12; i++) bits.push({ x: egg.x, y: egg.y, vx: (Math.random() - .5) * 8, vy: -Math.random() * 7, c: i % 3 ? '#fff' : '#ffd23e', t: .9, s: .08 + Math.random() * .14 }); }
  function win() { state = 'won'; wait = human ? 3.2 : 2.6; egg.t = 0; egg.from = [egg.x, egg.y, egg.a]; say('win'); for (let i = 0; i < 46; i++) bits.push({ x: NEST + (Math.random() - .5) * 3, y: -1.6, vx: (Math.random() - .5) * 13, vy: -5 - Math.random() * 11, c: ['#ff4f7b', '#ffe23e', '#7be04a', '#3f6cff', '#ffa12e'][i % 5], t: 2, s: .1 + Math.random() * .14 }); }
  const take = () => { if (!human) { human = true; reset(0); } };

  function pilot() {        // the demo: roll right, hop when something is in the way
    for (const b of birds) { const wall = LEVEL.some(s => s.box && b.x + .3 < s.box[0] && b.x + 1.35 > s.box[0] && s.box[1] < b.y + .55); b.plan = wall && b.on > 0 ? b.plan + 1 : 0; if (b.plan > 12) { hop(birds.indexOf(b)); b.plan = 0; } }
    return .8;
  }
  function step(dt) {
    clock += dt; const go = state !== 'go' ? 0 : human ? held.right - held.left : pilot();
    for (const b of birds) {
      b.vy += G * dt; const want = go * TOP, rate = b.on > 0 ? (go ? 20 : 12) : 6; b.vx += clamp(want - b.vx, -rate * dt, rate * dt); b.on -= dt; b.squash *= 1 - 9 * dt;
    }
    /* the stick keeps them the same distance apart */
    const [p, q] = birds; let dx = q.x - p.x, dy = q.y - p.y, d = hypot(dx, dy), nx = dx / d, ny = dy / d; const rv = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny, j = (rv + (d - GAP) * 18) / 2; p.vx += nx * j; p.vy += ny * j; q.vx -= nx * j; q.vy -= ny * j;
    for (const b of birds) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.vx * dt;
      for (const s of LEVEL) { const t = touch(s.p, b.x, b.y); if (t.d >= 1 && !t.inside) continue; let mx = b.x - t.x, my = b.y - t.y; const m = hypot(mx, my) || 1; mx /= m; my /= m; if (t.inside) { mx = -mx; my = -my; } b.x = t.x + mx; b.y = t.y + my; const vn = b.vx * mx + b.vy * my; if (vn < 0) { if (vn < -5) b.squash = .2; b.vx -= mx * vn; b.vy -= my * vn; } if (my < -.5) b.on = .07; }
      if (b.x < WALLS[0]) { b.x = WALLS[0]; b.vx = max(0, b.vx); } if (b.x > WALLS[1]) { b.x = WALLS[1]; b.vx = min(0, b.vx); }
    }
    dx = q.x - p.x; dy = q.y - p.y; d = hypot(dx, dy); nx = dx / d; ny = dy / d;
    if (state === 'go') {
      egg.vy += G * dt; const ux = ny, uy = -nx;            // "up" from the stick
      egg.x += egg.vx * dt; egg.y += egg.vy * dt; const k = (egg.x - p.x) * nx + (egg.y - p.y) * ny, h = (egg.x - p.x) * ux + (egg.y - p.y) * uy; egg.held = false; const th = egg.a - atan2(ny, nx), up = hypot(.86 * cos(th), .52 * sin(th));   // how tall the egg stands, upright or tipped over
      if (h < up && h > -.35 && k > .7 && k < GAP - .7) {
        const f = k / GAP, sx = mix(p.vx, q.vx, f), sy = mix(p.vy, q.vy, f), vn = (egg.vx - sx) * ux + (egg.vy - sy) * uy; egg.x += ux * (up - h); egg.y += uy * (up - h); if (vn < 0) { egg.vx -= ux * vn; egg.vy -= uy * vn; }
        let vt = (egg.vx - sx) * nx + (egg.vy - sy) * ny; const nv = vt * (1 - 1.6 * dt) + (GAP / 2 - k) * 3.2 * dt; egg.vx += nx * (nv - vt); egg.vy += ny * (nv - vt); egg.held = true; vt = nv;
        egg.va += ((atan2(ny, nx) + vt * .2 - egg.a) * 90 - egg.va * 5) * dt;
      } else egg.va += (egg.vx * .25 - egg.va * .6) * dt;
      egg.a += egg.va * dt;
      for (const b of birds) { const ex = egg.x - b.x, ey = egg.y - b.y, m = hypot(ex, ey); if (m < 1.5) { const ax = ex / m, ay = ey / m, vn = (egg.vx - b.vx) * ax + (egg.vy - b.vy) * ay; egg.x = b.x + ax * 1.5; egg.y = b.y + ay * 1.5; if (vn < 0) { egg.vx -= ax * vn * 1.35; egg.vy -= ay * vn * 1.35; if (vn < -1) egg.va += clamp(-vn * ax * .8, -5, 5); } } }
      if (LEVEL.some(s => { const t = touch(s.p, egg.x, egg.y); return t.inside || t.d < .5; }) || egg.y > 6) lose();
      const mid = (p.x + q.x) / 2; if (abs(egg.x - NEST) < .7 && egg.held) win();
      if (!human) { stuck += dt; if (mid > far + .4) { far = mid; stuck = 0; } if (stuck > 5) reset(0); } else if (p.y > 8 || q.y > 8) lose();
    } else {
      wait -= dt; if (state === 'won') egg.t = min(1, egg.t + dt * 1.7); else if (egg.y < 7 && !LEVEL.some(s => touch(s.p, egg.x, egg.y).d < .5)) egg.y += 6 * dt;
      if (state === 'won' && birds.some(b => b.on > 0) && human) for (const b of birds) if (b.on > 0 && Math.random() < .02) b.vy = -5;
      if (wait <= 0) { const c = state === 'won' ? 0 : CHECK.filter(x => x < (p.x + q.x) / 2 - 1).length - 1; if (state === 'won') human = false; reset(max(0, c)); if (!human) held.left = held.right = 0; }
    }
  }

  const spikes = (c, r) => { c.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, k = i % 2 ? r * .87 : r * 1.03; c[i ? 'lineTo' : 'moveTo'](cos(a) * k, sin(a) * k); } c.closePath(); c.fill(); };
  let acc = 0, view = { X: x => x, u: 1 };
  const api = scene(canvas, (c, W, H, t, dt) => {
    for (acc += dt; acc > 0; acc -= 1 / 180) step(1 / 180);
    const u = min(H / 8.6, W / 13.5), half = W / u / 2, mid = (birds[0].x + birds[1].x) / 2 + 1.2; cam += (clamp(mid, -8.5 + half, 38.5 - half) - cam) * (1 - Math.exp(-dt * 5)); if (half * 2 > 47) cam = 15; const X = x => (x - cam) * u + W / 2, Y = y => H * .7 + y * u; view = { X, Y, u };
    const cloud = (i, x, y, w, z) => { if (!ok(i)) return; const span = W + w * u * 1.4, px = ((x * u - cam * u * z) % span + span) % span - w * u * .7; c.drawImage(i, px - w * u / 2, y, w * u, w * u * i.naturalHeight / i.naturalWidth); };
    cloud(art.c3, 4 + t * .12, H * .04, 4, .1); cloud(art.c3, 19 + t * .16, H * .15, 3, .14); cloud(art.c1, 8, H * .42, 14, .22); cloud(art.c2, 25, H * .4, 15, .22); cloud(art.c1, 18, H * .6, 17, .34); cloud(art.c2, 0, H * .64, 17, .34);
    const fade = c.createLinearGradient(0, H * .8, 0, H); fade.addColorStop(0, '#adf6fb00'); fade.addColorStop(1, '#adf6fb'); c.fillStyle = fade; c.fillRect(0, H * .8, W, H * .2 + 1);
    c.lineJoin = c.lineCap = 'round'; const lw = max(2, u * .075);
    if (ok(art.sign)) { const w = 2.9 * u, h = w * 159 / 201; c.drawImage(art.sign, X(-6.6), Y(0) - h, w, h); }
    c.lineWidth = lw; c.strokeStyle = INK; c.fillStyle = '#fff';
    for (const s of LEVEL) { if (s.box) { const [x, y, w, h] = s.box; if (X(x + w) < -9 || X(x) > W + 9) continue; c.beginPath(); c.roundRect(X(x), Y(y), w * u, h * u, u * .2); } else { c.beginPath(); s.p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); c.closePath(); } c.fill(); c.stroke(); }
    const drawEgg = (x, y, a, s = 1) => { if (!ok(art.egg)) return; c.save(); c.translate(X(x), Y(y)); c.rotate(a); c.drawImage(art.egg, -.5 * u * s, -.86 * u * s, 1 * u * s, 1.675 * u * s); if (egg.crack) { c.lineWidth = lw; c.beginPath(); [[-.4, .05], [-.2, -.15], [-.05, .12], [.14, -.14], [.28, .08], [.4, -.06]].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * u, y * u)); c.stroke(); } c.restore(); };
    let ex = egg.x, ey = egg.y, ea = egg.a; if (state === 'won') { const k = egg.t; ex = mix(egg.from[0], NEST, k); ey = mix(egg.from[1], -.92, k) - sin(k * Math.PI) * 1.6; ea = mix(egg.from[2], TAU, k); }
    /* nest: the egg sits behind its front */
    const nw = 4.4, nh = nw * 119 / 531, inNest = state === 'won' && egg.t > .5; if (inNest) drawEgg(ex, ey, ea, .9); if (ok(art.nest)) c.drawImage(art.nest, X(NEST - nw / 2), Y(-nh) + lw * .4, nw * u, nh * u);
    const [p, q] = birds, ang = atan2(q.y - p.y, q.x - p.x); if (state === 'go' && human) { const worry = !egg.held || abs(egg.va) > 2.5; mood = worry ? 1 : max(0, mood - dt * 2); }
    c.strokeStyle = '#000'; c.lineWidth = u * .17; c.beginPath(); c.moveTo(X(p.x + cos(ang) * 1.15), Y(p.y + sin(ang) * 1.15)); c.lineTo(X(q.x - cos(ang) * 1.15), Y(q.y - sin(ang) * 1.15)); c.stroke();
    if (!inNest) drawEgg(ex, ey, ea);
    birds.forEach((b, i) => {
      const s = clamp(b.squash, -.25, .25); c.save(); c.translate(X(b.x), Y(b.y + s * .6)); c.scale(1 + s, 1 - s); c.fillStyle = '#000'; c.save(); c.rotate(b.a); spikes(c, u); c.restore();
      const look = atan2(ey - b.y, ex - b.x), wide = state === 'lost' || (mood > .3) ? 1.16 : 1, happy = state === 'won', ox = (i ? -.1 : .16) * u, oy = -.12 * u, R = .46 * u * wide;
      if (happy) { c.strokeStyle = '#fff'; c.lineWidth = u * .16; c.beginPath(); c.arc(ox, oy + u * .12, u * .3, Math.PI * 1.1, TAU * .95); c.stroke(); }
      else { c.fillStyle = '#fff'; c.beginPath(); c.arc(ox, oy, R, 0, TAU); c.fill(); const blink = (t + i * 1.7) % 4.1 < .12 ? .12 : 1; c.fillStyle = '#000'; c.beginPath(); c.ellipse(ox + cos(look) * R * .3, oy + sin(look) * R * .3, R * .64 / wide ** 2, R * .64 * blink / wide ** 2, 0, 0, TAU); c.fill(); if (blink < 1) { c.fillRect(ox - R, oy - R, R * 2, R * .8); c.fillRect(ox - R, oy + R * .25, R * 2, R); } }
      const ha = i ? ang + Math.PI : ang; c.rotate(0); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = lw * .8; const hx = cos(ha) * 1.02 * u, hy = sin(ha) * 1.02 * u; c.beginPath(); c.moveTo(hx, hy); c.arc(hx, hy, u * .28, ha + .38, ha - .38 + TAU); c.closePath(); c.fill(); c.stroke(); c.restore();
    });
    bits = bits.filter(b => (b.t -= dt) > 0); for (const b of bits) { b.vy += G * .7 * dt; b.x += b.vx * dt; b.y += b.vy * dt; c.fillStyle = b.c; c.globalAlpha = min(1, b.t * 3); c.beginPath(); c.arc(X(b.x), Y(b.y), b.s * u, 0, TAU); c.fill(); } c.globalAlpha = 1;
    const word = state === 'lost' ? 'Eggcident!' : state === 'won' ? 'Nested!' : ''; if (word) { const fs = min(u * 1.7, W * .13), k = min(1, (state === 'won' ? (human ? 3.2 : 2.6) - wait : 1.5 - wait) * 6); c.save(); c.translate(W / 2, H * .2); c.rotate(-.04); c.scale(.6 + k * .4, .6 + k * .4); c.font = `${fs}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; for (const [w, col] of [[.5, '#3f6cff'], [.4, '#ff4f7b'], [.3, '#ffa12e'], [.2, '#ffe23e'], [.1, '#fff']]) { c.strokeStyle = col; c.lineWidth = fs * w; c.strokeText(word, 0, 0); } c.fillStyle = INK; c.fillText(word, 0, 0); c.restore(); }
  }, { still: 1, pics: Object.values(art) });

  /* controls: buttons, keys, or tap a bird */
  for (const b of root.querySelectorAll('[data-roll]')) { const k = b.dataset.roll, on = e => { e.preventDefault?.(); take(); api.go(); held[k] = 1; b.setPointerCapture?.(e.pointerId); }, off = () => held[k] = 0; b.addEventListener('pointerdown', on); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, off); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); take(); api.go(); held[k] = 1; } }); b.addEventListener('keyup', off); b.addEventListener('blur', off); }
  const press = i => { take(); api.go(); hop(i); };
  for (const b of root.querySelectorAll('[data-hop]')) { let byHand = 0; b.addEventListener('pointerdown', () => { byHand = 1; press(+b.dataset.hop); }); b.addEventListener('click', () => { if (!byHand) press(+b.dataset.hop); byHand = 0; }); }
  canvas.addEventListener('pointerdown', e => { if (e.button || e.pointerType === 'touch') return; tap(e); }); canvas.addEventListener('click', e => { if (e.pointerType === 'touch') tap(e); });
  const tap = e => { const x = e.clientX - canvas.getBoundingClientRect().left; press(abs(x - view.X(birds[0].x)) < abs(x - view.X(birds[1].x)) ? 0 : 1); };
  const keys = { ArrowLeft: 'left', ArrowRight: 'right', a: 'left', d: 'right' };
  root.addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = keys[e.key]; if (k) { e.preventDefault(); take(); api.go(); held[k] = 1; } else if ((e.key === 'q' || e.key === 'w') && !e.repeat) press(e.key === 'q' ? 0 : 1); });
  root.addEventListener('keyup', e => { const k = keys[e.key]; if (k) held[k] = 0; }); canvas.addEventListener('blur', () => held.left = held.right = 0);
  reset(0); if (calm) for (let i = 0; i < 200; i++) step(1 / 180);
  return { look: () => ({ state, human, x: birds[0].x, egg: [egg.x, egg.y], held: egg.held, tries }), step, birds: () => birds };
}
