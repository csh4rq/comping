/* =================================================================
   COMPING — Search & homepage rendering engine
   Loads competitions.json at runtime (fetch), so new competitions
   just need an entry in that file — no code changes.

   IMPORTANT: needs the site served over http(s), not opened via
   file://. See the note at the bottom of this file.

   Case-insensitive, Thai + English friendly, partial, multi-word
   (AND) matching. Cards are rendered by CompingCard so every part
   of the site stays visually identical.
   ================================================================= */

(function () {

  const heroForm = document.getElementById('heroSearchForm');
  const heroInput = document.getElementById('heroSearchInput');
  const clearBtn = document.getElementById('heroSearchClear');
  const suggestionsBox = document.getElementById('searchSuggestions');

  const resultsSection = document.getElementById('searchResultsSection');
  const resultsQueryEl = document.getElementById('searchResultsQuery');
  const resultsCountEl = document.getElementById('searchResultsCount');
  const resultsGrid = document.getElementById('resultsGrid');
  const emptyState = document.getElementById('emptyState');
  const viewAllBtn = document.getElementById('viewAllBtn');
  const sortSelect = document.getElementById('sortSelect');

  const filterSheet = document.getElementById('filterSheet');
  const filterSheetBackdrop = document.getElementById('filterSheetBackdrop');
  const openFiltersBtn = document.getElementById('openFiltersBtn');
  const closeFiltersBtn = document.getElementById('closeFiltersBtn');
  const applyFiltersBtn = document.getElementById('applyFiltersBtn');
  const clearFiltersBtn = document.getElementById('clearFiltersBtn');
  const activeFilterCountEl = document.getElementById('activeFilterCount');

  const homepageSections = document.querySelectorAll(
    '.featured-section, .closing-soon-section, .recommended-section, .categories-section, .why-section, .stats-section'
  );

  if (!heroForm || !heroInput) return; // safety net if markup is ever missing

  fetch('competitions.json')
    .then(res => {
      if (!res.ok) throw new Error(`competitions.json responded with ${res.status}`);
      return res.json();
    })
    .then(data => init(data))
    .catch(err => {
      console.error('Comping search: could not load competitions.json —', err.message);
      initLoadError();
    });

  function initLoadError() {
    heroForm.addEventListener('submit', (e) => {
      e.preventDefault();
      alert('ไม่สามารถโหลดข้อมูลการแข่งขันได้\n\nกรุณาเปิดเว็บไซต์ผ่านเซิร์ฟเวอร์ (เช่น python3 -m http.server) แทนการเปิดไฟล์ index.html โดยตรง');
    });
  }

  function init(DATA) {

    /* ---------------------------------------------------------
       Search index — built once per competition.
    --------------------------------------------------------- */
    function normalize(str) {
      return (str || '').toString().toLowerCase().trim().replace(/\s+/g, ' ');
    }

    DATA.forEach(comp => {
      comp._index = normalize([
        comp.name, comp.organizer, comp.category, comp.field, comp.fieldLabelTH,
        comp.country, comp.locationFilter, comp.format, comp.mode, comp.description,
        (comp.tags || []).join(' '), (comp.educationLevel || []).join(' ')
      ].join(' '));
      comp.detailUrl = `detail.html?id=${encodeURIComponent(comp.id)}`;
    });

    function tokenize(query) {
      return normalize(query).split(' ').filter(Boolean);
    }

    function matchesQuery(comp, tokens) {
      if (tokens.length === 0) return true;
      return tokens.every(token => comp._index.includes(token));
    }

    function scoreForSuggestion(comp, tokens) {
      const nameNorm = normalize(comp.name);
      let score = 0;
      tokens.forEach(token => {
        if (nameNorm.startsWith(token)) score += 3;
        else if (nameNorm.includes(token)) score += 2;
        else if (comp._index.includes(token)) score += 1;
      });
      return score;
    }

    function liveStatus(comp) {
      return window.CompingCountdown
        ? window.CompingCountdown.describe(comp.registrationDeadline).status
        : 'open';
    }

    /* ---------------------------------------------------------
       Filters — group -> Set(values). "status" is matched against
       the LIVE computed countdown state, not a static data field,
       so "ใกล้ปิดรับสมัคร" always reflects the real deadline.
    --------------------------------------------------------- */
    let activeFilters = {
      category: new Set(),
      field: new Set(),
      locationFilter: new Set(),
      format: new Set(),
      status: new Set(),
      educationLevel: new Set()
    };
    // Filters staged in the bottom sheet before "ใช้ตัวกรอง" commits them.
    let pendingFilters = cloneFilters(activeFilters);

    function cloneFilters(src) {
      const out = {};
      for (const k in src) out[k] = new Set(src[k]);
      return out;
    }

    function countActiveFilters(filters) {
      return Object.values(filters).reduce((sum, set) => sum + set.size, 0);
    }

    function applyFilterSet(list, filters) {
      return list.filter(comp => {
        for (const group in filters) {
          const values = filters[group];
          if (values.size === 0) continue;
          if (group === 'educationLevel') {
            if (!comp.educationLevel.some(level => values.has(level))) return false;
          } else if (group === 'status') {
            if (!values.has(liveStatus(comp))) return false;
          } else {
            if (!values.has(comp[group])) return false;
          }
        }
        return true;
      });
    }

    function afterRenderCards(container) {
      CompingCard.activate(container);
    }

    /* ---------------------------------------------------------
       HOMEPAGE SECTIONS — all driven by the same data.
    --------------------------------------------------------- */

    // Featured — curated, catalog order.
    const featuredScroll = document.getElementById('competitionScroll');
    if (featuredScroll) {
      const featured = DATA.filter(comp => comp.featured);
      featuredScroll.innerHTML = featured.map(CompingCard.render).join('');
      afterRenderCards(featuredScroll);
    }

    // Closing soon — anything inside the "ending soon" window, soonest first.
    const closingSoonScroll = document.getElementById('closingSoonScroll');
    const closingSoonSection = document.querySelector('.closing-soon-section');
    if (closingSoonScroll) {
      const closingSoon = DATA
        .filter(comp => liveStatus(comp) === 'soon')
        .sort((a, b) => new Date(a.registrationDeadline) - new Date(b.registrationDeadline))
        .slice(0, 8);
      if (closingSoon.length === 0 && closingSoonSection) {
        closingSoonSection.hidden = true;
      } else {
        closingSoonScroll.innerHTML = closingSoon.map(CompingCard.render).join('');
        afterRenderCards(closingSoonScroll);
      }
    }

    // Recommended — everything not already surfaced above, so browsing
    // the homepage eventually surfaces the whole catalog.
    const recommendedGrid = document.getElementById('recommendedGrid');
    if (recommendedGrid) {
      const shown = new Set(DATA.filter(c => c.featured || liveStatus(c) === 'soon').map(c => c.id));
      const recommended = DATA.filter(comp => !shown.has(comp.id)).slice(0, 6);
      recommendedGrid.innerHTML = recommended.map(CompingCard.render).join('');
      afterRenderCards(recommendedGrid);
    }

    let lastTokens = [];
    let currentSort = 'relevance';

    /* ---------------------------------------------------------
       Recent searches (localStorage) — shown when the search box
       is focused and empty.
    --------------------------------------------------------- */
    const RECENT_KEY = 'comping_recent_searches';

    function getRecentSearches() {
      try {
        const raw = localStorage.getItem(RECENT_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch (e) { return []; }
    }

    function addRecentSearch(query) {
      const q = query.trim();
      if (!q) return;
      let list = getRecentSearches().filter(item => item.toLowerCase() !== q.toLowerCase());
      list.unshift(q);
      list = list.slice(0, 6);
      try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch (e) { /* ignore */ }
    }

    /* ---------------------------------------------------------
       Suggestions + recent searches dropdown
    --------------------------------------------------------- */
    let suggestionDebounce;

    heroInput.addEventListener('input', () => {
      clearBtn.hidden = heroInput.value.length === 0;
      clearTimeout(suggestionDebounce);
      suggestionDebounce = setTimeout(showSuggestions, 100);
    });

    heroInput.addEventListener('focus', () => {
      if (heroInput.value.trim().length === 0) showRecentSearches();
    });

    clearBtn.addEventListener('click', () => {
      heroInput.value = '';
      clearBtn.hidden = true;
      heroInput.focus();
      showRecentSearches();
    });

    function showRecentSearches() {
      const recent = getRecentSearches();
      if (recent.length === 0) {
        closeSuggestions();
        return;
      }
      suggestionsBox.innerHTML = `
        <div class="suggestion-section-label">ค้นหาล่าสุด</div>
        ${recent.map(q => `
          <button type="button" class="suggestion-item" data-recent-query="${q.replace(/"/g, '&quot;')}">
            <span class="suggestion-icon">🕘</span>
            <span class="suggestion-text">${q}</span>
          </button>
        `).join('')}`;
      suggestionsBox.hidden = false;
      heroInput.setAttribute('aria-expanded', 'true');

      suggestionsBox.querySelectorAll('[data-recent-query]').forEach(item => {
        item.addEventListener('click', () => {
          heroInput.value = item.dataset.recentQuery;
          clearBtn.hidden = false;
          closeSuggestions();
          runSearch(heroInput.value);
        });
      });
    }

    function showSuggestions() {
      const tokens = tokenize(heroInput.value);

      if (tokens.length === 0) {
        showRecentSearches();
        return;
      }

      const matches = DATA
        .filter(comp => matchesQuery(comp, tokens))
        .sort((a, b) => scoreForSuggestion(b, tokens) - scoreForSuggestion(a, tokens))
        .slice(0, 5);

      if (matches.length === 0) {
        suggestionsBox.innerHTML = `<div class="suggestion-empty">ไม่พบคำแนะนำ</div>`;
        suggestionsBox.hidden = false;
        return;
      }

      suggestionsBox.innerHTML = matches.map(comp => `
        <button type="button" class="suggestion-item" role="option" data-id="${comp.id}">
          <span class="suggestion-icon">🔎</span>
          <span class="suggestion-text">${comp.name}</span>
        </button>
      `).join('');

      suggestionsBox.hidden = false;
      heroInput.setAttribute('aria-expanded', 'true');

      suggestionsBox.querySelectorAll('.suggestion-item[data-id]').forEach(item => {
        item.addEventListener('click', () => {
          const comp = DATA.find(c => c.id === item.dataset.id);
          if (comp) window.location.href = comp.detailUrl;
        });
      });
    }

    function closeSuggestions() {
      clearTimeout(suggestionDebounce);
      suggestionsBox.hidden = true;
      suggestionsBox.innerHTML = '';
      heroInput.setAttribute('aria-expanded', 'false');
    }

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.hero-search-wrap')) closeSuggestions();
    });

    heroInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeSuggestions();
    });

    /* ---------------------------------------------------------
       Submitting a search -> results section
    --------------------------------------------------------- */
    heroForm.addEventListener('submit', (e) => {
      e.preventDefault();
      clearTimeout(suggestionDebounce);
      closeSuggestions();
      addRecentSearch(heroInput.value);
      runSearch(heroInput.value);
    });

    function runSearch(query, opts) {
      opts = opts || {};
      const tokens = tokenize(query);

      if (tokens.length === 0 && !opts.forceShowAll) {
        exitResultsView();
        return;
      }

      lastTokens = tokens;
      renderResults();

      resultsSection.hidden = false;
      homepageSections.forEach(el => { el.hidden = true; });
      resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function sortResults(list) {
      if (currentSort === 'deadline') {
        return [...list].sort((a, b) => new Date(a.registrationDeadline) - new Date(b.registrationDeadline));
      }
      return list; // relevance / catalog order
    }

    function renderResults() {
      const base = DATA.filter(comp => matchesQuery(comp, lastTokens));
      const filtered = applyFilterSet(base, activeFilters);
      const results = sortResults(filtered);

      const displayQuery = lastTokens.length ? heroInput.value.trim() : '';
      resultsQueryEl.textContent = displayQuery ? `"${displayQuery}"` : 'การแข่งขันทั้งหมด';
      resultsCountEl.textContent = `พบ ${results.length.toLocaleString('th-TH')} รายการแข่งขัน`;

      if (results.length === 0) {
        resultsGrid.innerHTML = '';
        emptyState.hidden = false;
      } else {
        emptyState.hidden = true;
        resultsGrid.innerHTML = results.map(CompingCard.render).join('');
        afterRenderCards(resultsGrid);
      }
    }

    function exitResultsView() {
      resultsSection.hidden = true;
      homepageSections.forEach(el => { el.hidden = false; });
    }

    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        currentSort = sortSelect.value;
        renderResults();
      });
    }

    /* ---------------------------------------------------------
       Filter bottom sheet — staged in `pendingFilters`, committed
       to `activeFilters` only on "ใช้ตัวกรอง". Mobile: slides up
       from the bottom. Desktop: same markup, styled as a side panel.
    --------------------------------------------------------- */
    function updatePendingPillUI() {
      filterSheet?.querySelectorAll('.filter-pill').forEach(pill => {
        const isActive = pendingFilters[pill.dataset.group]?.has(pill.dataset.value);
        pill.classList.toggle('pill-active', !!isActive);
      });
    }

    function openFilterSheet() {
      pendingFilters = cloneFilters(activeFilters);
      updatePendingPillUI();
      filterSheet.hidden = false;
      filterSheetBackdrop.hidden = false;
      requestAnimationFrame(() => filterSheet.classList.add('filter-sheet-open'));
      document.body.style.overflow = 'hidden';
    }

    function closeFilterSheet() {
      filterSheet.classList.remove('filter-sheet-open');
      document.body.style.overflow = '';
      setTimeout(() => {
        filterSheet.hidden = true;
        filterSheetBackdrop.hidden = true;
      }, 250);
    }

    openFiltersBtn?.addEventListener('click', openFilterSheet);
    closeFiltersBtn?.addEventListener('click', closeFilterSheet);
    filterSheetBackdrop?.addEventListener('click', closeFilterSheet);

    filterSheet?.querySelectorAll('.filter-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        const group = pill.dataset.group;
        const value = pill.dataset.value;
        const set = pendingFilters[group];
        if (set.has(value)) set.delete(value); else set.add(value);
        updatePendingPillUI();
      });
    });

    clearFiltersBtn?.addEventListener('click', () => {
      Object.values(pendingFilters).forEach(set => set.clear());
      updatePendingPillUI();
    });

    function updateFilterCountBadge() {
      const n = countActiveFilters(activeFilters);
      if (activeFilterCountEl) {
        activeFilterCountEl.textContent = n > 0 ? n : '';
        activeFilterCountEl.hidden = n === 0;
      }
      openFiltersBtn?.classList.toggle('filter-btn-active', n > 0);
    }

    applyFiltersBtn?.addEventListener('click', () => {
      activeFilters = cloneFilters(pendingFilters);
      updateFilterCountBadge();
      renderResults();
      closeFilterSheet();
    });

    /* ---------------------------------------------------------
       Empty-state "view all competitions"
    --------------------------------------------------------- */
    if (viewAllBtn) {
      viewAllBtn.addEventListener('click', () => {
        heroInput.value = '';
        lastTokens = [];
        Object.values(activeFilters).forEach(set => set.clear());
        updateFilterCountBadge();
        runSearch('', { forceShowAll: true });
      });
    }

    /* ---------------------------------------------------------
       Header search icon + bottom-nav "ค้นหา" tab focus the bar.
    --------------------------------------------------------- */
    const headerSearchBtn = document.querySelector('.header-actions .icon-btn[aria-label="ค้นหา"]');
    const navSearchBtn = document.querySelector('.nav-item[data-nav="search"]');

    function focusHeroSearch() {
      heroInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      heroInput.focus();
    }

    headerSearchBtn?.addEventListener('click', focusHeroSearch);
    navSearchBtn?.addEventListener('click', focusHeroSearch);

    // "การแข่งขัน" nav link -> show the full catalog.
    document.querySelectorAll('[data-nav-browse-all]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        heroInput.value = '';
        Object.values(activeFilters).forEach(set => set.clear());
        updateFilterCountBadge();
        runSearch('', { forceShowAll: true });
      });
    });

    /* ---------------------------------------------------------
       Quick category nav (pills row + "browse by category" cards)
       — one click jumps straight to a filtered results view.
    --------------------------------------------------------- */
    function quickFilter(group, value) {
      heroInput.value = '';
      Object.values(activeFilters).forEach(set => set.clear());
      activeFilters[group].add(value);
      updateFilterCountBadge();
      runSearch('', { forceShowAll: true });
    }

    document.querySelectorAll('[data-quick-field]').forEach(el => {
      el.addEventListener('click', () => quickFilter('field', el.dataset.quickField));
    });
    document.querySelectorAll('[data-quick-category]').forEach(el => {
      el.addEventListener('click', () => quickFilter('category', el.dataset.quickCategory));
    });
    document.querySelectorAll('[data-quick-location]').forEach(el => {
      el.addEventListener('click', () => quickFilter('locationFilter', el.dataset.quickLocation));
    });
  }

})();
