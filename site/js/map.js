const TOOLS = ['Python', 'PyTorch', 'scikit-learn', 'Pandas', 'SciPy', 'FastAPI', 'React', 'TypeScript', 'Next.js',
  'Go', 'D3', 'R', 'SQL', 'PostgreSQL', 'Java', 'Google Cloud'];
const WORK = {
  'NASA Ames': ['Python', 'PyTorch'], 'TARS AI': ['Go', 'React', 'TypeScript', 'Python', 'PostgreSQL'],
  'Outsampler': ['Python', 'PyTorch', 'SQL', 'Google Cloud'], 'Luel AI': ['TypeScript', 'Next.js'],
  'PharmaACE': ['Python', 'scikit-learn', 'Pandas'], 'Stanford': ['Python', 'R', 'SQL', 'Java'],
  'Berkeley Dining': ['React', 'D3'], 'Kinkade Theater': ['Python', 'SciPy'],
  'Lexia': ['React', 'TypeScript', 'FastAPI', 'Python'], 'Smart Clinical': ['Python', 'scikit-learn', 'Pandas', 'FastAPI'],
  'Kalshi study': ['Python', 'FastAPI', 'React', 'TypeScript'], 'Outreach Agent': ['Python'],
  'Energy Equity': ['Python', 'Pandas', 'scikit-learn'], 'Justice Junction': ['Java'],
};
const names = Object.keys(WORK), ROW = 44;

export function initMap(svg, status) {
  let chosen = 't0';
  const node = (id, text, x, y, side, width) => {
    const left = side === 'left', gap = innerWidth <= 820 ? 10 : 16;
    return `<g id="${id}" tabindex="0" role="button"><rect x="${left ? 0 : x - 10}" y="${y - ROW / 2}" width="${width}" height="${ROW}"/>`
      + `<circle cx="${x}" cy="${y}" r="5"/><text x="${left ? x - gap : x + gap}" y="${y + 5}" text-anchor="${left ? 'end' : 'start'}">${text}</text></g>`;
  };
  function layout() {
    const w = svg.clientWidth || 1000, phone = innerWidth <= 820, h = TOOLS.length * ROW;
    const x1 = phone ? 100 : Math.min(200, w * 0.24), x2 = w - (phone ? 128 : 190), mid = (x1 + x2) / 2;
    const ty = (i) => (i + 0.5) * ROW, wy = (i) => ((i + 0.5) * h) / names.length;
    const links = names.flatMap((name, j) => WORK[name].map((tool) => {
      const i = TOOLS.indexOf(tool);
      return `<path data-ends="t${i} w${j}" d="M${x1} ${ty(i)}C${mid} ${ty(i)} ${mid} ${wy(j)} ${x2} ${wy(j)}"/>`;
    }));
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.innerHTML = links.join('')
      + TOOLS.map((t, i) => node(`t${i}`, t, x1, ty(i), 'left', x1 + 10)).join('')
      + names.map((n, i) => node(`w${i}`, n, x2, wy(i), 'right', w - x2 + 10)).join('');
    mark();
  }
  function mark() {
    const lit = new Set([chosen]);
    for (const p of svg.querySelectorAll('path')) {
      const ends = p.dataset.ends.split(' '), on = ends.includes(chosen);
      p.classList.toggle('on', on);
      if (on) ends.forEach((id) => lit.add(id));
    }
    for (const g of svg.querySelectorAll('g')) {
      g.classList.toggle('on', lit.has(g.id));
      g.setAttribute('aria-pressed', g.id === chosen);
    }
    const i = +chosen.slice(1);
    status.textContent = chosen[0] === 't'
      ? `${TOOLS[i]}: ${names.filter((n) => WORK[n].includes(TOOLS[i])).join(', ')}`
      : `${names[i]}: ${WORK[names[i]].join(', ')}`;
  }
  const choose = (e) => { const g = e.target.closest('g'); if (g && g.id !== chosen) { chosen = g.id; mark(); } };
  for (const type of ['pointerover', 'focusin', 'click']) svg.addEventListener(type, choose);
  layout();
  return layout;
}
