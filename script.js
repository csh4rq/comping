/* =================================================================
   COMPING — Mobile Homepage interactions
   ================================================================= */

document.addEventListener('DOMContentLoaded', () => {

  /* -----------------------------------------------------------
     1. Sticky header shadow on scroll
  ----------------------------------------------------------- */
  const header = document.getElementById('siteHeader');
  const onScroll = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 4);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* -----------------------------------------------------------
     2. Sticky-active state for the "quick nav" pill row is now
        handled by search.js (data-quick-field / data-quick-category),
        since selecting a pill needs to actually run a filtered
        search, not just toggle a CSS class.
  ----------------------------------------------------------- */

  /* -----------------------------------------------------------
     3. Scroll-triggered fade/slide reveal for sections
  ----------------------------------------------------------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    revealEls.forEach(el => revealObserver.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-visible'));
  }

  /* -----------------------------------------------------------
     4. Animated statistic counters (trigger once, when visible)
  ----------------------------------------------------------- */
  const statNumbers = document.querySelectorAll('.stat-number');
  const animateCount = (el) => {
    const target = parseInt(el.dataset.target, 10) || 0;
    const suffix = el.dataset.suffix || '';
    const duration = 1200;
    const start = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      const value = Math.floor(eased * target);
      el.textContent = value.toLocaleString('th-TH') + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if ('IntersectionObserver' in window) {
    const statObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          statObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    statNumbers.forEach(el => statObserver.observe(el));
  } else {
    statNumbers.forEach(animateCount);
  }

  /* -----------------------------------------------------------
     5. Bottom navigation active state
  ----------------------------------------------------------- */
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      navItems.forEach(n => n.classList.remove('nav-active'));
      item.classList.add('nav-active');
    });
  });

  /* -----------------------------------------------------------
     6. Button ripple effect (delegated, works on any .btn / button)
  ----------------------------------------------------------- */
  const rippleTargets = document.querySelectorAll(
    '.btn-view-details, .pill, .category-card, .nav-item, .icon-btn, .see-all, .comp-card'
  );

  rippleTargets.forEach(el => {
    el.classList.add('ripple');
    el.addEventListener('click', function (e) {
      const rect = this.getBoundingClientRect();
      const ripple = document.createElement('span');
      const size = Math.max(rect.width, rect.height);
      const x = (e.clientX || rect.left + rect.width / 2) - rect.left - size / 2;
      const y = (e.clientY || rect.top + rect.height / 2) - rect.top - size / 2;

      ripple.className = 'ripple-effect';
      ripple.style.width = ripple.style.height = `${size}px`;
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;

      this.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    });
  });

  /* -----------------------------------------------------------
     7. Lazy-loading fallback safety net
     (native loading="lazy" is used in markup; this is a no-op
     progressive enhancement for older browsers using IO instead)
  ----------------------------------------------------------- */
  if (!('loading' in HTMLImageElement.prototype) && 'IntersectionObserver' in window) {
    const lazyImgs = document.querySelectorAll('img[loading="lazy"]');
    const imgObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.src; // trigger load in older browsers
          imgObserver.unobserve(img);
        }
      });
    });
    lazyImgs.forEach(img => imgObserver.observe(img));
  }

});
