/* =================================================================
   COMPING — Favorites page
   Reads saved ids from CompingFavorites and renders them using the
   same CompingCard component used everywhere else on the site, so
   a design change to the card updates this page automatically.
   ================================================================= */

(function () {
  const root = document.getElementById('favoritesRoot');
  const searchInput = document.getElementById('favoritesSearchInput');
  if (!root) return;

  let allFavComps = [];

  function renderEmptyState(hasFavoritesAtAll) {
    if (hasFavoritesAtAll) {
      // They have favorites, just none match the search box.
      return `
        <div class="empty-state">
          <svg width="52" height="52" viewBox="0 0 24 24" fill="none" class="empty-state-icon"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.8"/><line x1="21" y1="21" x2="16.65" y2="16.65" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          <h3>ไม่พบรายการโปรดที่ตรงกัน</h3>
          <p>ลองค้นหาด้วยคำอื่น</p>
        </div>`;
    }
    return `
      <div class="empty-state">
        <svg width="52" height="52" viewBox="0 0 24 24" fill="none" class="empty-state-icon"><path d="M12 21s-7-4.35-9.5-8.5C.5 8.5 3 5 6.5 5c2 0 3.5 1.2 4.5 2.8C12 6.2 13.5 5 15.5 5 19 5 21.5 8.5 19.5 12.5 17 16.65 12 21 12 21z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>
        <h3>ยังไม่มีการแข่งขันที่บันทึกไว้</h3>
        <p>กดหัวใจบนการ์ดการแข่งขันที่คุณสนใจเพื่อบันทึกไว้ที่นี่</p>
        <a href="index.html" class="btn-view-details">ค้นหาการแข่งขัน</a>
      </div>`;
  }

  function renderList() {
    const query = (searchInput?.value || '').trim().toLowerCase();
    const filtered = query
      ? allFavComps.filter(c =>
          c.name.toLowerCase().includes(query) ||
          c.organizer.toLowerCase().includes(query) ||
          c.fieldLabelTH.toLowerCase().includes(query) ||
          (c.tags || []).some(t => t.toLowerCase().includes(query))
        )
      : allFavComps;

    if (filtered.length === 0) {
      root.innerHTML = renderEmptyState(allFavComps.length > 0);
      return;
    }

    root.innerHTML = `<div class="favorites-list">${filtered.map(CompingCard.render).join('')}</div>`;
    CompingCard.activate(root);
  }

  function load() {
    fetch('competitions.json')
      .then(res => {
        if (!res.ok) throw new Error(`competitions.json responded with ${res.status}`);
        return res.json();
      })
      .then(data => {
        const favIds = window.CompingFavorites ? window.CompingFavorites.getFavorites() : [];
        allFavComps = favIds.map(id => data.find(c => c.id === id)).filter(Boolean);
        if (searchInput) searchInput.closest('.favorites-search-wrap').hidden = allFavComps.length === 0;
        renderList();
      })
      .catch(err => {
        console.error('Comping favorites: could not load competitions.json —', err.message);
        root.innerHTML = `
          <div class="detail-not-found">
            <h3>ไม่สามารถโหลดข้อมูลได้</h3>
            <p style="margin-top:8px;font-size:13px;">กรุณาเปิดเว็บไซต์ผ่านเซิร์ฟเวอร์แทนการเปิดไฟล์โดยตรง</p>
          </div>`;
      });
  }

  searchInput?.addEventListener('input', renderList);

  load();

  // Re-fetch when a heart is toggled anywhere (including here — removing
  // a favorite from this page should drop the card live).
  document.addEventListener('comping:favorites-changed', load);
})();
