// Silk colour field: a small WebGL shader behind the hero, rendered in a worker (OffscreenCanvas).
// Without OffscreenCanvas the CSS gradient stays as the background.
(() => {
  const PALETTES = {
    teal: ['#021f27', '#04708a', '#19c3d4', '#c4f7f3'],
    cobalt: ['#07035c', '#1a0fe0', '#4b5bff', '#c3c9ff'],
    ember: ['#6e1a02', '#e0520c', '#f5b301', '#fff08a'],
    lime: ['#00331a', '#0a9d55', '#2fe07a', '#e4ff8f'],
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const flat = (k) => PALETTES[k].flatMap(hex);
  const canvas = document.querySelector('[data-silk]');
  if (!canvas || !('transferControlToOffscreen' in canvas) || !window.Worker) return;
  const SCALE = matchMedia('(max-width: 760px)').matches ? 0.25 : 0.4;
  const dims = () => ({ w: Math.max(1, Math.round(canvas.clientWidth * SCALE)), h: Math.max(1, Math.round(canvas.clientHeight * SCALE)) });
  const checked = document.querySelector('input[name="way"]:checked');
  const start = () => {
    const off = canvas.transferControlToOffscreen();
    const worker = new Worker('/silk-worker.js');
    worker.onmessage = () => canvas.classList.add('on');
    worker.postMessage({ type: 'init', canvas: off, colors: flat(checked ? checked.value : 'teal'), still: false, ts: Number(new URLSearchParams(location.search).get('ts')) || 1, ...dims() }, [off]);
    let pend = false, px = 0.6, py = 0.5;
    const hero = canvas.parentElement;
    hero.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      px = (e.clientX - r.left) / r.width; py = 1 - (e.clientY - r.top) / r.height;
      if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; worker.postMessage({ type: 'mouse', x: px, y: py }); }); }
    }, { passive: true });
    let rt = 0;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => worker.postMessage({ type: 'size', ...dims() }), 150); }, { passive: true });
    new IntersectionObserver(([e]) => worker.postMessage({ type: 'run', on: e.isIntersecting && !document.hidden })).observe(canvas);
    document.addEventListener('visibilitychange', () => worker.postMessage({ type: 'run', on: !document.hidden }));
    document.querySelectorAll('input[name="way"]').forEach((input) =>
      input.addEventListener('change', () => worker.postMessage({ type: 'colors', colors: flat(input.value) })),
    );
  };
  const later = () => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 2500 }) : setTimeout(start, 200));
  if (document.readyState === 'complete') later();
  else addEventListener('load', later, { once: true });
})();
