// Browser IDs and outbound clicks are independent counters. Never join them into a funnel.
(() => {
  const page = document.currentScript.dataset.page;
  const api = '/api/counter';
  const el = document.getElementById('visitor-counter');
  if (!el || !['home', 'join', 'board'].includes(page)) return;

  // Without persistent storage, a new ID on each page would inflate the totals.
  function counterUrl() {
    try {
      const today = new Date().toISOString().slice(0, 10);
      if (localStorage.getItem('fpsg_lastday') === today) return api;
      let id = localStorage.getItem('fpsg_vid');
      if (!id) {
        id = window.crypto?.randomUUID?.() || String(Date.now()) + Math.random().toString(16).slice(2);
        localStorage.setItem('fpsg_vid', id);
      }
      localStorage.setItem('fpsg_lastday', today);
      return api + '/hit?vid=' + encodeURIComponent(id);
    } catch {
      return api;
    }
  }

  fetch(counterUrl(), { cache: 'no-store' })
    .then(r => r.ok ? r.json() : null)
    .then(counts => {
      if (!counts || !Number.isSafeInteger(counts.total) || !Number.isSafeInteger(counts.frequent) ||
          counts.frequent < 0 || counts.frequent > counts.total) return;
      function draw() {
        const ru = document.documentElement.lang === 'ru';
        const fmt = new Intl.NumberFormat(ru ? 'ru-RU' : 'en-US');
        const total = fmt.format(counts.total);
        const frequent = fmt.format(counts.frequent);
        el.textContent = ru
          ? `ID браузеров ≈ ${total} · с 3+ визитами ≈ ${frequent}`
          : `Browser IDs ≈ ${total} · with 3+ visits ≈ ${frequent}`;
        el.style.display = '';
      }
      draw();
      document.querySelectorAll('.lang-btn').forEach(button => button.addEventListener('click', draw));
    })
    .catch(() => {}); // Optional summary. Leave the footer hidden if unavailable.

  document.addEventListener('click', e => {
    const link = e.target.closest?.('a[href]');
    if (!link || !['https:', 'http:'].includes(link.protocol)) return;
    const host = link.hostname.toLowerCase().replace(/^www\./, '');
    const target = host === 'discord.gg' && link.pathname.length > 1 ? 'discord'
      : host === 'faceit.com' && /^\/(?:[a-z-]+\/)?club\/[^/]+/i.test(link.pathname) ? 'hub' : '';
    if (!target) return;
    const url = api + '/click?b=' + page + '_' + target;
    // Count clicks, including repeats. A click gives no information about a later sign-up.
    try {
      if (!navigator.sendBeacon?.(url)) fetch(url, { method: 'POST', keepalive: true }).catch(() => {});
    } catch { /* Keep the link usable even if measurement fails. */ }
  });
})();
