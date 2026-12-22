import { initHero } from './hero.js';
import { initPlan } from './plan.js';
import { initDining, initReader, initWard, initFilter } from './work.js';
import { initTimeline } from './timeline.js';
import { initMap } from './map.js';
import { initCost, initGenes } from './charts.js';
import { initActivity } from './activity.js';

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const redraw = [];

// One broken section should never take the others down with it.
async function start(name, init) {
  try { const layout = await init(); if (layout) redraw.push(layout); } catch (err) { console.error(name, err); }
}
start('dining', () => initDining($('#dining')));
start('reader', () => initReader($('#lexia .reader')));
start('ward', () => initWard($('.ward')));
start('filter', () => initFilter($('#filter'), $('#filter-status')));
start('hero', () => initHero($('#field'), calm));
start('plan', () => initPlan($('#plan'), calm));
start('map', () => initMap($('#map'), $('#map-status')));
start('cost', () => initCost($('.cost')));
start('genes', () => initGenes($('#genes')));
start('timeline', () => initTimeline($('.timeline'), calm));
start('activity', () => initActivity($('#activity')));

let width = innerWidth;
addEventListener('resize', (e) => {
  if (e.isTrusted && innerWidth === width) return; // phone toolbars change only the height
  width = innerWidth;
  redraw.forEach((layout) => layout());
});
document.fonts?.ready.then(() => redraw.forEach((layout) => layout()));

// Bars grow the first time they are seen.
if (!calm.matches) {
  const grow = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.remove('wait'); grow.unobserve(e.target); }
  }, { threshold: 0.3 });
  for (const el of document.querySelectorAll('.halls')) {
    if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('wait'); grow.observe(el); }
  }
}

// Navigation: tucks away on the way down, returns on the way up.
const nav = $('.nav'), links = [...nav.querySelectorAll('a[href^="#"]')].slice(1);
let last = scrollY;
addEventListener('scroll', () => {
  const y = scrollY;
  nav.classList.toggle('solid', y > 80);
  if (y + innerHeight > document.documentElement.scrollHeight - 40) markHere('contact');
  if (Math.abs(y - last) > 6) { nav.classList.toggle('away', y > last && y > 400 && !nav.contains(document.activeElement)); last = y; }
}, { passive: true });
nav.addEventListener('focusin', () => nav.classList.remove('away'));
function markHere(id) {
  for (const a of links) if (a.hash === `#${id}`) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
}
const here = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) markHere(e.target.id);
}, { rootMargin: '-45% 0px -50%' });
for (const id of ['hero', 'about', 'experience', 'projects', 'activity', 'contact']) here.observe(document.getElementById(id));
