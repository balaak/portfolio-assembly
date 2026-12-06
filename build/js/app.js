// ═══════════════════════════════════════════════════════════════════════════
// app.js — the conductor. Boots globals, wires the hash-router to the curtain
// transition, and re-mounts the bespoke ASCII hero on the home route.
// ═══════════════════════════════════════════════════════════════════════════
import { resolve, makeWipe } from './router.js';
import * as motion from './motion.js';
import { PROFILE } from './data.js';
import { createAscii, loadImage } from '../hero/ascii-hero.js';
import { makePlaceholder } from '../hero/placeholder.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const app = document.getElementById('app');
const wipe = makeWipe({
  wrap: document.getElementById('wipe'),
  panel: document.getElementById('wipe-panel'),
  label: document.getElementById('wipe-label'),
});

let lenis = null;
let preloaderDone = false;
let firstLoad = true;

// ── smooth scroll ─────────────────────────────────────────────────────────────
if (window.Lenis && !reduce) {
  lenis = new Lenis({ duration: 1.1, smoothWheel: true });
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}
const scrollTop = () => { lenis ? lenis.scrollTo(0, { immediate: true }) : window.scrollTo(0, 0); };

// ── nav ───────────────────────────────────────────────────────────────────────
const nav = document.getElementById('nav');
// The hero treatment (dark scrim + hero-palette ink) is only legal over the
// dark ASCII hero, which exists on the home route alone. On every other route
// the top of the page is the page background -- cream in light mode -- so the
// scrim would paint a black band across it. Those routes wear the glass bar
// from the first pixel instead.
let routeHasHero = true;
// ...and it stays on for as long as the hero is genuinely still behind the bar,
// not just for the first 40px. Handing over to the theme glass early puts a
// pale plate over a black portrait -- in light mode that reads as a grey slab
// laid across the face. The swap happens when the hero's bottom edge clears
// the bar, which is exactly when the page proper arrives underneath it.
const overHero = () => {
  if (!routeHasHero) return false;
  const hero = app.querySelector('.hero');
  return !!hero && hero.getBoundingClientRect().bottom > nav.offsetHeight;
};
const onNavScroll = () => {
  const onPage = !overHero();
  nav.classList.toggle('solid', onPage);
  nav.classList.toggle('lifted', onPage && window.scrollY > 40);
};
window.addEventListener('scroll', onNavScroll, { passive: true });

function setNavActive(route) {
  document.querySelectorAll('.nav-links a, .mobile-nav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.route === route);
  });
}

// theme toggle
const THEME_KEY = 'bala-theme';
const root = document.documentElement;
root.setAttribute('data-theme', localStorage.getItem(THEME_KEY) || 'dark');
const syncThemeBtn = () => {
  const light = root.getAttribute('data-theme') === 'light';
  document.querySelectorAll('.theme-btn').forEach((b) => { b.textContent = light ? '☾' : '☀'; });
};
syncThemeBtn();
document.querySelectorAll('.theme-btn').forEach((b) => b.addEventListener('click', () => {
  const light = root.getAttribute('data-theme') === 'light';
  root.setAttribute('data-theme', light ? 'dark' : 'light');
  localStorage.setItem(THEME_KEY, light ? 'dark' : 'light');
  syncThemeBtn();
}));

// mobile drawer
const drawer = document.getElementById('drawer');
const trigger = document.getElementById('mobile-trigger');
const setDrawer = (open) => {
  drawer.classList.toggle('open', open);
  trigger.classList.toggle('is-open', open);
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) motion.rollDrawerName();
};
trigger?.addEventListener('click', () => setDrawer(!drawer.classList.contains('open')));
drawer?.addEventListener('click', (e) => { if (e.target.closest('a') || e.target.classList.contains('drawer-scrim')) setDrawer(false); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') setDrawer(false); });

// ── ASCII hero (re-mounted per home visit) ────────────────────────────────────
function initHero() {
  const canvas = app.querySelector('.hero-ascii-bg');
  if (!canvas) return;
  loadImage('./hero/portrait.jpg').catch(() => makePlaceholder()).then((src) => {
    const hero = createAscii(canvas, src, { startMix: 0, engageOnMove: true, idleReturn: 1.2, autoReveal: false, cellPx: 9 });
    const heroEl = document.getElementById('hero');
    if ('IntersectionObserver' in window && heroEl) {
      new IntersectionObserver(([e]) => hero.setEnabled(e.isIntersecting), { threshold: 0 }).observe(heroEl);
    }
    if (preloaderDone) hero.reveal();
    else window.addEventListener('hero:enter', () => hero.reveal(), { once: true });
  });
}

const ctx = {
  initHero,
  initProcess: motion.initProcess,
  initTimeline: motion.initTimeline,
  initReadingProgress: motion.initReadingProgress,
};

// ── the route swap ────────────────────────────────────────────────────────────
function swap(page) {
  app.innerHTML = page.html;
  routeHasHero = !!app.querySelector('.hero');
  scrollTop();
  setNavActive(page.route);
  document.title = page.label === 'Home'
    ? `${PROFILE.name} · ${PROFILE.role}`
    : `${page.label} · ${PROFILE.name}`;
  page.onMount(ctx);
  motion.mount(app);
  onNavScroll();
}

async function go() {
  const page = resolve(location.hash);
  if (firstLoad || reduce) { swap(page); firstLoad = false; return; }
  await wipe.cover(page.label);
  swap(page);
  await wipe.reveal();
}
window.addEventListener('hashchange', go);

// ── preloader → boot ──────────────────────────────────────────────────────────
function finishPreloader() {
  preloaderDone = true;
  document.body.style.overflow = '';
  window.dispatchEvent(new Event('hero:enter'));
  onNavScroll();
}

function boot() {
  motion.bootCursor();
  motion.bootScrollProgress();
  motion.bootBrandRoll();
  go(); // first render (instant)

  const pre = document.getElementById('preloader');
  const countEl = document.getElementById('preloader-count');
  if (reduce || !pre) { if (pre) pre.style.display = 'none'; finishPreloader(); return; }

  document.body.style.overflow = 'hidden';
  const greetEl = document.getElementById('preloader-greet');
  // Greeting sequence (v7): hala -> marhaba -> Hello.
  // The Arabic is never scrambled: each word is revealed one letter at a time in
  // reading order (right to left), so every frame is a valid start of the real
  // word. Only the English word scrambles, using random English letters.
  // Other versions are saved in build/experiments/ (v7 and the 5-language v10).
  const seq = [
    { w: 'هلا',   dir: 'rtl', lang: 'ar', ms: 450 },                        // hala: "hi"
    { w: 'مرحبا', dir: 'rtl', lang: 'ar', ms: 600, fade: true },            // marhaba: "hello"
    { w: 'Hello', dir: 'ltr', lang: 'en', ms: 900, fade: true, scramble: true },
  ];
  const STARTS = [0, 1100, 2600];                 // ms at which each word begins
  const LATIN = 'abcdefghijklmnopqrstuvwxyz';
  const seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  const clusters = (w) => (seg ? Array.from(seg.segment(w), (x) => x.segment) : Array.from(w));
  const rnd = (set) => set[Math.floor(Math.random() * set.length)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let animId = 0;
  const showWord = async (i) => {
    const id = ++animId, g = seq[i];
    if (g.fade) { greetEl.classList.add('out'); await sleep(260); if (id !== animId) return; }
    greetEl.textContent = ''; greetEl.dir = g.dir; greetEl.lang = g.lang; greetEl.classList.remove('out');
    const parts = clusters(g.w), t0s = performance.now();
    if (g.scramble) {
      (function frame(now) {
        if (id !== animId) return;
        const el = now - t0s; let out = '';
        for (let k = 0; k < parts.length; k++) out += el >= g.ms * (0.35 + 0.65 * (k + 1) / parts.length) ? parts[k] : rnd(LATIN);
        greetEl.textContent = out;
        if (el < g.ms) setTimeout(() => requestAnimationFrame(frame), 45); else greetEl.textContent = g.w;
      })(t0s);
    } else {
      (function frame(now) {
        if (id !== animId) return;
        const k = Math.min(parts.length, Math.ceil(((now - t0s) / g.ms) * parts.length));
        greetEl.textContent = parts.slice(0, k).join('');
        if (k < parts.length) setTimeout(() => requestAnimationFrame(frame), 40);
      })(t0s);
    }
  };
  let step = 0;
  showWord(0);
  const D = 4200, t0 = performance.now(), ease = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);
  (function tick(now) {
    const p = Math.min((now - t0) / D, 1);
    countEl.textContent = Math.round(ease(p) * 100);
    let want = step; STARTS.forEach((st, i) => { if (now - t0 >= st) want = i; });
    if (want > step) { step = want; showWord(step); }
    if (p < 1) requestAnimationFrame(tick);
    else {
      countEl.textContent = '100';
      pre.style.opacity = '0';
      setTimeout(() => { pre.style.display = 'none'; finishPreloader(); }, 560);
    }
  })(t0);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
