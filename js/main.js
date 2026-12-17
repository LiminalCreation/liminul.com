import { startHero } from './hero.js';
import { startMerge, startCat, startMysa } from './puzzles.js';
import { startArt } from './art.js';
import { startRodha2 } from './rodha2.js';
import { startEgg } from './egg.js';
import { startGlass } from './glass.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* sound: off until asked for. Every sound is made here in code, so there are no audio files. */
let sound = false, audio;
const SOUNDS = {            // [wave, from Hz, to Hz, seconds, delay]
  jump: [['triangle', 260, 620, .13, 0]],
  click: [['square', 420, 300, .05, 0]],
  coin: [['triangle', 880, 880, .07, 0], ['triangle', 1320, 1320, .16, .07]],
  die: [['sawtooth', 320, 50, .3, 0]],
  win: [['triangle', 523, 523, .12, 0], ['triangle', 659, 659, .12, .11], ['triangle', 784, 784, .12, .22], ['triangle', 1047, 1047, .34, .33]]
};
const play = name => {
  if (!sound) return;
  audio ||= new AudioContext(); audio.resume();
  for (const [wave, from, to, len, wait] of SOUNDS[name]) {
    const t = audio.currentTime + wait, o = audio.createOscillator(), g = audio.createGain();
    o.type = wave; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(wave === 'triangle' ? .2 : .07, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
  }
};
const soundBtn = $('#sound');
soundBtn.addEventListener('click', () => { sound = !sound; soundBtn.setAttribute('aria-pressed', sound); soundBtn.textContent = sound ? 'Sound on' : 'Sound off'; play('coin'); });

/* opening level */
document.fonts.load('100px "Bagel Fat One"').catch(() => {}).then(() => {
  document.documentElement.classList.add('js');
  window.hero = startHero({ hero: $('#top'), canvas: $('#top canvas'), hud: $('[data-hud]'), play, onWin: () => $('#rally').scrollIntoView() });
});
startArt(play);
window.race = startRodha2(play); window.egg = startEgg($('#balance'), play); window.glass = startGlass($('#uifx'), play);
window.merge = startMerge($('#merge'), play); window.cat = startCat($('#cat'), play); window.mysa = startMysa($('#mysa-toy'), play);

/* the ball on the top bar */
const rail = $('.rail'), roller = $('.roller'), stops = $$('[data-stop]').map(sec => {
  const a = document.createElement('a'); a.href = '#' + sec.id; a.innerHTML = '<span></span>'; a.firstChild.textContent = sec.dataset.stop; a.setAttribute('aria-label', sec.dataset.stop); rail.append(a); return { sec, a };
});
let max = 1;
function measure() { max = Math.max(1, document.documentElement.scrollHeight - innerHeight); for (const s of stops) s.a.style.left = (s.p = Math.min(1, s.sec.offsetTop / max)) * 100 + '%'; roll(); }
function roll() {
  const p = Math.min(1, Math.max(0, scrollY / max)), x = p * rail.clientWidth;
  roller.style.transform = `translateX(${x}px) rotate(${x / 15}rad)`;
  for (const s of stops) s.a.classList.toggle('past', s.p <= p + .002);
}
addEventListener('scroll', roll, { passive: true }); new ResizeObserver(measure).observe(document.body); addEventListener('resize', measure); measure();

/* videos: load when close, play only while on screen */
for (const box of $$('.view:has(video)')) {
  const v = $('video', box), b = $('.pause', box); let stopped = calm;
  const label = () => b.textContent = v.paused ? 'Play video' : 'Pause video';
  const load = () => { if (v.src) return; const big = innerWidth > 900 && v.dataset.big && v.canPlayType('video/mp4; codecs="av01.0.08M.08"'); v.src = big ? v.dataset.big : v.dataset.src; };
  v.addEventListener('play', label); v.addEventListener('pause', label); label();
  b.addEventListener('click', () => { load(); if (v.paused) { stopped = false; v.play(); } else { stopped = true; v.pause(); } });
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !stopped) { load(); v.play().catch(label); } else v.pause(); }, { rootMargin: '120px' }).observe(v);
}

const copy = $('#copy');
copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(copy.dataset.email); copy.textContent = 'Copied'; } catch { copy.textContent = copy.dataset.email; } setTimeout(() => copy.textContent = 'Copy email', 2200); });

/* visitor counter (GoatCounter, no cookies): also count which game, store or contact link is clicked */
const countClick = e => {
  const a = e.target.closest('a[href^="http"], a[href^="mailto"], #copy'); if (!a || e.button > 1) return;
  const name = $('b', a)?.textContent || a.textContent.trim(), sec = a.closest('section');
  let sub = a.closest('.go'); while (sub && sub.tagName !== 'H3') sub = sub.previousElementSibling;   // the small heading right above, if there is one
  const where = sub?.textContent || sec?.dataset.stop || (sec && $('h2', sec)?.textContent) || 'Footer';
  window.goatcounter?.count?.({ event: true, path: 'click: ' + where + ' > ' + (a === copy ? 'Copy email' : name), title: a.href || 'Copy email' });
};
document.addEventListener('click', countClick, true); document.addEventListener('auxclick', countClick, true);
