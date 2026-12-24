const REGIONS = ['All', 'Tohoku', 'Niigata', 'Nagano'];
const PAGE_STEP = 30;

let state = {
  region: 'All',
  pref: 'All',
  search: '',
  sort: 'snow-desc',
  liveOnly: false,
  favOnly: false,
  view: localStorage.getItem('japow_view') || 'list',
  limit: PAGE_STEP,
  activeId: null,
  favs: new Set(JSON.parse(localStorage.getItem('japow_favorites') || '[]')),
};

let map = null;
let tileLayer = null;
let markersLayer = null;
let chartInst = null;
let lastFc = null;
let hiIds = { deepest: null, gain: null };

const dotColor = s =>
  !s ? '#94a3b8'
    : s.startsWith('Open') ? '#10b981'
    : (s.includes('Closed') || s.includes('Suspended') || s.includes('Season Ended')) ? '#f43f5e'
    : s.includes('Pre-season') ? '#f59e0b'
    : '#94a3b8';

const shortStatus = s => (s || 'Pending').split(' (')[0];

const diffBadge = d =>
  d == null ? '<span class="text-slate-300 dark:text-slate-700">—</span>'
    : d > 0 ? `<span class="text-emerald-600 dark:text-emerald-400 font-bold">+${d} cm</span>`
    : d < 0 ? `<span class="text-rose-500 font-bold">${d} cm</span>`
    : '<span class="text-slate-400">0 cm</span>';

// Scroll-reveal observer
const io = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (en.isIntersecting) {
      en.target.classList.add('visible');
      io.unobserve(en.target);
    }
  });
}, { threshold: 0.08 });

function observeReveals() {
  document.querySelectorAll('.reveal:not(.visible)').forEach(el => io.observe(el));
}

function toggleFav(id, e) {
  if (e) e.stopPropagation();
  state.favs.has(id) ? state.favs.delete(id) : state.favs.add(id);
  localStorage.setItem('japow_favorites', JSON.stringify([...state.favs]));
  render();
  if (state.activeId === id) syncProfFav(id);
}

function syncProfFav(id) {
  const on = state.favs.has(id);
  document.getElementById('prof-fav-star').textContent = on ? '★' : '☆';
  document.getElementById('prof-fav-star').className = on ? 'text-amber-400' : 'text-slate-400';
  document.getElementById('prof-fav-label').textContent = on ? 'Saved' : 'Save';
}

// Top Favorite Resorts Highlight Strip
function renderFavoritesHighlight() {
  const wrap = document.getElementById('favorites-highlight');
  const listEl = document.getElementById('favorites-highlight-list');
  const favResorts = [...state.favs]
    .map(id => RESORTS.find(r => r.id === id))
    .filter(Boolean);

  if (!favResorts.length) {
    wrap.classList.add('hidden');
    return;
  }

  wrap.classList.remove('hidden');
  listEl.innerHTML = favResorts.map(r => {
    const d = r.summitSnow ?? r.baseSnow;
    return `
      <div onclick="openProfile('${r.id}')" class="group shrink-0 w-56 sm:w-auto sm:min-w-[210px] sm:flex-1 bg-white dark:bg-slate-900 border border-amber-300/80 dark:border-amber-700/70 hover:border-amber-400 rounded-2xl p-4 shadow-sm hover:-translate-y-0.5 transition-all cursor-pointer">
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <span class="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span class="w-1.5 h-1.5 rounded-full" style="background:${dotColor(r.status)}"></span>
            ${r.prefecture} · ${shortStatus(r.status)}
          </span>
          <button onclick="toggleFav('${r.id}', event)" title="Remove from favorites" class="text-amber-400 hover:text-amber-500 text-sm leading-none">★</button>
        </div>
        <p class="text-sm font-bold text-slate-900 dark:text-white truncate">${r.name}</p>
        <div class="mt-2.5 flex items-baseline justify-between gap-2">
          <span class="text-2xl font-extrabold tabular-nums ${d != null ? 'text-sky-600 dark:text-sky-400' : 'text-slate-300 dark:text-slate-600'}">
            ${d != null ? d + '<span class="text-xs font-semibold text-slate-400 ml-0.5">cm</span>' : '—'}
          </span>
          <span class="text-xs tabular-nums">${diffBadge(r.dailyDiff)}</span>
        </div>
      </div>
    `;
  }).join('');
}

function renderTabs() {
  const el = document.getElementById('region-tabs');
  el.innerHTML = REGIONS.map(r => `
    <button data-r="${r}" class="pb-1.5 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
      state.region === r
        ? 'border-sky-600 text-slate-900 dark:text-white'
        : 'border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
    }">${r}</button>
  `).join('');
  el.querySelectorAll('button').forEach(b => {
    b.onclick = () => {
      state.region = b.dataset.r;
      state.pref = 'All';
      state.limit = PAGE_STEP;
      renderTabs();
      renderPrefSelect();
      render();
    };
  });
}

function renderPrefSelect() {
  const pool = state.region === 'All' ? RESORTS : RESORTS.filter(r => r.region === state.region);
  const prefs = ['All', ...new Set(pool.map(r => r.prefecture))];
  document.getElementById('prefecture-select').innerHTML = prefs.map(p =>
    `<option value="${p}" ${state.pref === p ? 'selected' : ''}>${p === 'All' ? 'All prefectures' : p}</option>`
  ).join('');
}

function getFiltered() {
