// The opening level. The letters of the name are the ground: each line of text
// becomes a height map, and the ball rolls over whatever the letters look like.
const INK = '#141414', RED = '#ff2a1f', SHADE = '#e6b400';
const LINES = ['ANUJ', 'MISHRA'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function startHero({ hero, canvas, hud, onWin, play }) {
  const ctx = canvas.getContext('2d');
  const keys = { left: false, right: false };
  let W = 0, H = 0, fs = 100, r = 14, lines = [], coins = [], saw, turret, door;
  let ball, bullets = [], bits = [], trail = [];
  let human = false, deaths = 0, got = 0, won = 0, time = 0, shot = 0, shake = 0;
  let visible = true, stuck = 0, touchDir = 0;

  /* ---------- level ---------- */
  function layout() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pad = Math.max(16, W * .045), wide = W > 760;
    const font = s => `${s}px "Bagel Fat One", "Arial Black", sans-serif`;
    ctx.font = font(100);
    const unit = ctx.measureText(LINES[1]).width / 100;
    // As wide as the screen allows, but always leaving room for the text below.
    const foot = hero.querySelector('.intro').offsetHeight + 30;
    // Wide screens: one size. Tall screens: ANUJ grows until it nearly fills the width.
    const first = ctx.measureText(LINES[0]).width / 100; let grow = 1;
    fs = (W - pad * 2) / unit;
    for (let i = 0; i < 4; i++) {
      r = clamp(fs * .1, 11, 25); if (!wide) grow = (W - pad * 2 - r * 5) / first / fs;
      fs = Math.min(fs, (H - foot - 84 - r * 3.6) / (.735 * grow + .25 * grow + .735));
    }
    ctx.font = font(fs);
    const cap = ctx.measureText('H').actualBoundingBoxAscent;
    const gap = cap * grow * .34 + r * 1.2, used = cap * (1 + grow) + gap;
    const top = 84 + r * 2.4 + Math.max(0, (H - foot - 84 - r * 2.4 - used) * .4);
    lines = LINES.map((text, i) => {
      const size = i ? fs : fs * grow, high = i ? cap : cap * grow, base = top + cap * grow + i * (gap + cap);
      ctx.font = font(size);
      let x = pad; const letters = [];
      for (const ch of text) { const w = ctx.measureText(ch).width; letters.push({ ch, x, w, oy: 0, vy: 0 }); x += w; }
      return { base, size, top: base - high, x0: pad, x1: x, letters, cap: high, map: heightMap(letters, x, base, font(size)) };
    });
    const at = (l, i) => lines[l].letters[i].x + lines[l].letters[i].w / 2;
    coins = [[0, 2], [1, 5], [1, 3]].map(([l, i], n) => ({ x: at(l, i), y: lines[l].top - r * (l ? 2.5 : 1.9), got: false, n }));
    saw = { x: at(1, 1), a: at(1, 1), b: at(1, 2), y: lines[1].top, r: r * 1.05, d: 1, spin: 0 };
    const tx = Math.min(W - pad - r * 2, Math.max(lines[0].x1 + r * 7, W * .84));
    turret = { x: tx, y: wide ? top - r * .6 : Math.max(72 + r * 1.8, top - r * 5), aim: Math.PI };
    door = { x: at(1, 0) - lines[1].letters[0].w * .12, y: lines[1].top, w: r * 2.5, h: r * 3.5 };
    bullets = []; got = 0; spawn();
  }

  // Reads the real pixels of the text to find the top edge at every column.
  function heightMap(letters, right, base, font) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(right) + 4; c.height = Math.ceil(base) + 8;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.font = font; for (const l of letters) g.fillText(l.ch, l.x, base);
    const d = g.getImageData(0, 0, c.width, c.height).data, map = new Float32Array(c.width).fill(Infinity);
    for (let x = 0; x < c.width; x++) for (let y = 0; y < c.height; y++) if (d[(y * c.width + x) * 4 + 3] > 120) { map[x] = y; break; }
    return map;
  }

  // Height of the ball's centre when it rests on a line at x.
  function rest(line, x) {
    let best = Infinity;
    for (let dx = -r * .9; dx <= r * .9; dx += 2) {
      const t = line.map[Math.round(x + dx)];
      if (t !== undefined && t < Infinity) best = Math.min(best, t - Math.sqrt(r * r - dx * dx));
    }
    return best;
  }
  const letterAt = (line, x) => line.letters.find(l => x >= l.x && x < l.x + l.w);

  function spawn() {
    const l = lines[0], x = l.letters[0].x + l.letters[0].w / 2;
    ball = { x, y: rest(l, x) - fs * .5, vx: 0, vy: 0, sx: 1, jumps: 0, line: null, face: 1, blocked: false };
    trail = []; stuck = 0;
  }

  /* ---------- play ---------- */
  function jump() {
    if (won || ball.jumps >= 2) return;
    ball.vy = -Math.sqrt(2 * gravity() * Math.max(lines[0].cap * .42, r * 3.4) * (ball.jumps ? .85 : 1));
    ball.jumps++; ball.line = null; ball.sx = .72;
    puff(ball.x, ball.y + r, 5, '#fff'); if (human) play('jump');
  }
  const gravity = () => fs * 11;

  function die() {
    burst(ball.x, ball.y, 22); shake = 10;
    if (human) { deaths++; play('die'); say(); }
    bullets = []; spawn();
  }
  function say() {
    if (!human) return;
    hud.textContent = `Stars ${got}/3` + (deaths ? `, popped ${deaths} ${deaths === 1 ? 'time' : 'times'}` : '');
  }
  function win() {
    won = 1; burst(door.x, door.y - door.h / 2, 46, ['#fff', RED, INK, '#19c8ff', '#ff4fa3']);
    if (human) { hud.textContent = got === 3 ? 'All 3 stars. Perfect run!' : `Level complete with ${got}/3 stars`; play('win'); }
    setTimeout(() => { const h = human; won = 0; got = 0; coins.forEach(c => c.got = false); spawn(); if (h) { say(); onWin(); } }, 1100);
  }

  const puff = (x, y, n, c) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - .5) * 90, vy: -Math.random() * 60, s: r * (.15 + Math.random() * .22), life: .45, c, round: 1 }); };
  function burst(x, y, n, cols = [INK, '#fff', RED]) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = fs * (.6 + Math.random() * 2.2); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - fs, s: r * (.2 + Math.random() * .4), life: 1, c: cols[i % cols.length], g: 1 }); }
  }

  // Until someone presses a key, the ball plays by itself.
  function autopilot(dt) {
    if (ball.line) ball.way = ball.line === lines[1] ? -1 : 1;
    const dir = ball.way || 1, ahead = (saw.x - ball.x) * dir;
    const sawNear = ball.line === lines[1] && ahead > 0 && ahead < r * 4.2;
    const shotNear = bullets.some(b => Math.hypot(b.x - ball.x, b.y - ball.y) < r * 6 && Math.abs(b.y - ball.y) < r * 2.4);
    stuck = Math.abs(ball.vx) < 12 ? stuck + dt : 0;
    if (ball.line && (ball.blocked || sawNear || shotNear || stuck > .5)) jump();
    else if (!ball.line && ball.blocked && ball.vy > -fs * .4 && ball.jumps < 2) jump();
    return dir;
  }

  function step(dt) {
    time += dt; shake *= .86;
    saw.x += saw.d * fs * .32 * dt; if (saw.x > saw.b) saw.d = -1; if (saw.x < saw.a) saw.d = 1;
    saw.spin += dt * 9 * saw.d;
    turret.aim = Math.atan2(ball.y - turret.y, ball.x - turret.x);
    for (const l of lines) for (const c of l.letters) { c.vy += (-c.oy * 260 - c.vy * 15) * dt; c.oy += c.vy * dt; }
    for (const p of bits) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += gravity() * .5 * dt; }
    bits = bits.filter(p => p.life > 0);
    if (won) return;

    const dir = human ? (keys.right - keys.left) || touchDir : autopilot(dt);
    const max = fs * (human ? 1.75 : 1.25);
    ball.vx += (dir * max - ball.vx) * Math.min(1, dt * (ball.line ? 11 : 6));
    if (dir) ball.face = dir;

    // sideways: climb gentle curves, stop at walls
    const oldX = ball.x, nx = clamp(ball.x + ball.vx * dt, r, W > 760 ? W - r : lines[1].x1 - r * 1.6), dx = Math.abs(nx - oldX);
    ball.blocked = false;
    for (const l of lines) {
      const was = rest(l, oldX), now = rest(l, nx);
      if (ball.y > was + 3 || now === Infinity || ball.y > l.top + l.cap * .5) continue;  // only the tops are solid
      if (ball.y - now > dx * 2.4 + 2.5) { ball.blocked = true; break; }
    }
    if (ball.blocked) ball.vx = 0; else ball.x = nx;

    // up and down
    const oldY = ball.y;
    ball.vy += gravity() * dt; ball.y += ball.vy * dt;
    const before = ball.line; ball.line = null;
    if (ball.vy >= 0) for (const l of lines) {
      const c = rest(l, ball.x);
      const glue = before === l ? r * .5 : 0;
      if (oldY <= c + dx * 2.4 + 3 && ball.y >= c - glue) {
        if (!before && ball.vy > fs * .8) { ball.sx = 1.32; const k = letterAt(l, ball.x); if (k) k.vy += ball.vy * .42; puff(ball.x, c + r, 4, '#fff'); }
        ball.y = c; ball.vy = 0; ball.line = l; ball.jumps = 0; break;
      }
    }
    if (!ball.line && ball.jumps === 0) ball.jumps = 1;
    ball.sx += (1 - ball.sx) * Math.min(1, dt * 12);
    trail.unshift({ x: ball.x, y: ball.y }); trail.length = Math.min(trail.length, 15);

    if ((shot += dt) > 2.6 && Math.hypot(ball.x - turret.x, ball.y - turret.y) > r * 7) {
      shot = 0; const v = fs * .8; if (!human) turret.aim += Math.random() < .5 ? .3 : -.3;   // it misses on purpose while nobody is playing
      bullets.push({ x: turret.x + Math.cos(turret.aim) * r * 2.6, y: turret.y + Math.sin(turret.aim) * r * 2.6, vx: Math.cos(turret.aim) * v, vy: Math.sin(turret.aim) * v });
    }
    for (const b of bullets) {
      b.x += b.vx * dt; b.y += b.vy * dt;
      const l = lines.find(l => b.y > l.map[Math.round(b.x)] + r * .3 && b.y < l.base), k = l && letterAt(l, b.x);
      if (l) { b.y = 1e6; if (k) k.vy += fs * .9; burst(b.x, l.map[Math.round(b.x)], 9, [RED, INK, '#fff']); }
    }
    bullets = bullets.filter(b => b.x > -60 && b.x < W + 60 && b.y < H + 60 && b.y > -60);

    for (const c of coins) if (!c.got && Math.hypot(c.x - ball.x, c.y - ball.y) < r * 2.1) { c.got = true; got++; burst(c.x, c.y, 8, ['#fff', INK]); if (human) { play('coin'); say(); } }
    if (Math.hypot(saw.x - ball.x, saw.y - ball.y) < saw.r + r * .72 || bullets.some(b => Math.hypot(b.x - ball.x, b.y - ball.y) < r * 1.25) || ball.y > lines[1].base + r * 5) return die();
    if (Math.abs(ball.x - door.x) < r * .9 && Math.abs(ball.y - (door.y - r)) < r * 2) win();
  }

  /* ---------- drawing ---------- */
  function circle(x, y, s, fill, line) { ctx.beginPath(); ctx.arc(x, y, s, 0, 7); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.lineWidth = line; ctx.strokeStyle = INK; ctx.stroke(); } }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > .4) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    const font = l => { ctx.font = `${l.size}px "Bagel Fat One", "Arial Black", sans-serif`; }; ctx.textBaseline = 'alphabetic';
    const s = fs * .045;
    ctx.fillStyle = SHADE; for (const l of lines) { font(l); for (const c of l.letters) ctx.fillText(c.ch, c.x + s, l.base + s * 1.5); }

    // door behind the ball, turret, saw behind the letters
    const open = won || Math.abs(ball.x - door.x) < r * 5;
    ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(door.x - door.w / 2, door.y - door.h, door.w, door.h + r, [door.w / 2, door.w / 2, 0, 0]); ctx.fill();
    ctx.fillStyle = open ? '#19c8ff' : '#fff'; ctx.beginPath(); ctx.roundRect(door.x - door.w * .33, door.y - door.h + r * .42, door.w * .66, door.h, [door.w / 3, door.w / 3, 0, 0]); ctx.fill();

    ctx.save(); ctx.translate(saw.x, saw.y); ctx.rotate(saw.spin); ctx.fillStyle = INK; ctx.beginPath();
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, q = i % 2 ? saw.r * 1.05 : saw.r * 1.42; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    ctx.fill(); circle(0, 0, saw.r * .72, RED); circle(0, 0, saw.r * .26, INK); ctx.restore();

    ctx.fillStyle = INK; for (const l of lines) { font(l); for (const c of l.letters) ctx.fillText(c.ch, c.x, l.base + c.oy); }

    ctx.save(); ctx.translate(turret.x, turret.y); ctx.rotate(turret.aim);
    ctx.fillStyle = INK; ctx.fillRect(0, -r * .72, r * 2.9, r * 1.44); ctx.fillStyle = '#fff'; ctx.fillRect(r * 1.4, -r * .26, r * 1.1, r * .52);
    circle(0, 0, r * 1.75, INK); circle(0, 0, r * 1.2, shot > 2.2 ? '#fff' : RED); ctx.restore();

    for (const b of bullets) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx));
      ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(-r * .95, -r * .46, r * 1.9, r * .92, [r * .1, r * .46, r * .46, r * .1]); ctx.fill();
      ctx.fillStyle = RED; ctx.fillRect(-r * .55, -r * .16, r * 1.05, r * .32);
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); for (const k of [-.3, 0, .3]) { ctx.moveTo(-r * 1.15, r * k); ctx.lineTo(-r * (1.6 + Math.random() * .4), r * k); } ctx.stroke(); ctx.restore();
    }
    for (const c of coins) if (!c.got) star(c.x, c.y + Math.sin(time * 3 + c.n) * r * .25, r * .95, Math.sin(time * 2 + c.n) * .2);
    for (const p of bits) { ctx.globalAlpha = clamp(p.life * 2, 0, 1); if (p.round) circle(p.x, p.y, p.s, p.c); else { ctx.fillStyle = p.c; ctx.fillRect(p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); } }
    ctx.globalAlpha = 1;
    if (!won) drawBall();
    ctx.restore();
  }
  function star(x, y, s, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath();
    for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2 - Math.PI / 2, q = i % 2 ? s * .52 : s; ctx.lineTo(Math.cos(t) * q, Math.sin(t) * q); }
    ctx.closePath(); ctx.lineJoin = 'round'; ctx.lineWidth = s * .5; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
  }
  function drawBall() {
    const k = ball.line && letterAt(ball.line, ball.x), oy = k ? k.oy : 0;
    ctx.strokeStyle = INK; ctx.lineCap = 'round';
    for (let i = 1; i < trail.length; i++) { ctx.lineWidth = r * 1.15 * (1 - i / trail.length); ctx.beginPath(); ctx.moveTo(trail[i - 1].x, trail[i - 1].y + oy); ctx.lineTo(trail[i].x, trail[i].y + oy); ctx.stroke(); }
    ctx.save(); ctx.translate(ball.x, ball.y + oy + (ball.sx > 1 ? (1 - 1 / ball.sx) * r : 0)); ctx.scale(ball.sx, 1 / ball.sx);
    circle(0, 0, r, INK); circle(0, 0, r * .8, '#fff');
    const lx = ball.face * r * .22, ly = clamp(ball.vy / fs, -1, 1) * r * .12, blink = time % 3.4 < .12 ? .2 : 1;
    ctx.fillStyle = INK; for (const e of [-1, 1]) { ctx.beginPath(); ctx.ellipse(lx + e * r * .26, ly, r * .12, r * .2 * blink, 0, 0, 7); ctx.fill(); }
    ctx.restore();
  }

  /* ---------- input ---------- */
  const take = () => { if (!human) { human = true; got = 0; coins.forEach(c => c.got = false); bullets = []; shot = 0; say(); } };
  const map = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
  addEventListener('keydown', e => {
    if (!visible || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('a,button,input,[tabindex]')) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, m = map[k];
    if (m) { take(); keys[m] = true; e.preventDefault(); }
    else if (k === ' ' || k === 'ArrowUp' || k === 'w') { take(); if (!e.repeat) jump(); e.preventDefault(); }
  });
  addEventListener('keyup', e => { const m = map[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (m) keys[m] = false; });
  addEventListener('blur', () => { keys.left = keys.right = false; touchDir = 0; });
  canvas.addEventListener('pointerdown', e => { take(); const x = e.clientX - canvas.getBoundingClientRect().left; touchDir = Math.sign(x - ball.x) || 1; jump(); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) canvas.addEventListener(t, () => touchDir = 0);

  /* ---------- loop ---------- */
  let last = 0, running = false;
  function frame(t) {
    if (!visible || document.hidden) { running = false; return; }
    let dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    if (!reduced || human) for (let n = Math.ceil(dt / .009); n > 0; n--) { const q = Math.min(dt, .009); dt -= q; if (q > 0) step(q); }
    draw(); requestAnimationFrame(frame);
  }
  const wake = () => { if (!running && visible && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
  new IntersectionObserver(([e]) => { visible = e.intersectionRatio > .35; if (!visible) keys.left = keys.right = false; wake(); }, { threshold: [0, .35, .6] }).observe(hero);
  document.addEventListener('visibilitychange', wake);
  let size = '';
  new ResizeObserver(() => { const s = hero.clientWidth + 'x' + hero.clientHeight; if (s !== size) { size = s; layout(); draw(); } }).observe(hero);
  size = hero.clientWidth + 'x' + hero.clientHeight; layout(); wake();
  if (reduced) { for (let i = 0; i < 60; i++) { const h = human; human = true; step(.009); human = h; } draw(); }
  return { state: () => ({ ball, human, got, deaths, won, lines, fs, r }), step, take, jump, keys };
}
