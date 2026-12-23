// Mobile menu: the header collapses to logo + Menu button under 700px.
(function () {
  var btn = document.querySelector('.menu-btn');
  var menu = document.getElementById('site-menu');
  if (!btn || !menu) return;
  function set(open) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menu.classList.toggle('is-open', open);
    btn.querySelector('.menu-label').textContent = open ? 'Close' : 'Menu';
  }
  btn.addEventListener('click', function () { set(btn.getAttribute('aria-expanded') !== 'true'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('is-open')) { set(false); btn.focus(); } });
  document.addEventListener('click', function (e) { if (menu.classList.contains('is-open') && !menu.contains(e.target) && !btn.contains(e.target)) set(false); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
  window.addEventListener('resize', function () { if (window.innerWidth > 700) set(false); });
})();

// Hub finder: search box + topic chips filter the cards on hub pages.
(function () {
  var root = document.querySelector('[data-finder]');
  if (!root) return;
  var input = document.querySelector('[data-finder-input]');
  var chips = Array.prototype.slice.call(document.querySelectorAll('[data-chip]'));
  var empty = document.querySelector('[data-finder-empty]');
  var active = '';
  function apply() {
    var q = (input && input.value || '').trim().toLowerCase();
    var shown = 0;
    root.querySelectorAll('.cluster').forEach(function (group) {
      var any = 0;
      group.querySelectorAll('.card').forEach(function (c) {
        var ok = (!active || c.getAttribute('data-cluster') === active) && (!q || c.getAttribute('data-search').indexOf(q) !== -1);
        c.hidden = !ok;
        if (ok) any++;
      });
      group.hidden = any === 0;
      shown += any;
    });
    if (empty) empty.hidden = shown !== 0;
  }
  if (input) input.addEventListener('input', apply);
  chips.forEach(function (b) {
    b.addEventListener('click', function () {
      active = b.getAttribute('data-chip');
      chips.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      apply();
    });
  });
})();

// Quick subscribe: send the newsletter form without leaving the page.
(function () {
  var forms = document.querySelectorAll('[data-nl-form]');
  forms.forEach(function (form) {
    var status = form.querySelector('[data-nl-status]');
    var button = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', function (e) {
      if (!window.fetch || !window.FormData) return;
      e.preventDefault();
      var fd = new FormData(form);
      fd.append('page', location.href);
      button.disabled = true;
      status.className = 'nl-status';
      status.textContent = 'Signing you up…';
      fetch(form.action, { method: 'POST', body: fd, headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (d) {
          status.textContent = d.message || (d.ok ? 'Thanks!' : 'Something went wrong. Please try again.');
          status.className = 'nl-status ' + (d.ok ? 'is-ok' : 'is-err');
          if (d.ok) {
            form.querySelector('input[type="email"]').value = '';
            if (window.gtag) window.gtag('event', 'sign_up', { method: 'newsletter' });
          }
        })
        .catch(function () {
          status.textContent = 'Something went wrong. Please try again.';
          status.className = 'nl-status is-err';
        })
        .then(function () { button.disabled = false; });
    });
  });
  // No-JS fallback lands on /newsletter/?subscribed=1 or ?error=1
  var q = location.search;
  var first = document.querySelector('[data-nl-status]');
  if (first && /[?&]subscribed=1/.test(q)) { first.textContent = "You're in! Check your inbox for a welcome email from The Feeder Report."; first.className = 'nl-status is-ok'; }
  if (first && /[?&]error=1/.test(q)) { first.textContent = 'That didn’t go through. Please check the address and try again.'; first.className = 'nl-status is-err'; }
})();

// Start Here path: ticks are kept in this browser only.
(function () {
  var KEY = 'bfl-start', done = {}, ok = true;
  try { done = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) { ok = false; }
  var btn = document.querySelector('[data-path-done]'), root = document.querySelector('[data-path]');
  if (!ok || (!btn && !root)) return;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {} }
  if (btn) {
    var slug = btn.getAttribute('data-path-done');
    var paint = function () { btn.setAttribute('aria-pressed', done[slug] ? 'true' : 'false'); btn.textContent = done[slug] ? 'Done \u2713' : 'Mark this one done'; };
    btn.hidden = false; paint();
    btn.addEventListener('click', function () { if (done[slug]) delete done[slug]; else done[slug] = 1; save(); paint(); });
  }
  if (!root) return;
  var checks = [].slice.call(root.querySelectorAll('[data-path-check]'));
  var go = document.querySelector('[data-path-go]');
  function draw() {
    var n = 0, next = null;
    checks.forEach(function (c) {
      var li = c.parentNode, on = !!done[c.getAttribute('data-path-check')];
      c.checked = on; li.classList.toggle('is-done', on);
      if (on) n++; else if (!next && !li.querySelector('em')) next = li.querySelector('a');
    });
    root.querySelectorAll('[data-path-step]').forEach(function (s) { s.querySelector('[data-path-ok]').hidden = [].some.call(s.querySelectorAll('li'), function (li) { return !li.classList.contains('is-done') && !li.querySelector('em'); }); });
    root.querySelector('[data-path-progress]').hidden = n === 0;
    root.querySelector('[data-path-count]').textContent = n + ' of ' + checks.length;
    root.querySelector('[data-path-bar]').style.width = Math.round(n / checks.length * 100) + '%';
    if (go) { go.textContent = n && next ? 'Pick up where you left off' : 'Start step 1'; go.href = n && next ? next.getAttribute('href') : checks[0].parentNode.querySelector('a').getAttribute('href'); }
  }
  checks.forEach(function (c) { c.hidden = false; c.addEventListener('change', function () { var k = c.getAttribute('data-path-check'); if (c.checked) done[k] = 1; else delete done[k]; save(); draw(); }); });
  root.querySelector('[data-path-reset]').addEventListener('click', function () { done = {}; save(); draw(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { try { done = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (x) {} draw(); } });
  draw();
})();
