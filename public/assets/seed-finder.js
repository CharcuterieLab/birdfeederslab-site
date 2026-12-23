/* Bird Feeders Lab Seed Finder v2. No dependencies.
   Birds, places and products come from the #sf-data JSON that scripts/build.mjs puts in the page
   (src/data/seed-finder.json + seed-finder-products.json). Sources: Geis 1980 (USFWS), Cornell Lab, Project FeederWatch, NABS. */
(function () {
  'use strict';
  var root = document.getElementById('seed-finder');
  var dataEl = document.getElementById('sf-data');
  if (!root || !dataEl) return;
  var DATA = JSON.parse(dataEl.textContent);

  // ---------- data ----------
  // squirrel / mess: 0 none, 1 some, 2 a lot. feeder: key in FEEDERS
  var FOODS = [
    { id: 'bos', name: 'Black oil sunflower', url: '/foods/black-oil-sunflower/', cost: '$', squirrel: 2, mess: 2, note: 'The one seed most feeder birds want.' },
    { id: 'hrt', name: 'Sunflower hearts', url: '/foods/sunflower-hearts/', cost: '$$$', squirrel: 2, mess: 0, note: 'Sunflower without the shells. No mess, but it spoils fast.' },
    { id: 'saf', name: 'Safflower', url: '/foods/safflower/', cost: '$$', squirrel: 0, mess: 1, note: 'Cardinals love it; many squirrels and bully birds skip it.' },
    { id: 'nyj', name: 'Nyjer (thistle)', url: '/foods/nyjer/', cost: '$$$', squirrel: 0, mess: 1, note: 'Tiny seed for small finches. Keep it fresh.' },
    { id: 'mil', name: 'White millet', url: '/foods/white-proso-millet/', cost: '$', squirrel: 1, mess: 1, note: 'The top small seed for ground birds.', buyNote: 'A mix with white millet in it' },
    { id: 'pea', name: 'Peanuts', url: '/foods/peanuts/', cost: '$$', squirrel: 2, mess: 1, note: 'Jays, titmice and nuthatches go wild for them.', diy: 'Buy plain, unsalted peanuts, shelled or in the shell', cta: 'Peanut guide' },
    { id: 'crn', name: 'Cracked corn', url: '/foods/cracked-corn/', cost: '$', squirrel: 2, mess: 0, note: 'Cheap extra for doves and quail. Keep it dry.', diy: 'Sold at farm and feed stores. Put out small amounts', cta: 'Cracked corn guide' },
    { id: 'sue', name: 'Suet', url: '/foods/suet/', cost: '$$', squirrel: 1, mess: 0, note: 'High-energy fat for woodpeckers and clingers.' },
    { id: 'mea', name: 'Mealworms', url: '/foods/mealworms/', cost: '$$$', squirrel: 0, mess: 0, note: 'The food that reliably brings bluebirds.' },
    { id: 'nec', name: 'Sugar water', url: '/hummingbirds/hummingbird-nectar-recipe/', cost: '$', squirrel: 0, mess: 0, note: 'For hummingbirds, and orioles too. No red dye.', diy: 'Make it at home: 1 part white sugar to 4 parts water. No dye, no honey', cta: 'See the recipe' },
    { id: 'orj', name: 'Oranges and grape jelly', url: '/birds/how-to-attract-orioles/', cost: '$', squirrel: 1, mess: 0, note: 'Orioles love both. Offer jelly in small amounts.', diy: 'From the grocery store. Halve the oranges, and offer a spoonful of jelly at a time', cta: 'Oriole guide' }
  ];
  var F = {}; FOODS.forEach(function (f) { F[f.id] = f; });
  var ORDER = FOODS.map(function (f) { return f.id; });
  var FEEDERS = {
    tube: { name: 'Tube feeder', url: '/feeders/tube-feeders/' }, hopper: { name: 'Hopper feeder', url: '/feeders/hopper-feeders/' },
    finch: { name: 'Finch feeder', url: '/feeders/finch-feeders/' }, tray: { name: 'Low tray or the ground', url: '/feeders/platform-feeders/' },
    peanut: { name: 'Peanut feeder', url: '/foods/peanuts/' }, suet: { name: 'Suet feeder', url: '/feeders/suet-feeders/' },
    suetup: { name: 'Upside-down suet feeder', url: '/feeders/suet-feeders/' }, worm: { name: 'Mealworm dish', url: '/foods/mealworms/' },
    hum: { name: 'Hummingbird feeder', url: '/hummingbirds/types-of-hummingbird-feeders/' }, oriole: { name: 'Oriole feeder', url: '/birds/how-to-attract-orioles/' }
  };
  // Old links used these bird ids.
  var ALIAS = { chickadee: 'bcchick', nuthatch: 'wbnu', redbellied: 'rbwo' };
  var B = {};
  Object.keys(DATA.birds).forEach(function (k) {
    var d = DATA.birds[k], r = {};
    ORDER.forEach(function (f, i) { r[f] = +d[2][i]; });
    B[k] = { id: k, name: d[0], slug: d[1], url: '/birds/' + d[1] + '/', r: r };
  });
  var P = {};
  DATA.places.forEach(function (p) {
    p.list = p.b ? p.b.split(' ').map(function (x) { var a = x.split(':'); return a[1] ? { id: a[1], s: a[0] } : { id: a[0], s: 'c' }; }) : [];
    P[p.id] = p;
  });

  var BULLY = [
    { id: 'housesparrow', name: 'house sparrows', r: '12002010100' },
    { id: 'starling', name: 'starlings', r: '00000112100' },
    { id: 'grackle', name: 'grackles', r: '12000021000' },
    { id: 'cowbird', name: 'cowbirds', r: '00002010000' }
  ];
  BULLY.forEach(function (b) { var r = {}; ORDER.forEach(function (f, i) { r[f] = +b.r[i]; }); b.r = r; });
  var AVOIDS = [
    { id: 'squirrels', label: 'Squirrels' }, { id: 'bully', label: 'House sparrows and blackbirds' },
    { id: 'starlings', label: 'Starlings' }, { id: 'mess', label: 'Shells and mess' }
  ];
  var SIZES = [{ id: '1', label: 'Just one food', n: 1 }, { id: '3', label: 'Two or three', n: 3 }, { id: 'all', label: 'Whatever it takes', n: 6 }];
  var PRESETS = [
    { label: 'The most birds', birds: ['cardinal', 'bcchick', 'titmouse', 'wbnu', 'goldfinch', 'housefinch', 'downy', 'bluejay', 'dove', 'junco'] },
    { label: 'Cardinals', birds: ['cardinal'] }, { label: 'Goldfinches', birds: ['goldfinch', 'siskin'] },
    { label: 'Woodpeckers', birds: ['downy', 'hairy', 'rbwo'] }, { label: 'Hummingbirds', birds: ['rthu'] },
    { label: 'Orioles', birds: ['balt'] }, { label: 'Bluebirds and wrens', birds: ['bluebird', 'wren'] }
  ];
  var FIX = { sue: 'use an upside-down suet feeder', mil: 'scatter only what birds eat in a day, or skip it', crn: 'feed small amounts, or skip it', hrt: 'try safflower instead', bos: 'switch to safflower if they take over', pea: 'use a caged peanut feeder' };

  // ---------- state ----------
  var state = { mode: 'birds', place: '', birds: [], avoid: [], size: 'all', have: [] };
  var query = '';
  function has(list, id) { return list.indexOf(id) !== -1; }
  function toggle(list, id) { var i = list.indexOf(id); if (i === -1) list.push(id); else list.splice(i, 1); }
  function commonOf(place) { return P[place].list.filter(function (x) { return x.s === 'c'; }).slice(0, 10).map(function (x) { return x.id; }); }
  function readUrl() {
    var q = new URLSearchParams(location.search), list = function (k) { return (q.get(k) || '').split(',').filter(Boolean); };
    if (P[q.get('state')]) state.place = q.get('state');
    list('birds').forEach(function (x) { x = ALIAS[x] || x; if (B[x] && !has(state.birds, x)) state.birds.push(x); });
    if (!q.has('birds') && state.place) state.birds = commonOf(state.place);
    state.avoid = list('avoid').filter(function (x) { return AVOIDS.some(function (a) { return a.id === x; }); });
    if (SIZES.some(function (s) { return s.id === q.get('foods'); })) state.size = q.get('foods');
    state.have = list('have').filter(function (x) { return F[x]; });
    if (q.get('mode') === 'seed') state.mode = 'seed';
  }
  function writeUrl() {
    var q = new URLSearchParams(location.search);
    var set = function (k, v) { v ? q.set(k, v) : q.delete(k); };
    set('state', state.place); set('mode', state.mode === 'seed' ? 'seed' : '');
    set('birds', state.birds.join(','));
    if (state.place && state.mode === 'birds') { if (!state.birds.length && state.place !== 'hawaii') q.set('birds', 'none'); else if (state.birds.join() === commonOf(state.place).join()) q.delete('birds'); } set('avoid', state.avoid.join(','));
    set('foods', state.size === 'all' ? '' : state.size); set('have', state.have.join(','));
    var s = q.toString().replace(/%2C/g, ',');
    try { history.replaceState(null, '', location.pathname + (s ? '?' + s : '')); } catch (e) {}
  }

  // ---------- scoring ----------
  function score(fid) {
    var chosen = state.birds.map(function (id) { return B[id]; }), fit = 0, top = [], eats = [];
    chosen.forEach(function (b) { var v = b.r[fid]; if (v === 2) { fit += 1; top.push(b); } else if (v === 1) { fit += 0.5; eats.push(b); } });
    fit = chosen.length ? fit / chosen.length : 0;
    var f = F[fid], pen = 0, warns = [], load = 0;
    if (has(state.avoid, 'squirrels') && f.squirrel) { pen += f.squirrel * 0.12; warns.push(f.squirrel === 2 ? 'Squirrels love it' : 'Some squirrels eat it'); }
    BULLY.forEach(function (b) { if (has(state.avoid, b.id === 'starling' ? 'starlings' : 'bully')) load += b.r[fid]; });
    if (load) pen += Math.min(load, 4) * 0.15;
    if (has(state.avoid, 'mess') && f.mess) { pen += f.mess * 0.08; warns.push(f.mess === 2 ? 'Leaves shells' : 'Some shells'); }
    var bullies = BULLY.filter(function (b) { return b.r[fid] === 2; });
    return { f: f, fit: fit, pen: pen, score: fit - pen, top: top, eats: eats, warns: warns, bullies: bullies };
  }
  // A short list of foods that gives each bird something it likes.
  function plan(results) {
    var max = SIZES.filter(function (s) { return s.id === state.size; })[0].n, status = {}, picks = [];
    state.birds.forEach(function (id) { status[id] = 0; }); // 0 none, 1 eats it, 2 favorite
    while (picks.length < max) {
      var best = null, bestGain = 0;
      results.forEach(function (r) {
        if (has(picks, r)) return;
        var gain = 0, gets = [];
        state.birds.forEach(function (id) {
          var v = B[id].r[r.f.id], st = status[id];
          if (v === 2 && st < 2) { gain += st === 1 ? 0.65 : 1; gets.push(id); } else if (v === 1 && st === 0) { gain += 0.4; gets.push(id); }
        });
        gain -= r.pen * gets.length;
        // Black oil sunflower is the cheapest bag that suits the most birds, so it wins close calls.
        if (r.f.id === 'bos' && state.birds.length > 3 && !picks.length) gain += 1.2;
        if (gets.length && gain > bestGain) { bestGain = gain; best = { r: r, gets: gets }; }
      });
      if (!best || bestGain < (picks.length ? 0.3 : 0)) break;
      best.r.covers = state.birds.filter(function (id) { return B[id].r[best.r.f.id] === 2 || has(best.gets, id); }); picks.push(best.r);
      best.gets.forEach(function (id) { status[id] = Math.max(status[id], B[id].r[best.r.f.id]); });
    }
    return { picks: picks, missing: state.birds.filter(function (id) { return !status[id]; }) };
  }
  // Fewest feeders for a list of foods. One hopper holds sunflower, hearts and safflower.
  function feedersFor(foods) {
    var out = [], put = function (k, ids) { ids = ids.filter(function (x) { return has(foods, x); }); if (ids.length) out.push({ k: k, foods: ids }); };
    if (has(foods, 'saf') || has(foods, 'hrt')) put('hopper', ['bos', 'saf', 'hrt']); else put('tube', ['bos']);
    put('finch', ['nyj']); put('tray', ['mil', 'crn']); put('peanut', ['pea']); put(has(state.avoid, 'starlings') ? 'suetup' : 'suet', ['sue']);
    put('worm', ['mea']); put('hum', ['nec']); put('oriole', ['orj']);
    return out;
  }

  // ---------- html ----------
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function low(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function join(n) { return n.length < 3 ? n.join(' and ') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; }
  function names(list, max) {
    var n = list.map(function (b) { return b.name; });
    if (max && n.length > max + 1) return n.slice(0, max).join(', ') + ' and ' + (n.length - max) + ' more';
    return join(n);
  }
  function img(b) { return '<img src="/images/birds/thumbs/' + b.slug + '.webp" alt="" width="64" height="36" loading="lazy">'; }
  function birdBtn(id) { var b = B[id]; return '<button type="button" class="sf-bird" aria-pressed="' + has(state.birds, id) + '" data-bird="' + id + '">' + img(b) + '<span>' + esc(b.name) + '</span></button>'; }
  function group(title, ids) { return ids.length ? '<fieldset class="sf-group"><legend>' + esc(title) + '</legend><div class="sf-birds">' + ids.map(birdBtn).join('') + '</div></fieldset>' : ''; }
  function chip(cls, attr, id, label, on) { return '<button type="button" class="' + cls + '" aria-pressed="' + on + '" data-' + attr + '="' + id + '">' + esc(label) + '</button>'; }

  function birdsHtml() {
    var h = '', shown = [];
    if (query) {
      var q = query.toLowerCase();
      shown = Object.keys(B).filter(function (k) { return B[k].name.toLowerCase().indexOf(q) !== -1; }).sort(function (a, b) { return B[a].name < B[b].name ? -1 : 1; });
      return shown.length ? group(shown.length + (shown.length === 1 ? ' match' : ' matches'), shown) : '<p class="sf-hint">No feeder bird by that name. Try part of the name, such as "jay".</p>';
    }
    var secs = [];
    if (state.place) {
      var by = function (s) { return P[state.place].list.filter(function (x) { return x.s === s; }).map(function (x) { return x.id; }); };
      secs = [['Here all year', by('c')], ['Winter visitors', by('w')], ['Spring and summer', by('s')]];
    } else secs = [['Popular feeder birds', DATA.popular]];
    secs.forEach(function (s) { shown = shown.concat(s[1]); });
    h += group('Also picked', state.birds.filter(function (id) { return !has(shown, id); }));
    secs.forEach(function (s) { h += group(s[0], s[1]); });
    return h;
  }
  function presetsHtml() {
    if (state.place) return '<button type="button" class="sf-preset" data-quick="common">Most common</button><button type="button" class="sf-preset" data-quick="winter">Add winter birds</button><button type="button" class="sf-preset" data-quick="summer">Add summer birds</button><button type="button" class="sf-preset" data-quick="none">Clear</button>';
    return PRESETS.map(function (p, i) { return '<button type="button" class="sf-preset" data-preset="' + i + '">' + esc(p.label) + '</button>'; }).join('');
  }
  function step(n, title, id) { return '<div class="sf-step"><span>' + n + '</span><h2' + (id ? ' id="' + id + '"' : '') + '>' + title + '</h2></div>'; }
  function pickPanel() {
    var opts = function (p) { return DATA.places.filter(function (x) { return x.p === p; }).map(function (x) { return '<option value="' + x.id + '"' + (x.id === state.place ? ' selected' : '') + '>' + esc(x.n) + '</option>'; }).join(''); };
    var h = '<div class="sf-modes" role="group" aria-label="What do you want to do?">' +
      '<button type="button" data-mode="birds" aria-pressed="' + (state.mode === 'birds') + '">I want certain birds</button><button type="button" data-mode="seed" aria-pressed="' + (state.mode === 'seed') + '">I already have seed</button></div>' +
      step(1, 'Where do you live?') +
      '<label class="sf-hint" for="sf-place">We\'ll show the birds that visit feeders there.</label><select id="sf-place" class="sf-select"><option value="">Any place (popular birds)</option><optgroup label="United States">' + opts(0) + '</optgroup><optgroup label="Canada">' + opts(1) + '</optgroup></select>';
    if (state.place === 'hawaii') return h;
    if (state.mode === 'seed') return h + step(2, 'What food do you have?') + '<p class="sf-hint">Tap everything in the bag or the cupboard.</p><div class="sf-chips" role="group" aria-label="Foods">' + FOODS.map(function (f) { return chip('sf-pill', 'have', f.id, f.name, has(state.have, f.id)); }).join('') + '</div>';
    return h + step(2, 'Which birds do you want?') +
      '<div class="sf-presets" role="group" aria-label="Shortcuts">' + presetsHtml() + '</div>' +
      '<input type="search" class="sf-search" id="sf-q" placeholder="Find a bird, such as jay" aria-label="Find a bird by name" value="' + esc(query) + '" autocomplete="off">' +
      '<div data-birds>' + birdsHtml() + '</div>' +
      step(3, 'Anything to avoid?') + '<div class="sf-chips" role="group" aria-label="Avoid">' + AVOIDS.map(function (a) { return chip('sf-pill sf-avoid', 'avoid', a.id, a.label, has(state.avoid, a.id)); }).join('') + '</div>' +
      step(4, 'How many foods?') + '<div class="sf-chips" role="group" aria-label="How many foods">' + SIZES.map(function (s) { return chip('sf-pill', 'size', s.id, s.label, state.size === s.id); }).join('') + '</div>' +
      '<div class="sf-tools"><button type="button" class="sf-link" data-act="reset">Start over</button></div>';
  }

  // One row in a buy box: Amazon button when the product has an ID, otherwise our Best page or guide.
  function row(name, why, href, cta, amazon) {
    return '<div class="pick"><div class="pick-main"><strong class="pick-name">' + esc(name) + '</strong><span class="pick-for">' + esc(why) + '</span></div>' +
      '<a class="btn ' + (amazon ? 'btn-orange' : 'btn-outline') + ' pick-btn" href="' + esc(href) + '"' + (amazon ? ' rel="sponsored nofollow noopener" target="_blank"' : '') + '>' + esc(cta) + '</a></div>';
  }
  function product(key, why) { var p = DATA.products[key]; return p.u ? row(p.n, why, p.u, 'Check price on Amazon', 1) : row(p.n, why, p.best, 'Compare options', 0); }
  function seedBox(title, items) { // items: [{id, why}]
    return '<h3 class="sf-sub">' + title + '</h3><div class="buy">' + items.map(function (x) {
      var f = F[x.id];
      return f.diy ? row(f.name, f.diy + '. ' + x.why, f.url, f.cta, 0) : product(f.id, (f.buyNote || f.name) + '. ' + x.why);
    }).join('') + '</div>';
  }
  function feederBox(title, foods) {
    return '<h3 class="sf-sub">' + title + '</h3><div class="buy">' + feedersFor(foods).map(function (x) {
      var held = join(x.foods.map(function (f) { return low(F[f].name); }));
      return product(x.k, FEEDERS[x.k].name + ' for ' + held + (x.k === 'suetup' ? '. Starlings struggle to feed hanging upside down' : x.k === 'tube' || x.k === 'hopper' ? '. Shuts out squirrels by weight' : ''));
    }).join('') + '</div>';
  }
  var DISCLOSE = '<p class="sf-fine">As an Amazon Associate we earn from qualifying purchases. Picks are research-based, not hands-on tests: see <a href="/how-we-choose/">how we choose</a>.</p>';
  function actions() { return '<div class="sf-actions"><button type="button" class="btn btn-blue" data-act="copy">Copy link to this plan</button><button type="button" class="btn btn-outline" data-act="print">Print shopping list</button></div>'; }
  function placeTips() {
    var p = P[state.place]; if (!p) return '';
    return (p.bear ? '<p class="sf-tip">Bears live in parts of ' + esc(p.n) + '. Check <a href="' + p.bear + '">when to take feeders down</a>.</p>' : '') +
      '<p class="sf-tip">See <a href="' + p.u + '">all the backyard birds of ' + esc(p.n) + '</a>, with native plants, nesting months and a free checklist.</p>';
  }
  var HAWAII = '<div class="sf-empty"><p><strong>Hawaii asks people not to feed wild birds</strong>, so there\'s no feeding plan here. Fresh water and native plants help birds more.</p><p><a href="/states/hawaii/">See the backyard birds of Hawaii</a></p></div>';

  function outBirds() {
    if (!state.birds.length) return '<div class="sf-empty"><p><strong>Choose your state or province</strong> and we\'ll pick its most common feeder birds for you. Or tap the birds you want.</p><p>Your plan shows up here: the foods to buy, the feeders to put them in, and which birds each one brings.</p></div>';
    var results = ORDER.map(score).sort(function (a, b) { return b.score - a.score || b.fit - a.fit; });
    var p = plan(results), chosen = state.birds.map(function (id) { return B[id]; }), got = chosen.length - p.missing.length, h = '';
    var foods = p.picks.map(function (r) { return r.f.id; });
    if (!p.picks.length) return '<div class="sf-empty"><p>No common feeder food fits those birds with what you want to avoid. Try removing one of the "avoid" choices.</p></div>';
    h += '<div class="sf-plan"><p class="sf-plan-head">' + (p.picks.length === 1 ? 'One food brings ' : p.picks.length + ' foods bring ') + (got === chosen.length ? (chosen.length === 1 ? 'your bird' : chosen.length === 2 ? 'both your birds' : 'all ' + chosen.length + ' of your birds') : got + ' of your ' + chosen.length + ' birds') + '</p><ol>';
    p.picks.forEach(function (r) {
      var c = r.covers.map(function (id) { return B[id]; });
      var fd = FEEDERS[feedersFor(foods).filter(function (x) { return has(x.foods, r.f.id); })[0].k];
      h += '<li><a class="sf-food" href="' + r.f.url + '">' + esc(r.f.name) + '</a><span class="sf-feeder">in: <a href="' + fd.url + '">' + esc(low(fd.name)) + '</a></span>' +
        '<span class="sf-faces" aria-hidden="true">' + c.slice(0, 6).map(img).join('') + '</span><span class="sf-for">for ' + esc(names(c)) + '</span></li>';
    });
    h += '</ol>';
    if (p.missing.length) h += '<p class="sf-miss">Not covered: ' + esc(names(p.missing.map(function (id) { return B[id]; }))) + (state.size === 'all' ? '. Try removing one of the "avoid" choices.' : '. Choose "Whatever it takes" to add foods for them.') + '</p>';
    var warn = [];
    p.picks.forEach(function (r) {
      var bs = r.bullies.filter(function (b) { return has(state.avoid, b.id === 'starling' ? 'starlings' : 'bully'); });
      if (bs.length && !(r.f.id === 'sue' && has(state.avoid, 'starlings'))) warn.push(r.f.name + ' can also attract ' + join(bs.map(function (b) { return b.name; })) + (FIX[r.f.id] ? ': ' + FIX[r.f.id] : ''));
    });
    if (warn.length) h += '<p class="sf-tip">Heads up: ' + esc(warn.join('; ')) + '.</p>';
    if (has(state.avoid, 'squirrels')) h += '<p class="sf-tip">Squirrel tip: hang feeders 8 to 10 feet from trees and fences, with a <a href="/feeders/bird-feeder-baffles/">baffle</a> on the pole.</p>';
    if (has(foods, 'nec') && P[state.place] && P[state.place].hum) h += '<p class="sf-tip">Hummingbird season in ' + esc(P[state.place].n) + ': ' + esc(P[state.place].hum) + '.</p>';
    h += '</div>';
    h += seedBox('Seeds and foods to buy', p.picks.map(function (r) { return { id: r.f.id, why: 'For ' + names(r.covers.map(function (id) { return B[id]; }), 3) }; }));
    h += feederBox('Feeders to buy', foods) + DISCLOSE + placeTips() + actions();
    h += '<details class="sf-more"><summary>Compare every food for your birds</summary><div class="sf-foods">';
    results.forEach(function (r, i) {
      var pct = Math.round(r.fit * 100), dim = !r.top.length && !r.eats.length;
      if (dim) return;
      h += '<article class="sf-card"><div class="sf-card-top"><a href="' + r.f.url + '"><strong>' + esc(r.f.name) + '</strong></a>' + (i === 0 ? '<span class="sf-badge">Best match</span>' : '') + '<span class="sf-cost" title="Rough cost compared with other foods">' + r.f.cost + '</span></div>' +
        '<div class="sf-bar" role="img" aria-label="' + pct + '% match"><b style="width:' + pct + '%"></b></div><p class="sf-note">' + esc(r.f.note) + '</p>' +
        (r.top.length ? '<p class="sf-line"><span class="sf-k sf-k-top">Favorite of</span> ' + esc(names(r.top)) + '</p>' : '') + (r.eats.length ? '<p class="sf-line"><span class="sf-k">Also eaten by</span> ' + esc(names(r.eats)) + '</p>' : '') +
        ((r.warns.length || r.bullies.length) ? '<p class="sf-warns">' + r.warns.concat(r.bullies.length ? ['Draws ' + join(r.bullies.map(function (b) { return b.name; }))] : []).map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('') + '</p>' : '') + '</article>';
    });
    h += '</div></details><details class="sf-more"><summary>See what each bird eats</summary><div class="sf-table"><table><thead><tr><th>Bird</th><th>Favorite foods</th><th>Also eats</th></tr></thead><tbody>';
    chosen.forEach(function (b) {
      var by = function (v) { return ORDER.filter(function (k) { return b.r[k] === v; }).map(function (k) { return '<a href="' + F[k].url + '">' + esc(F[k].name) + '</a>'; }).join(', ') || '—'; };
      h += '<tr><td><a href="' + b.url + '">' + esc(b.name) + '</a></td><td>' + by(2) + '</td><td>' + by(1) + '</td></tr>';
    });
    return h + '</tbody></table></div></details>';
  }

  function outSeed() {
    if (!state.have.length) return '<div class="sf-empty"><p><strong>Tap the food you already have.</strong> You\'ll see which birds it can bring, the feeder it needs, and the one food to add next.</p></div>';
    var pool = (state.place ? P[state.place].list.map(function (x) { return x.id; }) : Object.keys(B)).map(function (id) { return B[id]; });
    var bestOf = function (b, foods) { return foods.reduce(function (m, f) { return Math.max(m, b.r[f]); }, 0); };
    var top = pool.filter(function (b) { return bestOf(b, state.have) === 2; }), also = pool.filter(function (b) { return bestOf(b, state.have) === 1; });
    var where = state.place ? ' in ' + esc(P[state.place].n) : '';
    var faces = function (list) { return '<div class="sf-birds sf-static">' + list.slice(0, 18).map(function (b) { return '<a class="sf-bird" href="' + b.url + '">' + img(b) + '<span>' + esc(b.name) + '</span></a>'; }).join('') + '</div>' + (list.length > 18 ? '<p class="sf-hint">And ' + (list.length - 18) + ' more. Choose your state to narrow it down.</p>' : ''); };
    var h = '<div class="sf-plan"><p class="sf-plan-head">' + esc(join(state.have.map(function (f, i) { return i ? low(F[f].name) : F[f].name; }))) + ' can bring ' + (top.length + also.length) + ' kinds of birds' + where + '</p>';
    if (top.length) h += '<p class="sf-k sf-k-top">A favorite of</p>' + faces(top);
    if (also.length) h += '<p class="sf-k">Also eaten by</p>' + faces(also);
    h += '</div>';
    var next = null, gain = 0;
    ORDER.forEach(function (f) {
      if (has(state.have, f)) return;
      var add = pool.filter(function (b) { return b.r[f] === 2 && bestOf(b, state.have) < 2; });
      if (add.length > gain) { gain = add.length; next = { id: f, add: add }; }
    });
    if (next) h += seedBox('Add this next', [{ id: next.id, why: 'Brings in ' + names(next.add, 3) }]);
    return h + feederBox('Feeders for the food you have', state.have) + DISCLOSE + placeTips() + actions();
  }
  function outHtml() { return state.place === 'hawaii' ? HAWAII : state.mode === 'seed' ? outSeed() : outBirds(); }
  function outTitle() { return state.mode === 'seed' ? 'Birds you can expect' : 'Your feeding plan'; }

  // ---------- render ----------
  readUrl();
  root.innerHTML = '<div class="sf-grid"><section class="sf-panel sf-pick" aria-label="Your choices" data-pick>' + pickPanel() + '</section>' +
    '<section class="sf-panel sf-out" aria-labelledby="sf-h3"><h2 class="sf-out-title" id="sf-h3" data-title>' + outTitle() + '</h2><p class="sf-live" aria-live="polite" data-live></p><div data-out>' + outHtml() + '</div></section></div>' +
    '<button type="button" class="sf-jump" data-act="jump" hidden>See your plan</button>';
  if (!root.querySelector) return; // build-time prerender stops here

  var $ = function (s) { return root.querySelector(s); };
  var out = $('[data-out]'), jump = $('.sf-jump'), planVisible = false;
  function syncJump() {
    var n = state.mode === 'seed' ? state.have.length : state.birds.length;
    jump.hidden = !(n && !planVisible && window.innerWidth <= 900);
    jump.textContent = state.mode === 'seed' ? 'See your birds ↓' : 'See your plan for ' + n + ' bird' + (n === 1 ? '' : 's') + ' ↓';
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { planVisible = es[0].isIntersecting || es[0].boundingClientRect.top < 0; syncJump(); }).observe(out);
  window.addEventListener('resize', syncJump);

  function update(full) {
    writeUrl();
    if (full) $('[data-pick]').innerHTML = pickPanel();
    else {
      root.querySelectorAll('[data-bird]').forEach(function (b) { b.setAttribute('aria-pressed', has(state.birds, b.dataset.bird)); });
      root.querySelectorAll('[data-avoid]').forEach(function (b) { b.setAttribute('aria-pressed', has(state.avoid, b.dataset.avoid)); });
      root.querySelectorAll('[data-have]').forEach(function (b) { b.setAttribute('aria-pressed', has(state.have, b.dataset.have)); });
      root.querySelectorAll('[data-size]').forEach(function (b) { b.setAttribute('aria-pressed', state.size === b.dataset.size); });
    }
    $('[data-title]').textContent = outTitle();
    out.innerHTML = outHtml();
    var head = out.querySelector('.sf-plan-head'); $('[data-live]').textContent = head ? head.textContent : '';
    syncJump();
  }
  function toOut() { if (window.innerWidth <= 900) $('.sf-out').scrollIntoView({ behavior: 'smooth', block: 'start' }); }

  root.addEventListener('change', function (e) {
    if (e.target.id !== 'sf-place') return;
    state.place = e.target.value; query = '';
    state.birds = state.place ? commonOf(state.place) : [];
    update(true); $('#sf-place').focus();
  });
  root.addEventListener('input', function (e) { if (e.target.id === 'sf-q') { query = e.target.value.trim(); $('[data-birds]').innerHTML = birdsHtml(); } });
  root.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t || !root.contains(t)) return;
    var d = t.dataset;
    if (d.bird) { toggle(state.birds, d.bird); update(); }
    else if (d.avoid) { toggle(state.avoid, d.avoid); update(); }
    else if (d.have) { toggle(state.have, d.have); update(); }
    else if (d.size) { state.size = d.size; update(); }
    else if (d.mode) { if (state.mode !== d.mode) { state.mode = d.mode; update(true); $('[data-mode="' + d.mode + '"]').focus(); } }
    else if (d.preset) { state.birds = PRESETS[+d.preset].birds.slice(); query = ''; $('#sf-q').value = ''; $('[data-birds]').innerHTML = birdsHtml(); update(); toOut(); }
    else if (d.quick) {
      var add = function (s) { P[state.place].list.forEach(function (x) { if (x.s === s && !has(state.birds, x.id)) state.birds.push(x.id); }); };
      if (d.quick === 'common') state.birds = commonOf(state.place); else if (d.quick === 'none') state.birds = []; else add(d.quick === 'winter' ? 'w' : 's');
      query = ''; $('#sf-q').value = ''; $('[data-birds]').innerHTML = birdsHtml(); update();
    }
    else if (d.act === 'reset') { state.birds = []; state.avoid = []; state.have = []; state.place = ''; state.size = 'all'; query = ''; update(true); $('#sf-place').focus(); }
    else if (d.act === 'print') window.print();
    else if (d.act === 'jump') $('.sf-out').scrollIntoView({ behavior: 'smooth', block: 'start' });
    else if (d.act === 'copy') {
      var url = location.href, done = function () { t.textContent = 'Link copied'; setTimeout(function () { t.textContent = 'Copy link to this plan'; }, 2000); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { window.prompt('Copy this link:', url); });
      else window.prompt('Copy this link:', url);
    }
  });
  syncJump();
})();
