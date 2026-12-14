/* Bird Feeders Lab Seed Finder. No dependencies. Data: Geis 1980 (USFWS), Cornell Lab, Project FeederWatch, NABS. */
(function () {
  'use strict';
  var root = document.getElementById('seed-finder');
  if (!root) return;

  // ---------- data ----------
  // rating: 2 = top food, 1 = eats it, 0 = rarely
  var FOODS = [
    { id: 'bos', name: 'Black oil sunflower', url: '/foods/black-oil-sunflower/', feeder: 'Tube, hopper or platform', feederUrl: '/feeders/tube-feeders/', cost: '$', squirrel: 2, mess: 2, note: 'The one seed most feeder birds want.' },
    { id: 'hrt', name: 'Sunflower hearts', url: '/foods/sunflower-hearts/', feeder: 'Hopper, covered tray or mesh feeder (not a tube)', feederUrl: '/feeders/hopper-feeders/', cost: '$$$', squirrel: 2, mess: 0, note: 'Sunflower without the shells. No mess, but spoils fast.' },
    { id: 'saf', name: 'Safflower', url: '/foods/safflower/', feeder: 'Hopper or platform', feederUrl: '/feeders/hopper-feeders/', cost: '$$', squirrel: 0, mess: 1, note: 'Cardinals love it; many squirrels and bully birds skip it.' },
    { id: 'nyj', name: 'Nyjer (thistle)', url: '/foods/nyjer/', feeder: 'Finch tube with tiny ports, or a mesh sock', feederUrl: '/feeders/finch-feeders/', cost: '$$$', squirrel: 0, mess: 1, note: 'Tiny seed for small finches. Keep it fresh.' },
    { id: 'mil', name: 'White proso millet', url: '/foods/white-proso-millet/', feeder: 'The ground or a low tray', on: 1, feederUrl: '/feeders/platform-feeders/', cost: '$', squirrel: 1, mess: 1, note: 'The top small seed for ground birds.' },
    { id: 'pea', name: 'Peanuts', url: '/foods/peanuts/', feeder: 'Mesh peanut feeder (shelled) or tray (in-shell)', feederUrl: '/foods/peanuts/', cost: '$$', squirrel: 2, mess: 1, note: 'Jays, titmice and nuthatches go wild for them.' },
    { id: 'crn', name: 'Cracked corn', url: '/foods/cracked-corn/', feeder: 'The ground or a low tray, in small amounts', on: 1, feederUrl: '/feeders/platform-feeders/', cost: '$', squirrel: 2, mess: 0, note: 'Cheap extra for doves and ground birds. Keep it dry.' },
    { id: 'sue', name: 'Suet', url: '/foods/suet/', feeder: 'Suet cage (upside-down beats starlings)', feederUrl: '/feeders/suet-feeders/', cost: '$$', squirrel: 1, mess: 0, note: 'High-energy fat for woodpeckers and clingers.' },
    { id: 'mea', name: 'Mealworms', url: '/foods/mealworms/', feeder: 'Smooth dish or bluebird feeder', feederUrl: '/foods/mealworms/', cost: '$$$', squirrel: 0, mess: 0, note: 'The food that reliably brings bluebirds and wrens.' }
  ];
  var F = {}; FOODS.forEach(function (f, i) { F[f.id] = f; f.i = i; });
  var ORDER = ['bos', 'hrt', 'saf', 'nyj', 'mil', 'pea', 'crn', 'sue', 'mea'];
  function R(s) { var o = {}; ORDER.forEach(function (k, i) { o[k] = +s[i]; }); return o; }

  var GROUPS = [
    { name: 'Cardinals & grosbeaks', birds: [
      { id: 'cardinal', name: 'Northern cardinal', url: '/birds/northern-cardinal/', c: '#C9483B', r: R('222011110') },
      { id: 'grosbeak', name: 'Evening grosbeak', url: '/birds/evening-grosbeak/', c: '#D9A62E', r: R('211000000') } ] },
    { name: 'Chickadees, titmice & nuthatches', birds: [
      { id: 'chickadee', name: 'Chickadees', url: '/birds/black-capped-chickadee/', c: '#3A3F47', r: R('221002022') },
      { id: 'titmouse', name: 'Tufted titmouse', url: '/birds/tufted-titmouse/', c: '#8A97A8', r: R('220002022') },
      { id: 'nuthatch', name: 'Nuthatches', url: '/birds/white-breasted-nuthatch/', c: '#5E7FA6', r: R('220002022') } ] },
    { name: 'Finches', birds: [
      { id: 'goldfinch', name: 'American goldfinch', url: '/birds/american-goldfinch/', c: '#E9C42A', r: R('220200000') },
      { id: 'housefinch', name: 'House finch', url: '/birds/house-finch/', c: '#C2574A', r: R('220100000') },
      { id: 'purplefinch', name: 'Purple finch', url: '/birds/purple-finch/', c: '#A0456E', r: R('220110000') },
      { id: 'siskin', name: 'Pine siskin', url: '/birds/pine-siskin/', c: '#8C7B5A', r: R('120200000') } ] },
    { name: 'Woodpeckers', birds: [
      { id: 'downy', name: 'Downy woodpecker', url: '/birds/downy-woodpecker/', c: '#2E2E2E', r: R('110001021') },
      { id: 'redbellied', name: 'Red-bellied woodpecker', url: '/birds/red-bellied-woodpecker/', c: '#D2553F', r: R('210001021') } ] },
    { name: 'Jays', birds: [
      { id: 'bluejay', name: 'Blue jay', url: '/birds/blue-jay/', c: '#2F6DB5', r: R('110002110') } ] },
    { name: 'Ground birds', birds: [
      { id: 'dove', name: 'Mourning dove', url: '/birds/mourning-dove/', c: '#B8A18A', r: R('211121100') },
      { id: 'junco', name: 'Dark-eyed junco', url: '/birds/dark-eyed-junco/', c: '#59626C', r: R('100020100') },
      { id: 'songsparrow', name: 'Song sparrow', url: '/birds/song-sparrow/', c: '#8E6B4E', r: R('101020100') },
      { id: 'wtsp', name: 'White-throated sparrow', url: '/birds/white-throated-sparrow/', c: '#A58A63', r: R('211021000') },
      { id: 'treesparrow', name: 'American tree sparrow', url: '/birds/american-tree-sparrow/', c: '#B07A4A', r: R('000020100') } ] },
    { name: 'Insect eaters', birds: [
      { id: 'bluebird', name: 'Eastern bluebird', url: '/birds/eastern-bluebird/', c: '#3E7CC9', r: R('000000012') },
      { id: 'wren', name: 'Carolina wren', url: '/birds/carolina-wren/', c: '#B5703A', r: R('010001012') } ] }
  ];
  var BIRDS = []; var B = {};
  GROUPS.forEach(function (g) { g.birds.forEach(function (b) { BIRDS.push(b); B[b.id] = b; }); });

  var BULLY = [
    { id: 'housesparrow', name: 'House sparrows', r: R('120020101') },
    { id: 'starling', name: 'Starlings', r: R('000001121') },
    { id: 'grackle', name: 'Grackles', r: R('120000210') },
    { id: 'cowbird', name: 'Cowbirds', r: R('000020100') }
  ];
  var AVOIDS = [
    { id: 'squirrels', label: 'Squirrels' },
    { id: 'bully', label: 'House sparrows & blackbirds' },
    { id: 'starlings', label: 'Starlings' },
    { id: 'mess', label: 'Shells and mess' }
  ];
  var PRESETS = [
    { label: 'The most birds', birds: ['cardinal', 'chickadee', 'titmouse', 'nuthatch', 'goldfinch', 'housefinch', 'downy', 'bluejay', 'dove', 'junco'] },
    { label: 'Cardinals', birds: ['cardinal'] },
    { label: 'Goldfinches', birds: ['goldfinch', 'siskin'] },
    { label: 'Woodpeckers', birds: ['downy', 'redbellied'] },
    { label: 'Bluebirds & wrens', birds: ['bluebird', 'wren'] },
    { label: 'Ground birds', birds: ['dove', 'junco', 'songsparrow', 'wtsp'] }
  ];

  // ---------- state ----------
  var state = { birds: [], avoid: [] };
  function readUrl() {
    var q = new URLSearchParams(location.search);
    state.birds = (q.get('birds') || '').split(',').filter(function (x) { return B[x]; });
    state.avoid = (q.get('avoid') || '').split(',').filter(function (x) { return AVOIDS.some(function (a) { return a.id === x; }); });
  }
  function writeUrl() {
    var q = new URLSearchParams(location.search);
    state.birds.length ? q.set('birds', state.birds.join(',')) : q.delete('birds');
    state.avoid.length ? q.set('avoid', state.avoid.join(',')) : q.delete('avoid');
    var s = q.toString();
    try { history.replaceState(null, '', location.pathname + (s ? '?' + s.replace(/%2C/g, ',') : '')); } catch (e) {}
  }
  function has(list, id) { return list.indexOf(id) !== -1; }
  function toggle(list, id) { var i = list.indexOf(id); if (i === -1) list.push(id); else list.splice(i, 1); }

  // ---------- scoring ----------
  function bullyLoad(fid) {
    var load = 0;
    if (has(state.avoid, 'bully')) ['housesparrow', 'grackle', 'cowbird'].forEach(function (id) { load += BULLY.filter(function (b) { return b.id === id; })[0].r[fid]; });
    if (has(state.avoid, 'starlings')) load += BULLY[1].r[fid];
    return load;
  }
  function score(fid) {
    var chosen = state.birds.map(function (id) { return B[id]; });
    var fit = 0, top = [], eats = [];
    chosen.forEach(function (b) { var v = b.r[fid]; if (v === 2) { fit += 1; top.push(b); } else if (v === 1) { fit += 0.5; eats.push(b); } });
    fit = chosen.length ? fit / chosen.length : 0;
    var f = F[fid], pen = 0, warns = [];
    if (has(state.avoid, 'squirrels') && f.squirrel) { pen += f.squirrel * 0.12; warns.push(f.squirrel === 2 ? 'Squirrels love it' : 'Some squirrels eat it'); }
    var bl = bullyLoad(fid);
    if (bl) { pen += Math.min(bl, 4) * 0.15; }
    if (has(state.avoid, 'mess') && f.mess) { pen += f.mess * 0.08; warns.push(f.mess === 2 ? 'Leaves shells' : 'Some shells'); }
    var bullyNames = BULLY.filter(function (b) { return b.r[fid] === 2; }).map(function (b) { return b.name; });
    return { f: f, fit: fit, score: fit - pen, top: top, eats: eats, warns: warns, bullies: bullyNames };
  }
  function plan(results) {
    var status = {}; state.birds.forEach(function (id) { status[id] = 0; }); // 0 none, 1 partial, 2 favorite
    var picks = [], n = state.birds.length;
    while (picks.length < 4) {
      var best = null, bestGain = 0;
      results.forEach(function (r) {
        if (picks.indexOf(r) !== -1) return;
        var gain = 0, gets = [];
        state.birds.forEach(function (id) {
          var v = B[id].r[r.f.id], st = status[id];
          if (v === 2 && st < 2) { gain += st === 1 ? 0.65 : 1; gets.push(id); }
          else if (v === 1 && st === 0) { gain += 0.4; gets.push(id); }
        });
        gain -= (r.fit - r.score) * gets.length;
        if (gets.length && gain > bestGain) { bestGain = gain; best = { r: r, gets: gets }; }
      });
      if (!best || bestGain < (picks.length ? 0.3 : 0)) break;
      picks.push(best.r); best.r.covers = best.gets;
      best.gets.forEach(function (id) { status[id] = Math.max(status[id], B[id].r[best.r.f.id]); });
    }
    return { picks: picks, missing: state.birds.filter(function (id) { return !status[id]; }) };
  }

  var FIX = { sue: 'use an upside-down suet feeder', mil: 'scatter only what birds eat in a day, or skip it', crn: 'feed small amounts, or skip it', hrt: 'try safflower instead', bos: 'switch to safflower if they take over', pea: 'use a caged peanut feeder' };

  // ---------- render ----------
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function names(list) {
    var n = list.map(function (b) { return b.name; });
    return n.length < 3 ? n.join(' and ') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1];
  }

  root.innerHTML =
    '<div class="sf-grid">' +
    '<section class="sf-panel sf-pick" aria-labelledby="sf-h1">' +
      '<div class="sf-step"><span>1</span><h2 id="sf-h1">Which birds do you want?</h2></div>' +
      '<p class="sf-hint">Tap every bird you\'d like to see, or start with a shortcut.</p>' +
      '<div class="sf-presets" role="group" aria-label="Shortcuts">' + PRESETS.map(function (p, i) { return '<button type="button" class="sf-preset" data-preset="' + i + '">' + esc(p.label) + '</button>'; }).join('') + '</div>' +
      GROUPS.map(function (g) {
        return '<fieldset class="sf-group"><legend>' + esc(g.name) + '</legend><div class="sf-chips">' +
          g.birds.map(function (b) { return '<button type="button" class="sf-bird" aria-pressed="false" data-bird="' + b.id + '"><i style="background:' + b.c + '"></i>' + esc(b.name) + '</button>'; }).join('') +
          '</div></fieldset>';
      }).join('') +
      '<div class="sf-step"><span>2</span><h2>Anything to avoid?</h2></div>' +
      '<div class="sf-chips" role="group" aria-label="Avoid">' + AVOIDS.map(function (a) { return '<button type="button" class="sf-avoid" aria-pressed="false" data-avoid="' + a.id + '">' + esc(a.label) + '</button>'; }).join('') + '</div>' +
      '<div class="sf-tools"><button type="button" class="sf-link" data-act="reset">Start over</button></div>' +
    '</section>' +
    '<section class="sf-panel sf-out" aria-live="polite" aria-labelledby="sf-h3">' +
      '<div class="sf-step"><span>3</span><h2 id="sf-h3">Your feeding plan</h2></div>' +
      '<div data-out></div>' +
    '</section>' +
    '</div>' +
    '<button type="button" class="sf-jump" data-act="jump" hidden>See your plan</button>';

  var out = root.querySelector('[data-out]');
  var jump = root.querySelector('.sf-jump');
  var planVisible = false;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { planVisible = es[0].isIntersecting; syncJump(); }).observe(out);
  }
  function syncJump() {
    var show = state.birds.length && !planVisible && window.innerWidth < 900;
    jump.hidden = !show;
    jump.textContent = 'See your plan for ' + state.birds.length + ' bird' + (state.birds.length === 1 ? '' : 's') + ' ↓';
  }
  window.addEventListener('resize', syncJump);

  function renderOut() {
    root.querySelectorAll('[data-bird]').forEach(function (b) { b.setAttribute('aria-pressed', has(state.birds, b.dataset.bird)); });
    root.querySelectorAll('[data-avoid]').forEach(function (b) { b.setAttribute('aria-pressed', has(state.avoid, b.dataset.avoid)); });
    if (!state.birds.length) {
      out.innerHTML = '<div class="sf-empty"><p><strong>Pick at least one bird</strong> and your plan appears here: the foods to buy, the feeders to put them in, and what each bird prefers.</p><p>Not sure? Tap <em>The most birds</em>.</p></div>';
      return;
    }
    var results = ORDER.map(score).sort(function (a, b) { return b.score - a.score || b.fit - a.fit; });
    var p = plan(results.slice());
    var chosen = state.birds.map(function (id) { return B[id]; });
    var h = '';
    // plan
    h += '<div class="sf-plan"><p class="sf-plan-head">' + (p.picks.length === 1 ? 'One food covers' : 'Put out these ' + p.picks.length + ' foods for') + ' your ' + (chosen.length === 1 ? 'bird' : chosen.length + ' birds') + ':</p><ol>';
    p.picks.forEach(function (r) {
      var got = r.covers.map(function (id) { return B[id]; });
      h += '<li><a class="sf-food" href="' + r.f.url + '">' + esc(r.f.name) + '</a>' +
        '<span class="sf-feeder">' + (r.f.on ? 'on ' : 'in a ') + '<a href="' + r.f.feederUrl + '">' + esc(r.f.feeder.charAt(0).toLowerCase() + r.f.feeder.slice(1)) + '</a></span>' +
        '<span class="sf-for">for ' + esc(names(got)) + '</span></li>';
    });
    h += '</ol>';
    if (p.missing.length) h += '<p class="sf-miss">No common feeder food reliably draws ' + esc(names(p.missing.map(function (id) { return B[id]; }))) + '. See their guides for plants and water that help.</p>';
    var warnAll = [];
    p.picks.forEach(function (r) {
      var bs = r.bullies.filter(function (n) { return (has(state.avoid, 'bully') && n !== 'Starlings') || (has(state.avoid, 'starlings') && n === 'Starlings'); });
      if (bs.length) warnAll.push(r.f.name + ' can also attract ' + bs.join(' and ').toLowerCase() + (FIX[r.f.id] ? ': ' + FIX[r.f.id] : ''));
    });
    if (has(state.avoid, 'squirrels')) h += '<p class="sf-tip">Squirrel tip: hang feeders 8 to 10 feet from trees and fences, with a <a href="/feeders/bird-feeder-baffles/">baffle</a> on the pole.</p>';
    if (warnAll.length) h += '<p class="sf-tip">Heads up: ' + esc(warnAll.join('; ')) + '.</p>';
    h += '<div class="sf-actions"><button type="button" class="btn btn-blue" data-act="copy">Copy link to this plan</button><button type="button" class="btn btn-outline" data-act="print">Print</button></div></div>';
    // ranked foods
    h += '<h3 class="sf-sub">Every food, ranked for your birds</h3><div class="sf-foods">';
    results.forEach(function (r, i) {
      var pct = Math.max(0, Math.round(r.fit * 100));
      var dim = !r.top.length && !r.eats.length;
      h += '<article class="sf-card' + (dim ? ' sf-dim' : '') + '">' +
        '<div class="sf-card-top"><a href="' + r.f.url + '"><strong>' + esc(r.f.name) + '</strong></a>' + (i === 0 && !dim ? '<span class="sf-badge">Best match</span>' : '') + '<span class="sf-cost" title="Cost per pound">' + r.f.cost + '</span></div>' +
        '<div class="sf-bar" role="img" aria-label="' + pct + '% match"><b style="width:' + pct + '%"></b></div>' +
        '<p class="sf-note">' + esc(r.f.note) + '</p>' +
        (r.top.length ? '<p class="sf-line"><span class="sf-k sf-k-top">Favorite of</span> ' + esc(names(r.top)) + '</p>' : '') +
        (r.eats.length ? '<p class="sf-line"><span class="sf-k">Also eaten by</span> ' + esc(names(r.eats)) + '</p>' : '') +
        (dim ? '<p class="sf-line sf-muted">None of your birds go for this one.</p>' : '') +
        '<p class="sf-line sf-muted">Feeder: <a href="' + r.f.feederUrl + '">' + esc(r.f.feeder) + '</a></p>' +
        ((r.warns.length || r.bullies.length) ? '<p class="sf-warns">' + r.warns.concat(r.bullies.length ? ['Draws ' + r.bullies.join(', ').toLowerCase()] : []).map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('') + '</p>' : '') +
        '</article>';
    });
    h += '</div>';
    // bird by bird
    h += '<h3 class="sf-sub">Bird by bird</h3><div class="sf-table"><table><thead><tr><th>Bird</th><th>Favorite foods</th><th>Also eats</th></tr></thead><tbody>';
    chosen.forEach(function (b) {
      var t = ORDER.filter(function (k) { return b.r[k] === 2; }).map(function (k) { return '<a href="' + F[k].url + '">' + esc(F[k].name) + '</a>'; });
      var e = ORDER.filter(function (k) { return b.r[k] === 1; }).map(function (k) { return esc(F[k].name); });
      h += '<tr><td><a href="' + b.url + '">' + esc(b.name) + '</a></td><td>' + (t.join(', ') || '—') + '</td><td>' + (e.join(', ') || '—') + '</td></tr>';
    });
    h += '</tbody></table></div>';
    out.innerHTML = h;
  }

  function update() { writeUrl(); renderOut(); syncJump(); }

  root.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t || !root.contains(t)) return;
    if (t.dataset.bird) { toggle(state.birds, t.dataset.bird); update(); }
    else if (t.dataset.avoid) { toggle(state.avoid, t.dataset.avoid); update(); }
    else if (t.dataset.preset) { state.birds = PRESETS[+t.dataset.preset].birds.slice(); update(); if (window.innerWidth < 900) out.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (t.dataset.act === 'reset') { state.birds = []; state.avoid = []; update(); }
    else if (t.dataset.act === 'print') { window.print(); }
    else if (t.dataset.act === 'jump') { out.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (t.dataset.act === 'copy') {
      var url = location.href, done = function () { t.textContent = 'Link copied'; setTimeout(function () { t.textContent = 'Copy link to this plan'; }, 2000); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { window.prompt('Copy this link:', url); });
      else window.prompt('Copy this link:', url);
    }
  });

  readUrl();
  renderOut();
  syncJump();
})();
