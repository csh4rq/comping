/* =================================================================
   COMPING — Competition detail page
   Reads ?id= from the URL and renders from competitions.json.
   (Needs the site served over http — see note in search.js.)
   ================================================================= */

(function () {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  const root = document.getElementById('detailContent');

  fetch('competitions.json')
    .then(res => {
      if (!res.ok) throw new Error(`competitions.json responded with ${res.status}`);
      return res.json();
    })
    .then(data => render(data.find(c => c.id === id), data))
    .catch(err => {
      console.error('Comping detail: could not load competitions.json —', err.message);
      root.innerHTML = `
        <div class="detail-not-found">
          <h3>ไม่สามารถโหลดข้อมูลได้</h3>
          <p style="margin-top:8px;font-size:13px;">กรุณาเปิดเว็บไซต์ผ่านเซิร์ฟเวอร์ (เช่น python3 -m http.server) แทนการเปิดไฟล์โดยตรง</p>
          <a href="index.html" class="detail-cta" style="margin-top:20px;">กลับหน้าหลัก</a>
        </div>`;
    });

  function formatThaiDate(isoDate) {
    if (!isoDate) return '';
    const d = new Date(isoDate + 'T00:00:00');
    if (isNaN(d.getTime())) return isoDate;
    const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear() + 543}`;
  }

  // Accepts either a plain string (legacy) or an array of strings —
  // competitions.json is moving toward arrays for prizes/rules so
  // each point can render as its own line.
  function toList(value) {
    if (!value) return [];
    return Array.isArray(value) ? value : [value];
  }

  function renderListSection(title, value) {
    const items = toList(value);
    if (items.length === 0) return '';
    return `
      <h2 class="detail-section-title">${title}</h2>
      <ul class="detail-list">
        ${items.map(item => `<li>${item}</li>`).join('')}
      </ul>`;
  }

  function render(comp, allData) {
    if (!comp) {
      root.innerHTML = `
        <div class="detail-not-found">
          <h3>ไม่พบข้อมูลการแข่งขันนี้</h3>
          <p style="margin-top:8px;font-size:13px;">การแข่งขันอาจถูกลบหรือลิงก์ไม่ถูกต้อง</p>
          <a href="index.html" class="detail-cta" style="margin-top:20px;">กลับหน้าหลัก</a>
        </div>`;
      document.title = 'ไม่พบการแข่งขัน — Comping';
      return;
    }

    document.title = `${comp.name} — Comping`;

    if (window.CompingFavorites) window.CompingFavorites.addRecentlyViewed(comp.id);

    const educationLevels = (comp.educationLevel || []).join(', ');
    const tags = (comp.tags || [])
      .map(tag => `<span class="tag tag-category">${tag}</span>`)
      .join('');

    const timeline = comp.timeline || [];
    const timelineHTML = timeline.length ? `
      <h2 class="detail-section-title">ไทม์ไลน์</h2>
      <div class="detail-timeline">
        ${timeline.map(step => `
          <div class="detail-timeline-item">
            <span class="detail-timeline-dot"></span>
            <div>
              <div class="detail-timeline-label">${step.label}</div>
              <div class="detail-timeline-date">${step.date}</div>
            </div>
          </div>`).join('')}
      </div>` : '';

    const prizesHTML = renderListSection('รางวัล', comp.prizes);
    const rulesHTML = renderListSection('กติกา', comp.rules);

    const websiteHTML = comp.officialWebsite ? `
      <h2 class="detail-section-title">เว็บไซต์ทางการ</h2>
      <a href="${comp.officialWebsite}" target="_blank" rel="noopener noreferrer" class="detail-link">${comp.officialWebsite}</a>` : '';

    const contactHTML = comp.contact ? `
      <h2 class="detail-section-title">ติดต่อสอบถาม</h2>
      <a href="mailto:${comp.contact}" class="detail-link">${comp.contact}</a>` : '';

    const related = allData
      .filter(c => c.field === comp.field && c.id !== comp.id)
      .slice(0, 6);
    const relatedHTML = related.length ? `
      <h2 class="detail-section-title">การแข่งขันที่เกี่ยวข้อง</h2>
      <div class="detail-related-scroll">
        ${related.map(CompingCard.render).join('')}
      </div>` : '';

    root.innerHTML = `
      <div class="detail-hero-media">
        <img src="${comp.coverImage}" alt="">
        <span class="badge-chip ${comp.badgeClass}" style="position:absolute;top:14px;right:14px;">${comp.modeLabel}</span>
        <img src="${comp.logo}" alt="โลโก้ ${comp.organizer}" class="detail-logo">
      </div>

      <div class="detail-heading-block">
        <h1 class="detail-title">${comp.name}</h1>
        <p class="detail-organizer">จัดโดย ${comp.organizer}</p>
      </div>

      <div class="comp-card-tags" style="margin:14px 0 4px;">
        <span class="tag tag-category">${comp.fieldLabelTH}</span>
        <span class="tag tag-category">${comp.category === 'Academic' ? 'วิชาการ' : comp.category === 'Sports' ? 'กีฬา' : comp.category}</span>
        <span class="status-badge" data-status-chip="${comp.registrationDeadline}"></span>
      </div>

      <div class="detail-countdown" data-countdown="${comp.registrationDeadline}"></div>

      <div class="detail-meta-grid" style="margin-top:16px;">
        <div class="detail-meta-card">
          <div class="detail-meta-label">สถานที่</div>
          <div class="detail-meta-value">🌎 ${comp.country}</div>
        </div>
        <div class="detail-meta-card">
          <div class="detail-meta-label">วันแข่งขัน</div>
          <div class="detail-meta-value">📅 ${formatThaiDate(comp.competitionDate)}</div>
        </div>
        <div class="detail-meta-card">
          <div class="detail-meta-label">รูปแบบ</div>
          <div class="detail-meta-value">👤 ${comp.format === 'Team' ? 'ทีม' : 'บุคคล'}</div>
        </div>
        <div class="detail-meta-card">
          <div class="detail-meta-label">ระดับการศึกษา</div>
          <div class="detail-meta-value">🎓 ${educationLevels}</div>
        </div>
      </div>

      <h2 class="detail-section-title">ภาพรวม</h2>
      <p class="detail-description">${comp.description}</p>

      <h2 class="detail-section-title">คุณสมบัติผู้สมัคร</h2>
      <p class="detail-description">${comp.eligibility}</p>

      ${timelineHTML}
      ${prizesHTML}
      ${rulesHTML}
      ${websiteHTML}
      ${contactHTML}

      <h2 class="detail-section-title">แท็ก</h2>
      <div class="detail-tags">${tags}</div>

      <div class="detail-action-row">
        <button type="button" class="detail-fav-btn fav-btn-static" data-fav-id="${comp.id}" data-fav-name="${comp.name}" aria-label="บันทึกรายการโปรด" aria-pressed="false">
          ${CompingCard.heartIconSVG()}
        </button>
        <a href="${comp.officialWebsite || '#'}" target="_blank" rel="noopener noreferrer" class="detail-cta">สมัครเข้าร่วมการแข่งขัน</a>
      </div>

      ${relatedHTML}
    `;

    // The big detail-page heart button reuses the same .fav-btn styling
    // hooks (heart-outline/heart-fill) but sits in the action row, not
    // over an image — .detail-fav-btn overrides the card positioning.
    const detailFavBtn = root.querySelector('.fav-btn-static');
    detailFavBtn.classList.add('fav-btn');
    detailFavBtn.classList.remove('fav-btn-static');

    if (window.CompingFavorites) window.CompingFavorites.mountHeartButtons(root);
    if (window.CompingCountdown) window.CompingCountdown.mount(root);
  }
})();
