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
