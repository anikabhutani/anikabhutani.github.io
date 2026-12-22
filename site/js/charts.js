const NS = 'http://www.w3.org/2000/svg';
const tip = document.createElement('div');
tip.className = 'tip'; tip.hidden = true;
document.body.append(tip);
const showTip = (html, x, y) => {
  tip.innerHTML = html; tip.hidden = false;
  const half = tip.offsetWidth / 2 + 8;
  tip.style.left = `${Math.min(innerWidth - half, Math.max(half, x))}px`;
  tip.style.top = `${Math.max(tip.offsetHeight + 8, y - 12)}px`;
};
const hideTip = () => { tip.hidden = true; };
addEventListener('scroll', hideTip, { passive: true });

/** Kalshi against three sportsbooks. The table under the chart is its data. */
export function initCost(root) {
  const svg = root.querySelector('#cost');
  const names = [...root.querySelectorAll('thead th')].slice(1).map((t) => t.textContent);
  const rows = [...root.querySelectorAll('tbody tr')].map((r) => [...r.children].map((c) => c.textContent));
  const values = rows.map((r) => r.slice(1).map((v) => +v.slice(1)));
  const TOP = 14, LEFT = 46, BOTTOM = 52, MAX = 1.75;
  const mid = (i) => 7.5 + i * 5;
  let x, y, picked = -1;

  function draw() {
    const w = svg.clientWidth, h = svg.clientHeight;
    if (!w) return;
    x = (chance) => LEFT + ((w - LEFT - 8) * chance) / 100;
    y = (cost) => TOP + (h - TOP - BOTTOM) * (1 - cost / MAX);
    let out = `<rect class="band" x="${x(65)}" y="${TOP}" width="${x(100) - x(65)}" height="${y(0) - TOP}"/>`;
    for (const v of [0, 0.5, 1, 1.5]) out += `<line class="${v ? 'grid' : 'base'}" x1="${LEFT}" x2="${x(100)}" y1="${y(v)}" y2="${y(v)}"/><text x="0" y="${y(v) + 5}">$${v.toFixed(2)}</text>`;
    for (const v of [0, 25, 50, 75, 100]) out += `<text x="${x(v)}" y="${y(0) + 22}" text-anchor="${v === 100 ? 'end' : v ? 'middle' : 'start'}">${v}%</text>`;
    out += `<text x="${x(50)}" y="${h - 5}" text-anchor="middle">Team’s chance of winning</text>`;
    for (let s = names.length - 1; s >= 0; s--) out += `<path class="s${s}" d="${values.map((r, i) => `${i ? 'L' : 'M'}${x(mid(i)).toFixed(1)} ${y(r[s]).toFixed(1)}`).join('')}"/>`;
    out += `<g class="cursor" hidden><line y1="${TOP}" y2="${y(0)}"/>${names.map((_, s) => `<circle class="s${s}" r="4.5"/>`).reverse().join('')}</g>`;
    svg.innerHTML = out;
    picked = -1;
  }
  function pick(i) {
    if (!x) return;
    i = Math.max(0, Math.min(rows.length - 1, i));
    picked = i;
    const g = svg.querySelector('.cursor'), cx = x(mid(i)), box = svg.getBoundingClientRect();
    g.removeAttribute('hidden');
    g.firstChild.setAttribute('x1', cx); g.firstChild.setAttribute('x2', cx);
    for (const c of g.querySelectorAll('circle')) { c.setAttribute('cx', cx); c.setAttribute('cy', y(values[i][+c.classList[0].slice(1)])); }
    showTip(`<b>${rows[i][0]} chance</b>${names.map((n, s) => `<span>${n}<em>${rows[i][s + 1]}</em></span>`).join('')}`, box.left + cx, box.top + TOP + 60);
    tip.classList.add('list');
  }
  function clear() { svg.querySelector('.cursor')?.setAttribute('hidden', ''); hideTip(); tip.classList.remove('list'); picked = -1; }
  const at = (e) => pick(Math.round((((e.clientX - svg.getBoundingClientRect().left - LEFT) / (svg.clientWidth - LEFT - 8)) * 100 - 7.5) / 5));
  svg.addEventListener('pointermove', at);
  svg.addEventListener('pointerdown', at);
  svg.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') clear(); });
  svg.addEventListener('blur', clear);
  svg.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return clear();
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (step) { e.preventDefault(); pick(picked < 0 ? 0 : picked + step); }
  });
  draw();
  return draw;
}

const GENES = ['JAG1', 'ARHGEF33', 'WLS', 'GGA2', 'SCN11A', 'S1PR3', 'EMX1', 'TOPORS', 'SRI', 'CALCRL'];
// Integrated gradients for the 25 samples, as a share of the largest value (±0.00036).
const TISSUES = [
  ['Kidney', [[0.79,0.82,0.6,0.7,0.35,0.79,0.65,0.7,0.72,-0.67],[0.83,0.99,0.55,0.44,-0.54,0.88,0.52,0.66,0.67,-0.67],[0.62,0.63,0.68,0.82,0.34,0.79,0.67,0.65,0.77,-0.74],[0.65,0.65,0.65,0.61,0.66,0.66,0.7,0.56,0.73,-0.76],[0.54,0.9,0.52,0.58,0.75,0.65,0.65,0.55,0.69,-0.69],[0.61,0.91,0.56,0.56,-0.53,0.79,0.69,0.45,0.65,-0.79],[0.58,0.53,0.69,0.83,0.38,0.73,0.72,0.49,0.75,-0.79],[0.62,0.76,0.65,0.57,0.54,0.65,0.69,0.5,0.7,-0.71],[0.73,0.73,0.56,0.45,0.57,0.81,0.66,0.47,0.73,-0.63],[0.86,0.65,0.35,0.73,0.19,0.76,0.37,0.73,0.45,-0.69],[0.36,0.83,0.67,0.54,0.15,0.65,0.71,0.47,0.76,-0.46],[0.64,0.68,0.66,0.24,0.16,0.68,0.73,0.32,0.68,-0.73]]],
  ['Calf', [[-0.47,-0.59,-0.28,-0.63,-0.74,-0.66,-0.48,-0.85,-0.76,-0.69],[-0.73,-0.65,-0.54,-0.55,-0.66,-0.53,-0.04,-0.7,-0.49,-0.52],[-0.73,-0.64,-0.51,-0.52,-0.06,-0.53,-0.52,-0.67,-0.5,-0.54],[-0.71,-0.1,-0.16,-0.57,-0.79,-0.6,0.01,-0.8,-0.65,-0.65],[-0.16,-0.48,-0.38,-0.66,-0.05,-0.69,-0.12,-0.89,-0.82,-0.72],[-0.02,-0.69,-0.6,-0.61,-0.77,-0.6,-0.01,-0.24,-0.58,-0.61],[0.01,-0.2,-0.49,-0.53,-0.61,-0.54,-0.43,-0.73,-0.52,-0.57]]],
  ['Shin', [[-0.56,-0.49,-0.29,-0.34,-0.5,-0.34,-0.37,-0.48,-0.51,-0.38],[-0.16,-0.51,-0.44,-0.4,0.16,-0.47,-0.43,-0.64,-0.48,-0.48]]],
  ['Liver', [[-0.78,-0.59,-0.39,-0.59,-0.69,-0.6,-0.48,-0.32,-0.04,-0.19],[-0.73,-0.53,-0.55,-0.49,-0.69,-0.55,-0.51,-0.23,-0.02,0.01],[-0.71,-0.53,-0.54,-0.44,-0.69,-0.51,-0.52,-0.23,-0.02,-0.07],[-0.59,-0.32,-0.53,0.03,-0.49,-0.49,-0.48,0.19,0.22,0.67]]],
];

/** Which genes push the model's TPM2 prediction up or down, one row per sample. */
export function initGenes(svg) {
  const W = 256, LEFT = 60, CW = (W - LEFT) / GENES.length, CH = 9, GAP = 7;
  // White pushes up, blue pulls down, and near zero fades into the background.
  const mix = (v) => { const to = v > 0 ? [255, 255, 255] : [86, 110, 255], t = Math.min(1, Math.abs(v)) ** 0.9; return `rgb(${[40, 43, 53].map((c, i) => Math.round(c + (to[i] - c) * t))})`; };
  let y = 0, out = '';
  for (const [name, samples] of TISSUES) {
    out += `<text x="0" y="${y + (samples.length * CH) / 2 + 4}">${name}</text>`;
    for (const row of samples) {
      row.forEach((v, i) => { out += `<rect x="${(LEFT + i * CW).toFixed(1)}" y="${y}" width="${(CW - 1).toFixed(1)}" height="${CH - 1}" fill="${mix(v)}" data-t="${GENES[i]} in ${name.toLowerCase()}: ${Math.abs(v) < 0.08 ? 'almost no effect' : v > 0 ? 'pushes up' : 'pulls down'}"/>`; });
      y += CH;
    }
    y += GAP;
  }
  svg.setAttribute('viewBox', `0 0 ${W} ${y - GAP}`);
  svg.innerHTML = out;
  const over = (e) => { const t = e.target.dataset.t; if (t) { tip.classList.remove('list'); showTip(t, e.clientX, e.clientY); } else hideTip(); };
  svg.addEventListener('pointermove', over);
  svg.addEventListener('pointerdown', over);
  svg.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hideTip(); });
}
