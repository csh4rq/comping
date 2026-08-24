/* =================================================================
   COMPING — Profile page
   Shows favorites/viewed counts, an editable display name, and the
   recently-viewed list — all sourced from localStorage via
   CompingFavorites plus a fetch of competitions.json for titles.
   ================================================================= */

(function () {
  if (!window.CompingFavorites) return;

  const nameEl = document.getElementById('profileDisplayName');
  const statFavoritesEl = document.getElementById('statFavorites');
  const statViewedEl = document.getElementById('statViewed');
  const recentlyViewedList = document.getElementById('recentlyViewedList');
  const editForm = document.getElementById('profileEditForm');
  const editNameInput = document.getElementById('profileNameInput');
  const editBtn = document.getElementById('editProfileBtn');

  function renderProfileBasics() {
    const profile = window.CompingFavorites.getProfile();
    nameEl.textContent = profile.displayName;
    editNameInput.value = profile.displayName;

    const favCount = window.CompingFavorites.getFavorites().length;
    const viewedCount = window.CompingFavorites.getRecentlyViewed().length;
    statFavoritesEl.textContent = favCount;
    statViewedEl.textContent = viewedCount;
  }

  editBtn.addEventListener('click', () => {
    editForm.hidden = !editForm.hidden;
    if (!editForm.hidden) editNameInput.focus();
  });

  editForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const newName = editNameInput.value.trim();
    if (!newName) return;
    window.CompingFavorites.setProfile({ displayName: newName });
    renderProfileBasics();
    editForm.hidden = true;
    window.CompingFavorites.showToast('บันทึกโปรไฟล์แล้ว');
  });

  function renderRecentlyViewed(allData) {
    const ids = window.CompingFavorites.getRecentlyViewed();
    if (ids.length === 0) {
      recentlyViewedList.innerHTML = `<p style="font-size:12.5px;color:var(--color-text-muted);">ยังไม่มีการแข่งขันที่เข้าชม</p>`;
      return;
    }

    const items = ids
      .map(id => allData.find(c => c.id === id))
      .filter(Boolean)
      .slice(0, 10);

    recentlyViewedList.innerHTML = items.map(comp => `
      <a class="recently-viewed-item" href="detail.html?id=${encodeURIComponent(comp.id)}">
        <img src="${comp.coverImage}" alt="">
        <span>${comp.name}</span>
      </a>
    `).join('');
  }

  renderProfileBasics();

  fetch('competitions.json')
    .then(res => {
      if (!res.ok) throw new Error(`competitions.json responded with ${res.status}`);
      return res.json();
    })
    .then(data => renderRecentlyViewed(data))
    .catch(err => {
      console.error('Comping profile: could not load competitions.json —', err.message);
      recentlyViewedList.innerHTML = `<p style="font-size:12.5px;color:var(--color-text-muted);">ไม่สามารถโหลดข้อมูลได้ กรุณาเปิดผ่านเซิร์ฟเวอร์</p>`;
    });

  document.addEventListener('comping:favorites-changed', renderProfileBasics);
})();
