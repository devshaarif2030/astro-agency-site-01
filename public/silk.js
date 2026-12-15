// Silk colour field: tiny WebGL shader behind the hero. Runs after load, pauses off screen.
const main = () => {
  const PALETTES = {
    teal: ['#021f27', '#04708a', '#19c3d4', '#c4f7f3'],
    cobalt: ['#07035c', '#1a0fe0', '#4b5bff', '#c3c9ff'],
    ember: ['#6e1a02', '#e0520c', '#f5b301', '#fff08a'],
    lime: ['#00331a', '#0a9d55', '#2fe07a', '#e4ff8f'],
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const flat = (k) => PALETTES[k].flatMap(hex);

  const canvas = document.querySelector('[data-silk]');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;

  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision mediump float;
uniform vec2 r;uniform float t;uniform vec3 c0,c1,c2,c3;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.02;a*=.5;}return v;}
void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=uv*vec2(r.x/r.y,1.)*1.4;float s=t*.045;
vec2 q=vec2(fbm(p+vec2(0.,s)),fbm(p+vec2(5.2,1.3)-s));
vec2 w=vec2(fbm(p+3.*q+vec2(1.7,9.2)+s*.6),fbm(p+3.*q+vec2(8.3,2.8)-s*.4));
float f=fbm(p+2.6*w);
float fold=.5+.5*sin((uv.x*1.6+uv.y*.9)*3.2+f*5.5+s*3.);
float v=clamp(f*.85+fold*.35-.12+uv.y*.18,0.,1.);
vec3 col=mix(c0,c1,smoothstep(.0,.42,v));col=mix(col,c2,smoothstep(.38,.72,v));col=mix(col,c3,smoothstep(.72,1.05,v)*.85);
col+=(h(gl_FragCoord.xy+t)-.5)*.025;
gl_FragColor=vec4(col,1.);}`;

  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  const par = gl.getExtension('KHR_parallel_shader_compile');
  let U, uR, uT, uC, ready = false;
  const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200));
  const setup = () => {
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    U = (k) => gl.getUniformLocation(prog, k);
    uR = U('r'); uT = U('t'); uC = ['c0', 'c1', 'c2', 'c3'].map(U);
    ready = true;
    kick();
  };
  const waitLink = () => {
    if (par && !gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR)) return setTimeout(waitLink, 60);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    idle(setup);
  };
  // Each step runs in its own idle task so no single task blocks the main thread for long.
  idle(() => { gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
    idle(() => { gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
      idle(() => { gl.linkProgram(prog); setTimeout(waitLink, 60); }); }); });

  const root = document.documentElement;
  let cur = flat(root.dataset.way || 'teal'), from = cur, to = cur, blendStart = 0;
  const BLEND = 1100;

  const SCALE = matchMedia('(max-width: 760px)').matches ? 0.22 : 0.4; // render at half resolution: a soft gradient needs no more
  const size = () => {
    const w = Math.max(1, Math.round(canvas.clientWidth * SCALE));
    const hh = Math.max(1, Math.round(canvas.clientHeight * SCALE));
    if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; gl.viewport(0, 0, w, hh); }
    gl.uniform2f(uR, w, hh);
  };

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = true, raf = 0, t0 = performance.now(), shown = false;

  let last = 0;
  const draw = (now) => {
    size();
    if (from !== to) {
      const k = Math.min(1, (now - blendStart) / BLEND);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      cur = from.map((v, i) => v + (to[i] - v) * e);
      if (k === 1) from = to;
    }
    for (let i = 0; i < 4; i++) gl.uniform3f(uC[i], cur[i * 3], cur[i * 3 + 1], cur[i * 3 + 2]);
    gl.uniform1f(uT, still ? 12 : (now - t0) / 1000 + 12);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!shown) { shown = true; canvas.classList.add('on'); }
  };
  const loop = (now) => { if (!ready) { raf = 0; return; } if (now - last >= 40) { last = now; draw(now); } raf = visible && (!still || from !== to) ? requestAnimationFrame(loop) : 0; };
  const kick = () => { if (ready && !raf) raf = requestAnimationFrame(loop); };

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) kick(); });
  addEventListener('resize', kick, { passive: true });

  document.querySelectorAll('input[name="way"]').forEach((input) => {
    input.addEventListener('change', () => {
      root.dataset.way = input.value;
      from = cur; to = flat(input.value); blendStart = performance.now();
      kick();
    });
  });
  kick();
};
const start = () => (window.requestIdleCallback ? requestIdleCallback(main, { timeout: 3000 }) : setTimeout(main, 300));
if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
