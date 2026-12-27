/*
 * Applies the visitor's saved colour scheme before first paint so dark mode
 * never flashes a light page. Kept as a separate file (not inline) because the
 * SSR host sends a Content-Security-Policy that only allows scripts from 'self'.
 */
(function () {
  var STORAGE_KEY = 'fjob.theme';
  var root = document.documentElement;
  var stored = null;

  try {
    stored = window.localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    stored = null;
  }

  var prefersDark =
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  var theme = stored === 'dark' || stored === 'light' ? stored : prefersDark ? 'dark' : 'light';

  root.setAttribute('data-fj-theme', theme);

  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#0b1220' : '#eef4f7');
  }
})();
