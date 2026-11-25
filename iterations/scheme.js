/**
 * scheme.js — header color-scheme picker (live app).
 * Palettes live in iterations/palette.css on body[data-palette].
 * Choice persists in localStorage('color-scheme'); default 'baseline'
 * (shipped CSS, untouched). Pre-paint boot is inline in index.html.
 */
(function () {
  var SCHEMES = {
    baseline: { light: '#2A5F5C', dark: '#0F111A' },
    teal:     { light: '#2C6662', dark: '#0E1B1A' },
    emerald:  { light: '#1F6E4F', dark: '#0B1511' },
    lapis:    { light: '#36488D', dark: '#0E1220' },
    saffron:  { light: '#6A5026', dark: '#141210' },
    burgundy: { light: '#722F3B', dark: '#170F12' }
  };
  var toggle = document.getElementById('schemeToggle');
  var menu = document.getElementById('schemeMenu');
  if (!toggle || !menu) return;

  function current() {
    var p = document.body.getAttribute('data-palette');
    return SCHEMES[p] ? p : 'baseline';
  }
  function syncMeta() {
    var mode = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', SCHEMES[current()][mode]);
  }
  function syncChecks() {
    var key = current();
    menu.querySelectorAll('.scheme-option').forEach(function (o) {
      o.setAttribute('aria-checked', o.getAttribute('data-palette') === key ? 'true' : 'false');
    });
  }
  function close() {
    menu.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  }

  toggle.addEventListener('click', function (e) {
    e.stopPropagation();
    var open = menu.hidden;
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  menu.querySelectorAll('.scheme-option').forEach(function (opt) {
    opt.addEventListener('click', function () {
      var key = opt.getAttribute('data-palette');
      document.body.setAttribute('data-palette', key);
      try { localStorage.setItem('color-scheme', key); } catch (err) { /* private mode */ }
      syncChecks();
      syncMeta();
      close();
      toggle.focus();
    });
  });

  document.addEventListener('click', function (e) {
    if (!menu.hidden && !menu.contains(e.target) && !toggle.contains(e.target)) close();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !menu.hidden) { close(); toggle.focus(); }
  });

  /* Browser chrome color follows the app's own theme toggle too */
  new MutationObserver(syncMeta).observe(document.documentElement, {
    attributes: true, attributeFilter: ['data-theme', 'data-resolved-theme']
  });

  /* Keep data-resolved-theme in step with app.js resolution (auto = OS preference):
     app.js may set OR REMOVE data-theme after boot, and the OS scheme can flip. */
  function resolveTheme() {
    var t = document.documentElement.getAttribute('data-theme');
    var dark = t === 'dark' ||
      (t !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-resolved-theme', dark ? 'dark' : 'light');
  }
  new MutationObserver(resolveTheme).observe(document.documentElement, {
    attributes: true, attributeFilter: ['data-theme']
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', resolveTheme);

  syncChecks();
  resolveTheme();
  syncMeta();
})();
