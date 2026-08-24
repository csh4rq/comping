/* =================================================================
   COMPING — Favorites
   localStorage-backed favorite competitions. Also tracks "recently
   viewed" (used on the profile page) and a tiny profile record
   (display name only — no accounts, this is frontend-only).
   ================================================================= */

const CompingFavorites = (function () {

  const FAV_KEY = 'comping_favorites';       // array of competition ids
  const VIEWED_KEY = 'comping_recently_viewed'; // array of ids, most recent first
  const PROFILE_KEY = 'comping_profile';     // { displayName }

  function readList(key) {
    try {
      const raw = localStorage.getItem(key);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function writeList(key, arr) {
    try {
      localStorage.setItem(key, JSON.stringify(arr));
    } catch (e) {
      // localStorage unavailable (private browsing / disabled) — fail quietly,
      // the UI still works within the session, just won't persist.
    }
  }

  /* ---------------- Favorites ---------------- */

  function getFavorites() {
    return readList(FAV_KEY);
  }

  function isFavorite(id) {
    return getFavorites().includes(id);
  }

  function toggleFavorite(id) {
    const favs = getFavorites();
    const idx = favs.indexOf(id);
    let nowFavorite;
    if (idx === -1) {
      favs.push(id);
      nowFavorite = true;
    } else {
      favs.splice(idx, 1);
      nowFavorite = false;
    }
    writeList(FAV_KEY, favs);
    return nowFavorite;
  }

  /* ---------------- Recently viewed ---------------- */

  function addRecentlyViewed(id) {
    let list = readList(VIEWED_KEY);
    list = list.filter(existingId => existingId !== id);
    list.unshift(id);
    if (list.length > 20) list = list.slice(0, 20);
    writeList(VIEWED_KEY, list);
  }

  function getRecentlyViewed() {
    return readList(VIEWED_KEY);
  }

  /* ---------------- Profile ---------------- */

  function getProfile() {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      return raw ? JSON.parse(raw) : { displayName: 'นักค้นหาการแข่งขัน' };
    } catch (e) {
      return { displayName: 'นักค้นหาการแข่งขัน' };
    }
  }

  function setProfile(profile) {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch (e) { /* ignore */ }
  }

  /* ---------------- Toast ---------------- */

  let toastTimer;
  function showToast(message) {
    let toast = document.getElementById('compingToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'compingToast';
      toast.className = 'comping-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('comping-toast-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('comping-toast-visible');
    }, 1800);
  }

  /* ---------------- Heart button wiring ----------------
     Works via event delegation so it keeps working on cards that
     get re-rendered by search.js (results grid) without needing
     to re-bind listeners every time.
  ----------------------------------------------------------- */
  function mountHeartButtons(root) {
    const scope = root || document;
    scope.querySelectorAll('.fav-btn').forEach(btn => {
      const id = btn.dataset.favId;
      btn.classList.toggle('fav-btn-active', isFavorite(id));
      btn.setAttribute('aria-pressed', isFavorite(id) ? 'true' : 'false');
    });
  }

  function init() {
    mountHeartButtons(document);

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.fav-btn');
      if (!btn) return;

      e.preventDefault();
      e.stopPropagation();

      const id = btn.dataset.favId;
      const name = btn.dataset.favName || 'การแข่งขัน';
      const nowFav = toggleFavorite(id);

      // Update every heart button for this id on the page (a card can
      // appear more than once, e.g. featured + search results).
      document.querySelectorAll(`.fav-btn[data-fav-id="${CSS.escape(id)}"]`).forEach(b => {
        b.classList.toggle('fav-btn-active', nowFav);
        b.setAttribute('aria-pressed', nowFav ? 'true' : 'false');
      });

      showToast(nowFav ? `บันทึก "${name}" แล้ว` : `นำ "${name}" ออกจากรายการโปรดแล้ว`);

      document.dispatchEvent(new CustomEvent('comping:favorites-changed'));
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return {
    getFavorites,
    isFavorite,
    toggleFavorite,
    addRecentlyViewed,
    getRecentlyViewed,
    getProfile,
    setProfile,
    showToast,
    mountHeartButtons
  };
})();

window.CompingFavorites = CompingFavorites;
