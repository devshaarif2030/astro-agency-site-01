// Small motion layer: cursor, magnetic buttons, tilt cards, pointer-follow previews,
// scroll-speed marquees and a reveal fallback. Pointer work is batched into one rAF.
(() => {
  const root = document.documentElement;
  root.classList.add('fx');
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Reveal: fade up once on entry, siblings stagger
  const rvs = [...document.querySelectorAll('.rv')];
  for (const el of rvs) {
    const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('rv'));
    const i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty('--d', Math.min(i * 0.12, 0.6).toFixed(2) + 's');
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -12% 0px' });
  rvs.forEach((el) => io.observe(el));

  // Marquees speed up and skew with scroll velocity
  const tracks = [...document.querySelectorAll('.big-mq .track, .ticker-track')];
  const bigs = [...document.querySelectorAll('.big-mq')];
  let lastY = scrollY, vel = 0, scrolling = false;
  const settle = () => {
    const dy = scrollY - lastY; lastY = scrollY;
    vel += (Math.max(-60, Math.min(60, dy)) - vel) * 0.18;
    const rate = 1 + Math.abs(vel) / 6;
    for (const t of tracks) for (const a of t.getAnimations()) a.playbackRate = vel < -0.5 ? -rate : rate;
    const skew = (-vel / 4).toFixed(2) + 'deg';
    for (const b of bigs) b.style.setProperty('--skew', skew);
    if (Math.abs(vel) > 0.05 || Math.abs(dy) > 0) requestAnimationFrame(settle);
    else { scrolling = false; for (const t of tracks) for (const a of t.getAnimations()) a.playbackRate = 1; }
  };
  addEventListener('scroll', () => { if (!scrolling) { scrolling = true; requestAnimationFrame(settle); } }, { passive: true });

  // Sticky glass header: appears after the hero, hides on scroll down, returns on scroll up
  const hero = document.querySelector('.hero'), navEl = document.querySelector('.nav');
  if (hero && navEl) {
    let lastS = scrollY, ticking = false;
    const onScroll = () => {
      ticking = false;
      const y = scrollY, past = y > hero.offsetHeight;
      if (past !== root.classList.contains('stuck')) {
        // keep the hero's height steady when the nav leaves the flow
        hero.style.paddingTop = past ? navEl.offsetHeight + 'px' : '';
        root.classList.toggle('stuck', past);
      }
      if (past && !root.classList.contains('menu-open') && !navEl.matches(':hover, :focus-within')) {
        if (y > lastS + 6) root.classList.add('nav-hide');
        else if (y < lastS - 6) root.classList.remove('nav-hide');
      } else root.classList.remove('nav-hide');
      const max = document.documentElement.scrollHeight - innerHeight;
      navEl.style.setProperty('--sp', max > 0 ? (y / max).toFixed(4) : 0);
      lastS = y;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();
  }

  // Mobile menu: full screen, circle reveal from the button
  const mnav = document.getElementById('mnav'), burger = document.querySelector('.burger');
  if (mnav && burger) {
    const open = () => {
      mnav.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => mnav.classList.add('open')));
      root.classList.add('menu-open');
      burger.setAttribute('aria-expanded', 'true');
      setTimeout(() => mnav.querySelector('.mnav-close').focus(), 50);
    };
    const close = () => {
      mnav.classList.remove('open');
      root.classList.remove('menu-open');
      burger.setAttribute('aria-expanded', 'false');
      setTimeout(() => { if (!mnav.classList.contains('open')) { mnav.hidden = true; mnav.querySelectorAll('details').forEach((d) => (d.open = false)); } }, 900);
      burger.focus({ preventScroll: true });
    };
    // Accordion: animate the sub list height, one section open at a time
    const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
    const fold = (d) => {
      const sub = d.querySelector('.mnav-sub');
      d.classList.add('closing');
      const a = sub.animate([{ height: sub.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 450, easing: ease });
      a.onfinish = () => { d.open = false; d.classList.remove('closing'); };
    };
    mnav.querySelectorAll('.mnav-list details').forEach((d) => {
      d.querySelector('summary').addEventListener('click', (e) => {
        e.preventDefault();
        if (d.open) { fold(d); return; }
        mnav.querySelectorAll('.mnav-list details[open]').forEach((o) => o !== d && fold(o));
        d.open = true;
        const sub = d.querySelector('.mnav-sub');
        sub.animate([{ height: '0px', opacity: 0 }, { height: sub.offsetHeight + 'px', opacity: 1 }], { duration: 600, easing: ease });
      });
    });

    burger.addEventListener('click', open);
    mnav.addEventListener('click', (e) => { if (e.target.closest('[data-mnav-close]')) close(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && mnav.classList.contains('open')) close(); });
  }

  if (!fine) return;

  // Work rail: pin the section on desktop and map vertical scroll to sideways movement
  const work = document.querySelector('.work'), rail = document.querySelector('.rail');
  if (work && rail && innerWidth > 860 && innerHeight > 620) {
    root.classList.add('pin');
    let start = 0, dist = 0;
    const measure = () => {
      dist = rail.scrollWidth - rail.clientWidth;
      work.style.setProperty('--pin-h', (innerHeight + dist) + 'px');
      start = work.getBoundingClientRect().top + scrollY;
      drive();
    };
    const drive = () => {
      const p = Math.min(1, Math.max(0, (scrollY - start) / (dist || 1)));
      rail.scrollLeft = p * dist;
    };
    addEventListener('scroll', drive, { passive: true });
    addEventListener('resize', measure);
    addEventListener('load', measure);
    measure();
  }

  // Cursor
  const cur = document.querySelector('.cursor');
  let tx = -100, ty = -100, cx = -100, cy = -100, moving = false;
  const follow = () => {
    cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22;
    cur.style.setProperty('--cx', cx.toFixed(1) + 'px');
    cur.style.setProperty('--cy', cy.toFixed(1) + 'px');
    if (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.3) requestAnimationFrame(follow); else moving = false;
  };
  addEventListener('pointermove', (e) => {
    tx = e.clientX; ty = e.clientY;
    if (!moving) { moving = true; requestAnimationFrame(follow); }
  }, { passive: true });
  const mark = (t) => {
    if (!t || !t.closest) return;
    cur.classList.toggle('view', !!t.closest('.proj'));
    const inMega = !!t.closest('.mega');
    cur.classList.toggle('in-mega', inMega);
    cur.classList.toggle('link', !inMega && !t.closest('.proj') && !!t.closest('a, button, label, summary'));
  };
  document.addEventListener('pointerover', (e) => mark(e.target));
  // content moves under a still pointer while scrolling (pinned rail), so re-check what is under it
  let checking = false;
  addEventListener('scroll', () => {
    if (checking || tx < 0) return; checking = true;
    requestAnimationFrame(() => { checking = false; mark(document.elementFromPoint(tx, ty)); });
  }, { passive: true });

  // Magnetic buttons
  document.querySelectorAll('[data-mag]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * 0.3).toFixed(1) + 'px');
      el.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * 0.4).toFixed(1) + 'px');
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--mx', '0px'); el.style.setProperty('--my', '0px'); });
  });

  // 3D tilt + glare on project cards
  document.querySelectorAll('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.classList.add('hot');
      el.style.setProperty('--ry', ((px - 0.5) * 10).toFixed(2) + 'deg');
      el.style.setProperty('--rx', ((0.5 - py) * 8).toFixed(2) + 'deg');
      el.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
      el.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
    });
    el.addEventListener('pointerleave', () => {
      el.classList.remove('hot');
      el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
    });
  });

  // Service preview image follows the pointer
  document.querySelectorAll('.svc-row').forEach((row) => {
    row.addEventListener('pointermove', (e) => {
      const r = row.getBoundingClientRect();
      row.style.setProperty('--tx', (e.clientX - r.left) + 'px');
      row.style.setProperty('--ty', (e.clientY - r.top) + 'px');
    });
  });
})();
