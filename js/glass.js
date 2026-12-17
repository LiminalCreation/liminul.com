/* Translucent UI FX: a web version of the look. The shapes bend what is behind them and melt together when they touch. */
import { calm } from './art.js';
const { sin, cos, min, max, hypot, PI } = Math, N = 6, FONT = '"Bagel Fat One","Arial Black",sans-serif';

/* the same five looks as the tool: [blur, bend, edge width, colour, how much colour, zoom] */
const LOOKS = {
  Clear:   { blur: .6, bend: .30, edge: .34, tint: [1, 1, 1], mix: .07, zoom: 0 },
  Frosted: { blur: 4.6, bend: .20, edge: .30, tint: [1, 1, 1], mix: .16, zoom: 0 },
  Smoked:  { blur: 3.0, bend: .22, edge: .30, tint: [.05, .03, .08], mix: .55, zoom: 0 },
  Milk:    { blur: 4.0, bend: .16, edge: .26, tint: [1, 1, 1], mix: .62, zoom: 0 },
  Lens:    { blur: 0, bend: .95, edge: .7, tint: [1, 1, 1], mix: .02, zoom: 1 }
};
const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D bg; uniform vec2 res; uniform vec4 b[${N}]; uniform float unit,blur,bend,edge,mixk; uniform vec3 tint;
float one(vec2 p, vec4 s){ float r=min(s.z,s.w); vec2 q=abs(p-s.xy)-s.zw+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float melt(float a,float c,float k){ float h=max(k-abs(a-c),0.)/k; return min(a,c)-h*h*k*.25; }
float shape(vec2 p){ float d=1e5; for(int i=0;i<${N};i++) d=melt(d,one(p,b[i]),unit*.42); return d; }
vec3 look(vec2 p,float l){ vec2 u=p/res; u=1.-abs(1.-abs(u)); return textureLod(bg,u,l).rgb; }
vec3 soft(vec2 p,float l){ if(l<1.) return look(p,l); float r=exp2(l)*.75; vec3 c=look(p,l-.6)*2.; for(int i=0;i<10;i++){ float a=float(i)*2.39996; c+=look(p+vec2(cos(a),sin(a))*r*sqrt((float(i)+.5)/10.)*1.6,l-.6);} return c/12.; }
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y); float d=shape(p); vec3 col=look(p,0.);
  float sh=shape(p-vec2(0.,unit*.11)); col*=1.-.42*smoothstep(unit*.34,-unit*.06,sh);
  if(d<1.5){
    vec2 e=vec2(1.5,0.); vec2 n=vec2(shape(p+e)-shape(p-e),shape(p+e.yx)-shape(p-e.yx)); n/=max(length(n),1e-4);
    float w=unit*edge, t=clamp(-d/w,0.,1.), k=1.-sqrt(1.-pow(1.-t,2.2)); vec2 off=-n*k*unit*bend*1.5;
    if(edge>.5) off=-n*(pow(1.-t,1.6)*1.05+.16*(1.-t))*unit*bend;
    float ca=.06*k+.015; vec3 g=vec3(soft(p+off*(1.-ca),blur).r,soft(p+off,blur).g,soft(p+off*(1.+ca),blur).b);
    g=mix(g,tint,mixk); g+=vec3(.10)*(1.-t)*(.4+.6*max(dot(n,normalize(vec2(-.5,-.85))),0.));
    float rim=smoothstep(-unit*.042,-unit*.008,d), li=abs(dot(n,normalize(vec2(-.55,-.83)))); g+=rim*(.14+.62*pow(li,2.2));
    col=mix(col,g,smoothstep(1.,-1.,d));
  }
  o=vec4(col,1.);
}`;

export function startGlass(root, play) {
  const canvas = root.querySelector('canvas'), gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'low-power' }); if (!gl) return;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return console.warn('glass', gl.getProgramInfoLog(prog));
  root.classList.add('on'); gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(gl.getAttribLocation(prog, 'a'));
  const at = n => gl.getUniformLocation(prog, n), U = Object.fromEntries(['res', 'unit', 'blur', 'bend', 'edge', 'mixk', 'tint', 'b'].map(n => [n, at(n)]));
  const back = document.createElement('canvas'), tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  let W = 0, H = 0, D = 1, unit = 100, blobs = [], raf = 0, seen = false, t = 0, last = 0, grab = null, look = { ...LOOKS.Clear, tint: [1, 1, 1] }, goal = LOOKS.Clear;

  /* what is behind the glass: colour clouds and the name */
  function paintBack() {
    back.width = canvas.width; back.height = canvas.height; const c = back.getContext('2d'), w = back.width, h = back.height; c.fillStyle = '#0b0714'; c.fillRect(0, 0, w, h);
    const R = max(w * .42, h * .62); for (const [x, y, r, col] of [[.06, .04, 1, '#7a2bff'], [.95, .05, .95, '#ff8a12'], [.6, .62, .95, '#ff1f6b'], [.17, .98, 1, '#00b4e6'], [.98, .98, .7, '#5a22ff']]) { const g = c.createRadialGradient(x * w, y * h, 0, x * w, y * h, R * r); g.addColorStop(0, col); g.addColorStop(.35, col + 'd8'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    const tall = W < 700, lines = tall ? ['Trans', 'lucent', 'UI FX'] : ['Translucent', 'UI FX']; c.font = `100px ${FONT}`; const wide = max(...lines.map(l => c.measureText(l).width)) / 100; const pad = max(W * .05, 18) * D, fs = min((w - pad * 2) / wide, h * (tall ? .27 : .43)); c.font = `${fs}px ${FONT}`; c.fillStyle = '#fff'; c.textBaseline = 'middle';
    const lh = fs * .93, y0 = h / 2 - lh * (lines.length - 1) / 2; lines.forEach((l, i) => c.fillText(l, pad, y0 + i * lh + fs * .03));
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, back); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function layout() {
    const r = canvas.getBoundingClientRect(); if (!r.width || (r.width === W && r.height === H)) return; W = r.width; H = r.height; D = min(devicePixelRatio || 1, 1.6); canvas.width = W * D; canvas.height = H * D; gl.viewport(0, 0, canvas.width, canvas.height);
    const tall = W < 700; unit = tall ? min(W * .17, H * .16) : min(H * .19, W * .1);
    /* [x, y, half width, half height] : a ball, a bar, and a drop made of three */
    const put = tall ? [[.3, .24, 1.05, 1.05], [.56, .52, 1.95, .62], [.74, .78, .9, .9], [.52, .88, .42, .42], [.9, .9, .38, .38], [.86, .16, .5, .5]] : [[.345, .33, 1.15, 1.15], [.3, .74, 2.3, .74], [.82, .63, 1.05, 1.05], [.725, .78, .46, .46], [.905, .8, .42, .42], [.6, .8, .55, .55]];
    blobs = put.map(([x, y, a, b], i) => ({ x: x * W, y: y * H, hw: a * unit, hh: b * unit, vx: 0, vy: 0, i, dx: 0, dy: 0 })); paintBack(); draw(0);
  }
  function draw(dt) {
    const k = 1 - Math.exp(-dt * 9); for (const n of ['blur', 'bend', 'edge', 'mix']) look[n] += (goal[n] - look[n]) * (dt ? k : 1); look.tint = look.tint.map((v, i) => v + (goal.tint[i] - v) * (dt ? k : 1));
    const list = new Float32Array(N * 4); blobs.forEach((b, i) => {
      if (b !== grab && dt) { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - 3 * dt; b.vy *= 1 - 3 * dt; if (b.x < b.hw * .6 || b.x > W - b.hw * .6) { b.vx *= -.7; b.x = min(max(b.x, b.hw * .6), W - b.hw * .6); } if (b.y < b.hh * .6 || b.y > H - b.hh * .6) { b.vy *= -.7; b.y = min(max(b.y, b.hh * .6), H - b.hh * .6); } }
      const still = b === grab || calm ? 0 : 1; b.s = (b.s ?? still) + (still - (b.s ?? still)) * k; b.dx = sin(t * .55 + i * 2.1) * unit * .42 * b.s; b.dy = cos(t * .43 + i * 1.3) * unit * .26 * b.s;
      list.set([(b.x + b.dx) * D, (b.y + b.dy) * D, b.hw * D, b.hh * D], i * 4);
    });
    gl.uniform2f(U.res, canvas.width, canvas.height); gl.uniform1f(U.unit, unit * D); gl.uniform1f(U.blur, look.blur + (D > 1.2 && look.blur > 1 ? .5 : 0)); gl.uniform1f(U.bend, look.bend); gl.uniform1f(U.edge, look.edge); gl.uniform1f(U.mixk, look.mix); gl.uniform3fv(U.tint, look.tint); gl.uniform4fv(U.b, list); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  let until = 0;            // with reduced motion it only moves while you use it
  const tick = now => { raf = 0; const dt = min(.05, (now - last) / 1000); last = now; t += dt; draw(dt || .001); if (seen && (!calm || grab || now < until)) raf = requestAnimationFrame(tick); };
  const wake = () => { until = performance.now() + 1500; if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  new ResizeObserver(layout).observe(canvas); new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { if (calm) draw(0); else wake(); } }, { rootMargin: '60px' }).observe(canvas);
  document.fonts.ready.then(() => { if (W) { paintBack(); draw(0); } });
  canvas.addEventListener('webglcontextlost', () => root.classList.remove('on'));

  /* drag */
  const pos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const hit = (x, y, more = 0) => [...blobs].reverse().find(b => { const r = min(b.hw, b.hh), qx = Math.abs(x - b.x - b.dx) - b.hw + r, qy = Math.abs(y - b.y - b.dy) - b.hh + r; return hypot(max(qx, 0), max(qy, 0)) - r < more; });
  let hold = [0, 0], prev = [0, 0, 0];
  canvas.addEventListener('pointerdown', e => { if (e.button) return; const [x, y] = pos(e), b = hit(x, y, e.pointerType === 'touch' ? 10 : 3); if (!b) return; b.x += b.dx; b.y += b.dy; b.s = 0; b.dx = b.dy = 0; grab = b; hold = [b.x - x, b.y - y]; prev = [x, y, e.timeStamp]; b.vx = b.vy = 0; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; play('click'); wake(); });
  canvas.addEventListener('pointermove', e => { const [x, y] = pos(e); if (!grab) { if (e.pointerType === 'mouse') canvas.style.cursor = hit(x, y) ? 'grab' : ''; return; } grab.x = min(max(x + hold[0], 0), W); grab.y = min(max(y + hold[1], 0), H); const dt = max(8, e.timeStamp - prev[2]) / 1000; grab.vx = grab.vx * .6 + (x - prev[0]) / dt * .4; grab.vy = grab.vy * .6 + (y - prev[1]) / dt * .4; prev = [x, y, e.timeStamp]; wake(); });
  const drop = e => { if (!grab) return; if (e.timeStamp - prev[2] > 90 || calm) grab.vx = grab.vy = 0; const v = hypot(grab.vx, grab.vy), top = 900; if (v > top) { grab.vx *= top / v; grab.vy *= top / v; } grab = null; canvas.style.cursor = ''; wake(); };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  canvas.addEventListener('touchstart', e => { const r = canvas.getBoundingClientRect(), q = e.touches[0]; if (hit(q.clientX - r.left, q.clientY - r.top, 10)) e.preventDefault(); }, { passive: false });   // on a shape: drag it. Anywhere else: scroll the page

  const bar = root.querySelector('.looks'); bar.append(...Object.keys(LOOKS).map((name, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = name; b.setAttribute('aria-pressed', !i); b.addEventListener('click', () => { goal = LOOKS[name]; for (const q of bar.children) q.setAttribute('aria-pressed', q === b); play('coin'); wake(); }); return b; }));
  return { blobs: () => blobs, look: () => look };
}
