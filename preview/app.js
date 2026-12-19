// app.js — كل حاجة بتتبني من projects.json (مصدر واحد). مفيش بيانات مكتوبة هنا.
const GROUPS = [
  { key: 'all',   label: 'الكل' },
  { key: 'games', label: 'ألعاب' },
  { key: 'apps',  label: 'تطبيقات' },
  { key: 'tools', label: 'أدوات' },
];
const PAGE = 48;

const el = {
  grid: document.getElementById('grid'),
  chips: document.getElementById('chips'),
  search: document.getElementById('search'),
  empty: document.getElementById('empty'),
  more: document.getElementById('more'),
  stats: document.getElementById('topStats'),
  footer: document.getElementById('footerLine'),
};

let ALL = [];
let group = 'all';
let q = '';
let shown = PAGE;

const initials = (name) => (name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('');

function card(p) {
  const a = document.createElement('a');
  a.className = 'card';
  a.href = p.href;
  a.target = '_blank';
  a.rel = 'noopener';
  a.dataset.group = p.group;

  const thumb = document.createElement('span');
  thumb.className = 'thumb';
  const ini = document.createElement('span');
  ini.className = 'ini';
  ini.textContent = initials(p.name);
  const img = document.createElement('img');
  img.loading = 'lazy';
  img.decoding = 'async';
  img.alt = '';
  // سلسلة أيقونات: icon-512.png → icon.svg → favicon.svg → حروف أولى
  const cands = [p.icon, p.href + 'icon.svg', p.href + 'favicon.svg'];
  let ci = 0;
  img.src = cands[ci];
  img.addEventListener('error', () => {
    ci += 1;
    if (ci < cands.length) img.src = cands[ci];
    else img.classList.add('dead');
  });
  thumb.append(ini, img);

  const body = document.createElement('span');
  body.className = 'body';

  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = p.name;
  if (p.isNew) {
    const b = document.createElement('span');
    b.className = 'badge';
    b.textContent = 'جديد';
    name.append(b);
  }

  const cat = document.createElement('span');
  cat.className = 'cat';
  cat.textContent = p.cat || '';

  const desc = document.createElement('span');
  desc.className = 'desc';
  desc.textContent = p.desc || '';

  body.append(name, cat, desc);
  a.append(thumb, body);
  return a;
}

function match(p) {
  if (group !== 'all' && p.group !== group) return false;
  if (!q) return true;
  const hay = (p.name + ' ' + p.desc + ' ' + p.cat + ' ' + p.repo).toLowerCase();
  return q.split(/\s+/).every(t => hay.includes(t));
}

function render() {
  const list = ALL.filter(match);
  const slice = list.slice(0, shown);
  el.grid.replaceChildren(...slice.map(card));
  el.empty.hidden = list.length > 0;
  el.more.hidden = list.length <= shown;
  el.more.textContent = 'شوف الباقي (' + (list.length - shown) + ')';
}

function buildChips() {
  const counts = { all: ALL.length };
  for (const p of ALL) counts[p.group] = (counts[p.group] || 0) + 1;
  el.chips.replaceChildren(...GROUPS.filter(g => (counts[g.key] || 0) > 0).map(g => {
    const b = document.createElement('button');
    b.className = 'chip';
    b.type = 'button';
    b.setAttribute('aria-pressed', String(g.key === group));
    b.dataset.key = g.key;
    b.innerHTML = g.label + '<span class="n">' + (counts[g.key] || 0) + '</span>';
    b.addEventListener('click', () => {
      group = g.key; shown = PAGE;
      for (const c of el.chips.children) c.setAttribute('aria-pressed', String(c.dataset.key === group));
      render();
    });
    return b;
  }));
}

// العربي: ٣–١٠ جمع (ألعاب)، ١١+ مفرد (لعبة)
const w = (n, one, few) => (n >= 3 && n <= 10) ? few : one;

function stats() {
  const g = ALL.filter(p => p.group === 'games').length;
  const a = ALL.filter(p => p.group === 'apps').length;
  const t = ALL.filter(p => p.group === 'tools').length;
  el.stats.textContent = ALL.length + ' مشروع · ' + g + ' ' + w(g, 'لعبة', 'ألعاب') + ' · ' +
    a + ' ' + w(a, 'تطبيق', 'تطبيقات') + ' · ' + t + ' ' + w(t, 'أداة', 'أدوات');
  el.footer.textContent = 'منصّة محمد — ' + ALL.length + ' مشروع، كلهم شغالين من المتصفح.';
}

el.search.addEventListener('input', () => {
  q = el.search.value.trim().toLowerCase();
  shown = PAGE;
  render();
});

el.more.addEventListener('click', () => { shown += PAGE; render(); });

fetch('projects.json', { cache: 'no-cache' })
  .then(r => { if (!r.ok) throw new Error('projects.json ' + r.status); return r.json(); })
  .then(data => {
    ALL = data;
    stats();
    buildChips();
    render();
  })
  .catch(err => {
    el.grid.textContent = 'مش قادر أحمّل المشاريع: ' + err.message;
  });
