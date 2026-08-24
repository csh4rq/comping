/* =================================================================
   COMPING — Registration countdown
   Pure date math: how much time is left before registrationDeadline.
   No ranking, no difficulty — just time remaining, expressed as one
   of three neutral states: open, ending soon, or closed.
   ================================================================= */

const CompingCountdown = (function () {

  // "Ending soon" threshold — inside this window, the badge switches
  // from green (open) to amber (ending soon) so people don't miss a
  // deadline. Purely time-based, not a judgment about the competition.
  const ENDING_SOON_HOURS = 7 * 24;

  /**
   * Returns { label, status } for a given ISO deadline string.
   * status is one of 'open' | 'soon' | 'closed'.
   * label examples: "สมัครได้อีก 3 สัปดาห์ 2 วัน",
   * "สมัครได้อีก 5 วัน", "สมัครได้อีก 8 ชั่วโมง", "ปิดรับสมัครแล้ว".
   * Only the two most useful units are shown so the label stays
   * short on a card.
   */
  function describe(deadlineISO, now) {
    if (!deadlineISO) return { label: '', status: 'open' };

    const deadline = new Date(deadlineISO);
    const current = now || new Date();
    const diffMs = deadline.getTime() - current.getTime();

    if (isNaN(deadline.getTime())) return { label: '', status: 'open' };
    if (diffMs <= 0) return { label: 'ปิดรับสมัครแล้ว', status: 'closed' };

    const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
    const weeks = Math.floor(totalHours / (24 * 7));
    const daysRemainder = Math.floor((totalHours % (24 * 7)) / 24);
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;

    let label;
    if (weeks >= 1) {
      label = daysRemainder > 0
        ? `สมัครได้อีก ${weeks} สัปดาห์ ${daysRemainder} วัน`
        : `สมัครได้อีก ${weeks} สัปดาห์`;
    } else if (days >= 1) {
      label = hours > 0
        ? `สมัครได้อีก ${days} วัน ${hours} ชั่วโมง`
        : `สมัครได้อีก ${days} วัน`;
    } else {
      label = `สมัครได้อีก ${Math.max(hours, 1)} ชั่วโมง`;
    }

    const status = totalHours <= ENDING_SOON_HOURS ? 'soon' : 'open';
    return { label, status };
  }

  const STATUS_TEXT = {
    open: 'กำลังเปิดรับสมัคร',
    soon: 'ใกล้ปิดรับสมัคร',
    closed: 'ปิดรับสมัครแล้ว'
  };

  /**
   * Wires up every element with [data-countdown="<ISO deadline>"] to
   * show a live label + status class, refreshing once a minute. Safe
   * to call repeatedly (e.g. after re-rendering search results) —
   * it just re-scans the DOM.
   *
   * By default it fills the element's text with the short countdown
   * label ("สมัครได้อีก..."). Pass mode: 'status' to instead show the
   * state name ("กำลังเปิดรับสมัคร" / "ใกล้ปิดรับสมัคร" / "ปิดรับสมัครแล้ว"),
   * used for the small status chip on cards.
   */
  function mount(root) {
    const scope = root || document;

    scope.querySelectorAll('[data-countdown]').forEach(el => {
      const { label, status } = describe(el.dataset.countdown);
      el.textContent = label;
      el.classList.remove('status-open', 'status-soon', 'status-closed');
      el.classList.add(`status-${status}`);
    });

    scope.querySelectorAll('[data-status-chip]').forEach(el => {
      const { status } = describe(el.dataset.statusChip);
      el.textContent = STATUS_TEXT[status];
      el.classList.remove('status-open', 'status-soon', 'status-closed');
      el.classList.add(`status-${status}`);
    });
  }

  if (!window.__compingCountdownTicking) {
    window.__compingCountdownTicking = true;
    setInterval(() => mount(document), 60 * 1000);
  }

  return { describe, mount };
})();

window.CompingCountdown = CompingCountdown;
