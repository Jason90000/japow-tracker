const REGIONS = ['All', 'Tohoku', 'Niigata', 'Nagano'];
const PAGE_STEP = 30;

let state = {
  region: 'All', pref: 'All', search: '', sort: 'snow-desc',
  liveOnly: false, favOnly: false,
  view: localStorage.getItem('japow_view') || 'list',
  limit: PAGE_STEP, activeId: null,
  favs: new Set(JSON.parse(localStorage.getItem('japow_favorites') || '[]'))
};

let map = null, tileLayer = null, markersLayer = null, chartInst = null, lastFc = null;
let hiIds = { deepest: null, gain: null };

const dotColor = s => !s ? '#94a3b8' : s.startsWith('Open') ? '#10b981' : (s.includes('Closed') || s.includes('Suspended')) ? '#f43f5e' : s.includes('Pre-season') ? '#f59e0b' : '#94a3b8';
const shortStatus = s => (s || 'Pending').split(' (')[0];
const diffBadge = d => d == null ? '<span class="text-slate-300 dark:text-slate-700">—</span>' : d > 0 ? `<span class="text-emerald-600 dark:text-emerald-400 font-bold">+${d} cm</span>` : d < 0 ? `<span class="text-rose-500 font-bold">${d} cm</span>` : '<span class="text-slate-400">0 cm</span>';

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

// Pinned Favorites Highlight Strip (hidden when empty)
function renderFavoritesHighlight() {
  const section = document.getElementById('fav-highlight-section');
  const grid = document.getElementById('fav-highlight-grid');
  if (!section || !grid) return;

  const favList = RESORTS.filter(r => state.favs.has(r.id));
  if (!favList.length) {
    section.classList.add('hidden');
    grid.innerHTML = '';
    return;
  }

  section.classList.remove('hidden');
  grid.innerHTML = favList.map(r => {
    const d = r.summitSnow ?? r.baseSnow;
    return `
      <div onclick="openProfile('${r.id}')" class="group relative bg-white dark:bg-slate-900 border border-amber-300/80 dark:border-amber-700/70 hover:border-amber-400 rounded-2xl p-4 cursor-pointer transition hover:-translate-y-0.5 shadow-sm flex items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${dotColor(r.status)}"></span>
            <span class="truncate">${r.prefecture} · ${shortStatus(r.status)}</span>
          </div>
          <p class="text-sm font-bold text-slate-900 dark:text-white truncate mt-1 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition">${r.name}</p>
        </div>
        <div class="flex items-center gap-2.5 shrink-0">
          <div class="text-right">
            <p class="text-xl font-extrabold tabular-nums leading-none ${d != null ? 'text-sky-600 dark:text-sky-400' : 'text-slate-300 dark:text-slate-600'}">${d != null ? d + '<span class="text-[11px] font-semibold text-slate-400 ml-0.5">cm</span>' : '—'}</p>
            <p class="text-[11px] tabular-nums mt-1">${diffBadge(r.dailyDiff)}</p>
          </div>
          <button onclick="toggleFav('${r.id}', event)" title="Remove from favorites" class="w-6 h-6 rounded-full flex items-center justify-center text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/60 transition">★</button>
        </div>
      </div>`;
  }).join('');
}

function renderTabs() {
  const el = document.getElementById('region-tabs');
  el.innerHTML = REGIONS.map(r => `<button data-r="${r}" class="pb-1.5 text-sm font-semibold border-b-2 transition whitespace-nowrap ${state.region === r ? 'border-sky-600 text-slate-900 dark:text-white' : 'border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}">${r}</button>`).join('');
  el.querySelectorAll('button').forEach(b => b.onclick = () => {
    state.region = b.dataset.r; state.pref = 'All'; state.limit = PAGE_STEP;
    renderTabs(); renderPrefSelect(); render();
  });
}

function renderPrefSelect() {
  const pool = state.region === 'All' ? RESORTS : RESORTS.filter(r => r.region === state.region);
  const prefs = ['All', ...new Set(pool.map(r => r.prefecture))];
  document.getElementById('prefecture-select').innerHTML = prefs.map(p => `<option value="${p}" ${state.pref === p ? 'selected' : ''}>${p === 'All' ? 'All prefectures' : p}</option>`).join('');
}

function getFiltered() {
  const q = state.search.trim().toLowerCase();
  const rank = s => !s ? 4 : s.startsWith('Open') ? 0 : s.includes('Pre-season') ? 1 : s.includes('Closed') ? 2 : 3;
  const list = RESORTS.filter(r => {
    if (state.region !== 'All' && r.region !== state.region) return false;
    if (state.pref !== 'All' && r.prefecture !== state.pref) return false;
    if (state.liveOnly && r.summitSnow == null && r.baseSnow == null) return false;
    if (state.favOnly && !state.favs.has(r.id)) return false;
    if (q && !(r.name.toLowerCase().includes(q) || r.prefecture.toLowerCase().includes(q) || r.region.toLowerCase().includes(q))) return false;
    return true;
  });
  list.sort((a, b) => {
    const fa = state.favs.has(a.id) ? 0 : 1, fb = state.favs.has(b.id) ? 0 : 1;
    if (fa !== fb) return fa - fb;
    if (state.sort === 'snow-desc') return (b.summitSnow ?? b.baseSnow ?? -1) - (a.summitSnow ?? a.baseSnow ?? -1) || rank(a.status) - rank(b.status);
    if (state.sort === 'diff-desc') return (b.dailyDiff ?? -999) - (a.dailyDiff ?? -999) || (b.summitSnow ?? -1) - (a.summitSnow ?? -1);
    if (state.sort === 'status') return rank(a.status) - rank(b.status) || a.name.localeCompare(b.name);
    return a.name.localeCompare(b.name);
  });
  return list;
}

function updateBento() {
  const ws = RESORTS.filter(r => (r.summitSnow ?? r.baseSnow) != null);
  if (ws.length) {
    const top = ws.reduce((a, b) => (b.summitSnow ?? b.baseSnow) > (a.summitSnow ?? a.baseSnow) ? b : a);
    hiIds.deepest = top.id;
    document.getElementById('bento-deepest-val').textContent = top.summitSnow ?? top.baseSnow;
    document.getElementById('bento-deepest-name').textContent = top.name;
    document.getElementById('bento-deepest-meta').textContent = `${top.prefecture} · ${shortStatus(top.status)}`;
  }
  const wg = RESORTS.filter(r => r.dailyDiff != null && r.dailyDiff > 0);
  if (wg.length) {
    const top = wg.reduce((a, b) => b.dailyDiff > a.dailyDiff ? b : a);
    hiIds.gain = top.id;
    document.getElementById('bento-gain-val').textContent = `+${top.dailyDiff} cm`;
    document.getElementById('bento-gain-name').textContent = top.name;
  } else {
    hiIds.gain = null;
    document.getElementById('bento-gain-val').textContent = '0 cm';
    document.getElementById('bento-gain-name').textContent = 'Updated daily';
  }
  document.getElementById('bento-open-val').textContent = RESORTS.filter(r => r.status && r.status.startsWith('Open')).length;
  document.getElementById('bento-open-total').textContent = `/ ${RESORTS.length}`;
}

function syncMapTiles() {
  if (!map) return;
  if (tileLayer) map.removeLayer(tileLayer);
  tileLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 18
  }).addTo(map);
}

function renderMap(list) {
  if (!map) {
    map = L.map('resort-map').setView([37.6, 139.2], 6);
    markersLayer = L.layerGroup().addTo(map);
    syncMapTiles();
  }
  markersLayer.clearLayers();
  const bounds = [];
  list.forEach(r => {
    if (r.lat == null || r.lon == null) return;
    const depth = r.summitSnow ?? r.baseSnow;
    const m = L.circleMarker([r.lat, r.lon], {
      radius: depth != null ? Math.min(13, Math.max(6, 5 + depth / 25)) : 6,
      fillColor: dotColor(r.status), color: '#fff', weight: 1.5, fillOpacity: 0.9
    });
    const label = depth != null ? `${depth} cm` : 'Pending';
    m.bindPopup(`<div style="font-family:Inter,sans-serif;min-width:150px"><strong>${r.name}</strong><br/><span style="color:#64748b;font-size:12px">${r.prefecture} · ${shortStatus(r.status)}</span><div style="margin-top:6px;font-weight:700;color:#0284c7;font-size:15px">${label}</div><button onclick="openProfile('${r.id}')" style="margin-top:8px;padding:4px 10px;background:#0284c7;color:#fff;border:none;border-radius:6px;font-size:12px;font-weight:600;cursor:pointer">Open Profile →</button></div>`);
    markersLayer.addLayer(m);
    bounds.push([r.lat, r.lon]);
  });
  setTimeout(() => {
    map.invalidateSize();
    if (bounds.length) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 10 });
  }, 60);
}

function render() {
  renderFavoritesHighlight();
  updateBento();
  document.getElementById('fav-count').textContent = state.favs.size;
  document.getElementById('fav-star-icon').textContent = state.favOnly ? '★' : '☆';
  document.getElementById('fav-star-icon').className = state.favOnly ? 'text-amber-400' : '';

  const actCls = 'px-2.5 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-400 shadow-sm transition';
  const idlCls = 'px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white transition';
  ['list', 'grid', 'map'].forEach(v => document.getElementById(`view-${v}-btn`).className = state.view === v ? actCls : idlCls);

  const list = getFiltered();
  document.getElementById('results-count').textContent = `${list.length} of ${RESORTS.length} resorts`;
  const isFilt = state.region !== 'All' || state.pref !== 'All' || state.liveOnly || state.favOnly || state.search.trim();
  document.getElementById('reset-filters-btn').classList.toggle('hidden', !isFilt);

  const listWrap = document.getElementById('list-wrap'), gridWrap = document.getElementById('grid-wrap'), mapWrap = document.getElementById('map-wrap');
  const moreWrap = document.getElementById('load-more-wrap'), empty = document.getElementById('empty-state');

  if (!list.length) {
    [listWrap, gridWrap, mapWrap, moreWrap].forEach(el => el.classList.add('hidden'));
    empty.classList.remove('hidden'); return;
  }
  empty.classList.add('hidden');

  const slice = list.slice(0, state.limit);
  listWrap.classList.toggle('hidden', state.view !== 'list');
  gridWrap.classList.toggle('hidden', state.view !== 'grid');
  mapWrap.classList.toggle('hidden', state.view !== 'map');
  moreWrap.classList.toggle('hidden', state.view === 'map' || list.length <= state.limit);

  if (state.view === 'list') {
    document.getElementById('list-body').innerHTML = slice.map(r => {
      const fav = state.favs.has(r.id);
      const d = r.summitSnow ?? r.baseSnow;
      return `<div onclick="openProfile('${r.id}')" class="grid grid-cols-[32px_1fr_auto] sm:grid-cols-[36px_1fr_110px_90px_76px_120px] items-center px-4 py-3 hover:bg-sky-50/60 dark:hover:bg-slate-800/60 cursor-pointer transition gap-2">
        <button onclick="toggleFav('${r.id}', event)" class="text-base leading-none ${fav ? 'text-amber-400' : 'text-slate-300 dark:text-slate-600 hover:text-amber-400'}">${fav ? '★' : '☆'}</button>
        <div class="min-w-0">
          <p class="text-sm font-semibold text-slate-900 dark:text-white truncate">${r.name}</p>
          <p class="text-[11px] text-slate-400 sm:hidden">${r.prefecture} · ${shortStatus(r.status)}</p>
        </div>
        <span class="hidden sm:block text-xs text-slate-500 dark:text-slate-400">${r.prefecture}</span>
        <span class="text-right text-sm font-extrabold tabular-nums ${d != null ? 'text-sky-600 dark:text-sky-400' : 'text-slate-300 dark:text-slate-600'}">${d != null ? d + ' cm' : '—'}</span>
        <span class="hidden sm:block text-right text-xs tabular-nums">${diffBadge(r.dailyDiff)}</span>
        <span class="hidden sm:inline-flex items-center justify-end gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"><span class="w-1.5 h-1.5 rounded-full" style="background:${dotColor(r.status)}"></span>${shortStatus(r.status)}</span>
      </div>`;
    }).join('');
  } else if (state.view === 'grid') {
    gridWrap.innerHTML = slice.map(r => {
      const fav = state.favs.has(r.id);
      const d = r.summitSnow ?? r.baseSnow;
      return `<article onclick="openProfile('${r.id}')" class="bg-white dark:bg-slate-900 border ${fav ? 'border-amber-300 dark:border-amber-700' : 'border-slate-200 dark:border-slate-800'} hover:border-sky-400 rounded-2xl p-4 cursor-pointer transition hover:-translate-y-0.5 shadow-sm">
        <div class="flex items-center justify-between gap-2 mb-2">
          <span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">${r.prefecture}</span>
          <div class="flex items-center gap-2">
            <span class="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500"><span class="w-1.5 h-1.5 rounded-full" style="background:${dotColor(r.status)}"></span>${shortStatus(r.status)}</span>
            <button onclick="toggleFav('${r.id}', event)" class="text-sm leading-none ${fav ? 'text-amber-400' : 'text-slate-300 hover:text-amber-400'}">${fav ? '★' : '☆'}</button>
          </div>
        </div>
        <h3 class="text-sm font-bold text-slate-900 dark:text-white truncate">${r.name}</h3>
        <div class="mt-3 flex items-baseline justify-between">
          <span class="text-2xl font-extrabold tabular-nums ${d != null ? 'text-sky-600 dark:text-sky-400' : 'text-slate-300 dark:text-slate-600'}">${d != null ? d + '<span class="text-xs font-semibold text-slate-400 ml-0.5">cm</span>' : '—'}</span>
          <span class="text-xs tabular-nums">${diffBadge(r.dailyDiff)}</span>
        </div>
      </article>`;
    }).join('');
  } else {
    renderMap(list);
  }
  observeReveals();
}

function resetFilters() {
  state.region = 'All'; state.pref = 'All'; state.search = ''; state.sort = 'snow-desc';
  state.liveOnly = false; state.favOnly = false; state.limit = PAGE_STEP;
  document.getElementById('search-input').value = '';
  document.getElementById('sort-select').value = 'snow-desc';
  document.getElementById('live-only-toggle').checked = false;
  renderTabs(); renderPrefSelect(); render();
}

function drawChart(labels, snowData, daily) {
  const dark = document.documentElement.classList.contains('dark');
  const ctx = document.getElementById('snowfallChart').getContext('2d');
  if (chartInst) chartInst.destroy();
  chartInst = new Chart(ctx, {
    type: 'bar',
    data: { labels, datasets: [{ data: snowData, backgroundColor: snowData.map((_, i) => i < 3 ? (dark ? '#38bdf8' : '#0284c7') : (dark ? '#0369a1' : '#7dd3fc')), borderRadius: 6, barPercentage: 0.6 }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${c.raw} cm (${Math.round(daily.temperature_2m_max[c.dataIndex])}°/${Math.round(daily.temperature_2m_min[c.dataIndex])}°C)` } } },
      scales: {
        y: { beginAtZero: true, grid: { color: dark ? '#1e293b' : '#e2e8f0' }, ticks: { color: dark ? '#94a3b8' : '#64748b', callback: v => v + ' cm' } },
        x: { grid: { display: false }, ticks: { color: dark ? '#cbd5e1' : '#334155', font: { size: 11 } } }
      }
    }
  });
}

async function fetchForecast(r) {
  const ld = document.getElementById('forecast-loading'), er = document.getElementById('forecast-error'), ct = document.getElementById('forecast-content');
  ld.classList.remove('hidden'); er.classList.add('hidden'); ct.classList.add('hidden');
  document.getElementById('refresh-icon').classList.add('animate-spin');
  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${r.lat}&longitude=${r.lon}&daily=snowfall_sum,temperature_2m_max,temperature_2m_min&current=temperature_2m&timezone=Asia%2FTokyo&forecast_days=7`);
    if (!res.ok) throw new Error();
    const data = await res.json();
    document.getElementById('prof-live-temp').textContent = typeof data.current?.temperature_2m === 'number' ? `${Math.round(data.current.temperature_2m)}°C` : 'N/A';
    const daily = data.daily;
    const labels = daily.time.map(t => new Date(t + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }));
    const snow = daily.snowfall_sum.map(v => Math.round((v || 0) * 10) / 10);
    document.getElementById('prof-7day-total').textContent = `+${Math.round(snow.reduce((a, b) => a + b, 0) * 10) / 10} cm / 7d`;
    lastFc = { labels, snow, daily };
    document.getElementById('prof-forecast-days').innerHTML = daily.time.map((t, i) => `
      <div class="rounded-xl py-2 px-1 ${snow[i] > 0 ? 'bg-sky-50 dark:bg-sky-950/50' : 'bg-slate-50 dark:bg-slate-800/60'}">
        <p class="text-[11px] font-bold">${new Date(t + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })}</p>
        <p class="text-xs font-extrabold tabular-nums mt-1 ${snow[i] > 0 ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400'}">${snow[i] > 0 ? '+' + snow[i] : '0'}</p>
        <p class="text-[10px] text-slate-400 tabular-nums mt-0.5">${Math.round(daily.temperature_2m_max[i])}°/${Math.round(daily.temperature_2m_min[i])}°</p>
      </div>`).join('');
    drawChart(labels, snow, daily);
    ld.classList.add('hidden'); ct.classList.remove('hidden');
  } catch {
    ld.classList.add('hidden'); er.classList.remove('hidden');
  } finally {
    document.getElementById('refresh-icon').classList.remove('animate-spin');
  }
}

function openProfile(id) {
  const r = RESORTS.find(x => x.id === id);
  if (!r) return;
  state.activeId = id;
  syncProfFav(id);
  document.getElementById('prof-prefecture').textContent = r.prefecture;
  document.getElementById('prof-region').textContent = r.region;
  document.getElementById('prof-status').innerHTML = `<span class="w-2 h-2 rounded-full" style="background:${dotColor(r.status)}"></span>${r.status}`;
  document.getElementById('prof-name').textContent = r.name;
  document.getElementById('prof-updated').textContent = `Updated: ${r.updated}`;
  const d = r.summitSnow ?? r.baseSnow;
  document.getElementById('prof-snow').textContent = d != null ? `${d} cm` : 'Pending';
  document.getElementById('prof-diff').innerHTML = r.dailyDiff != null ? `<span class="text-xs">${diffBadge(r.dailyDiff)}</span>` : '';
  document.getElementById('prof-open-slopes').textContent = r.openSlopes != null ? r.openSlopes : '—';
  document.getElementById('prof-open-lifts').textContent = r.openLifts != null ? r.openLifts : '—';
  document.getElementById('prof-maps-dir-btn').href = mapsDirUrl(r.name, r.prefecture);
  document.getElementById('prof-website-btn').href = r.website;
  document.getElementById('prof-maps-area-btn').href = mapsAreaUrl(r.lat, r.lon);
  document.getElementById('prof-station').textContent = r.station;
  document.getElementById('prof-coords').textContent = `${r.lat.toFixed(4)}, ${r.lon.toFixed(4)}`;
  document.getElementById('prof-source').textContent = r.source;
  const noteEl = document.getElementById('prof-note');
  if (r.note) { noteEl.textContent = r.note; noteEl.classList.remove('hidden'); } else noteEl.classList.add('hidden');

  // Live Camera card (dedicated profile page only)
  const camCard = document.getElementById('prof-cam-card');
  const camLink = document.getElementById('prof-cam-link');
  const camWrap = document.getElementById('prof-cam-embed-wrap');
  const camIframe = document.getElementById('prof-cam-iframe');
  const camFallback = document.getElementById('prof-cam-fallback');

  if (camCard) {
    if (r.liveCamUrl || r.camEmbed) {
      camCard.classList.remove('hidden');
      if (r.liveCamUrl) {
        camLink.href = r.liveCamUrl;
        camLink.classList.remove('hidden');
      } else {
        camLink.classList.add('hidden');
      }
      if (r.camEmbed) {
        camIframe.src = r.camEmbed;
        camWrap.classList.remove('hidden');
        camFallback.classList.add('hidden');
      } else {
        camIframe.src = '';
        camWrap.classList.add('hidden');
        camFallback.classList.remove('hidden');
      }
    } else {
      camIframe.src = '';
      camCard.classList.add('hidden');
    }
  }

  document.getElementById('directory-view').classList.add('hidden');
  document.getElementById('profile-view').classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  fetchForecast(r);
}

function showDir() {
  state.activeId = null;
  const camIframe = document.getElementById('prof-cam-iframe');
  if (camIframe) camIframe.src = '';
  document.getElementById('profile-view').classList.add('hidden');
  document.getElementById('directory-view').classList.remove('hidden');
  if (state.view === 'map' && map) setTimeout(() => map.invalidateSize(), 80);
}

async function loadSnowJson() {
  try {
    const res = await fetch('./snow_data.json?t=' + Date.now());
    if (!res.ok) return;
    const data = await res.json();
    if (!Array.isArray(data.resorts) || !data.resorts.length) return;
    const dt = data.updated_at ? new Date(data.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Latest';
    data.resorts.forEach(item => {
      const cleanName = (item.name_ja || '').normalize('NFKC').trim();
      if (!cleanName || /^\d+[\s位.]/.test(cleanName)) return;
      if (/北海道|群馬|栃木|岐阜|山梨|静岡|石川|富山|福井|滋賀|兵庫|広島|アクセス/.test(cleanName)) return;

      const pref = PREF_MAP[item.prefecture_ja] || item.region;
      const note = [item.snow_quality && item.snow_quality !== '-' ? `Quality: ${item.snow_quality}` : null].filter(Boolean).join(' · ');
      const camUrl = item.live_cam_url || (item.source_url ? item.source_url.replace(/we\.htm$/, 'lc.htm') : null);
      let local = null;
      for (const [k, id] of Object.entries(JA_ALIAS)) {
        if (cleanName.includes(k)) { local = RESORTS.find(x => x.id === id); if (local) break; }
      }
      if (local) {
        local.verified = item.snow_depth_cm != null;
        local.summitSnow = item.snow_depth_cm; local.baseSnow = item.snow_depth_cm;
        local.dailyDiff = item.daily_diff_cm ?? null;
        local.status = item.slope_status || local.status;
        local.updated = `SURF&SNOW (${dt})`;
        if (note) local.note = note;
        local.source = `SURF&SNOW — ${item.source_url}`;
        local.liveCamUrl = camUrl;
      } else {
        const [lat, lon] = PREF_LL[pref] || [36.6513, 138.1810];
        RESORTS.push({
          id: `ss-${item.id}`, name: item.name_ja, region: item.region, prefecture: pref, area: pref,
          lat, lon, verified: item.snow_depth_cm != null, status: item.slope_status || 'Pending',
          updated: `SURF&SNOW (${dt})`, summitSnow: item.snow_depth_cm, baseSnow: item.snow_depth_cm,
          dailyDiff: item.daily_diff_cm ?? null, openSlopes: null, openLifts: null,
          note: note || 'Approximate coordinates for forecast & map pin.',
          station: `See Google Maps for ${item.name_ja}`, website: item.source_url, source: `SURF&SNOW — ${item.source_url}`,
          liveCamUrl: camUrl
        });
      }
    });
    document.getElementById('header-updated').innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>SURF&amp;SNOW (${dt})`;
    renderTabs(); renderPrefSelect(); render();
    if (state.activeId) openProfile(state.activeId);
  } catch (e) { console.warn('Using fallback snapshot', e); }
}

document.addEventListener('DOMContentLoaded', () => {
  observeReveals(); renderTabs(); renderPrefSelect(); render(); loadSnowJson();
  document.getElementById('theme-toggle-btn').onclick = () => {
    const dark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('japow_theme', dark ? 'dark' : 'light');
    if (lastFc && state.activeId) drawChart(lastFc.labels, lastFc.snow, lastFc.daily);
  };
  document.getElementById('bento-deepest').onclick = () => hiIds.deepest && openProfile(hiIds.deepest);
  document.getElementById('bento-gain').onclick = () => hiIds.gain && openProfile(hiIds.gain);
  document.getElementById('bento-open').onclick = () => { state.sort = 'status'; document.getElementById('sort-select').value = 'status'; render(); };
  ['list', 'grid', 'map'].forEach(v => document.getElementById(`view-${v}-btn`).onclick = () => { state.view = v; localStorage.setItem('japow_view', v); render(); });
  document.getElementById('fav-only-btn').onclick = () => { state.favOnly = !state.favOnly; state.limit = PAGE_STEP; render(); };
  document.getElementById('search-input').oninput = e => { state.search = e.target.value; state.limit = PAGE_STEP; render(); };
  document.getElementById('prefecture-select').onchange = e => { state.pref = e.target.value; state.limit = PAGE_STEP; render(); };
  document.getElementById('sort-select').onchange = e => { state.sort = e.target.value; render(); };
  document.getElementById('live-only-toggle').onchange = e => { state.liveOnly = e.target.checked; state.limit = PAGE_STEP; render(); };
  document.getElementById('reset-filters-btn').onclick = resetFilters;
  document.getElementById('load-more-btn').onclick = () => { state.limit += PAGE_STEP; render(); };
  document.getElementById('back-to-dir-btn').onclick = showDir;
  document.getElementById('nav-home-btn').onclick = showDir;
  document.getElementById('prof-fav-btn').onclick = () => state.activeId && toggleFav(state.activeId);
  document.getElementById('refresh-forecast-btn').onclick = () => { const r = RESORTS.find(x => x.id === state.activeId); if (r) fetchForecast(r); };
});
