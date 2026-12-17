/* The moving covers. Each one is a canvas that only runs while it is on screen. */
const TAU = Math.PI * 2, { sin, cos, PI, min, max, abs, floor } = Math;
export const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => min(b, max(a, v));
export const rnd = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - floor(s); };
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const pic = name => { const i = new Image(); i.decoding = 'async'; i.src = `img/art/${name}.webp`; return i; };
export const ok = i => i.complete && i.naturalWidth;

export function scene(canvas, draw, { still = 1, pics = [], onTap } = {}) {
  if (!canvas) return;
  const c = canvas.getContext('2d'), ptr = { x: 0, y: 0, on: false }; let w = 0, h = 0, seen = false, raf = 0, last = 0, t = still, awake = !calm;
  const paint = dt => { if (!w) return; const d = canvas.width / w; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); draw(c, w, h, t, dt, ptr); };
  const tick = now => { raf = 0; const dt = min(.05, (now - last) / 1000 || 0); last = now; t += dt; paint(dt); if (seen) raf = requestAnimationFrame(tick); };
  const wake = () => { if (seen && awake && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  new ResizeObserver(() => { const r = canvas.getBoundingClientRect(), d = min(2, devicePixelRatio || 1); w = r.width; h = r.height; canvas.width = w * d; canvas.height = h * d; paint(0); }).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }, { rootMargin: '80px' }).observe(canvas);
  for (const p of pics) p.addEventListener('load', () => paint(0));
  const at = e => { const r = canvas.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; };
  const area = canvas.closest('section');
  area.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { at(e); ptr.on = true; } }); area.addEventListener('pointerleave', () => ptr.on = false);
  if (onTap) canvas.addEventListener('click', e => { at(e); onTap(ptr, w, h); if (calm) paint(0); });
  return { paint: () => paint(0), go: () => { awake = true; wake(); } };   // go(): someone pressed play, so move even if motion is reduced
}

/* ---------- Glitch ---------- */
function glitch(canvas, play) {
  const logo = pic('glitch-logo'), sec = canvas.closest('section'); let shade, burst = 0, lastLoop = 0;
  logo.addEventListener('load', () => { shade = document.createElement('canvas'); shade.width = logo.naturalWidth; shade.height = logo.naturalHeight; const s = shade.getContext('2d'); s.drawImage(logo, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#2b6fd6'; s.fillRect(0, 0, shade.width, shade.height); });
  const flip = () => { burst = .5; sec.classList.toggle('gold'); };
  /* a rough pixel platform: solid, or only its outline while it is glitched away */
  const slab = (c, x, y, w, h, q, solid, seed) => {
    const n = Math.round(w / q), col = (i, o) => { const g = floor(i / 2), a = rnd(seed + g * 3) > .7 ? q * .4 : 0, b = rnd(seed + g * 7 + 2) > .6 ? q * .6 : 0, e = i < 1 || i > n - 2 ? q * .6 : 0; c.fillRect(x + i * q + (o && i < 1 ? o : 0), y + a + (e ? q * .3 : 0) + o, q + .6 - (o && (i < 1 || i > n - 2) ? o : 0), h - a - b - e - o * 2); };
    c.fillStyle = '#04100f'; for (let i = 0; i < n; i++) col(i, 0);
    if (!solid) { c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; for (let i = 0; i < n; i++) col(i, max(2, q * .34)); c.globalCompositeOperation = 'source-over'; }
  };
  /* the hero, on a 9 x 19 pixel grid; x,y is the middle of the feet */
  const hero = (c, x, y, u, t, run = 0, air = 0) => {
    const ox = x - 4.5 * u, breathe = run || air ? 0 : (sin(t * 2.2) > .3 ? u * .35 : 0), top = y - 18.4 * u + breathe, r = (a, b, w, h) => c.fillRect(ox + a * u, top + b * u, w * u + .5, h * u + .5);
    c.fillStyle = '#fff'; r(-.2, -1, 7, 1.15); r(0, 0, 2.2, 1.6);
    for (let i = 0; i < 6; i++) { const f = Math.round(sin(t * (run ? 16 : 5) - i * .9) * (.25 + i * .22) * 2) / 2; r(-1.1 - i * (run ? 1.15 : .62), -1 + f + (i > 3 ? .5 : 0), 1.3, i < 2 ? 2.3 : i < 4 ? 1.8 : 1.2); }
    c.fillStyle = '#020606'; r(2, 0, 5, 5.1); r(1, 5, 7, 2.1); r(0, 7, 9, 6.1); r(1, 13, 7, 3.1);
    const k = run ? sin(t * 20) : 0, foot = (18.4 * u - breathe) / u - 16;
    r(1 + k * 1.2, 16, 2.6, air ? 1.4 : foot - max(0, k) * .9); r(5.6 - k * 1.2, 16, 2.4, air ? 2.4 : foot - max(0, -k) * .9);
  };
  const flower = (c, x, y, u, t, s) => { const b = sin(t * 1.6 + x) > .4 ? u * .5 : 0; c.fillStyle = '#fff'; c.fillRect(x - u * .18, y - s * 2.1 * u, u * .36, s * 2.1 * u); c.fillRect(x - s * .55 * u + b, y - s * 3.4 * u, s * 1.1 * u, s * 1.7 * u); };

  scene(canvas, (c, w, h, t, dt, ptr) => {
    const small = w < 700, u = small ? h * .02 : min(h * .0345, w * .02), gx = small ? w * .5 : w * .33, gy = h * (small ? .79 : .83), hx = small ? w * .26 : w * .185;
    burst = max(0, burst - dt);
    slab(c, -u * 2, gy, gx + u * 2, h - gy + u * 4, u, true, 4);
    for (const [k, s] of small ? [[.08, 1], [.42, .7]] : [[.028, 1.25], [.075, .7], [.275, 1.2]]) flower(c, w * k, gy + u * .6, u, t, s);
    hero(c, hx, gy + u * .5, u, t);

    /* the little level: each platform glitches back just in time */
    const n = small ? 2 : 4, q = u * .42, x0 = gx + w * .035, step = (w * (small ? .985 : .975) - x0) / (n + 1), pw = step * .74, run = .8, hop = .5, rest = .7, loop = rest + (n + 1) * (run + hop) + .9;
    const tt = t % loop, round = floor(t / loop); if (round !== lastLoop) { if (lastLoop) flip(); lastLoop = round; }
    const P = [{ x: gx - u * 5, y: gy + u * .5, w: u * 5 }]; for (let i = 0; i <= n; i++) P.push({ x: x0 + step * i, y: h * (small ? .8 : .8) + [0, -.07, .03, -.06, -.1][small ? [0, 1, 4][i] : i] * h, w: pw });
    let rx, ry, mode = 0, air = 0; const ru = u * (small ? .31 : .28), s = tt - rest;
    if (s < 0) { rx = P[0].x; ry = P[0].y; }
    else { const i = min(n + 1, floor(s / (run + hop))), f = s - i * (run + hop), a = P[i], b = P[i + 1];
      if (f < run || !b) { rx = a.x + a.w * (b ? f / run : min(.52, f / run)); ry = a.y; mode = !b && f / run > .52 ? 0 : 1; }
      else { const k = (f - run) / hop; rx = mix(a.x + a.w, b.x, k); ry = mix(a.y, b.y, k) - 4 * k * (1 - k) * h * .055; air = 1; } }
    for (let i = 1; i < P.length; i++) {
      const p = P[i], land = rest + i * (run + hop), last = i === P.length - 1, solid = last || (tt > land - .12 && tt < land + run + .12) || (tt < land - .75 && rnd(floor(t * 1.7 + i * 9)) > .62);
      const jit = !last && (abs(tt - land + .12) < .07) ? u * .5 : 0;
      slab(c, p.x + jit, p.y, p.w, u * (small ? 1.5 : 1.75), q, solid, i * 31);
      if (i % 2) flower(c, p.x + p.w * .84, p.y + q, q, t, 1.6);
      if (last) { const dw = u * 2.5, dh = u * 4, dx = p.x + p.w * .56, open = tt > land + run * .52; c.fillStyle = '#04100f'; c.fillRect(dx - dw / 2 - q, p.y - dh - q, dw + q * 2, dh + q * 1.6); c.fillStyle = open ? '#fff' : sec.classList.contains('gold') ? '#fff700' : '#19efff'; c.fillRect(dx - dw / 2, p.y - dh, dw, dh + q * .4); }
    }
    const inside = tt > rest + (n + 1) * (run + hop) + run * .52; if (!inside && s >= 0) hero(c, rx, ry + q * .6, ru, t, mode, air);

    /* logo */
    if (ok(logo)) {
      const lw = small ? w * .84 : w * .5, lh = lw * 289 / 872, lx = small ? w * .08 : w * .425, ly = small ? h * .17 : h * .235, rows = 9, hot = burst > 0 || rnd(floor(t * 3)) > .86;
      for (let i = 0; i < rows; i++) { const sh = logo.naturalHeight / rows, r = rnd(i * 5 + floor(t * 14)), off = hot && r > .55 ? (r - .75) * lw * .22 : 0;
        for (const [im, d] of [[shade, lw * .014], [logo, 0]]) if (im) c.drawImage(im, 0, i * sh, logo.naturalWidth, sh, lx + off - d, ly + i * lh / rows + d, lw, lh / rows + .6); }
    }
    /* far away, behind everything */
    c.globalCompositeOperation = 'destination-over';
    const px = ptr.on ? (ptr.x / w - .5) * -w * .02 : 0;
    for (const [bx, by, r, a] of [[.52, .62, .06, .5], [.93, .5, .075, .55], [.74, .56, .045, .4], [.36, .4, .05, .3]]) { const X = w * bx + px * (1 + r * 10), Y = h * by + sin(t * .5 + bx * 9) * 6, R = max(w, h) * r, g = c.createRadialGradient(X, Y, R * .2, X, Y, R); g.addColorStop(0, `rgba(0,30,28,${a})`); g.addColorStop(1, 'rgba(0,30,28,0)'); c.fillStyle = g; c.fillRect(X - R, Y - R, R * 2, R * 2); }
    c.fillStyle = 'rgba(255,255,255,.3)';
    for (const [bx, by, k] of [[.12, .22, 1], [.62, .13, .8], [.9, .24, 1.1]]) { const X = ((bx + t * .004 * k) % 1.2 - .1) * w, Y = by * h, R = u * 2.2 * k; c.beginPath(); c.rect(X - R * 2.4, Y - R * .4, R * 4.8, R * .4); c.arc(X - R * 1.1, Y - R * .4, R * .8, PI, 0); c.arc(X + R * .35, Y - R * .4, R * 1.25, PI, 0); c.arc(X + R * 1.6, Y - R * .4, R * .7, PI, 0); c.fill(); }
    c.globalCompositeOperation = 'source-over';
    /* tear the whole picture for a moment */
    if (burst > 0 && !calm) { const d = canvas.width / w; for (let i = 0; i < 7; i++) { const r = rnd(i + floor(t * 22) * 3), y = floor(r * h), hh = 6 + rnd(i * 9 + 1) * h * .08, o = (rnd(i * 3 + floor(t * 22)) - .5) * w * .12; c.drawImage(canvas, 0, y * d, canvas.width, hh * d, o, y, w, hh); } }
  }, { still: 3.2, pics: [logo], onTap: () => { flip(); play('die'); } });
}

/* ---------- Rodha ---------- */
const INK = '#141414';
/* the faces you can wear in the game, drawn on a ball of radius 1 */
const eye = (c, x, y, a = .13, b = .24) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); };
const angry = (c, x) => { for (const s of [-1, 1]) { c.save(); c.translate(x + s * .3, -.12); c.scale(s, 1); c.beginPath(); c.moveTo(-.2, -.02); c.lineTo(.25, -.2); c.quadraticCurveTo(.27, .2, .03, .2); c.quadraticCurveTo(-.17, .17, -.2, -.02); c.fill(); c.restore(); } };
const ring = (c, r, w) => { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); };
const FACES = [
  c => { eye(c, -.25, 0); eye(c, .25, 0); },
  c => { eye(c, -.25, .04); eye(c, .25, .04); },
  c => { angry(c, 0); c.lineWidth = .035; for (const s of [-1, 1]) for (const k of [-.1, .06, .22]) { c.beginPath(); c.moveTo(s * .42, .28 + k * .5); c.lineTo(s * 1.36, .22 + k * 1.5); c.stroke(); } },
  c => { angry(c, 0); c.lineWidth = .07; c.lineCap = 'round'; c.beginPath(); c.arc(.05, .62, .24, PI * 1.2, PI * 1.8); c.stroke(); },
  c => { c.lineWidth = .05; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); for (let a = 0; a < 15; a += .2) { const r = .015 * a; c.lineTo(s * .3 + cos(a) * r, sin(a) * r); } c.stroke(); } },
  c => { c.beginPath(); c.moveTo(0, -.5); c.lineTo(.24, 0); c.lineTo(0, .5); c.lineTo(-.24, 0); c.fill(); },
  c => { c.lineWidth = .05; for (const [a, b] of [[.56, .22], [.4, .13], [.13, .42]]) { c.beginPath(); c.ellipse(0, 0, a, b, 0, 0, TAU); c.stroke(); } },
  c => { ring(c, .52, .13); ring(c, .24, .12); },
  c => { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * .27, -.42); c.bezierCurveTo(s * .27 + .3, 0, s * .27 + .22, .26, s * .27, .26); c.bezierCurveTo(s * .27 - .22, .26, s * .27 - .3, 0, s * .27, -.42); c.fill(); } }
];
const hats = { 1: (c, t) => { c.lineWidth = .07; c.beginPath(); c.ellipse(0, -1.36 + sin(t * 3) * .04, .5, .13, -.06, 0, TAU); c.stroke(); }, 2: c => { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * .25, -.95); c.lineTo(s * .74, -1.62); c.lineTo(s * .88, -.5); c.fill(); } }, 8: c => { c.beginPath(); c.moveTo(.86, -.3); c.lineTo(1.5, .06); c.lineTo(.84, .34); c.fill(); } };
function ball(c, x, y, r, face, { t = 0, lx = 0, ly = 0, sx = 1, sy = 1, line = .17 } = {}) {
  c.save(); c.translate(x, y); c.scale(r * sx, r * sy); c.fillStyle = c.strokeStyle = INK; c.lineJoin = 'round';
  hats[face]?.(c, t); c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 1 - line, 0, TAU); c.fill();
  c.fillStyle = INK; c.save(); c.translate(lx, ly); FACES[face](c); c.restore(); c.restore();
}
/* a tail that gets thinner along a list of points */
function tail(c, pts, w0, w1) { const L = [], R = []; for (let i = 0; i < pts.length; i++) { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = mix(w0, w1, i / (pts.length - 1)) / 2, nx = -(b[1] - a[1]) / d * w, ny = (b[0] - a[0]) / d * w; L.push([pts[i][0] + nx, pts[i][1] + ny]); R.unshift([pts[i][0] - nx, pts[i][1] - ny]); } c.fillStyle = INK; c.beginPath(); for (const p of [...L, ...R]) c.lineTo(...p); c.fill(); }
const pill = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

function rodhaCover(canvas, play) {
  let face = 0, hit = 9, shot = 1.2, spin = null, push = [0, 0], lk = [0, 0];
  const next = () => { face = (face + 1) % FACES.length; hit = 0; };
  scene(canvas, (c, w, h, t, dt, ptr) => {
    const small = w < 861, R0 = small ? w * .25 : min(h * .27, w * .14), bx = small ? w * .4 : w * .205, by = small ? h * .6 : h * .61, tx = small ? w * .84 : w * .412, ty = small ? h * .18 : max(112, h * .17);
    hit += dt; shot += dt; const wob = Math.exp(-hit * 4) * sin(hit * 22) * .16, jolt = Math.exp(-hit * 5) * R0 * .28;
    const ang = Math.atan2(by - ty, bx - tx); push = [cos(ang) * jolt, sin(ang) * jolt];
    const x = bx + push[0] + sin(t * 1.1) * R0 * .03, y = by + push[1] + sin(t * 1.7) * R0 * .05, R = R0;
    /* tail swings out of the picture like on the store cover */
    const pts = []; for (let i = 0; i <= 22; i++) { const s = i / 22, a = [x - R * .62, y + R * .28], b = [bx - R * 1.62, by + R * .45], d = [bx - R * 1.42, h + R * .5], wave = sin(t * 2.3 - s * 4.5) * s * R * .2; pts.push([(1 - s) ** 2 * a[0] + 2 * s * (1 - s) * b[0] + s * s * d[0] + wave, (1 - s) ** 2 * a[1] + 2 * s * (1 - s) * b[1] + s * s * d[1]]); }
    c.save(); c.filter = 'blur(14px)'; c.globalAlpha = .2; c.fillStyle = '#7a5a00'; c.beginPath(); c.arc(x + R * .16, y + R * .2, R * 1.02, 0, TAU); c.fill(); c.restore();
    tail(c, pts, R * .64, R * .4);
    const goal = ptr.on ? [clamp((ptr.x - x) / (R * 3), -1, 1) * .24, clamp((ptr.y - y) / (R * 3), -1, 1) * .2] : [cos(ang + PI) * .17, sin(ang + PI) * .17];
    lk = [mix(lk[0], goal[0], dt ? min(1, dt * 9) : 1), mix(lk[1], goal[1], dt ? min(1, dt * 9) : 1)];
    ball(c, x, y, R, face, { t, lx: lk[0], ly: lk[1], sx: 1 + wob, sy: 1 - wob });
    /* turret */
    const T = R * .28, fly = .42, gap = 2.6, kick = shot < .16 ? (1 - shot / .16) * T * .35 : 0, mouth = T * 2.5;
    const dist = Math.hypot(bx - tx, by - ty) - R - mouth;
    c.save(); c.translate(tx, ty); c.strokeStyle = c.fillStyle = INK; c.lineWidth = T * .3;
    c.fillStyle = '#fff'; pill(c, -T * 1.75, -T * 6, T * 3.5, T * 5.6, T * .5); c.fill(); c.stroke(); c.fillStyle = INK; c.fillRect(-T * 2.1, -T * 1.15, T * .9, T * .6); c.fillRect(T * 1.2, -T * 1.15, T * .9, T * .6);
    c.rotate(ang); c.fillRect(T * .5 - kick, -T * .52, T * 2, T * 1.04); c.fillStyle = '#fff'; c.fillRect(T * 1.1 - kick, -T * .14, T * 1.05, T * .28);
    c.fillStyle = INK; c.beginPath(); c.arc(0, 0, T * 1.12, 0, TAU); c.fill(); c.fillStyle = shot > gap - .5 && sin(t * 40) > 0 ? '#fff' : '#ff1a12'; c.beginPath(); c.arc(0, 0, T * .74, 0, TAU); c.fill();
    if (shot < .12) { c.fillStyle = '#fff'; c.beginPath(); c.arc(mouth + T * .3, 0, T * .7 * (1 - shot / .12), 0, TAU); c.fill(); }
    c.restore();
    const bullet = (bx0, by0, a, lines) => { const L = T * 1.5, H = T * .72; c.save(); c.translate(bx0, by0); c.rotate(a); c.fillStyle = INK; c.beginPath(); c.roundRect(-L / 2, -H / 2, L, H, [H * .15, H / 2, H / 2, H * .15]); c.fill(); c.strokeStyle = '#ff1a12'; c.lineWidth = H * .11; c.beginPath(); c.roundRect(-L * .36, -H * .25, L * .68, H * .5, [0, H * .25, H * .25, 0]); c.stroke(); if (lines) for (const k of [-.36, -.12, .12, .36]) c.fillStyle = INK, c.fillRect(-L * (1.05 + rnd(k * 9 + floor(t * 20)) * .4), H * k - H * .04, L * .45, H * .09); c.restore(); };
    if (shot > gap) { shot = 0; spin = null; }
    if (shot < fly) { const k = shot / fly; bullet(tx + cos(ang) * (mouth + dist * k), ty + sin(ang) * (mouth + dist * k), ang, true); if (shot + dt >= fly && dt) { next(); spin = { x: bx - cos(ang) * R, y: by - sin(ang) * R, vx: -w * .05, vy: -h * .9, a: ang, age: 0 }; } }
    if (spin) { spin.age += dt; spin.vy += h * 2.6 * dt; spin.x += spin.vx * dt; spin.y += spin.vy * dt; spin.a += dt * 15; if (spin.y < h * 1.2) bullet(spin.x, spin.y, spin.a); if (spin.age < .16) { c.strokeStyle = INK; c.lineWidth = T * .16; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = ang + PI + (i - 3) * .42, r = T * (1 + spin.age * 14), X = bx - cos(ang) * R * 1.02, Y = by - sin(ang) * R * 1.02; c.beginPath(); c.moveTo(X + cos(a) * r, Y + sin(a) * r); c.lineTo(X + cos(a) * r * 1.5, Y + sin(a) * r * 1.5); c.stroke(); } } }
  }, { still: 1, onTap: (p, w) => { next(); play('jump'); } });
}

function rodhaLevels(list) {
  const saw = pic('saw'), long = pic('saw-long'), wheel = pic('wheel'), hexa = pic('hexagon');
  const blade = (c, x, y, d, a) => { if (!ok(saw)) return; c.save(); c.translate(x, y); c.rotate(a); c.drawImage(saw, -d / 2, -d / 2, d, d); c.restore(); };
  const coin = (c, x, y, r, t, hid) => { if (hid < 1 && hid >= 0) { c.strokeStyle = INK; c.lineWidth = r * .12; c.globalAlpha = 1 - hid; c.beginPath(); c.arc(x, y, r * (1 + hid * 1.6), 0, TAU); c.stroke(); c.globalAlpha = 1; return; } c.save(); c.translate(x, y + sin(t * 3) * r * .12); c.scale(max(.08, abs(cos(t * 2.4))), 1); c.fillStyle = INK; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.fillStyle = '#ffc21a'; c.beginPath(); c.arc(0, 0, r * .84, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, k = i % 2 ? .22 : .52; c.lineTo(cos(a) * r * k, sin(a) * r * k); } c.fill(); c.restore(); };
  const runner = (c, at, t, r, face) => { const pts = []; for (let i = 0; i < 13; i++) pts.push(at(t - i * .022)); tail(c, pts, r * 1.15, r * .06); const [x, y] = pts[0], v = at(t - .03), dx = x - v[0], dy = y - v[1], d = Math.hypot(dx, dy) || 1; ball(c, x, y, r, face, { t, lx: dx / d * .18, ly: dy / d * .16, line: .2 }); };
  const arc = u => 4 * u * (1 - u);

  scene(list[0], (c, w, h, t) => {           // hop over a long saw
    const y = h * .74, r = w * .06, T = 1.6, bx = s => w * (.5 + .34 * sin(PI * s / T)), at = s => [w * (.5 - .25 * sin(PI * s / T)), y - r - h * .45 * arc(((s / T + .5) % 1 + 1) % 1)], bw = w * .27, bh = bw * 106 / 305;
    if (ok(long)) { c.save(); c.translate(bx(t), y - bh * .18); c.drawImage(long, -bw / 2 + sin(t * 60) * 1.2, -bh / 2, bw, bh); c.restore(); }
    c.fillStyle = INK; c.fillRect(0, y, w, h * .016);
    const since = (t + T * 0) % T; coin(c, w * .5, y - r - h * .45, w * .055, t, since < .9 ? since / .45 : -1);
    const u = ((t / T + .5) % 1), f = u * T; if (f < .28) { c.fillStyle = INK; const [X] = at(t - f); for (let i = 0; i < 5; i++) c.fillRect(X + (i - 2) * r * .45 * (1 + f * 5), y - r * .25 - rnd(i) * r * f * 4, r * .22, r * .22); }
    runner(c, at, t, r, 1);
  }, { pics: [long], still: .35 });

  scene(list[1], (c, w, h, t) => {           // run round the spinning wheel
    const S = min(w, h) * .66, cx = w * .5, cy = h * .5, rr = S * .355, r = min(w, h) * .06, turn = -.7, go = .75, rel = go - turn;
    if (ok(wheel)) { c.save(); c.translate(cx, cy); c.rotate(t * turn); c.drawImage(wheel, -S / 2, -S / 2, S, S * 584 / 592); c.restore(); }
    const at = s => { const u = ((rel * s / (PI / 2) + .5) % 1 + 1) % 1, R = rr + r * .98 + (S * .145 + r * .7) * arc(u), a = go * s - PI / 2; return [cx + cos(a) * R, cy + sin(a) * R]; };
    coin(c, cx, cy, w * .07, t, -1); runner(c, at, t, r, 2);
  }, { pics: [wheel], still: .9 });

  scene(list[2], (c, w, h, t) => {           // jump between hexagons while the saws are down
    const W = min(w * .43, h * .56), H = W * 449 / 511, cy = h * .7, X = [w * .5 - W * .6, w * .5 + W * .6], r = min(w, h) * .06, T = 3.2, p = t % T, d = W * .2, top = cy - H / 2;
    X.forEach((x, i) => { const low = cos(TAU * (t - (i ? 1.25 : 2.85)) / T), y = cy + low * H * .44; if (ok(hexa)) c.drawImage(hexa, x - W / 2, cy - H / 2, W, H); blade(c, x - W * .112, y, d, t * 9); blade(c, x + W * .112, y, d, -t * 9); });
    const at = s => { const q = ((s % T) + T) % T, y = top - r; if (q < .9) { const k = q / .9; return [mix(X[0], X[1], k), y - h * .22 * arc(k)]; } if (q < 1.6) { const k = (q - .9) / .7; return [X[1], y - h * .07 * arc(k)]; } if (q < 2.5) { const k = (q - 1.6) / .9; return [mix(X[1], X[0], k), y - h * .22 * arc(k)]; } const k = (q - 2.5) / .7; return [X[0], y - h * .07 * arc(k)]; };
    const half = p % 1.6, since = half >= .45 ? half - .45 : half + 1.15; coin(c, w * .5, top - r - h * .22, min(w, h) * .058, t, since < .8 ? since / .45 : -1);
    runner(c, at, t, r, 0);
  }, { pics: [hexa, saw], still: .3 });
}

/* ---------- Pop's Quest ---------- */
function pops(canvas) {
  const L = [['far', .02, .37, 1.5], ['mid', .035, .42, 1.6], ['near', .055, .5, 1.7], ['trees', .09, .56, 1.9]].map(([n, k, y, z]) => ({ im: pic('pq-' + n), k, y, z })), cloud = pic('pq-cloud'), sun = pic('pq-sun'), ufo = pic('pq-ufo'), grass = pic('pq-grass');
  let px = 0, ux = null;
  const pop = (c, x, y, s, t) => {          // x,y = between the feet; drawn from the app icon
    c.save(); c.translate(x, y); c.scale(s, s); c.translate(-310, -566); c.lineJoin = 'round';
    const pulse = .5 + .5 * sin(t * 2.4), g = c.createLinearGradient(-100, 100, 100, -100); g.addColorStop(0, '#f2ff00'); g.addColorStop(.55, '#8dff00'); g.addColorStop(1, '#4dff00');
    const halo = c.createRadialGradient(310, 314, 60, 310, 314, 330 + pulse * 40); halo.addColorStop(0, `rgba(150,255,0,${.4 + pulse * .18})`); halo.addColorStop(1, 'rgba(150,255,0,0)'); c.fillStyle = halo; c.fillRect(-90, -90, 800, 800);
    c.save(); c.translate(310, 314 + sin(t * 1.6) * 8); c.rotate(PI / 4); c.strokeStyle = g; c.lineWidth = 16; pill(c, -128, -128, 256, 256, 26); c.stroke(); c.fillStyle = g; pill(c, -70, -70, 140, 140, 20); c.fill(); c.restore();
    const b = sin(t * 2) * 4; c.fillStyle = '#fff'; c.strokeStyle = '#0b0d18'; c.lineWidth = 15;
    c.beginPath(); c.moveTo(264, 312 + b); c.bezierCurveTo(200, 372, 172, 470, 174, 566); c.lineTo(216, 566); c.bezierCurveTo(246, 516, 282, 489, 310, 489); c.bezierCurveTo(340, 489, 374, 520, 402, 566); c.lineTo(448, 566); c.bezierCurveTo(432, 470, 404, 372, 356, 312 + b); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#0b0d18'; c.beginPath(); c.moveTo(277, 340 + b); c.quadraticCurveTo(232, 376, 222, 412); c.quadraticCurveTo(226, 424, 236, 412); c.quadraticCurveTo(250, 376, 277, 340 + b); c.fill();
    const hg = c.createLinearGradient(0, 166 + b, 0, 245 + b); hg.addColorStop(0, '#c9cccb'); hg.addColorStop(.75, '#fff'); c.fillStyle = hg; c.beginPath(); c.arc(310, 245 + b, 79, 0, TAU); c.fill(); c.stroke(); c.restore();
  };
  scene(canvas, (c, w, h, t, dt, ptr) => {
    const small = w < 861, g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3b3560'); g.addColorStop(.5, '#a58bb8'); g.addColorStop(.72, '#5b4f84'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const r = canvas.getBoundingClientRect(), roll = clamp((innerHeight - r.top) / (innerHeight + r.height)) - .5; px = mix(px, ptr.on ? ptr.x / w - .5 : 0, dt ? min(1, dt * 4) : 1);
    const Z = small ? h * 1.25 : w, sh = k => (px + roll * .7) * Z * k;
    if (ok(sun)) { const s = h * .62; c.drawImage(sun, w * (small ? .2 : .4) - s / 2 - sh(.02), h * .42 - s / 2 + roll * h * .1, s, s); }
    for (const l of L) if (ok(l.im)) { const iw = Z * l.z, ih = iw * l.im.naturalHeight / l.im.naturalWidth; const y = h * l.y; c.drawImage(l.im, (w - iw) / 2 - sh(l.k) * 2, y, iw, ih); }
    if (ok(cloud)) { const iw = Z * 1.8, ih = iw * cloud.naturalHeight / cloud.naturalWidth; for (const [k, y, z, a] of [[.05, .3, 1, .55], [.08, .17, 1, 1]]) { c.save(); c.globalAlpha = a; c.translate((w - iw) / 2 - sh(k) * 2 + sin(t * .1 + y * 30) * 20 + (y > .2 ? 160 : 0), h * y); c.scale(1, -1); c.drawImage(cloud, 0, 0, iw, ih * 1.25); c.restore(); c.fillStyle = `rgba(62,56,98,${a})`; c.fillRect(0, 0, w, h * y - ih * 1.25 + 1); } }
    const gy = h * (small ? .88 : .86), X = w * (small ? .5 : .765), s = h * (small ? .00088 : .00112);
    /* the UFO keeps looking for you */
    const uw = small ? w * .3 : w * .135, wish = ptr.on && !small ? clamp(ptr.x, uw, w - uw) : w * (small ? .5 + .34 * sin(t * .45) : .62 + .3 * sin(t * .45)); ux = ux === null ? wish : mix(ux, wish, dt ? min(1, dt * 1.4) : 1);
    const uy = h * (small ? .24 : .27) + sin(t * 1.9) * h * .012;
    pop(c, X, gy + 8, s, t);
    c.save(); c.globalCompositeOperation = 'lighter'; const bg = c.createLinearGradient(0, uy, 0, gy); bg.addColorStop(0, 'rgba(255,70,50,.55)'); bg.addColorStop(1, 'rgba(255,70,50,.06)'); c.fillStyle = bg; c.beginPath(); c.moveTo(ux - uw * .2, uy + uw * .16); c.lineTo(ux + uw * .2, uy + uw * .16); c.lineTo(ux + uw * .72, gy); c.lineTo(ux - uw * .72, gy); c.fill(); c.restore();
    if (ok(ufo)) { c.save(); c.translate(ux, uy); c.rotate(clamp((wish - ux) / w, -.3, .3) * .6); c.drawImage(ufo, -uw / 2, -uw * .243, uw, uw * 146 / 300); c.restore(); }
    c.fillStyle = '#1d1a2b'; c.fillRect(0, gy, w, h);
    if (ok(grass)) { const gw = h * .34, gh = gw * 56 / 280; for (let x = -10; x < w; x += gw * .94) c.drawImage(grass, 0, 0, 280, 56, x, gy - gh * .78, gw, gh); }
    c.fillStyle = '#1d1a2b'; c.fillRect(0, gy + 6, w, h);
  }, { still: 1, pics: [...L.map(l => l.im), cloud, sun, ufo, grass] });
}

/* ---------- the long cat ---------- */
function longCat(canvas) {
  let grow = null, lk = [0, 0];
  scene(canvas, (c, w, h, t, dt, ptr) => {
    const small = w < 700, B = min(h * .24, w * .13), lo = h - B * .8, hi = B * (small ? 1.15 : 1.05) + h * .12;
    const path = small ? [[w * .19, lo], [w * .38, lo], [w * .38, hi], [w * .64, hi], [w * .64, lo], [w * .86, lo], [w * .86, hi]] : [[w * .115, lo], [w * .27, lo], [w * .27, hi], [w * .44, hi], [w * .44, lo], [w * .64, lo], [w * .64, hi], [w * .78, hi], [w * .78, lo], [w * .91, lo], [w * .91, hi * 1.1]];
    const seg = path.slice(1).map((p, i) => abs(p[0] - path[i][0]) + abs(p[1] - path[i][1])), total = seg.reduce((a, b) => a + b), r = canvas.getBoundingClientRect();
    const aim = calm ? 1 : clamp((innerHeight * .98 - r.top) / (innerHeight * .62)); grow = mix(grow ?? aim, aim, dt ? min(1, dt * 5) : 1);
    let left = max(B * .2, grow * total), head = path[0]; const pts = [path[0]]; for (let i = 0; i < seg.length && left > 0; i++) { const k = min(1, left / seg[i]); head = [mix(path[i][0], path[i + 1][0], k), mix(path[i][1], path[i + 1][1], k)]; pts.push(head); left -= seg[i]; }
    /* spikes along the ceiling, like the game icon */
    c.fillStyle = 'rgba(255,255,255,.9)'; const n = Math.ceil(w / (B * .5)); for (let i = 0; i < n; i++) { const x = i * B * .5, l = B * (.28 + rnd(i) * .12); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + B * .34, 0); c.lineTo(x + B * .17, l); c.fill(); }
    c.strokeStyle = c.fillStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round';
    const [tx, ty] = path[0], wag = sin(t * 3) * B * .12; c.lineWidth = B * .13; c.beginPath(); c.moveTo(tx - B * .3, ty + B * .2); c.bezierCurveTo(tx - B * .85, ty + B * .3, tx - B * .55, ty - B * .35 + wag, tx - B * .95, ty - B * .4 + wag); c.stroke();
    const feet = (x, y) => { for (const k of [-.22, .22]) { pill(c, x + k * B - B * .13, y + B * .4, B * .26, B * .26, B * .07); c.fill(); } };
    feet(tx, ty); pill(c, tx - B / 2, ty - B / 2, B, B, B * .28); c.fill();
    c.lineWidth = B; c.lineCap = 'butt'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(p => c.lineTo(...p)); c.stroke();
    /* head */
    const [x, y] = head, H = B * 1.3; if (y > lo - B * .1) feet(x, y + B * .05);
    c.save(); c.translate(x, y - B * .06); for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.rotate(sin(t * 1.3) > .96 ? .07 : 0); c.beginPath(); c.moveTo(H * .08, -H * .42); c.quadraticCurveTo(H * .1, -H * .56, H * .2, -H * .68); c.lineTo(H * .45, -H * .36); c.fill(); c.restore(); }
    pill(c, -H / 2, -H * .48, H, H * .94, H * .26); c.fill();
    const goal = ptr.on ? [clamp((ptr.x - x) / (w * .4), -1, 1), clamp((ptr.y - y) / (h * .8), -1, 1)] : [sin(t * .7), .4]; lk = [mix(lk[0], goal[0], dt ? min(1, dt * 8) : 1), mix(lk[1], goal[1], dt ? min(1, dt * 8) : 1)];
    const shut = !calm && t % 3.7 < .13 ? .08 : 1; for (const s of [-1, 1]) { c.save(); c.translate(s * H * .2 + lk[0] * H * .035, -H * .08 + lk[1] * H * .03); c.scale(1, shut); c.fillStyle = '#11121d'; pill(c, -H * .145, -H * .2, H * .29, H * .4, H * .14); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(lk[0] * H * .075, H * .03 + lk[1] * H * .09, H * .032, 0, TAU); c.fill(); c.restore(); }
    c.strokeStyle = c.fillStyle = '#11121d'; c.lineWidth = H * .016; c.lineCap = 'round'; c.beginPath(); c.arc(0, H * .2, H * .018, 0, TAU); c.fill(); for (const s of [-1, 1]) { c.beginPath(); c.arc(s * H * .04, H * .21, H * .04, 0, PI); c.stroke(); } c.restore();
  });
}

export function startArt(play) {
  const $ = s => document.querySelector(s);
  glitch($('#glitch canvas'), play); rodhaCover($('#rodha .art'), play); rodhaLevels([...document.querySelectorAll('#rodha .strip canvas')]); pops($('#pops-quest canvas')); longCat($('#snake-cat .long'));
}
