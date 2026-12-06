import * as THREE from 'three';
import gsap from 'gsap';
import Lenis from 'lenis';
import { createStage } from './gfx/stage.js';
import { buildWorld, TRAVEL, repCurve } from './story/world.js';
import { T, SET_AT, buildState, buildTimeline, createUI, isPortrait } from './story/film.js';
import { parse, push, onChange, TITLES, PAPER } from './story/router.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// Marks on the browser's performance timeline, so a start-up can be read in any profiler.
const mark = (name) => performance.mark(`setq:${name}`);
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
  window.__early?.stop();
  body.classList.remove('loading', 'intro', 'early');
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
  // A page with no scene on it (Company, Privacy) is already being read. Building the scene is
  // heavy, so it waits for a quiet moment instead of making the first scroll stutter.
  if (window.__early && !document.querySelector(`#view-${document.body.dataset.route} .stage`)) {
    await new Promise((r) => setTimeout(r, 900));
    await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 2500 }) : setTimeout(r, 300)));
  }
  // The labels drawn on the stack and the sensor need these two faces before the first frame.
  // Give up after a moment rather than hold the whole site for a font.
  const face = (f) => document.fonts.load(f).catch(() => {});
  await Promise.race([Promise.all(['600 64px "Hanken Grotesk"', '500 24px "Geist Mono"'].map(face)), new Promise((r) => setTimeout(r, 2500))]);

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

  mark('fonts');
  // Phones drop the graphics context of a page left in the background. Everything the scene has
  // drawn into (lighting, buffers) goes with it, so the clean recovery is to start again.
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  const stage = createStage(canvas, { quality });
  mark('stage');
  const world = await buildWorld(stage);
  mark('world');
  const st = buildState();
  let tl = buildTimeline(st);
  let portrait = isPortrait();
  // From here this script owns the page: the early script's observers and menu handler step aside.
  const early = !!window.__early;
  window.__early?.stop();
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
  // On phones the words sit over the picture with a shade behind them. The shade is as tall as
  // the words: this measures each block and hands the height to the stylesheet as --scrim.
  function scrims() {
    for (const copy of document.querySelectorAll('.shot .copy, .stage .copy')) {
      const first = copy.firstElementChild;
      const box = copy.closest('.shot') || copy;
      const r = box.getBoundingClientRect();
      if (!first || !r.height) continue;
      box.style.setProperty('--scrim', `${Math.round(r.bottom - first.getBoundingClientRect().top + 130)}px`);
    }
  }
  document.fonts?.ready.then(scrims);
  let range = 1;
  let lastFilmH = 0;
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
    // Turning a phone changes the film's length in pixels. Keep the visitor at the same moment of
    // the film instead of the same pixel, which would land them somewhere else entirely. A small
    // change (a browser bar sliding away) is left alone, or scrolling would fight the visitor.
    const filmH = film.offsetHeight;
    const was = range;
    const y = window.scrollY;
    range = Math.max(1, filmH - window.innerHeight);
    if (route === 'home' && lastFilmH && Math.abs(filmH - lastFilmH) / lastFilmH > 0.15 && y <= was + 2) scrollToY((y / was) * range, true);
    lastFilmH = filmH;
    // The wide scenes are composed for a 16:10 window. A squarer one (a tablet on its side) sees
    // less to either side, which pushed the subject into the words, so the camera steps back just
    // enough to keep the same width in view.
    stage.camera.zoom = isPortrait() ? 1 : clamp(sw / sh / 1.55, 0.8, 1);
    scrims();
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

  // `joining` is the first call on a page that is already on screen (see the early script in
  // index.html): the visitor may be reading, so nothing they can see is reset.
  function show(next, target, joining = false) {
    route = next;
    document.body.dataset.route = next;
    for (const k in views) views[k].hidden = k !== next;
    document.title = TITLES[next];
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === next));
    if (!joining) document.body.classList.remove('ink', 'onpaper', 'oncoal', 'floor');
    gsap.killTweensOf(st);
    pose = null;
    if (lenis) lenis.resize();
    scrims();
    // Keyboard and screen-reader users land in the new page, not on the link they left behind.
    if (!joining && document.activeElement && document.activeElement !== document.body) views[next].focus({ preventScroll: true });
    if (next === 'home') {
      layout();
      scrollToY(yOf(target), true);
    } else {
      if (!joining) scrollToY(yOf(target), true);
      const stages = [...views[next].querySelectorAll('.stage')];
      const first = stages[0];
      stageVisible = !!first;
      if (!joining) stages.forEach((s) => s.classList.remove('in'));
      if (first) {
        // When joining, take the pose of the stage the visitor has reached.
        let at = first;
        if (joining) for (const s of stages) if (s.getBoundingClientRect().top < window.innerHeight * 0.5) at = s;
        setPose(at.dataset.pose, true);
        if (!joining) requestAnimationFrame(() => first.classList.add('in'));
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
  // Work the first frame does not need, done once the page is up and the browser is idle.
  function later() {
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 400));
    // The app screen's display faces, then draw the screen again with them.
    Promise.all(['italic 900 200px "Barlow Condensed"', '400 32px "Space Mono"', '700 32px "Space Mono"'].map(face)).then(() => world.appTex.userData.repaint());
    // The daylight studio for the last scenes.
    idle(() => stage.env.day, { timeout: 4000 });
  }

  function intro() {
    mark('shown');
    setTimeout(later, 1200);
    if (document.body.classList.contains('early')) {
      // The page was already up; let the scene fade in behind it.
      document.body.classList.add('joined');
      document.body.classList.remove('early');
      setTimeout(() => document.body.classList.remove('joined'), 1300);
    }
    document.body.classList.remove('loading');
    if (skipIntro) return;
    document.body.classList.add('intro');
    gsap.to(st, { beamGrow: 1, duration: 1.0, ease: 'power3.out', delay: 0.5 });
    gsap.to(st, { light: 1, duration: 2.4, ease: 'power2.inOut', delay: 0.9 });
    setTimeout(() => document.body.classList.remove('intro'), 3800);
  }

  layout();
  window.addEventListener('resize', layout);
  if (first.route !== 'home' || first.target) show(first.route, first.target, early && first.route !== 'home');

  mark('ui');
  if (!q.has('nowarm')) await stage.warm();
  mark('warm');

  const timer = new THREE.Timer();
  let frames = 0;
  // If the device cannot hold the frame rate, give up resolution and blur before smoothness.
  // Each step is tried in turn while the average frame stays slow. Phones start lighter, so their
  // first steps are resolution; ambient occlusion goes last because it is the most visible loss.
  const steps =
    quality === 'high'
      ? [() => (stage.dofAllowed = false), () => (dprCap = Math.min(dprCap, 1.25)), () => ((dprCap = 1), (stage.ao.configuration.halfRes = true))]
      : [() => (dprCap = Math.min(dprCap, 1.25)), () => (dprCap = 1), () => (stage.ao.enabled = false)];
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
    if (avg > 30 && level < steps.length && !q.has('t')) {
      steps[level++]();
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
    if (frames === 0) mark('frame1');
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
