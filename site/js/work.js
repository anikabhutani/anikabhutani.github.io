const HALLS = [ // [listings, low, medium, high carbon, % vegan, unique dishes]
  ['Crossroads', 3390, 2929, 378, 83, 58, 646], ['Café 3', 1755, 1420, 294, 41, 59, 356],
  ['Foothill', 1942, 1550, 305, 87, 70, 493], ['Clark Kerr', 2042, 1595, 387, 60, 54, 434],
];
const MOST_DISHES = 646;
const MEASURES = {
  carbon: { note: 'Share of menu listings', of: ([, n, ...c]) => c.slice(0, 3).map((v) => (100 * v) / n), text: (h, v) => `${Math.round(v[0])}% low carbon` },
  vegan: { note: 'Share of menu listings marked vegan', of: (h) => [h[5], 0, 0], text: (h) => `${h[5]}%` },
  dishes: { note: 'Different item names over the month', of: (h) => [(100 * h[6]) / MOST_DISHES, 0, 0], text: (h) => `${h[6]}` },
};

export function initDining(root) {
  const rows = [...root.querySelectorAll('.hall')], key = root.querySelector('.key'), note = root.querySelector('.key-note');
  root.querySelector('.tabs').addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    for (const b of button.parentElement.children) b.setAttribute('aria-pressed', b === button);
    const m = MEASURES[button.dataset.measure];
    rows.forEach((row, i) => {
      const v = m.of(HALLS[i]);
      row.querySelector('.value').textContent = m.text(HALLS[i], v);
      row.querySelectorAll('.stack i').forEach((bar, k) => { bar.style.width = `${v[k]}%`; });
    });
    key.classList.toggle('single', button.dataset.measure !== 'carbon');
    note.textContent = m.note;
  });
}

const HELP = {
  remarkable: ['re·mark·a·ble', 'worth noticing'], telescope: ['tel·e·scope', 'a tool for seeing far away'],
  hesitate: ['hes·i·tate', 'to pause before going on'], atmosphere: ['at·mos·phere', 'the gases around a planet'],
};
export function initReader(root) {
  const out = root.querySelector('.syllables'), words = [...root.querySelectorAll('button')];
  const show = (e) => {
    const word = e.target.closest('button');
    if (!word) return;
    for (const b of words) b.setAttribute('aria-pressed', b === word);
    const [parts, meaning] = HELP[word.textContent];
    out.innerHTML = `<b>${parts}</b> ${meaning}`;
  };
  root.addEventListener('click', show);
  root.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') show(e); });
}

export function initFilter(tabs, status) {
  const projects = [...document.querySelectorAll('[data-cat]')];
  tabs.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    for (const b of tabs.children) b.setAttribute('aria-pressed', b === button);
    const cat = button.dataset.k;
    const hits = projects.filter((p) => cat === 'all' || p.dataset.cat.split(' ').includes(cat));
    for (const p of projects) p.hidden = !hits.includes(p);
    status.textContent = cat === 'all' ? '' : `${hits.length} project${hits.length === 1 ? '' : 's'}`;
    dispatchEvent(new Event('resize'));
  });
}
