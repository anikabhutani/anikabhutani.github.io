/** The experience line fills as the page scrolls, and each role's dot lights as it is reached. */
export function initTimeline(list, calm) {
  const items = [...list.children];
  let waiting = false;
  function fill() {
    waiting = false;
    if (calm.matches) { list.style.removeProperty('--fill'); items.forEach((el) => el.classList.remove('seen')); return; }
    const box = list.getBoundingClientRect(), mark = innerHeight * 0.62;
    list.style.setProperty('--fill', Math.min(1, Math.max(0, (mark - box.top - 10) / (box.height - 10))).toFixed(4));
    for (const el of items) el.classList.toggle('seen', el.getBoundingClientRect().top + 16 < mark);
  }
  addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(fill); } }, { passive: true });
  calm.addEventListener('change', fill);
  fill();
  return fill;
}
