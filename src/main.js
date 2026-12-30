import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource-variable/instrument-sans/standard.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './styles.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Draggable } from 'gsap/Draggable';
import { Flip } from 'gsap/Flip';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import Lenis from 'lenis';
import { TOURS, CATS, money, metres } from './data.js';

gsap.registerPlugin(ScrollTrigger, SplitText, Draggable, Flip, DrawSVGPlugin, MotionPathPlugin);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const page = document.body.dataset.page;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const params = new URLSearchParams(location.search);
const clamp = gsap.utils.clamp;
if (reduce) document.documentElement.classList.add('reduce');
// with Lenis the scroll is already eased; on touch, ease the scrubbed tweens a little instead
const SCRUB = fine ? true : 0.4;
ScrollTrigger.config({ ignoreMobileResize: true });

const ARROW =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const dot = (cat) => `<span class="dot" data-c="${CATS[cat].c}"></span>`;
const tourUrl = (t) => `./tour.html?t=${t.slug}`;

let lenis = null;

/* ------------------------------------------------------------------ */
/* Rendering from data (runs before any animation is set up)           */
/* ------------------------------------------------------------------ */

function renderCoverflow() {
  const root = $('[data-coverflow]');
  if (!root) return;
  const order = ['everest-base-camp', 'annapurna-circuit', 'pokhara-lakeside', 'kathmandu-valley', 'upper-mustang', 'chitwan-safari', 'langtang-valley'];
  root.innerHTML = order
    .map((s) => TOURS.find((t) => t.slug === s))
    .map(
      (t) => `<article class="cf-card">
        <img src="./media/${t.img}.webp" alt="" draggable="false" />
        <div class="cf-info">
          <div class="cf-top"><h3>${t.short}</h3><span class="cf-price">${money(t.price)}</span></div>
          <p>${t.blurb}</p>
          <div class="cf-tags"><span>${dot(t.cat)}${CATS[t.cat].label}</span><span>${t.days} days</span></div>
        </div>
        <a class="cf-go" href="${tourUrl(t)}">Explore<span class="sr"> ${t.name}</span></a>
      </article>`
    )
    .join('');
}

const tourCard = (t) => `<a class="tcard" href="${tourUrl(t)}" data-cat="${t.cat}" data-region="${t.region}">
  <div class="tcard-img"><img src="./media/${t.img}.webp" alt="" loading="lazy" />
    <div class="tcard-badges"><span class="badge">${dot(t.cat)}${CATS[t.cat].label}</span><span class="badge">${t.days} days</span></div></div>
  <div class="tcard-body">
    <div class="tcard-top"><h3 class="h3">${t.name}</h3><strong>from ${money(t.price)}</strong></div>
    <div class="tcard-meta"><span>${t.region}</span><span>${t.grade}</span><span>Up to ${metres(t.maxAlt)}</span></div>
  </div></a>`;

function renderTourGrid() {
  const grid = $('[data-tour-grid]');
  if (!grid) return;
  grid.innerHTML = TOURS.map(tourCard).join('');
  const filters = $('[data-filters]');
  filters.innerHTML =
    `<button class="chip" type="button" data-f="all" aria-pressed="true">All tours</button>` +
    Object.entries(CATS)
      .filter(([k]) => TOURS.some((t) => t.cat === k))
      .map(([k, v]) => `<button class="chip" type="button" data-f="${k}" aria-pressed="false">${dot(k)}${v.label}</button>`)
      .join('');
}

function renderTour() {
  const root = $('[data-tour-root]');
  if (!root) return null;
  const t = TOURS.find((x) => x.slug === params.get('t')) || TOURS.find((x) => x.slug === 'everest-base-camp');
  document.title = `${t.name} | Kora Journeys`;
  const others = TOURS.filter((x) => x.slug !== t.slug).slice(0, 3);
  root.innerHTML = `
  <section class="tour-hero" data-hero>
    <div class="hero-media" data-hero-media><img src="./media/${t.img}.webp" alt="" /></div>
    <div class="wrap tour-hero-body">
      <h1 class="display" data-hero-title>${t.name}</h1>
      <ul class="facts" data-hero-foot>
        <li>${dot(t.cat)}${CATS[t.cat].label}</li><li>${t.days} days</li><li>${t.grade}</li><li>Highest point ${metres(t.maxAlt)}</li><li>${t.region}</li>
      </ul>
    </div>
  </section>
  <section class="section-tight"><div class="wrap tour-layout">
    <div class="tour-main">
      <p class="story-text" data-scrub-words>${t.intro}</p>
      <div>
        <h2 class="h2" style="margin-bottom:24px">Altitude, day by day</h2>
        <div class="profile" data-profile>
          <div class="profile-head"><span class="muted">Scroll, or tap a point</span><span class="profile-read"><span data-p-day>Day 1</span> <strong data-p-alt>${metres(t.itinerary[0][2])}</strong></span></div>
          <div data-profile-svg></div>
        </div>
      </div>
      <div>
        <h2 class="h2" style="margin-bottom:24px">Itinerary</h2>
        <div class="acc" data-acc data-itinerary>
          ${t.itinerary
            .map(
              (d, i) => `<div class="acc-item"><h3><button class="acc-btn" type="button" aria-expanded="false" data-day="${i}">
              <span class="day">${d[0]}</span><span class="ttl">${d[1]}</span><span class="alt">${metres(d[2])}</span><span class="pm"></span></button></h3>
              <div class="acc-panel"><p>${d[3]}</p></div></div>`
            )
            .join('')}
        </div>
      </div>
      <div class="two-col">
        <div><h2 class="h3">What the price covers</h2><ul class="ticks">${t.includes.map((x) => `<li>${x}</li>`).join('')}</ul></div>
        <div><h2 class="h3">What it doesn’t</h2><ul class="ticks no">${t.excludes.map((x) => `<li>${x}</li>`).join('')}</ul></div>
      </div>
    </div>
    <aside class="book" data-book data-price="${t.price}">
      <div><div class="book-price"><span data-book-total>${money(t.price * 2)}</span></div><small class="muted"><span data-book-pp>${money(t.price)}</span> per person, private guide included</small></div>
      <div class="book-row"><span id="trav">Travellers</span>
        <div class="stepper" role="group" aria-labelledby="trav"><button type="button" data-trav="-1" aria-label="One fewer traveller">−</button><output data-trav-out aria-live="polite">2</output><button type="button" data-trav="1" aria-label="One more traveller">+</button></div></div>
      <a class="btn btn-block" href="./contact.html?tour=${t.slug}" data-magnetic>Ask about this trip</a>
      <ul><li>No payment now. We reply with dates and a final price.</li><li>Free changes up to 30 days before you start.</li><li>10% off per person for groups of four or more.</li></ul>
    </aside>
  </div></section>
  <section class="section" style="padding-top:clamp(40px,6vw,80px)"><div class="wrap">
    <div class="section-head"><h2 class="h2" data-split>Other routes <em>worth a look</em></h2></div>
    <div class="grid-tours">${others.map(tourCard).join('')}</div>
  </div></section>`;
  return t;
}

function renderBuilder() {
  const where = $('[data-multi="where"]');
  if (!where) return;
  const regions = [...new Set(TOURS.map((t) => t.region))];
  const pre = TOURS.find((t) => t.slug === params.get('tour'));
  where.innerHTML =
    regions.map((r) => `<button type="button" class="chip${pre && pre.region === r ? ' is-on' : ''}" aria-pressed="${!!(pre && pre.region === r)}">${r}</button>`).join('') +
    `<button type="button" class="chip" aria-pressed="false" data-solo>Not sure yet</button>`;
}

function renderBars() {
  $$('.bar-dots').forEach((el) => (el.innerHTML = '<i></i>'.repeat(+el.dataset.n)));
}

/* ------------------------------------------------------------------ */
/* Navigation, header, menu                                            */
/* ------------------------------------------------------------------ */

function nav() {
  const current = page === 'tour' ? 'tours' : page;
  $$(`[data-nav="${current}"]`).forEach((a) => a.setAttribute('aria-current', 'page'));

  const header = $('.site-header');
  const burger = $('[data-burger]');
  const menu = $('[data-menu]');
  const links = $$('nav a span', menu);
  let open = false;

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate(self) {
      const y = self.scroll();
      header.classList.toggle('is-solid', y > 40);
      if (!open) header.classList.toggle('is-hidden', self.direction === 1 && y > 500);
    },
  });

  const tl = gsap.timeline({
    paused: true,
    defaults: { ease: 'power4.inOut' },
    onReverseComplete: () => (menu.hidden = true),
  });
  tl.fromTo(menu, { clipPath: 'circle(0% at calc(100% - 46px) 46px)' }, { clipPath: 'circle(150% at calc(100% - 46px) 46px)', duration: reduce ? 0.01 : 0.9 })
    .fromTo(links, { yPercent: 110 }, { yPercent: 0, duration: reduce ? 0.01 : 0.8, stagger: reduce ? 0 : 0.05, ease: 'power4.out' }, reduce ? 0 : 0.25)
    .fromTo($('.menu-foot', menu), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, '<0.3');

  const set = (state) => {
    open = state;
    burger.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('menu-open', open);
    header.classList.remove('is-hidden');
    if (open) {
      menu.hidden = false;
      lenis?.stop();
      document.body.style.overflow = 'hidden';
      tl.timeScale(1).play();
      $('a', menu).focus({ preventScroll: true });
    } else {
      lenis?.start();
      document.body.style.overflow = '';
      tl.timeScale(1.6).reverse();
    }
  };
  burger.addEventListener('click', () => set(!open));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) {
      set(false);
      burger.focus();
    }
  });
  matchMedia('(min-width: 961px)').addEventListener('change', (e) => e.matches && open && set(false));
}

/* ------------------------------------------------------------------ */
/* Curtain: first-visit intro and page-to-page transition              */
/* ------------------------------------------------------------------ */

function heroReady() {
  const v = $('[data-hero-media] video');
  const img = $('[data-hero-media] img');
  if (v) return v.readyState >= 3 ? Promise.resolve() : new Promise((r) => v.addEventListener('canplay', r, { once: true }));
  if (img) return img.complete ? Promise.resolve() : new Promise((r) => img.addEventListener('load', r, { once: true }));
  return Promise.resolve();
}

function curtainIn() {
  const curtain = $('[data-curtain]');
  return new Promise((resolve) => {
    if (reduce) return resolve();
    const loader = $('[data-loader]', curtain);
    const first = !sessionStorage.getItem('kora-seen');
    sessionStorage.setItem('kora-seen', '1');
    const lift = () =>
      gsap.to(curtain, { yPercent: -100, duration: 1.1, ease: 'expo.inOut', onStart: () => gsap.delayedCall(0.28, resolve), onComplete: () => gsap.set(curtain, { autoAlpha: 0 }) });
    if (!first) {
      gsap.set(loader, { autoAlpha: 0 });
      return lift();
    }
    const letters = $$('.loader-word span', loader);
    const bar = $('[data-loader-bar]', loader);
    const num = $('[data-loader-num]', loader);
    const o = { v: 0 };
    const paint = () => {
      num.textContent = Math.round(o.v);
      gsap.set(bar, { scaleX: o.v / 100 });
    };
    const ready = Promise.race([heroReady(), new Promise((r) => setTimeout(r, 2500))]);
    gsap.timeline()
      .to(letters, { y: 0, duration: 1, stagger: 0.07, ease: 'expo.out' })
      .from($('.loader-meta', loader), { autoAlpha: 0, duration: 0.5 }, 0.2)
      .to(o, { v: 82, duration: 1.2, ease: 'power2.out', onUpdate: paint }, 0.1)
      .add(async () => {
        await ready; // the bar only finishes once the hero media can actually play
        gsap.timeline()
          .to(o, { v: 100, duration: 0.45, ease: 'power2.inOut', onUpdate: paint })
          .to(letters, { y: '-110%', duration: 0.7, stagger: 0.04, ease: 'expo.in' }, '+=0.1')
          .to([$('.loader-bar', loader), $('.loader-meta', loader)], { autoAlpha: 0, duration: 0.3 }, '<')
          .add(lift, '-=0.25');
      });
  });
}

function pageTransitions() {
  const curtain = $('[data-curtain]');
  if (reduce) return;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (a.target === '_blank' || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search) return; // same page (hash or self)
    e.preventDefault();
    lenis?.stop();
    gsap.set($('[data-loader]', curtain), { autoAlpha: 0 });
    gsap.fromTo(curtain, { yPercent: 100, autoAlpha: 1 }, { yPercent: 0, duration: 0.7, ease: 'expo.inOut', onComplete: () => (location.href = url.href) });
  });
  // back/forward cache: never leave the curtain covering the page
  addEventListener('pageshow', (e) => {
    if (e.persisted) {
      gsap.set(curtain, { autoAlpha: 0 });
      lenis?.start();
    }
  });
}

/* ------------------------------------------------------------------ */
/* Generic scroll animation                                            */
/* ------------------------------------------------------------------ */

function heroIntro() {
  const title = $('[data-hero-title]');
  if (!title || reduce) return;
  const media = $('[data-hero-media] video, [data-hero-media] img');
  const foot = $('[data-hero-foot]');
  SplitText.create(title, {
    type: 'lines',
    mask: 'lines',
    linesClass: 'sl',
    autoSplit: true,
    onSplit: (self) => gsap.from(self.lines, { yPercent: 115, duration: 1.4, stagger: 0.1, ease: 'expo.out' }),
  });
  const mist = $$('.hero-mist i');
  if (mist.length) {
    // settle from a slight push-in, then keep a slow camera drift going
    gsap.timeline()
      .fromTo(media, { scale: 1.32 }, { scale: 1.06, duration: 2.8, ease: 'expo.out' })
      .to(media, { scale: 1.14, duration: 22, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.fromTo(mist[0], { xPercent: -10 }, { xPercent: 12, duration: 46, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.fromTo(mist[1], { xPercent: 10 }, { xPercent: -12, duration: 34, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    if (fine) {
      const mx = gsap.quickTo(media, 'x', { duration: 1.4, ease: 'power3.out' });
      const mw = gsap.quickTo('.hero-mist', 'x', { duration: 1.8, ease: 'power3.out' });
      $('[data-hero]').addEventListener('mousemove', (e) => {
        const f = e.clientX / innerWidth - 0.5;
        mx(-f * 26);
        mw(-f * 60);
      });
    }
  } else {
    gsap.from(media, { scale: 1.3, duration: 2.6, ease: 'expo.out' });
  }
  if (foot) gsap.from(foot.children.length ? foot.children : foot, { y: 30, autoAlpha: 0, duration: 1.1, stagger: 0.12, delay: 0.55, ease: 'power3.out' });
  gsap.from('.site-header', { yPercent: -160, duration: 1.1, delay: 0.3, ease: 'expo.out', clearProps: 'transform' });

  const hero = $('[data-hero]');
  gsap.to(media, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: SCRUB } });
  gsap.to($('.hero-body, .tour-hero-body', hero), { y: -90, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: '70% top', scrub: SCRUB } });
}

function scrollAnims() {
  if (reduce) return;

  $$('[data-split]').forEach((el) => {
    SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      linesClass: 'sl',
      autoSplit: true,
      onSplit: (self) =>
        gsap.from(self.lines, { yPercent: 115, duration: 1.1, stagger: 0.08, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } }),
    });
  });

  gsap.set('[data-reveal]', { y: 44 });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 92%',
    once: true,
    onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.09, ease: 'power3.out', overwrite: true }),
  });

  $$('[data-parallax]').forEach((img) => {
    gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: SCRUB } });
  });

  $$('.img-reveal').forEach((el) => {
    gsap.fromTo(
      el,
      { clipPath: 'inset(100% 0% 0% 0% round 28px)' },
      { clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.3, ease: 'power4.inOut', scrollTrigger: { trigger: el, start: 'top 85%', once: true } }
    );
  });

  $$('[data-count]').forEach((el) => {
    const end = +el.dataset.count;
    const o = { v: 0 };
    gsap.to(o, {
      v: end,
      duration: 1.8,
      ease: 'power2.out',
      onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString('en-US')),
      scrollTrigger: { trigger: el, start: 'top 92%', once: true },
    });
  });

  $$('[data-scrub-words]').forEach((el) => {
    SplitText.create(el, {
      type: 'words',
      wordsClass: 'word',
      autoSplit: true,
      onSplit: (self) => gsap.to(self.words, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 45%', scrub: 0.6 } }),
    });
  });

  const bars = $('[data-bars]');
  if (bars) gsap.to($$('.bar-dots i', bars), { scale: 1, duration: 0.5, stagger: 0.025, ease: 'back.out(2.4)', scrollTrigger: { trigger: bars, start: 'top 85%', once: true } });

  const ladder = $('[data-ladder]');
  if (ladder) gsap.from($$('.ladder-bar i', ladder), { scaleX: 0, duration: 1.3, stagger: 0.08, ease: 'power4.out', scrollTrigger: { trigger: ladder, start: 'top 80%', once: true } });

  const cta = $('[data-cta] .cta-media');
  if (cta)
    gsap.fromTo(
      cta,
      { clipPath: 'inset(14% 12% 14% 12% round 34px)' },
      { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: cta.parentElement, start: 'top 90%', end: 'top 15%', scrub: SCRUB } }
    );

  const word = $('[data-footer-word]');
  if (word) gsap.from(word, { yPercent: 38, ease: 'none', scrollTrigger: { trigger: word, start: 'top bottom', end: 'bottom bottom', scrub: SCRUB } });

  const marquee = $('[data-marquee] .marquee-track');
  if (marquee) {
    marquee.innerHTML += marquee.innerHTML;
    const loop = gsap.to(marquee, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
    // scrolling speeds the strip up and flips it with scroll direction
    let dir = 1;
    let boost = 0;
    let cur = 1;
    ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate(self) {
        dir = self.direction === -1 ? -1 : 1;
        boost = clamp(0, 5, Math.abs(self.getVelocity()) / 300);
      },
    });
    gsap.ticker.add(() => {
      boost *= 0.94;
      cur += (dir * (1 + boost) - cur) * 0.08;
      loop.timeScale(cur);
    });
  }
}

/* Altitude readout: page scroll mapped onto real elevations */
function altimeter() {
  const el = $('[data-altimeter]');
  if (!el) return;
  const stops = [
    [150, 'Chitwan'],
    [822, 'Pokhara'],
    [1400, 'Kathmandu'],
    [3440, 'Namche Bazaar'],
    [3840, 'Lo Manthang'],
    [5364, 'Everest Base Camp'],
    [8849, 'Sagarmatha summit'],
  ];
  const num = $('[data-alt-num]', el);
  const place = $('[data-alt-place]', el);
  const fill = $('[data-alt-fill]', el);
  const dotEl = $('[data-alt-dot]', el);
  const rail = $('.alt-rail', el);
  let last = '';
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate(self) {
      const p = self.progress;
      const seg = Math.min(stops.length - 2, Math.floor(p * (stops.length - 1)));
      const t = p * (stops.length - 1) - seg;
      const alt = Math.round(stops[seg][0] + (stops[seg + 1][0] - stops[seg][0]) * t);
      num.textContent = alt.toLocaleString('en-US');
      const name = stops[t > 0.98 ? seg + 1 : seg][1];
      if (name !== last) place.textContent = last = name;
      gsap.set(fill, { scaleY: p });
      gsap.set(dotEl, { y: -p * rail.offsetHeight });
      el.classList.toggle('is-on', self.scroll() > 120);
    },
  });
}

function magnetic() {
  if (!fine || reduce) return;
  $$('[data-magnetic]').forEach((el) => {
    const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
    const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - r.left - r.width / 2) * 0.35);
      y((e.clientY - r.top - r.height / 2) * 0.45);
    });
    el.addEventListener('mouseleave', () => {
      x(0);
      y(0);
    });
  });
}

/* ------------------------------------------------------------------ */
/* Home: coverflow carousel                                            */
/* ------------------------------------------------------------------ */

function coverflow() {
  const root = $('[data-coverflow]');
  if (!root) return;
  const cards = $$('.cf-card', root);
  const prev = $('[data-cf-prev]');
  const next = $('[data-cf-next]');
  const n = cards.length;
  const state = { p: 2 };
  let target = 2;
  let step = 200;

  const render = () => {
    cards.forEach((c, i) => {
      const d = i - state.p;
      const ad = Math.abs(d);
      const near = Math.min(ad, 3);
      gsap.set(c, {
        x: d * step * (1 - 0.07 * near),
        scale: 1 - 0.13 * near,
        rotationY: clamp(-24, 24, -d * 9),
        zIndex: 60 - Math.round(ad * 10),
        autoAlpha: clamp(0, 1, 3.6 - ad),
      });
      c.classList.toggle('is-active', ad < 0.5);
    });
  };
  const measure = () => {
    step = cards[0].offsetWidth * (innerWidth < 640 ? 0.78 : 0.66);
    render();
  };
  const go = (i) => {
    target = clamp(0, n - 1, i);
    prev.disabled = target === 0;
    next.disabled = target === n - 1;
    gsap.to(state, { p: target, duration: reduce ? 0 : 0.9, ease: 'power3.out', onUpdate: render, overwrite: true });
  };

  measure();
  go(target);
  addEventListener('resize', measure);
  prev.addEventListener('click', () => go(target - 1));
  next.addEventListener('click', () => go(target + 1));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') go(target - 1);
    if (e.key === 'ArrowRight') go(target + 1);
  });

  let dragged = false;
  let startP = 0;
  Draggable.create(document.createElement('div'), {
    trigger: root,
    type: 'x',
    minimumMovement: 6,
    onPress() {
      dragged = false;
      startP = state.p;
    },
    onDragStart() {
      dragged = true;
      gsap.killTweensOf(state);
    },
    onDrag() {
      state.p = clamp(-0.35, n - 0.65, startP - (this.x - this.startX) / step);
      render();
    },
    onDragEnd() {
      const diff = state.p - startP;
      go(Math.abs(diff) > 0.12 ? Math.round(startP + Math.sign(diff) * Math.max(1, Math.round(Math.abs(diff)))) : Math.round(startP));
    },
  });
  // a drag must not follow a link; a click on a side card brings it forward first
  root.addEventListener(
    'click',
    (e) => {
      const card = e.target.closest('.cf-card');
      if (!card) return;
      const i = cards.indexOf(card);
      if (dragged || i !== target) {
        e.preventDefault();
        e.stopPropagation();
        if (!dragged) go(i);
      }
      dragged = false;
    },
    true
  );
  cards.forEach((c, i) => $('a', c).addEventListener('focus', () => i !== target && go(i)));

  if (!reduce) {
    gsap.from(root, { y: 80, autoAlpha: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: root, start: 'top 88%', once: true } });
    gsap.from(state, { p: 5.4, duration: 1.8, ease: 'power3.out', onUpdate: render, scrollTrigger: { trigger: root, start: 'top 88%', once: true } });
  }

  // "Drag" cursor
  const cursor = $('[data-cursor]');
  if (fine && !reduce && cursor) {
    const label = $('[data-cursor-label]');
    const x = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3.out' });
    const y = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3.out' });
    const show = (v) => gsap.to(cursor, { scale: v ? 1 : 0, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
    root.addEventListener('mousemove', (e) => {
      x(e.clientX);
      y(e.clientY);
      label.textContent = 'Drag';
      show(!e.target.closest('.cf-go'));
    });
    root.addEventListener('mouseleave', () => show(false));
  }
}

function homeBits() {
  const sw = $('[data-switch]');
  if (sw) {
    const copy = $('[data-switch-copy]');
    const label = $('[data-switch-label]');
    const btn = sw.closest('.tile').querySelector('.btn');
    const modes = {
      true: ['Private trip', 'Your own guide, your own dates, your own pace. Stop for an hour at a monastery or skip the early start. Nobody is waiting on you.', 'Plan a private trip'],
      false: ['Small group', 'Join up to eight travellers on fixed dates. Same guides, same lodges, a lower price, and people to share the pass photo with.', 'Ask about group dates'],
    };
    sw.addEventListener('click', () => {
      const on = sw.getAttribute('aria-checked') !== 'true';
      sw.setAttribute('aria-checked', String(on));
      const [l, c, b] = modes[on];
      label.textContent = l;
      btn.textContent = b;
      if (reduce) return (copy.textContent = c);
      gsap.timeline()
        .to(copy, { autoAlpha: 0, y: -12, duration: 0.2, ease: 'power2.in' })
        .add(() => (copy.textContent = c))
        .fromTo(copy, { y: 14 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power3.out' });
    });
  }

  // seasons: pinned sideways scroll on wide screens, native swipe on small ones
  const seasons = $('[data-seasons]');
  if (seasons && !reduce) {
    const track = $('[data-seasons-track]', seasons);
    gsap.matchMedia().add('(min-width: 900px)', () => {
      const dist = () => track.scrollWidth - innerWidth;
      const tween = gsap.to(track, {
        x: () => -dist(),
        ease: 'none',
        scrollTrigger: { trigger: seasons, start: 'center center', end: () => '+=' + dist(), pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      $$('.season img', track).forEach((img) => {
        gsap.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: img.parentElement, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
      });
    });
  }

  // experience rows: image follows the pointer
  const rows = $('[data-rows]');
  if (rows && fine && !reduce) {
    const float = document.createElement('div');
    float.className = 'row-float';
    float.setAttribute('aria-hidden', 'true');
    const items = $$('.row', rows);
    float.innerHTML = items.map((r) => `<img src="./media/${r.dataset.img}.webp" alt="" />`).join('');
    document.body.append(float);
    const imgs = $$('img', float);
    const x = gsap.quickTo(float, 'x', { duration: 0.5, ease: 'power3.out' });
    const y = gsap.quickTo(float, 'y', { duration: 0.5, ease: 'power3.out' });
    const rot = gsap.quickTo(float, 'rotation', { duration: 0.6, ease: 'power3.out' });
    let lx = 0;
    rows.addEventListener('mousemove', (e) => {
      x(e.clientX);
      y(e.clientY);
      rot(clamp(-10, 10, (e.clientX - lx) * 0.5));
      lx = e.clientX;
    });
    items.forEach((r, i) =>
      r.addEventListener('mouseenter', () => {
        imgs.forEach((im, j) => im.classList.toggle('is-on', i === j));
        gsap.to(float, { scale: 1, duration: 0.4, ease: 'power3.out', overwrite: 'auto' });
      })
    );
    rows.addEventListener('mouseleave', () => gsap.to(float, { scale: 0, duration: 0.3, ease: 'power3.in', overwrite: 'auto' }));
  }

  const quotes = $('[data-quotes]');
  if (quotes) {
    const items = $$('.quote', quotes);
    const count = $('[data-quote-n]', quotes);
    let i = 0;
    const show = (j, dir) => {
      const from = items[i];
      i = (j + items.length) % items.length;
      const to = items[i];
      count.textContent = i + 1;
      if (reduce) {
        from.classList.remove('is-on');
        to.classList.add('is-on');
        return;
      }
      gsap.timeline()
        .to(from, { autoAlpha: 0, x: -40 * dir, duration: 0.3, ease: 'power2.in', onComplete: () => from.classList.remove('is-on') })
        .add(() => to.classList.add('is-on'))
        .fromTo(to, { autoAlpha: 0, x: 60 * dir }, { autoAlpha: 1, x: 0, duration: 0.7, ease: 'power3.out' });
    };
    $('[data-quote-prev]', quotes).addEventListener('click', () => show(i - 1, -1));
    $('[data-quote-next]', quotes).addEventListener('click', () => show(i + 1, 1));
  }
}

/* ------------------------------------------------------------------ */
/* Shared widgets                                                      */
/* ------------------------------------------------------------------ */

function accordions(onOpen) {
  $$('[data-acc]').forEach((acc) => {
    const btns = $$('.acc-btn', acc);
    const toggle = (btn, open) => {
      btn.setAttribute('aria-expanded', String(open));
      const panel = btn.closest('.acc-item').querySelector('.acc-panel');
      gsap.to(panel, { height: open ? 'auto' : 0, duration: reduce ? 0 : 0.55, ease: 'power3.inOut', onComplete: () => ScrollTrigger.refresh() });
    };
    btns.forEach((btn) =>
      btn.addEventListener('click', () => {
        const open = btn.getAttribute('aria-expanded') !== 'true';
        btns.forEach((b) => b !== btn && b.getAttribute('aria-expanded') === 'true' && toggle(b, false));
        toggle(btn, open);
        if (open && onOpen) onOpen(btn);
      })
    );
  });
}

function travellerStepper(root, onChange) {
  const out = $('[data-trav-out]', root);
  let n = 2;
  $$('[data-trav]', root).forEach((b) =>
    b.addEventListener('click', () => {
      n = clamp(1, 12, n + +b.dataset.trav);
      out.textContent = n;
      onChange?.(n);
    })
  );
  return () => n;
}

/* ------------------------------------------------------------------ */
/* Tours list                                                          */
/* ------------------------------------------------------------------ */

function tourFilters() {
  const grid = $('[data-tour-grid]');
  if (!grid) return;
  const cards = $$('.tcard', grid);
  const chips = $$('[data-f]');
  const empty = $('[data-empty]');
  let cat = CATS[params.get('cat')] ? params.get('cat') : 'all';
  let region = params.get('region');
  const filters = $('[data-filters]');
  if (region && TOURS.some((t) => t.region === region)) {
    filters.insertAdjacentHTML('beforeend', `<button class="chip is-on" type="button" data-region-chip aria-label="Remove region filter: ${region}">${region} ✕</button>`);
    $('[data-region-chip]').addEventListener('click', (e) => {
      region = null;
      e.currentTarget.remove();
      apply(true);
    });
  } else region = null;

  const apply = (animate) => {
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.f === cat)));
    const match = (c) => (cat === 'all' || c.dataset.cat === cat) && (!region || c.dataset.region === region);
    const flip = animate && !reduce ? Flip.getState(cards) : null;
    cards.forEach((c) => (c.hidden = !match(c)));
    empty.hidden = cards.some((c) => !c.hidden);
    if (flip)
      Flip.from(flip, {
        duration: 0.7,
        ease: 'power3.inOut',
        absolute: true,
        onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.9 }, { autoAlpha: 1, scale: 1, duration: 0.5, delay: 0.15 }),
        onLeave: (els) => gsap.to(els, { autoAlpha: 0, scale: 0.9, duration: 0.3 }),
        onComplete: () => ScrollTrigger.refresh(),
      });
    else ScrollTrigger.refresh();
  };
  chips.forEach((c) =>
    c.addEventListener('click', () => {
      cat = c.dataset.f;
      apply(true);
    })
  );
  $('[data-clear]').addEventListener('click', () => {
    cat = 'all';
    region = null;
    $('[data-region-chip]')?.remove();
    apply(true);
  });
  apply(false);
  if (!reduce) gsap.from(cards.filter((c) => !c.hidden), { y: 70, autoAlpha: 0, duration: 1, stagger: 0.08, ease: 'power3.out', delay: 0.5 });
}

/* ------------------------------------------------------------------ */
/* Tour detail: altitude profile + booking card                        */
/* ------------------------------------------------------------------ */

function tourDetail(t) {
  if (!t) return;
  const holder = $('[data-profile-svg]');
  const dayOut = $('[data-p-day]');
  const altOut = $('[data-p-alt]');
  const days = t.itinerary;
  const n = days.length;
  let ctx;
  let active = -1;

  const setActive = (i) => {
    if (i === active) return;
    active = i;
    dayOut.textContent = `${days[i][0]}, ${days[i][1]}`;
    altOut.textContent = metres(days[i][2]);
    $$('.p-pt', holder).forEach((p, j) => p.classList.toggle('is-on', j === i));
  };

  const build = () => {
    ctx?.revert();
    const W = holder.clientWidth;
    const H = W < 560 ? 210 : 300;
    const padX = 14;
    const top = 26;
    const base = H - 26;
    const max = Math.max(...days.map((d) => d[2])) * 1.06;
    const pts = days.map((d, i) => [padX + (i / (n - 1)) * (W - padX * 2), base - (d[2] / max) * (base - top)]);
    const line = pts.reduce((acc, [x, y], i) => {
      if (!i) return `M${x},${y}`;
      const [px, py] = pts[i - 1];
      const mx = (px + x) / 2;
      return `${acc} C${mx},${py} ${mx},${y} ${x},${y}`;
    }, '');
    const levels = [0.33, 0.66, 1].map((f) => Math.round((max / 1.06) * f / 100) * 100);
    holder.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Altitude profile from ${metres(Math.min(...days.map((d) => d[2])))} to ${metres(Math.max(...days.map((d) => d[2])))} over ${n} days">
      <defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
      ${levels.map((l) => { const y = base - (l / max) * (base - top); return `<line class="p-grid" x1="0" x2="${W}" y1="${y}" y2="${y}"/><text class="p-label" x="${W}" y="${y - 6}" text-anchor="end">${metres(l)}</text>`; }).join('')}
      <path class="p-area" d="${line} L${pts[n - 1][0]},${base} L${pts[0][0]},${base} Z" fill="url(#pg)"/>
      <path class="p-line" d="${line}"/>
      ${pts.map(([x, y], i) => `<circle class="p-pt" cx="${x}" cy="${y}" r="${W < 560 ? 4 : 5.5}" data-i="${i}"><title>${days[i][0]}: ${days[i][1]}, ${metres(days[i][2])}</title></circle>`).join('')}
      <circle class="p-marker" r="8" cx="0" cy="0"/>
    </svg>`;
    active = -1;
    setActive(0);
    const marker = $('.p-marker', holder);
    const path = $('.p-line', holder);
    if (reduce) {
      gsap.set(marker, { x: pts[0][0], y: pts[0][1] });
      return;
    }
    ctx = gsap.context(() => {
      gsap.from('.p-area', { autoAlpha: 0, duration: 1.2, scrollTrigger: { trigger: holder, start: 'top 80%', once: true } });
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: holder,
          start: 'top 78%',
          end: 'bottom 30%',
          scrub: 0.5,
          onUpdate: (self) => setActive(Math.round(self.progress * (n - 1))),
        },
      });
      tl.fromTo(path, { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', duration: 1 }).to(
        marker,
        { motionPath: { path, align: path, alignOrigin: [0.5, 0.5] }, ease: 'none', duration: 1 },
        0
      );
    }, holder);
  };
  build();
  let rt;
  let lastW = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === lastW) return; // ignore mobile URL-bar height changes
    lastW = innerWidth;
    clearTimeout(rt);
    rt = setTimeout(() => {
      build();
      ScrollTrigger.refresh();
    }, 200);
  });
  holder.addEventListener('click', (e) => {
    const pt = e.target.closest('.p-pt');
    if (!pt) return;
    const btn = $(`[data-day="${pt.dataset.i}"]`);
    if (btn.getAttribute('aria-expanded') !== 'true') btn.click();
    btn.focus({ preventScroll: true });
    (lenis ? lenis.scrollTo(btn, { offset: -120 }) : btn.scrollIntoView({ block: 'center' }));
  });

  // booking card
  const book = $('[data-book]');
  const total = $('[data-book-total]', book);
  const pp = $('[data-book-pp]', book);
  const shown = { v: t.price * 2 };
  travellerStepper(book, (count) => {
    const each = Math.round(t.price * (count === 1 ? 1.25 : count >= 4 ? 0.9 : 1));
    pp.textContent = money(each);
    gsap.to(shown, { v: each * count, duration: reduce ? 0 : 0.5, ease: 'power2.out', onUpdate: () => (total.textContent = money(Math.round(shown.v))) });
  });
}

/* ------------------------------------------------------------------ */
/* Contact: trip builder                                               */
/* ------------------------------------------------------------------ */

function builder() {
  const form = $('[data-builder]');
  if (!form) return;
  const steps = $$('[data-step]', form);
  const bars = $$('.builder-progress i', form);
  const back = $('[data-back]', form);
  const next = $('[data-next]', form);
  const navEl = $('[data-builder-nav]', form);
  const last = steps.length - 2; // final step is the confirmation
  let i = 0;

  $$('[data-multi] .chip', form).forEach((c) =>
    c.addEventListener('click', () => {
      const on = c.getAttribute('aria-pressed') !== 'true';
      const group = $$('.chip', c.parentElement);
      if (c.hasAttribute('data-solo') && on) group.forEach((g) => setChip(g, false));
      else group.filter((g) => g.hasAttribute('data-solo')).forEach((g) => setChip(g, false));
      setChip(c, on);
    })
  );
  $$('[data-single] .chip', form).forEach((c) => {
    if (!c.hasAttribute('aria-pressed')) c.setAttribute('aria-pressed', 'false');
    c.addEventListener('click', () => $$('.chip', c.parentElement).forEach((g) => setChip(g, g === c)));
  });
  function setChip(c, on) {
    c.setAttribute('aria-pressed', String(on));
    c.classList.toggle('is-on', on);
    if (on && !reduce) gsap.fromTo(c, { scale: 0.92 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' });
  }
  const picked = (sel) => $$(`${sel} .chip[aria-pressed="true"]`, form).map((c) => c.textContent.trim());

  const range = $('[data-days]', form);
  const rangeOut = $('[data-days-out]', form);
  const syncRange = () => {
    rangeOut.textContent = `${range.value} days`;
    range.style.setProperty('--fill', `${((range.value - range.min) / (range.max - range.min)) * 100}%`);
  };
  range.addEventListener('input', syncRange);
  syncRange();
  const travellers = travellerStepper(form);

  const validate = () => {
    let ok = true;
    const name = form.elements.name;
    const email = form.elements.email;
    const rules = [
      [name, name.value.trim().length > 1, 'Enter your name so we know what to call you.'],
      [email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()), 'Enter an email address like name@example.com.'],
    ];
    rules.forEach(([el, valid, msg]) => {
      el.setAttribute('aria-invalid', String(!valid));
      $(`[data-err="${el.name}"]`, form).textContent = valid ? '' : msg;
      if (!valid && ok) {
        el.focus();
        ok = false;
      }
    });
    return ok;
  };

  const show = (j) => {
    const dir = j > i ? 1 : -1;
    const from = steps[i];
    const to = steps[j];
    i = j;
    bars.forEach((b, k) => b.classList.toggle('is-done', k <= i - (i > last ? 0 : 0) && k <= i));
    back.hidden = i === 0 || i > last;
    next.textContent = i === last ? 'Send my request' : 'Next';
    navEl.hidden = i > last;
    navEl.style.display = i > last ? 'none' : '';
    const swap = () => {
      from.classList.remove('is-on');
      to.classList.add('is-on');
      if (i > last) to.focus({ preventScroll: true });
    };
    if (reduce) return swap();
    gsap.timeline()
      .to(from, { autoAlpha: 0, x: -30 * dir, duration: 0.25, ease: 'power2.in' })
      .add(swap)
      .fromTo(to, { autoAlpha: 0, x: 40 * dir }, { autoAlpha: 1, x: 0, duration: 0.55, ease: 'power3.out' })
      .fromTo(to.children, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.06, ease: 'power3.out' }, '<0.05');
  };

  next.addEventListener('click', () => {
    if (i < last) return show(i + 1);
    if (!validate()) return;
    const first = form.elements.name.value.trim().split(/\s+/)[0];
    $('[data-done-title]', form).textContent = `Thanks, ${first}. Request ready.`;
    const rows = [
      ['Where', picked('[data-multi="where"]').join(', ') || 'Open to ideas'],
      ['When', `${picked('[data-single="month"]')[0] || 'Flexible'}, ${range.value} days`],
      ['Pace', picked('[data-single="pace"]')[0]],
      ['Sleeping in', picked('[data-single="stay"]')[0]],
      ['Travellers', travellers()],
      ['Reply to', form.elements.email.value.trim()],
    ];
    const dl = $('[data-summary]', form);
    dl.innerHTML = '';
    rows.forEach(([k, v]) => {
      const row = document.createElement('div');
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = k;
      dd.textContent = v;
      row.append(dt, dd);
      dl.append(row);
    });
    show(last + 1);
  });
  back.addEventListener('click', () => i > 0 && show(i - 1));
  form.addEventListener('submit', (e) => e.preventDefault());
  bars[0].classList.add('is-done');
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

async function boot() {
  renderCoverflow();
  renderTourGrid();
  const tour = renderTour();
  renderBuilder();
  renderBars();

  if (!reduce && fine) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  nav();
  pageTransitions();
  accordions((btn) => {
    if (btn.dataset.day === undefined) return;
    $$('.p-pt').forEach((p) => p.classList.toggle('is-on', p.dataset.i === btn.dataset.day));
  });
  coverflow();
  homeBits();
  tourFilters();
  builder();
  magnetic();
  altimeter();

  // wait for webfonts so line splitting measures the real type
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1800))]);
  tourDetail(tour);
  scrollAnims();
  await curtainIn();
  heroIntro();
  ScrollTrigger.refresh();

  if (location.hash) {
    const target = document.getElementById(location.hash.slice(1));
    if (target) (lenis ? lenis.scrollTo(target, { offset: -90 }) : target.scrollIntoView());
  }
}

boot();
addEventListener('load', () => ScrollTrigger.refresh());
