// Two small puzzles in the spirit of Primary and Snake Cat. Every level was checked by a solver.
const DIR = { up: [0, -1, 1], down: [0, 1, 2], left: [-1, 0, 4], right: [1, 0, 8] };
const KEYS = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };

// Swipes, arrow keys (while the puzzle has focus) and the on-screen buttons all call move().
function controls(root, move, undo, reset) {
  let from = null;
  const board = root.querySelector('[tabindex]');
  board.addEventListener('keydown', e => {
    const d = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (d) { e.preventDefault(); move(d); } else if (e.key.toLowerCase() === 'z') undo(); else if (e.key.toLowerCase() === 'r') reset();
  });
  board.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; board.setPointerCapture(e.pointerId); });
  board.addEventListener('pointermove', e => {
    if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1];
    if (Math.hypot(x, y) < 26) return; from = null;
    move(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up'));
  });
  for (const t of ['pointerup', 'pointercancel']) board.addEventListener(t, () => from = null);
  root.querySelectorAll('[data-move]').forEach(b => b.addEventListener('click', () => move(b.dataset.move)));
  root.querySelector('[data-undo]').addEventListener('click', undo);
  root.querySelector('[data-reset]').addEventListener('click', reset);
}

/* ---------- Primary: one swipe moves every tile that has that arrow ---------- */
const COLOURS = [, '#ffee12', '#e6007e', '#ff1f2d', '#22b8f0', '#13a455', '#2b2c83', '#222'];
const MERGE = [
  { rows: ['###', '###'], tiles: [[1, 0, 1, 8], [0, 1, 2, 3], [2, 1, 4, 5]] },
  { rows: ['###', '###', '###'], tiles: [[0, 0, 1, 8], [1, 0, 2, 6], [1, 1, 4, 4], [2, 0, 1, 1]] },
  { rows: ['##..', '####', '.###', '.#..'], tiles: [[0, 0, 1, 8], [1, 0, 2, 4], [0, 1, 4, 10], [2, 1, 1, 6], [3, 1, 2, 3]] }
];
export function startMerge(root, play) {
  const board = root.querySelector('.board'), say = root.querySelector('p');
  let n = 0, level, tiles, past, busy = 0, size;
  const floor = (x, y) => level.rows[y]?.[x] === '#';
  const face = t => {
    const line = t.c > 4 || t.c === 3 ? '#fff' : '#141414', arm = { 1: 0, 2: 180, 4: 270, 8: 90 };
    const arrows = Object.entries(arm).filter(([b]) => t.a & b).map(([, r]) => `<path transform="rotate(${r} 50 50)" d="M50 54V24M39 35l11-11 11 11"/>`).join('');
    return `<svg viewBox="0 0 100 100" style="background:${COLOURS[t.c]}" fill="none" stroke="${line}" stroke-width="6">${t.c === 7 ? '' : arrows}</svg>`;
  };
  function put(el, x, y) { el.style.width = el.style.height = size + '%'; el.style.transform = `translate(${x * 100}%,${y * 100}%)`; }
  function load(i) {
    n = i; level = MERGE[i]; const w = level.rows[0].length, h = level.rows.length;
    size = 100 / w; board.style.aspectRatio = w + '/' + h; board.innerHTML = '';
    level.rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') { const el = document.createElement('i'); el.className = 'cell'; board.append(el); el.style.width = size + '%'; el.style.height = 100 / h + '%'; el.style.transform = `translate(${x * 100}%,${y * 100}%)`; } }));
    tiles = level.tiles.map(([x, y, c, a]) => ({ x, y, c, a })); past = []; paint();
    say.textContent = ['Swipe or use the arrows. A swipe moves every tile that has that arrow. Merge them all into one black tile.', 'Merged tiles keep both colours and all their arrows.', 'Last one. Five tiles, one black square.'][i];
  }
  function paint(hit = []) {
    board.querySelectorAll('.tile').forEach(e => e.remove());
    for (const t of tiles) {
      const el = document.createElement('div'); el.className = 'tile' + (hit.includes(t) ? ' pop' : ''); el.innerHTML = face(t); board.append(el);
      el.style.width = size + '%'; el.style.height = 100 / level.rows.length + '%'; el.style.transform = `translate(${t.x * 100}%,${t.y * 100}%)`; t.el = el;
    }
  }
  function move(d) {
    if (busy) return; const [dx, dy, bit] = DIR[d], before = tiles.map(({ x, y, c, a }) => ({ x, y, c, a }));
    let moved = false;
    for (const t of tiles) if (t.a & bit && floor(t.x + dx, t.y + dy)) { t.x += dx; t.y += dy; moved = true; t.el.style.transform = `translate(${t.x * 100}%,${t.y * 100}%)`; }
    if (!moved) return; past.push(before); play('click'); busy = 1;
    setTimeout(() => {
      const at = new Map(), hit = [];
      for (const t of tiles) { const k = t.x + ',' + t.y, o = at.get(k); if (o) { o.c |= t.c; o.a |= t.a; hit.push(o); } else at.set(k, t); }
      busy = 0; if (!hit.length) return;
      tiles = [...at.values()]; paint(hit);
      if (tiles.length === 1 && tiles[0].c === 7) {
        busy = 1; tiles[0].el.className = 'tile done'; play('win'); say.textContent = n < 2 ? 'Solved!' : 'All three solved. Now try the full game.';
        setTimeout(() => { busy = 0; load((n + 1) % 3); }, n < 2 ? 1300 : 3200);
      } else play('coin');
    }, 190);
  }
  controls(root, move, () => { if (!busy && past.length) { tiles = past.pop(); paint(); } }, () => { if (!busy) load(n); });
  load(0); return { move };
}

/* ---------- Snake Cat: slide until something stops you, fill every space ---------- */
const CATS = [['....', '.##.', '....', '.C..'], ['.#...', '.#.#.', '...#.', '...C.', '.....'], ['......', '.C.##.', '.#....', '.....#', '#.....', '#.....']];
export function startCat(root, play) {
  const svg = root.querySelector('svg.cat'), say = root.querySelector('p');
  let n = 0, map, path, past, busy = 0, free, face = 'down';
  const has = (x, y) => map[y]?.[x] !== undefined && map[y][x] !== '#' && !path.some(p => p[0] === x && p[1] === y);
  function load(i) {
    n = i; map = CATS[i]; past = []; face = 'down'; free = map.join('').replace(/#/g, '').length;
    const y = map.findIndex(r => r.includes('C')); path = [[map[y].indexOf('C'), y]];
    svg.setAttribute('viewBox', `-.4 -.4 ${map[0].length + .8} ${map.length + .8}`);
    say.textContent = ['Stretch the cat to fill every empty space. It slides until something stops it.', 'Stuck? Undo is your friend.', 'The last room. Think a few moves ahead.'][i]; draw();
  }
  function draw() {
    const [hx, hy] = path[path.length - 1], cx = hx + .5, cy = hy + .5, [dx, dy] = DIR[face], all = path.length === free;
    const pts = path.map(p => `${p[0] + .5},${p[1] + .5}`).join(' ');
    const [tx, ty] = path[0];
    svg.innerHTML = `<rect x="-.35" y="-.35" width="${map[0].length + .7}" height="${map.length + .7}" rx=".3" fill="#4b5270"/>` +
      map.map((r, y) => [...r].map((c, x) => c === '#' ? '' : `<rect x="${x - .01}" y="${y - .01}" width="1.02" height="1.02" fill="#0b0f1c"/><circle cx="${x + .5}" cy="${y + .5}" r=".06" fill="#39415f"/>`).join('')).join('') +
      (path.length > 1 ? `<polyline points="${pts}" fill="none" stroke="#fff" stroke-width=".76" stroke-linejoin="round" stroke-linecap="round"/>` : `<path d="M${tx + .25} ${ty + .72}q-.4 .1 -.2 -.36" fill="none" stroke="#fff" stroke-width=".1" stroke-linecap="round"/>`) +
      `<g transform="translate(${cx} ${cy})"><path d="M-.4 -.1L-.36 -.56L-.08 -.36H.08L.36 -.56L.4 -.1V.22Q.4 .4 .2 .4H-.2Q-.4 .4 -.4 .22Z" fill="#fff"/><g transform="translate(${dx * .07} ${dy * .06})" fill="#141a30">${all ? '<path d="M-.25 .03q.09 -.14 .18 0M.07 .03q.09 -.14 .18 0" fill="none" stroke="#141a30" stroke-width=".06" stroke-linecap="round"/>' : '<ellipse cx="-.16" cy="-.02" rx=".09" ry=".12"/><ellipse cx=".16" cy="-.02" rx=".09" ry=".12"/><circle cx="-.13" cy=".02" r=".03" fill="#fff"/><circle cx=".19" cy=".02" r=".03" fill="#fff"/>'}<path d="M-.04 .15H.04L0 .2Z" fill="#ff6b6b"/></g></g>`;
  }
  function move(d) {
    if (busy) return; face = d; const [dx, dy] = DIR[d]; let [x, y] = path[path.length - 1];
    if (!has(x + dx, y + dy)) return draw();
    past.push(path.length); busy = 1; play('jump');
    (function slide() {
      if (has(x + dx, y + dy)) { x += dx; y += dy; path.push([x, y]); draw(); setTimeout(slide, 45); return; }
      busy = 0;
      if (path.length === free) { busy = 1; play('win'); say.textContent = n < 2 ? 'Purrfect. Next room!' : 'Every room filled. Good cat.'; setTimeout(() => { busy = 0; load((n + 1) % 3); }, n < 2 ? 1300 : 3000); }
      else if (!Object.values(DIR).some(([a, b]) => has(x + a, y + b))) say.textContent = 'No way out from here. Undo, or start the room again.';
    })();
  }
  controls(root, move, () => { if (!busy && past.length) { path.length = past.pop(); draw(); } }, () => { if (!busy) load(n); });
  load(0); return { move };
}

/* ---------- Mysa: a real level with the rules of the game ---------- */
const MYSA = ['nvn#n', '+nnnh', 'nK<nn', 'nhnn#', 'nhnnn'];
const ART = { n: 'm-n', h: 'm-lh', v: 'm-lv', '#': 'm-ar', '+': 'm-all', '<': 'm-sw', K: 'm-king' };
const TELL = { n: 'Plain: it does nothing by itself.', h: 'Cyan: clears its whole row.', v: 'Cyan: clears its whole column.', '#': 'Red: clears everything around it.', '+': 'Green: clears the four next to it.', '<': 'Blue: swaps places with its left neighbour.', K: 'The king: never hit him.' };
export function startMysa(root, play) {
  const svg = root.querySelector('svg'), say = root.querySelector('p'), NS = 'http://www.w3.org/2000/svg', S = 5, START = say.textContent;
  const el = (n, at, up) => { const e = document.createElementNS(NS, n); for (const k in at) e.setAttribute(k, at[k]); up?.append(e); return e; };
  const at = (x, y) => y * S + x, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cells, past = [], busy = false, over = false, hover = -1, run = 0;

  /* rules. A board is a list of 25 places, each empty or { k: kind, id } */
  function fire(b, i, gone) {                     // returns false when the king is hit
    const me = b[i], x = i % S, y = (i - x) / S; b[i] = null; gone.push(me); let ok = true;
    const take = (j, wakes) => { const t = b[j]; if (!t) return; if (t.k === 'K') { ok = false; return; } if (t.k === 'n' || !wakes) { b[j] = null; gone.push(t); } else if (!fire(b, j, gone)) ok = false; };
    if (me.k === '+') { if (y) take(i - S, 1); if (y < S - 1) take(i + S, 1); if (x) take(i - 1, 1); if (x < S - 1) take(i + 1, 1); }
    if (me.k === 'h' || me.k === 'v') { const line = [...Array(S).keys()].map(n => me.k === 'h' ? at(n, y) : at(x, n)); for (const j of line) if (b[j] && 'nK'.includes(b[j].k)) take(j); for (const j of line) if (b[j] && b[j].k !== 'K') take(j, 1); }
    if (me.k === '#') for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) if (x + dx >= 0 && x + dx < S && y + dy >= 0 && y + dy < S) take(at(x + dx, y + dy));   // red clears the others without waking them
    if (me.k === '<' && x && b[i - 1]) { b[i] = b[i - 1]; b[i - 1] = null; }
    return ok;
  }
  function drop(b) { const o = Array(S * S).fill(null); for (let x = 0; x < S; x++) { let y = S - 1; for (let r = S - 1; r >= 0; r--) if (b[at(x, r)]) o[at(x, y--)] = b[at(x, r)]; } return o; }
  function tap(b, i) {
    const next = [...b], gone = []; if (b[i].k === '<') { if (!(i % S)) return null; [next[i], next[i - 1]] = [next[i - 1], next[i]]; return { next, gone, ok: true }; }
    const ok = fire(next, i, gone); return { next, gone, ok };
  }
  const usable = c => c && !'nK'.includes(c.k), left = b => b.filter(Boolean).length;
  function solve(b) {                             // shortest way to win, for the hint
    const key = q => q.map(c => c ? c.k : '.').join(''), seen = new Set([key(b)]), line = [[b, -1]];
    for (let n = 0; n < line.length && n < 4000; n++) { const [q, first] = line[n]; if (left(q) === 1) return first; q.forEach((c, i) => { if (!usable(c)) return; const r = tap(q, i); if (!r || !r.ok) return; const d = drop(r.next), k = key(d); if (!seen.has(k)) { seen.add(k); line.push([d, first < 0 ? i : first]); } }); }
    return -1;
  }

  /* pieces move, the places you point at never do: so the hover cannot jitter */
  for (const u of svg.querySelectorAll(':scope > use')) u.remove();
  const layer = el('g', {}, svg), nodes = new Map(), places = [];
  for (let i = 0; i < S * S; i++) { const r = el('rect', { x: i % S * 100, y: (i / S | 0) * 100, width: 100, height: 100, fill: 'transparent', class: 'place' }, svg); places.push(r);
    r.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hover = i; peek(); } }); r.addEventListener('pointerleave', () => { if (hover === i) { hover = -1; peek(); } });
    r.addEventListener('focus', () => { if (r.matches(':focus-visible')) { hover = i; peek(); } }); r.addEventListener('blur', () => { if (hover === i) { hover = -1; peek(); } });
    r.addEventListener('click', () => use(i)); r.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); use(i); } }); }
  function draw() {
    const here = new Set(); cells.forEach((c, i) => { const r = places[i]; r.classList.toggle('on', !!usable(c)); if (usable(c)) { r.setAttribute('tabindex', 0); r.setAttribute('role', 'button'); r.setAttribute('aria-label', TELL[c.k]); } else for (const a of ['tabindex', 'role', 'aria-label']) r.removeAttribute(a);
      if (!c) return; here.add(c.id); let n = nodes.get(c.id); if (!n) { n = el('g', { class: 'pc' }, layer); const g = el('g', { class: 'in' }, n); el('use', { href: '#' + ART[c.k] }, g); nodes.set(c.id, n); } n.style.transform = `translate(${i % S * 100 + 50}px,${(i / S | 0) * 100 + 50}px)`; });
    for (const [id, n] of nodes) if (!here.has(id)) { nodes.delete(id); n.classList.add('gone'); setTimeout(() => n.remove(), 260); }
  }
  function peek() {                               // what would happen if you clicked here
    for (const n of nodes.values()) n.classList.remove('me', 'hit', 'bad', 'tip', 'swap'); if (busy || over) return;
    const c = cells[hover]; if (!c) { say.textContent = START; return; } say.textContent = TELL[c.k]; if (!usable(c)) return; nodes.get(c.id).classList.add('me');
    const r = tap(cells, hover); if (!r) { say.textContent = 'Blue has nowhere to go here.'; return; }
    for (const g of r.gone) if (g !== c) nodes.get(g.id).classList.add('hit'); if (c.k === '<' && cells[hover - 1]) nodes.get(cells[hover - 1].id).classList.add('swap');
    if (!r.ok) { nodes.get(cells.find(q => q && q.k === 'K').id).classList.add('bad'); say.textContent = 'Careful, this one hits the king!'; }
  }
  const later = (f, ms) => { const mine = run; setTimeout(() => { if (mine === run) f(); }, calm ? 60 : ms); };
  function use(i) {
    const c = cells[i]; if (busy || over || !c) return; if (!usable(c)) { say.textContent = TELL[c.k]; return; }
    const r = tap(cells, i); if (!r) { play('click'); say.textContent = 'Blue has nowhere to go here.'; return; }
    past.push(cells); busy = true; for (const n of nodes.values()) n.classList.remove('me', 'hit', 'bad', 'tip', 'swap'); cells = r.next; draw(); play(r.ok ? (c.k === '<' ? 'click' : 'jump') : 'die');
    if (!r.ok) { svg.classList.add('ouch'); say.textContent = 'You hit the king! One step back.'; later(() => { svg.classList.remove('ouch'); busy = false; undo(); }, 1100); return; }
    later(() => { cells = drop(cells); draw(); later(() => { busy = false; if (left(cells) === 1) { over = true; svg.classList.add('win'); say.textContent = 'Solved in ' + past.length + (past.length === 1 ? ' move!' : ' moves!') + ' The real game has 30 levels.'; play('win'); } else if (!cells.some(usable)) { over = true; say.textContent = 'No moves left. Press Undo or Restart.'; } else peek(); }, 300); }, c.k === '<' ? 260 : 220);
  }
  function undo() { if (busy || !past.length) return; run++; cells = past.pop(); over = false; svg.classList.remove('win', 'ouch'); draw(); peek(); }
  function restart() { run++; past = []; busy = over = false; svg.classList.remove('win', 'ouch'); let id = run * 100; cells = [...MYSA.join('')].map(k => ({ k, id: ++id })); draw(); peek(); }
  function hint() { if (busy || over) return; const i = solve(cells); for (const n of nodes.values()) n.classList.remove('tip'); if (i < 0) { say.textContent = 'You cannot win from here. Press Undo.'; return; } nodes.get(cells[i].id).classList.add('tip'); say.textContent = 'Try the one that is jumping. ' + TELL[cells[i].k]; }
  const DO = { hint, undo, restart }; for (const b of root.querySelectorAll('[data-do]')) b.addEventListener('click', () => { if (b.dataset.do !== 'hint') play('click'); DO[b.dataset.do](); });
  restart(); return { cells: () => cells.map(c => c ? c.k : '.').join(''), solve: () => solve(cells), state: () => ({ busy, over, moves: past.length }) };
}
