// Shared by every page: theme switch, nav line on scroll, address-bar hash, reveal-on-scroll, clips that play on screen.
{
  // Light/dark switch: remembers the visitor's choice; until then, follows the system.
  const root = document.documentElement, button = document.getElementById('theme');
  const saved = () => { try { return localStorage.getItem('theme'); } catch (e) { return null; } };
  const label = () => button.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  button.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    label();
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!saved()) { root.dataset.theme = e.matches ? 'dark' : 'light'; label(); }
  });
  label();

  // Keep #section out of the address bar, and let reloads start at the top: section links still
  // jump as usual, then the hash is dropped; with no hash and no restored position, a reload opens at the top.
  history.scrollRestoration = 'manual';
  const dropHash = () => { if (location.hash) history.replaceState(null, '', location.pathname + location.search); };
  window.addEventListener('hashchange', dropHash);
  window.addEventListener('load', dropHash);

  const nav = document.getElementById('nav');
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const reveal = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal').forEach((el) => reveal.observe(el));

  // Clips play only while on screen, and not at all for reduced motion.
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clips = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting && !calm) e.target.play().catch(() => {});
      else e.target.pause();
    }
  }, { threshold: 0.25 });
  document.querySelectorAll('video[data-autoplay]').forEach((v) => { v.controls = calm; clips.observe(v); });
}
