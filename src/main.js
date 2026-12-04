import * as THREE from 'three';
import gsap from 'gsap';
import Lenis from 'lenis';
import { createStage } from './gfx/stage.js';
import { buildWorld, TRAVEL, repCurve } from './story/world.js';
import { T, SET_AT, buildState, buildTimeline, createUI, isPortrait } from './story/film.js';
import { parse, push, onChange, TITLES, PAPER } from './story/router.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const $ = (s) => document.querySelector(s);

// Moments of the film that the other pages borrow as backdrops.
const POSE_AT = { hero: 0.05, line: 2.95, macro: 4.38, explode: 5.36, floor: 7.6, phone: 9.4, desk: 11.4, kit: 13.2 };
const POSE_FIX = { desk: { chart: 1 }, kit: { dim: 0, fx: 0.1, fz: -0.6 }, macro: { callouts: 0 }, floor: { offXAdd: 0.08 } };

// The plain document: no 3D scene, every word still readable. Used when the browser has no
// WebGL 2, when the scene fails to start, and with ?static for checking.
function plain(reason) {
  if (reason) console.warn('SetQ is showing the plain document:', reason);
  const views = { home: $('#view-home'), product: $('#view-product'), company: $('#view-company'), investors: $('#view-investors'), legal: $('#view-legal') };
  const body = document.body;
  body.classList.remove('loading', 'intro');
  body.classList.add('static');
  function show() {
    const r = parse();
    for (const k in views) views[k].hidden = k !== r.route;
    body.dataset.route = r.route;
    body.classList.toggle('ink', PAPER.includes(r.route));
    body.classList.toggle('onpaper', PAPER.includes(r.route));
    document.title = TITLES[r.route];
    const el = r.target && document.getElementById(r.target);
    window.scrollTo(0, el ? el.getBoundingClientRect().top + window.scrollY - 24 : 0);
  }
  const menu = $('#menu');
  const btn = $('.menu-btn');
  const setMenu = (open) => {
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Close' : 'Menu';
    body.classList.toggle('menu-open', open);
  };
  btn.addEventListener('click', () => setMenu(menu.hidden));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    const jump = a.dataset.jump || (a.dataset.set !== undefined ? (a.dataset.set === '8' ? 'founding-gyms' : 'set-08') : null);
    if (jump) {
      e.preventDefault();
      const el = document.getElementById(jump);
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 24, behavior: 'smooth' });
    } else if (a.hasAttribute('data-link')) {
      e.preventDefault();
      setMenu(false);
      push(a.getAttribute('href'));
      show();
    }
  });
  onChange(show);
  show();
  window.__ready = true;
}

async function boot() {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (new URLSearchParams(location.search).has('static') || !gl) return plain('no WebGL 2');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  await Promise.all(
    ['600 64px "Hanken Grotesk"', '300 84px "Hanken Grotesk"', '400 30px "Hanken Grotesk"', '700 60px "Hanken Grotesk"', '500 24px "Geist Mono"', '400 21px "Geist Mono"', 'italic 900 200px "Barlow Condensed"', '400 32px "Space Mono"', '700 32px "Space Mono"'].map((f) => document.fonts.load(f)),
  ).catch(() => {});

  const q = new URLSearchParams(location.search);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touchSmall = isPortrait() || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900);
  const quality = q.get('q') || (touchSmall ? 'low' : 'high');
  const maxDpr = parseFloat(q.get('dpr') || '1.5');

  const canvas = $('#stage');
  const film = $('#film');
  const paper = $('#set-08');
  const veil = $('#veil');
  const ov = $('#ov');
  const anchors = [...film.querySelectorAll('.anchor')];
  const views = { home: $('#view-home'), product: $('#view-product'), company: $('#view-company'), investors: $('#view-investors'), legal: $('#view-legal') };
  film.style.setProperty('--screens', String(T + 1));

  const stage = createStage(canvas, { quality });
  const world = await buildWorld(stage);
  const st = buildState();
  let tl = buildTimeline(st);
  let portrait = isPortrait();
  const ui = createUI(world, st);

  /* poses: snapshots of the film's state, taken once per layout */
  let poses = {};
  function snapshot() {
    poses = {};
    const keep = { light: st.light, beamGrow: st.beamGrow, swayX: st.swayX, swayY: st.swayY, swayAmount: st.swayAmount };
    for (const name in POSE_AT) {
      tl.time(POSE_AT[name]);
      const p = {};
      for (const k in st) if (typeof st[k] === 'number' && !(k in keep) && k !== 'time' && k !== 'lift2') p[k] = st[k];
      const fix = { ...(POSE_FIX[name] || {}) };
      if (fix.offXAdd && !isPortrait()) p.offX += fix.offXAdd;
      delete fix.offXAdd;
      poses[name] = Object.assign(p, fix, { time: POSE_AT[name] });
    }
    tl.time(0);
  }
  snapshot();

  /* layout */
  let range = 1;
  let dprCap = maxDpr;
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:100lvh;visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);
  let sized = '';
  function layout() {
    const sw = window.innerWidth;
    const sh = Math.max(window.innerHeight, probe.offsetHeight || 0);
    const key = `${sw}x${sh}@${dprCap}`;
    if (key !== sized) {
      sized = key;
      stage.resize(sw, sh, dprCap);
    }
    range = Math.max(1, film.offsetHeight - window.innerHeight);
    anchors.forEach((a, i) => (a.style.top = `${(SET_AT[i] / T) * range + 2}px`));
    if (isPortrait() !== portrait) {
      portrait = isPortrait();
      tl.kill();
      tl = buildTimeline(st);
      snapshot();
      if (route !== 'home' && pose) Object.assign(st, poses[pose]);
    }
  }

  const lenis = reduce ? null : new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.85 });
  const scrollToY = (y, immediate = false) => {
    if (lenis) lenis.scrollTo(y, immediate ? { immediate: true, force: true } : { duration: 1.8, easing: (x) => 1 - Math.pow(1 - x, 4) });
    else window.scrollTo({ top: y, behavior: immediate ? 'auto' : 'smooth' });
  };

  // Where a named place sits on the page, clear of the fixed header.
  const yOf = (id) => {
    const el = id && document.getElementById(id);
    if (!el) return 0;
    return Math.max(0, el.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0));
  };

  /* routes */
  let route = 'home';
  let pose = null;
  let busy = false;
  let stageVisible = true;

  function setPose(name, instant) {
    if (!poses[name] || (name === pose && !instant)) return;
    const from = pose;
    pose = name;
    const target = poses[name];
    gsap.killTweensOf(st);
    const cut = instant || !from || (poses[from].studio > 0.5) !== (target.studio > 0.5);
    if (cut && !instant) {
      // Different rooms: dip the picture rather than fly between them.
      canvas.style.opacity = 0;
      ov.style.opacity = 0;
      setTimeout(() => {
        Object.assign(st, target);
        canvas.style.opacity = 1;
        ov.style.opacity = 1;
      }, 300);
    } else if (cut) {
      Object.assign(st, target);
    } else {
      gsap.to(st, { ...target, duration: reduce ? 0.01 : 1.6, ease: 'power3.inOut', overwrite: true });
    }
  }

  const stageIO = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting && route !== 'home' && e.target.closest('.view') === views[route]) {
          e.target.classList.add('in');
          setPose(e.target.dataset.pose, false);
        }
      }
    },
    { rootMargin: '-46% 0px -46% 0px' },
  );
  const seenIO = new IntersectionObserver((entries) => {
    for (const e of entries) e.target._vis = e.isIntersecting;
    stageVisible = [...document.querySelectorAll(`#view-${route} .stage`)].some((s) => s._vis);
  });
  document.querySelectorAll('.stage').forEach((s) => {
    stageIO.observe(s);
    seenIO.observe(s);
  });

  function show(next, target) {
    route = next;
    document.body.dataset.route = next;
    for (const k in views) views[k].hidden = k !== next;
    document.title = TITLES[next];
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === next));
    document.body.classList.remove('ink', 'onpaper', 'oncoal', 'floor');
    gsap.killTweensOf(st);
    pose = null;
    if (lenis) lenis.resize();
    if (next === 'home') {
      layout();
      scrollToY(yOf(target), true);
    } else {
      scrollToY(yOf(target), true);
      const first = views[next].querySelector('.stage');
      stageVisible = !!first;
      document.querySelectorAll(`#view-${next} .stage`).forEach((s) => s.classList.remove('in'));
      if (first) {
        setPose(first.dataset.pose, true);
        requestAnimationFrame(() => first.classList.add('in'));
      }
    }
  }

  // The line wipes the old page away and draws the new one in.
  function go(next, target, animate = true) {
    if (busy) return;
    closeMenu();
    if (next === route) return scrollToY(yOf(target));
    if (!animate || reduce) return show(next, target);
    busy = true;
    const toPaper = next === 'company' || next === 'legal' || (next === 'home' && target);
    veil.style.background = toPaper ? '#f2eee5' : '#030304';
    gsap.timeline({ onComplete: () => (busy = false) })
      .set(veil, { transformOrigin: 'left center', scaleX: 0 })
      .to(veil, { scaleX: 1, duration: 0.62, ease: 'power3.inOut' })
      .add(() => show(next, target))
      .set(veil, { transformOrigin: 'right center' }, '+=0.12')
      .to(veil, { scaleX: 0, duration: 0.78, ease: 'power3.inOut' });
  }

  const menu = $('#menu');
  const menuBtn = $('.menu-btn');
  function closeMenu() {
    menu.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.textContent = 'Menu';
    document.body.classList.remove('menu-open');
  }
  menuBtn.addEventListener('click', () => {
    const open = menu.hidden;
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Close' : 'Menu';
    document.body.classList.toggle('menu-open', open);
  });

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    if (a.dataset.set !== undefined) {
      e.preventDefault();
      const i = +a.dataset.set;
      const y = i < 7 ? (SET_AT[i] / T) * range + 2 : document.getElementById(i === 7 ? 'set-08' : 'founding-gyms').getBoundingClientRect().top + window.scrollY;
      return scrollToY(y);
    }
    if (a.dataset.jump) {
      e.preventDefault();
      if (document.getElementById(a.dataset.jump)) scrollToY(yOf(a.dataset.jump));
      return;
    }
    if (a.hasAttribute('data-link')) {
      e.preventDefault();
      if (a.dataset.role) ui.setRole(a.dataset.role);
      const path = a.getAttribute('href');
      push(path);
      const r = parse();
      go(r.route, r.target);
    }
  });
  onChange(() => {
    const r = parse();
    go(r.route, r.target);
  });

  // Opening: one red point, the line, then the room.
  const first = parse();
  const skipIntro = q.has('t') || reduce || first.route !== 'home' || !!first.target;
  if (skipIntro) {
    st.light = 1;
    st.beamGrow = 1;
  }
  function intro() {
    document.body.classList.remove('loading');
    if (skipIntro) return;
    document.body.classList.add('intro');
    gsap.to(st, { beamGrow: 1, duration: 1.0, ease: 'power3.out', delay: 0.5 });
    gsap.to(st, { light: 1, duration: 2.4, ease: 'power2.inOut', delay: 0.9 });
    setTimeout(() => document.body.classList.remove('intro'), 3800);
  }

  layout();
  window.addEventListener('resize', layout);
  if (first.route !== 'home' || first.target) show(first.route, first.target);

  const timer = new THREE.Timer();
  let frames = 0;
  // If the device cannot hold the frame rate, give up resolution and blur before smoothness.
  let level = 0;
  let acc = 0;
  let n = 0;
  let lastNow = 0;
  function watch(now) {
    const d = now - lastNow;
    lastNow = now;
    if (d > 0 && d < 250) {
      acc += d;
      n++;
    }
    if (n < 90) return;
    const avg = acc / n;
    acc = 0;
    n = 0;
    if (avg > 30 && level < 3 && !q.has('t')) {
      level++;
      if (level === 1) stage.dofAllowed = false;
      if (level === 2) dprCap = Math.min(dprCap, 1.25);
      if (level === 3) {
        dprCap = 1;
        stage.ao.configuration.halfRes = true;
      }
      layout();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (lenis) lenis.raf(now);
    watch(now);
    timer.update(now);
    const dt = Math.min(0.05, timer.getDelta());
    const t = window.__clock ?? timer.getElapsed(); // a fixed clock makes recorded walkthroughs repeatable
    let covered;
    if (route === 'home') {
      const time = clamp(window.scrollY / range) * T;
      st.time = time;
      tl.time(time);
      st.lift2 = st.u2 > 0 && st.u2 < 1 ? TRAVEL * repCurve(st.u2 * 3 * 0.9999) : 0;
      covered = paper.getBoundingClientRect().top <= 0;
    } else {
      // On the other pages the scene holds a pose, and some poses stay alive.
      if (pose === 'line') {
        st.u2 = (t / 11) % 1;
        st.lift2 = TRAVEL * repCurve(st.u2 * 3 * 0.9999);
      } else st.lift2 = 0;
      covered = !stageVisible;
    }
    if (!covered) {
      world.apply(st, t);
      stage.camera.updateMatrixWorld();
    }
    ui.update(dt, t, route === 'home' ? null : route, stageVisible);
    if (!covered) stage.render(dt);
    frames++;
    if (frames === 3) intro();
    if (frames === 8) window.__ready = true;
  }
  requestAnimationFrame(frame);

  window.__film = {
    gsap,
    T,
    st,
    seek(t) {
      scrollToY((t / T) * range, true);
    },
    seekPx(y) {
      scrollToY(y, true);
    },
    go(path) {
      push(path);
      const r = parse();
      show(r.route, r.target);
    },
  };
  if (q.has('t')) window.__film.seek(parseFloat(q.get('t')));
}
boot().catch((err) => {
  console.error(err);
  plain(err && err.message);
});
