// Silk colour field renderer. Runs in a worker on an OffscreenCanvas so the page's main thread stays free.
const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const fs = `precision mediump float;
uniform vec2 r;uniform vec2 m;uniform float t;uniform vec3 c0,c1,c2,c3;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.02;a*=.5;}return v;}
void main(){vec2 uv=gl_FragCoord.xy/r;vec2 asp=vec2(r.x/r.y,1.);vec2 p=uv*asp*1.4+(m-.5)*.25;float md=length((uv-m)*asp);p+=(uv-m)*asp*.55*exp(-md*md*7.);float s=t*.045;
vec2 q=vec2(fbm(p+vec2(0.,s)),fbm(p+vec2(5.2,1.3)-s));
vec2 w=vec2(fbm(p+3.*q+vec2(1.7,9.2)+s*.6),fbm(p+3.*q+vec2(8.3,2.8)-s*.4));
float f=fbm(p+2.6*w);
float fold=.5+.5*sin((uv.x*1.6+uv.y*.9)*3.2+f*5.5+s*3.);
float v=clamp(f*.85+fold*.35-.12+uv.y*.18,0.,1.);
vec3 col=mix(c0,c1,smoothstep(.0,.42,v));col=mix(col,c2,smoothstep(.38,.72,v));col=mix(col,c3,smoothstep(.72,1.05,v)*.85);
col+=(h(gl_FragCoord.xy+t)-.5)*.025;
gl_FragColor=vec4(col,1.);}`;
let gl, uR, uT, uC, uM, mx = 0.6, my = 0.5, tmx = 0.6, tmy = 0.5, w = 1, h = 1, cur, from, to, blendStart = 0, last = 0, t0 = performance.now(), running = false, still = false, timer = 0;
const BLEND = 1100;
let ts = 1; // time scale, only changed for frame-by-frame video capture
const T0 = performance.now();
const clock = () => T0 + (performance.now() - T0) * ts;
const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
const init = (canvas) => {
  gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return false;
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (k) => gl.getUniformLocation(prog, k);
  uR = U('r'); uT = U('t'); uM = U('m'); uC = ['c0', 'c1', 'c2', 'c3'].map(U);
  return true;
};
const draw = (now) => {
  if (gl.canvas.width !== w || gl.canvas.height !== h) { gl.canvas.width = w; gl.canvas.height = h; gl.viewport(0, 0, w, h); }
  gl.uniform2f(uR, w, h);
  if (from !== to) {
    const k = Math.min(1, (now - blendStart) / BLEND);
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    cur = from.map((v, i) => v + (to[i] - v) * e);
    if (k === 1) from = to;
  }
  for (let i = 0; i < 4; i++) gl.uniform3f(uC[i], cur[i * 3], cur[i * 3 + 1], cur[i * 3 + 2]);
  mx += (tmx - mx) * 0.06; my += (tmy - my) * 0.06;
  gl.uniform2f(uM, mx, my);
  gl.uniform1f(uT, still ? 12 : (now - t0) / 1000 + 12);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
};
const tick = () => {
  timer = 0;
  if (!running) return;
  const now = clock();
  draw(now);
  if (!still || from !== to || Math.abs(tmx - mx) + Math.abs(tmy - my) > 0.002) timer = setTimeout(tick, Math.max(0, 40 - (clock() - now) / ts));
};
const kick = () => { if (running && !timer) timer = setTimeout(tick, 0); };
let first = true;
onmessage = ({ data: m }) => {
  if (m.type === 'init') {
    still = m.still; ts = m.ts || 1; t0 = T0; cur = from = to = m.colors; w = m.w; h = m.h;
    if (!init(m.canvas)) return;
    running = true; draw(clock()); postMessage('ready'); kick();
  } else if (m.type === 'size') { w = m.w; h = m.h; kick(); }
  else if (m.type === 'colors') { from = cur; to = m.colors; blendStart = clock(); kick(); }
  else if (m.type === 'mouse') { tmx = m.x; tmy = m.y; kick(); }
  else if (m.type === 'run') { running = m.on; if (running) kick(); }
};
