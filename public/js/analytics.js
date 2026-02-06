/**
 * Analytics & event tracking
 */
(function () {
  // Track CTA button clicks
  document.addEventListener('click', function (e) {
    const target = e.target.closest('a, button');
    if (!target) return;

    if (target.classList.contains('btn-hero') || target.classList.contains('header-cta')) {
      trackEvent('cta_click', { label: target.textContent.trim() });
    }

    if (target.classList.contains('btn-submit')) {
      trackEvent('form_submit_click', { label: 'Call Me Now' });
    }
  });

  // Track scroll depth
  let maxScroll = 0;
  const thresholds = [25, 50, 75, 100];
  window.addEventListener('scroll', function () {
    const scrollPct = Math.round(
      ((window.scrollY + window.innerHeight) / document.body.scrollHeight) * 100
    );
    if (scrollPct > maxScroll) {
      maxScroll = scrollPct;
      for (const t of thresholds) {
        if (maxScroll >= t && maxScroll - (scrollPct - maxScroll) < t) {
          trackEvent('scroll_depth', { label: t + '%' });
        }
      }
    }
  });

  function trackEvent(action, params) {
    if (typeof gtag === 'function') {
      gtag('event', action, {
        event_category: 'engagement',
        ...params,
      });
    }
  }
})();
