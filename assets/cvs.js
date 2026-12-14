// Git-based hosting can serve the repository directly. The dist build
// supplies a prevalidated manifest instead of running this fallback.
(() => {
  const checked = new Set();
  window.CVS = {};
  async function checkDownloads() {
    const track = document.querySelector('[data-track][aria-current]')?.dataset.track;
    if (!track && document.querySelector('.filters')) return;
    const role = {video:'Video', automation:'AI', design:'Design'}[track] || 'General';
    if (checked.has(role)) return;
    checked.add(role);
    const available = {};
    await Promise.all(['DE', 'EN'].map(async lang => {
      const url = 'assets/cv/Saleem-Rishah-' + role + '-' + lang + '.pdf';
      try {
        const response = await fetch(url, {method:'HEAD', cache:'no-cache'});
        if (response.ok && !response.redirected &&
            response.headers.get('content-type')?.split(';')[0] === 'application/pdf') {
          available[lang] = url;
        }
      } catch {
        // Keep unavailable downloads hidden.
      }
    }));
    window.CVS[role] = available;
    window.dispatchEvent(new Event('cvready'));
  }
  window.addEventListener('trackchange', checkDownloads);
  checkDownloads();
})();
