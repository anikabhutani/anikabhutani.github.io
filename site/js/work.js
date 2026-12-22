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

/** The app's rule: oxygen goes to high-risk patients first, then medium, until it runs out. */
export function initWard(root) {
  const slider = root.querySelector('input'), out = root.querySelector('output');
  const groups = [...root.querySelectorAll('.group')].map((el) => ({ n: +el.dataset.n, svg: el.querySelector('svg'), text: el.querySelector('span') }));
  function layout() {
    const width = root.querySelector('.group').clientWidth;
    if (!width) return;
    const columns = Math.min(48, Math.floor(width / 11)), pitch = width / columns;
    for (const g of groups) {
      g.svg.setAttribute('viewBox', `0 0 ${width} ${Math.ceil(g.n / columns) * pitch}`);
      g.svg.innerHTML = Array.from({ length: g.n }, (_, i) => `<circle cx="${((i % columns + 0.5) * pitch).toFixed(1)}" cy="${((Math.floor(i / columns) + 0.5) * pitch).toFixed(1)}" r="${(pitch * 0.36).toFixed(1)}"/>`).join('');
    }
    allocate();
  }
  function allocate() {
    let left = +slider.value;
    out.textContent = left;
    for (const g of groups.slice(0, 2)) {
      const got = Math.min(left, g.n), without = g.n - got;
      left -= got;
      [...g.svg.children].forEach((dot, i) => dot.classList.toggle('on', i < got));
      g.text.textContent = !without ? 'All get oxygen' : got ? `${got} get oxygen, ${without} go without` : 'None get oxygen';
    }
    slider.setAttribute('aria-valuetext', `${slider.value} units. High risk: ${groups[0].text.textContent}. Medium risk: ${groups[1].text.textContent}.`);
  }
  slider.addEventListener('input', allocate);
  layout();
  return layout;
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
