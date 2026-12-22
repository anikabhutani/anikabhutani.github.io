// Shows the copy shipped with the site first, then swaps in the daily refresh if there is a newer one.
const LOCAL = 'site/data/activity.json';
const DAILY = 'https://raw.githubusercontent.com/anikabhutani/anikabhutani.github.io/activity-data/activity.json';
const DAY = 864e5, PAGE = 6;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const time = (d) => Date.parse(`${d}T00:00:00Z`);
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const fmt = (d, o) => new Date(time(d)).toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
const longDate = (d) => fmt(d, { month: 'long', day: 'numeric', year: 'numeric' });
const clock = (t) => new Date(`2000-01-01T${t}:00Z`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const places = (n) => `${n} ${n === 1 ? 'repository' : 'repositories'}`;

function valid(data) {
  return data && Array.isArray(data.commits) && /^\d{4}-\d\d-\d\d$/.test(data.to)
    && data.commits.every((c) => /^[\w.-]+\/[\w.-]+$/.test(c.repo) && /^[0-9a-f]{7,40}$/.test(c.sha) && c.date);
}
async function load(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const data = await res.json();
  if (!valid(data)) throw new Error(`${url}: unexpected shape`);
  return data;
}

export async function initActivity(root) {
  const $ = (s) => root.querySelector(s);
  const chart = $('#chart'), scroller = $('.chart-scroll'), month = $('#month'), repo = $('#repo'), tip = $('.tip');
  let data, counts, word, view = 'timeline', day = null, shown = PAGE;

  function use(next) {
    data = next;
    word = data.days ? 'contribution' : 'commit';
    counts = data.days || {};
    if (!data.days) for (const c of data.commits) counts[c.date] = (counts[c.date] || 0) + 1;
    day = null; shown = PAGE;
    const active = Object.values(counts).filter(Boolean), total = active.reduce((a, b) => a + b, 0);
    const repos = [...new Set(data.commits.map((c) => c.repo))].sort((a, b) => a.split('/')[1].localeCompare(b.split('/')[1]));
    $('.summary').textContent = `${count(total, `public ${word}`)} on ${count(active.length, 'day')} in the past year, across ${places(repos.length)}. Pick a day to see what changed.`;
    $('.updated').textContent = `Updated ${longDate(data.to)}. Times are Pacific.`;
    const months = [...new Set(data.commits.map((c) => c.date.slice(0, 7)))].sort().reverse();
    month.innerHTML = '<option value="">Whole year</option>' + months.map((m) => `<option value="${m}">${fmt(`${m}-01`, { month: 'long', year: 'numeric' })}</option>`).join('');
    repo.innerHTML = '<option value="">All repositories</option>' + repos.map((r) => `<option value="${esc(r)}">${esc(r.split('/')[1])}</option>`).join('');
    draw(); feed();
  }
  const span = () => { const end = time(data.to); return [end - 364 * DAY, end]; };
  const label = (d) => `${longDate(d)}: ${counts[d] ? count(counts[d], word) : `no ${word}s`}`;
  const months = (from, to) => {
    const out = [], t = new Date(from);
    for (let m = Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1); m <= to; m = new Date(m).setUTCMonth(new Date(m).getUTCMonth() + 1)) out.push(m);
    return out;
  };

  // Months with commits can be opened from their label as well as from the menu.
  const link = (m) => (data.commits.some((c) => c.date.startsWith(iso(m).slice(0, 7))) ? ` data-m="${iso(m).slice(0, 7)}"` : '');

  function draw() {
    ({ timeline, calendar, month: zoomed })[mode()]();
    for (const b of $('.views').children) b.setAttribute('aria-pressed', b.dataset.view === mode());
    mark();
  }
  /** One month: a column per day, with each commit placed at the time it was made. */
  function zoomed() {
    const [y, m] = month.value.split('-').map(Number), n = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const left = 52, col = (scroller.clientWidth - left) / n, top = 10, tall = 288, w = left + n * col, h = top + tall + 30;
    const list = data.commits.filter((c) => c.date.startsWith(month.value));
    const timed = list.every((c) => /^\d\d:\d\d$/.test(c.time)), stacked = {};
    const size = Math.min(14, col * 0.7);
    chart.setAttribute('width', w); chart.setAttribute('height', h);
    let out = '';
    for (let i = 0; i < n; i++) {
      const d = `${month.value}-${String(i + 1).padStart(2, '0')}`;
      out += `<rect class="day col" tabindex="${i ? -1 : 0}" role="button" aria-label="${label(d)}" data-d="${d}" x="${left + i * col}" y="${top}" width="${col}" height="${tall}"/>`
        + (col > 20 || i === 0 || (i + 1) % 5 === 0 ? `<text x="${left + (i + 0.5) * col}" y="${h - 8}" text-anchor="middle">${i + 1}</text>` : '');
    }
    if (timed) out += ['12 AM', '6 AM', 'Noon', '6 PM', '12 AM'].map((t, i) => `<line class="rule" x1="${left}" x2="${w}" y1="${top + (i * tall) / 4}" y2="${top + (i * tall) / 4}" pointer-events="none"/><text x="0" y="${top + (i * tall) / 4 + 5}">${t}</text>`).join('');
    else out += `<line x1="${left}" x2="${w}" y1="${top + tall}" y2="${top + tall}"/>`;
    for (const c of list) {
      const [hh, mm] = (c.time || '0:0').split(':').map(Number), k = stacked[c.date] = (stacked[c.date] || 0) + 1;
      const cy = timed ? top + ((hh * 60 + mm) / 1440) * tall : top + tall - k * (tall / Math.max(18, counts[c.date] || 0)) + 6;
      out += `<rect class="commit" data-repo="${esc(c.repo)}" x="${left + (+c.date.slice(8) - 0.5) * col - size / 2}" y="${cy - 3}" width="${size}" height="6" rx="1"/>`;
    }
    chart.innerHTML = out;
    scroller.scrollLeft = 0;
  }
  const mode = () => (month.value ? 'month' : view);
  function zoomTo(value) {
    month.value = value; day = null; shown = PAGE;
    chart.classList.remove('zoom'); draw(); void chart.getBoundingClientRect(); chart.classList.add('zoom');
    feed();
  }
  function timeline() {
    const w = scroller.clientWidth, h = 240, base = h - 34, [from, to] = span();
    const active = Object.keys(counts).filter((d) => counts[d] && time(d) >= from).sort();
    const most = Math.max(1, ...active.map((d) => counts[d])), bar = Math.max(5, w / 130);
    const x = (t) => ((t - from) / (to - from)) * (w - bar);
    const height = (d) => Math.max(5, (counts[d] / most) * (base - 24));
    chart.setAttribute('width', w); chart.setAttribute('height', h);
    chart.innerHTML = `<line x1="0" x2="${w}" y1="${base + 0.5}" y2="${base + 0.5}"/>`
      + months(from, to).filter((m, i) => w > 700 || i % 3 === 0).map((m) => `<text x="${x(m)}" y="${h - 8}"${link(m)}>${fmt(iso(m), { month: 'short' })}</text>`).join('')
      + active.map((d) => `<rect class="hit" data-d="${d}" x="${x(time(d)) - 8}" y="0" width="${bar + 16}" height="${base}"/>`).join('')
      + active.map((d) => `<rect class="day bar" tabindex="0" role="button" aria-label="${label(d)}" data-d="${d}" x="${x(time(d))}" y="${base - height(d)}" width="${bar}" height="${height(d)}" rx="2"/>`).join('');
  }
  function calendar() {
    const [from, to] = span(), first = from - new Date(from).getUTCDay() * DAY;
    const weeks = Math.ceil((to - first + DAY) / (7 * DAY));
    const cell = Math.max(16, (scroller.clientWidth - 34) / weeks), size = cell - 3, w = 34 + weeks * cell, h = 26 + 7 * cell;
    const ranked = Object.values(counts).filter(Boolean).sort((a, b) => a - b);
    const level = (n) => !n ? 0 : 1 + [0.25, 0.5, 0.8].filter((q) => n > ranked[Math.floor(q * (ranked.length - 1))]).length;
    let cells = '';
    for (let t = from; t <= to; t += DAY) {
      const d = iso(t), i = Math.round((t - first) / DAY);
      cells += `<rect class="day cell l${level(counts[d])}" tabindex="${t === to ? 0 : -1}" role="button" aria-label="${label(d)}" data-d="${d}" x="${34 + Math.floor(i / 7) * cell}" y="${26 + (i % 7) * cell}" width="${size}" height="${size}" rx="2"/>`;
    }
    chart.setAttribute('width', w); chart.setAttribute('height', h);
    chart.innerHTML = months(from, to).map((m) => `<text x="${34 + Math.floor((m - first) / DAY / 7) * cell}" y="14"${link(m)}>${fmt(iso(m), { month: 'short' })}</text>`).join('')
      + ['Mon', 'Wed', 'Fri'].map((n, i) => `<text x="0" y="${26 + (2 * i + 1) * cell + size * 0.5 + 5}">${n}</text>`).join('') + cells;
    scroller.scrollLeft = w;
  }
  function mark() {
    for (const r of chart.querySelectorAll('.day')) {
      const d = r.dataset.d;
      r.classList.toggle('on', d === day);
      r.classList.toggle('dim', !day && !month.value && !!repo.value && !data.commits.some((c) => c.date === d && c.repo === repo.value));
    }
    for (const r of chart.querySelectorAll('.commit')) r.classList.toggle('dim', !!repo.value && r.dataset.repo !== repo.value);
  }

  function feed() {
    const list = data.commits.filter((c) => (day ? c.date === day : !month.value || c.date.startsWith(month.value)) && (!repo.value || c.repo === repo.value));
    $('.feed h3').textContent = day ? longDate(day) : month.value ? fmt(`${month.value}-01`, { month: 'long', year: 'numeric' }) : 'Latest commits';
    $('.feed-note').textContent = list.length ? `${count(list.length, 'commit')} in ${places(new Set(list.map((c) => c.repo)).size)}`
      : day && counts[day] ? 'Nothing to list here. Some activity isn’t a commit.' : 'No commits match.';
    $('.clear').hidden = !(day || month.value || repo.value);
    // Without a day chosen, fold each repository's commits for a day into one row.
    const rows = [];
    for (const c of list) {
      const same = !day && rows.find((r) => r.date === c.date && r.repo === c.repo);
      if (same) same.others++; else rows.push({ ...c, others: 0 });
    }
    $('.feed ul').innerHTML = rows.slice(0, shown).map((c) => {
      const url = `https://github.com/${c.repo}`;
      return `<li><span class="msg"><span>${esc(c.message)}</span>${c.others ? `<button class="text-button" data-d="${c.date}">and ${c.others} more</button>` : ''}</span><span class="where"><a href="${url}">${esc(c.repo.split('/')[1])}</a>${day ? (c.time ? `, ${clock(c.time)}` : '') : `, ${fmt(c.date, { month: 'short', day: 'numeric' })}`}</span><a class="sha" href="${url}/commit/${c.sha}" aria-label="Commit ${c.sha}">${c.sha.slice(0, 7)}</a></li>`;
    }).join('');
    $('.more').hidden = rows.length <= shown;
    $('.more').textContent = `Show ${Math.min(12, rows.length - shown)} more`;
  }
  const pick = (d) => { day = d; shown = PAGE; repo.value = ''; mark(); feed(); };

  chart.addEventListener('click', (e) => {
    if (e.target.dataset.m) return zoomTo(e.target.dataset.m);
    const d = e.target.dataset.d;
    if (!d) return;
    // On a phone a day is narrower than a fingertip, so settle on the nearest one with commits.
    const near = mode() === 'month' && innerWidth <= 820 && !counts[d]
      && Object.keys(counts).filter((x) => counts[x] && x.startsWith(month.value)).sort((a, b) => Math.abs(time(a) - time(d)) - Math.abs(time(b) - time(d)))[0];
    pick(near || d);
  });
  chart.addEventListener('keydown', (e) => {
    const d = e.target.dataset?.d;
    if (!d) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); return pick(d); }
    const move = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!move) return;
    e.preventDefault();
    const days = [...chart.querySelectorAll('.day')], i = days.indexOf(e.target);
    const next = days[i + (mode() === 'calendar' ? move : Math.sign(move))];
    if (!next) return;
    if (mode() !== 'timeline') { e.target.tabIndex = -1; next.tabIndex = 0; }
    next.focus();
  });
  const showTip = (e) => {
    const d = e.target.dataset?.d;
    tip.hidden = !d;
    if (!d) return;
    tip.textContent = label(d);
    const box = e.target.getBoundingClientRect(), half = tip.offsetWidth / 2;
    tip.style.left = `${Math.max(half + 8, Math.min(innerWidth - half - 8, box.left + box.width / 2))}px`;
    tip.style.top = `${(e.type === 'focusin' || mode() === 'calendar' ? box.top : e.clientY) - 10}px`;
  };
  chart.addEventListener('pointermove', showTip);
  chart.addEventListener('focusin', showTip);
  for (const type of ['pointerleave', 'focusout']) chart.addEventListener(type, () => { tip.hidden = true; });
  addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });

  month.addEventListener('change', () => zoomTo(month.value));
  repo.addEventListener('change', () => { day = null; shown = PAGE; mark(); feed(); });
  $('.feed ul').addEventListener('click', (e) => {
    if (!e.target.dataset.d) return;
    pick(e.target.dataset.d);
    $('.clear').focus();
  });
  $('.clear').addEventListener('click', () => { repo.value = ''; if (month.value) zoomTo(''); else pick(null); month.focus(); });
  $('.more').addEventListener('click', () => { shown += 12; feed(); });
  $('.views').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    view = b.dataset.view;
    if (month.value) zoomTo(''); else draw();
  });

  try { use(await load(LOCAL)); } catch (err) { console.warn(err); }
  load(DAILY).then((d) => { if (!data || d.to > data.to || (d.days && !data.days)) use(d); }).catch(() => {})
    .finally(() => {
      if (data) return;
      $('.summary').textContent = 'The activity data didn’t load. You can see it all on GitHub.';
      $('.activity-body').hidden = true;
    });
  return () => { if (data) draw(); };
}
