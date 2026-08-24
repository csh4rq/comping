/* =================================================================
   COMPING — Competition card component
   The single reusable card used everywhere: homepage, search
   results, favorites, related competitions. One place to change
   the card design; every page picks it up automatically.
   ================================================================= */

const CompingCard = (function () {

  function heartIconSVG() {
    return `
      <svg viewBox="0 0 24 24" fill="none" class="heart-outline"><path d="M12 21s-7-4.35-9.5-8.5C.5 8.5 3 5 6.5 5c2 0 3.5 1.2 4.5 2.8C12 6.2 13.5 5 15.5 5 19 5 21.5 8.5 19.5 12.5 17 16.65 12 21 12 21z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
      <svg viewBox="0 0 24 24" fill="currentColor" class="heart-fill" style="position:absolute;"><path d="M12 21s-7-4.35-9.5-8.5C.5 8.5 3 5 6.5 5c2 0 3.5 1.2 4.5 2.8C12 6.2 13.5 5 15.5 5 19 5 21.5 8.5 19.5 12.5 17 16.65 12 21 12 21z"/></svg>`;
  }

  const FORMAT_TH = { Individual: 'เดี่ยว', Team: 'ทีม' };
  const CATEGORY_ICON = { Academic: '🧠', Sports: '🏅' };

  /**
   * Renders one competition card. Every page (featured scroll,
   * search results, favorites, related strip) uses this exact
   * markup, so a design change here updates the whole site.
   */
  function render(comp) {
    const categoryIcon = CATEGORY_ICON[comp.category] || '🎯';
    const formatTH = FORMAT_TH[comp.format] || comp.format;
    const detailUrl = comp.detailUrl || `detail.html?id=${encodeURIComponent(comp.id)}`;

    return `
      <article class="comp-card">
        <div class="comp-card-media">
          <a href="${detailUrl}" class="comp-card-cover-link" aria-label="ดูรายละเอียด ${comp.name}">
            <img src="${comp.coverImage}" alt="" loading="lazy">
          </a>
          <button type="button" class="fav-btn" data-fav-id="${comp.id}" data-fav-name="${comp.name}" aria-label="บันทึกรายการโปรด" aria-pressed="false">
            ${heartIconSVG()}
          </button>
          <span class="badge-chip ${comp.badgeClass}">${comp.modeLabel}</span>
          <img src="${comp.logo}" alt="โลโก้ ${comp.organizer}" class="comp-card-logo">
        </div>
        <div class="comp-card-body">
          <div class="comp-card-tags">
            <span class="tag tag-category">${comp.fieldLabelTH}</span>
          </div>
          <h3 class="comp-card-title"><a href="${detailUrl}">${comp.name}</a></h3>
          <p class="comp-card-organizer">${comp.organizer}</p>
          <div class="comp-card-facts">
            <span class="comp-card-fact"><span class="comp-card-fact-icon">${categoryIcon}</span>${comp.category === 'Academic' ? 'วิชาการ' : comp.category === 'Sports' ? 'กีฬา' : comp.category}</span>
            <span class="comp-card-fact"><span class="comp-card-fact-icon">🌎</span>${comp.country}</span>
            <span class="comp-card-fact"><span class="comp-card-fact-icon">👤</span>${formatTH}</span>
          </div>
          <div class="comp-card-spacer"></div>
          <span class="status-badge" data-countdown="${comp.registrationDeadline}"></span>
          <a class="btn-view-details" href="${detailUrl}">ดูรายละเอียด</a>
        </div>
      </article>`;
  }

  /** Call after inserting card HTML so hearts + countdowns come alive. */
  function activate(container) {
    if (window.CompingFavorites) window.CompingFavorites.mountHeartButtons(container);
    if (window.CompingCountdown) window.CompingCountdown.mount(container);
  }

  return { render, activate, heartIconSVG };
})();

window.CompingCard = CompingCard;
