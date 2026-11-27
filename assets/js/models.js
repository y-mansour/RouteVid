/* RouteVid project page: other models. The prompt above a synced 2×2 grid (RouteVid at its rate, the released models at
   16 fps), the notes under it, prompt chips grouped by what the baselines miss, the "Which one follows the prompt?"
   game, and each model on its own as one contact sheet: a row per model, a column per prompt, scrolling together. */
(function () {
  'use strict';
  var RV = window.RV || (window.RV = {}), C = RV.content;
  if (!C) return;
  var U = RV.util, h = U.h, $ = U.$, $$ = U.$$;
  var SEC = C.sections.models;
  var G = SEC.game || {};

  RV.sections.push(function models() {
    var host = $('#models-grid');
    if (!host) return;
    var order = SEC.grid.order;
    var groups = SEC.grid.groups.map(function (g) {
      return { title: g.title, slugs: g.slugs.filter(function (slug) {
        var ok = RV.has(slug, order);
        if (!ok) U.hiddenExample('models', slug, 'a model view is missing');
        return ok;
      }) };
    }).filter(function (g) { return g.slugs.length; });
    var all = [];
    groups.forEach(function (g) { all = all.concat(g.slugs); });
    if (!all.length) { reels(); return; }
    var mqPhone = matchMedia('(max-width: 45em), (max-height: 31.25em) and (orientation: landscape)');
    var compare = 'self_forcing';
    var cur = all.indexOf(SEC.grid.default) >= 0 ? SEC.grid.default : all[0];
    function slotsFor(slug) { return order.map(function (v) { return { slug: slug, view: v, fixed: v === 'rv' ? null : 16 }; }); }
    var game = { on: false, picked: false, score: 0, rounds: 0 };

    /* top bar: the game's call to action and, on phones, the model to compare with */
    var top = h('div', { class: 'models-top' });
    host.appendChild(top);
    var gameBtn = h('button', { type: 'button', class: 'btn game-cta', 'aria-pressed': 'false' },
      [U.icon('shuffle'), h('span', { class: 'gc-t' }, G.cta), h('span', { class: 'gc-score', hidden: true })]);
    top.appendChild(gameBtn);
    var pick = h('select', { class: 'sel-compare', 'aria-label': 'Compare RouteVid with' });
    order.filter(function (v) { return v !== 'rv'; }).forEach(function (v) { pick.appendChild(h('option', { value: v }, RV.pickLabel(v))); });
    var pickField = h('label', { class: 'field field-compare field-visible mg-pick' }, [h('span', { class: 'field-label' }, 'Compare RouteVid with'), pick]);
    top.appendChild(pickField);
    var gameBar = h('div', { class: 'game-bar', hidden: true, 'aria-live': 'polite' });
    host.appendChild(gameBar);

    /* the prompt sits right above the videos it describes */
    var switchHint = h('p', { class: 'switch-hint', hidden: true }, SEC.switchHint);
    var promptBox = h('div', { class: 'ex-prompt models-prompt' });
    var meta = h('div', { class: 'ex-meta' });
    host.appendChild(h('div', { class: 'models-head' }, [switchHint, promptBox, meta]));
    var stageHost = h('div', { class: 'models-player' });
    host.appendChild(stageHost);
    function placePick() {
      if (mqPhone.matches) stageHost.parentNode.insertBefore(pickField, stageHost);
      else top.appendChild(pickField);
    }
    placePick();
    /* still-frame prompts: a long exposure of each model (the mean of its 81 generated frames) */
    var LEG = (C.sections.experts && C.sections.experts.legends) || {};
    var expLeg = h('span', { class: 'lens-legend', hidden: true }, LEG.exposure || '');
    var player = new RV.Player({
      id: 'models-player', root: stageHost, mode: mqPhone.matches ? 'side' : 'grid', modes: ['grid', 'side'], modeSeg: false,
      rate: SEC.rate || 64, speed: 1, startAt: RV.leadIn(cur),
      tileRates: true, rateSelect: false, longLabels: true, labels: false, moment: RV.ex(cur).moment, lazyInactive: true,
      active: mqPhone.matches ? [0, order.indexOf(compare)] : null,
      slots: slotsFor(cur), label: 'RouteVid, Self Forcing, Causal Forcing and LongLive from the same initial noise',
      onRate: function () { if (!game.on) syncHash(); },
      lensSeg: [['exposure', 'Long exposure', 'E'], ['video', 'Video']],
      onLensView: function (p, name, user) { expLeg.hidden = name !== 'exposure'; if (user) lensChosen = true; },
      onKey: function (e) {
        if (game.on && !game.picked && /^[1-4]$/.test(e.key)) { var t = tilesInOrder()[+e.key - 1]; if (t) choose(t); return true; }
        return false;
      }
    });
    RV.modelsPlayer = player;
    /* the game's 2×2 needs four decoders, more than a phone's budget of two, so it plays only while the player counts as
       started by the visitor; Pause motion clears that mark on every player, so playing again restores it here (unless
       the visitor paused this player) */
    document.addEventListener('rv:motion', function () {
      if (RV.motion.animate() && game.on && !player.userPaused) { player.userStarted = Date.now(); RV.sched.update(true); }
    });
    var lensSegEl = player.lensSegBtns ? player.lensSegBtns.video.parentNode : null, wasStill = false;
    var exDefault = SEC.grid.exposureDefault || [], lensChosen = false;
    function lensFor(slug) {
      if (!lensSegEl) return;
      var still = !game.on && RV.isStill(slug) && !!RV.lenses && RV.lenses.hasExposure(slug, order);
      lensSegEl.hidden = !still;
      var want = still ? (lensChosen && wasStill && player.lensView ? player.lensView : (exDefault.indexOf(slug) >= 0 ? 'exposure' : 'video')) : 'video';
      wasStill = still;
      if (player.lensView !== want) player.setLensView(want, false);
      else expLeg.hidden = want !== 'exposure';
    }
    var notesBox = h('div', { class: 'ex-notes-wrap models-notes' });
    player.el.insertBefore(notesBox, player.tr || null);
    var chips = h('div', { class: 'mg-chips' });
    host.appendChild(chips);

    function layoutFor() {
      player.el.classList.toggle('game-grid', game.on);
      paintNotes();
      if (game.on) { player.setMode('grid'); player.setActive(null); return; }
      if (mqPhone.matches) { player.setMode('side'); player.setActive([0, order.indexOf(compare)]); }
      else { player.setMode('grid'); player.setActive(null); }
    }
    /* the notes under the videos; on phones RouteVid plays beside one released model, and the gray note names it (the
       2×2 keeps "Baselines:") */
    function paintNotes() {
      var vm = (RV.ex(cur).notes && RV.ex(cur).notes.vsModels) || {}, one = mqPhone.matches && !game.on ? compare : null;
      notesBox.innerHTML = '';
      notesBox.appendChild(RV.notesRow(U.ownedNote('blue', vm.rv, 'left', 'RouteVid'),
        U.ownedNote('gray', vm.baselines, 'right', one ? RV.pickLabel(one) : null)));
    }
    pick.addEventListener('change', function () { compare = pick.value; layoutFor(); });
    if (mqPhone.addEventListener) mqPhone.addEventListener('change', function () { layoutFor(); placePick(); });

    var chipBtns = {};
    /* flip the style word: the scene's other words keep the chip of the scene pressed */
    var switches = SEC.grid.switch || [];
    function chipOf(slug) {
      if (chipBtns[slug]) return slug;
      var sc = RV.sceneOf(switches, slug, order);
      return sc ? sc.options.map(function (o) { return o[1]; }).filter(function (x) { return !!chipBtns[x]; })[0] || null : null;
    }
    var MINI = (RV.extras && RV.extras.minis) || {};
    chips.classList.toggle('has-minis', Object.keys(MINI).length > 0);
    if (SEC.railHint) chips.appendChild(h('p', { class: 'lens-legend mg-hint' }, SEC.railHint));
    var rails = [groups.slice(0, 1), groups.slice(1)].filter(function (gs) { return gs.length; });
    rails.forEach(function (gs) {
      var mixed = gs.length > 1;
      var row = h('div', { class: 'mg-group' + (mixed ? ' mg-mixed' : ''), role: 'group', 'aria-label': gs.map(function (g) { return g.title; }).join(', ') },
        h('span', { class: 'mg-title' }, mixed ? (SEC.railMore || 'Objects, still, motion') : gs[0].title));
      var rail = h('div', { class: 'mg-rail' });
      row.appendChild(rail);
      gs.forEach(function (g) {
        if (mixed) rail.appendChild(h('span', { class: 'mg-div', 'aria-hidden': 'true' }, g.title));
        g.slugs.forEach(function (slug) {
          var ex = RV.ex(slug), mi = MINI[slug];
          var b = h('button', { type: 'button', class: 'ex-chip mini-chip', 'aria-pressed': 'false', 'aria-label': (mixed ? g.title + ': ' : '') + ex.chip, 'data-pre': mixed ? g.title + ': ' : '' }, [
            mi ? h('span', { class: 'mini-img', 'aria-hidden': 'true' }, h('img', { src: RV.url(mi.src, mi.sha8), alt: '', width: String(mi.w), height: String(mi.h), loading: 'lazy', decoding: 'async' })) : null,
            h('span', { class: 'ex-chip-text' }, ex.chip)]);
          b.addEventListener('click', function () { select(slug, true); showStage(); });
          b.addEventListener('pointerenter', function () { RV.preloadPosters(slug, ['rv', 'self_forcing']); });
          chipBtns[slug] = b;
          rail.appendChild(b);
        });
      });
      var by = function (d) { rail.scrollBy({ left: d * Math.max(200, rail.clientWidth * 0.8), behavior: RV.motion.animate() ? 'smooth' : 'auto' }); };
      var prev = h('button', { type: 'button', class: 'tbtn mg-prev', 'aria-label': 'Scroll these prompts left' }, U.icon('prev'));
      var next = h('button', { type: 'button', class: 'tbtn mg-next', 'aria-label': 'Scroll these prompts right' }, U.icon('next'));
      prev.addEventListener('click', function () { by(-1); });
      next.addEventListener('click', function () { by(1); });
      var arrows = h('span', { class: 'mg-arrows' }, [prev, next]);
      row.appendChild(arrows);
      var ends = function () {
        var max = rail.scrollWidth - rail.clientWidth;
        arrows.hidden = max <= 4;
        prev.disabled = rail.scrollLeft <= 2;
        next.disabled = rail.scrollLeft >= max - 2;
      };
      rail.addEventListener('scroll', U.debounce(ends, 60), { passive: true });
      if (window.ResizeObserver) new ResizeObserver(U.debounce(ends, 80)).observe(rail);
      setTimeout(ends, 0);
      chips.appendChild(row);
    });

    /* the pressed chip names what plays: on another style word of its scene it takes that word's text and mini sheet */
    function relabel(c, slug) {
      Object.keys(chipBtns).forEach(function (k) {
        var b = chipBtns[k], sl = k === c ? slug : k, ex = RV.ex(sl), mi = MINI[sl] || MINI[k];
        var t = b.querySelector('.ex-chip-text'), im = b.querySelector('.mini-img img');
        if (t.textContent !== ex.chip) t.textContent = ex.chip;
        b.setAttribute('aria-label', (b.getAttribute('data-pre') || '') + ex.chip);
        if (im && mi) { var u = RV.url(mi.src, mi.sha8); if (im.getAttribute('src') !== u) im.setAttribute('src', u); }
      });
    }
    function pressChip(slug) {
      var c = chipOf(slug);
      Object.keys(chipBtns).forEach(function (k) { chipBtns[k].setAttribute('aria-pressed', String(k === c)); });
      relabel(c, slug);
      return c;
    }
    function select(slug, user, keepTime) {
      cur = slug;
      var c = pressChip(slug);
      player.show(slotsFor(slug), keepTime ? { keepTime: true, moment: RV.ex(slug).moment } : { keepTime: false, startAt: RV.leadIn(slug), moment: RV.ex(slug).moment });
      if (c && chipBtns[c]) U.revealX(chipBtns[c]);
      render(slug);
      lensFor(slug);
      if (game.on) newRound();
      if (user) syncHash();
    }
    /* the rail sits below the 2×2: a pick there brings the prompt and the four videos back under the sticky bar when
       they are above it */
    function showStage() {
      var off = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar')) || 52) + 10;
      var top = promptBox.parentNode.getBoundingClientRect().top;
      if (top < off) window.scrollTo({ top: window.scrollY + top - off, behavior: RV.motion.animate() ? 'smooth' : 'auto' });
    }
    function syncHash() { RV.hash.set(['models', cur], { r: player.rate !== 64 ? player.rate : null }); }
    function render(slug) {
      var ex = RV.ex(slug);
      var scene = RV.sceneOf(switches, slug, order);
      promptBox.innerHTML = '';
      promptBox.appendChild(scene ? RV.switchPrompt(slug, scene, function (s2, j, byKey) {
        select(s2, true, true);
        if (byKey) { var nb = promptBox.querySelectorAll('.sw-opt')[j]; if (nb) nb.focus(); }
      }, ['rv', 'self_forcing']) : U.prompt(slug));
      switchHint.hidden = !scene;
      paintNotes();
      meta.innerHTML = '';
      if (ex.route) meta.appendChild(U.chip(ex.expert, ex.route));
      meta.appendChild(U.noiseTag(scene ? SEC.switchNote : 'Same initial noise for all four'));
      meta.appendChild(h('span', { class: 'lens-legend mg-16' }, 'The released models generate 16 fps.'));
      meta.appendChild(expLeg);
    }

    /* the game: tiles shuffled (also in reading order), names, notes and rates hidden until a pick; RouteVid plays its
       generated 16 fps frames, like the released models */
    function tilesInOrder() { return $$('.tile', player.stage).filter(function (t) { return !t.hidden; }); }
    /* the game's prompts leave out the still-frame ones: their difference needs the long exposure, which the game turns off */
    var gameList = all.filter(function (sl) { return !RV.isStill(sl); });
    function nextRound(from) {
      var i = all.indexOf(from);
      for (var n = 1; n <= all.length; n++) { var sl = all[(i + n) % all.length]; if (gameList.indexOf(sl) >= 0) return sl; }
      return from;
    }
    function newRound() {
      game.picked = false;
      player.el.classList.add('game-on');
      player.el.classList.remove('game-revealed');
      var tiles = player.slots.map(function (s) { return s.tile; });
      for (var i = tiles.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = tiles[i]; tiles[i] = tiles[j]; tiles[j] = t; }
      tiles.forEach(function (t) { player.stage.insertBefore(t, player.bigBtn); t.classList.remove('picked', 'is-answer'); });
      tilesInOrder().forEach(function (t, i) {
        var old = t.querySelector('.pick-btn'); if (old) old.parentNode.removeChild(old);
        var fr = t.querySelector('.frame'); if (fr) fr.setAttribute('aria-label', 'Video ' + (i + 1));
        t.style.setProperty('--stagger', String(i));
        var b = h('button', { type: 'button', class: 'pick-btn', 'aria-label': 'Pick video ' + (i + 1) }, h('span', null, String(i + 1)));
        b.addEventListener('click', function (e) { e.stopPropagation(); choose(t); });
        t.appendChild(b);
      });
      gameBar.hidden = false;
      gameBar.innerHTML = '';
      gameBar.appendChild(h('span', null, G.ask + (matchMedia('(pointer: fine)').matches ? ' Keys 1 to 4.' : '')));
      if (game.rounds) gameBar.appendChild(h('span', { class: 'game-score' }, game.score + ' of ' + game.rounds));
      notesBox.hidden = true;
      meta.hidden = true;
    }
    function choose(tile) {
      if (game.picked) return;
      game.picked = true;
      game.rounds++;
      var rvTile = player.slots[0].tile;
      var ok = tile === rvTile;
      if (ok) game.score++;
      tile.classList.add('picked');
      rvTile.classList.add('is-answer');
      player.el.classList.add('game-revealed');
      player.refreshChrome();
      notesBox.hidden = false;
      meta.hidden = false;
      gameBar.innerHTML = '';
      var pickedName = RV.label(player.slots.filter(function (s2) { return s2.tile === tile; })[0].d.view, 16, true);
      var rvPos = tilesInOrder().indexOf(rvTile) + 1;
      var missT = (G.miss || 'RouteVid is the one ringed in blue.').replace('the one ringed', 'video ' + rvPos + ', ringed');
      gameBar.appendChild(h('span', { class: 'game-result ' + (ok ? 'ok' : 'miss') },
        ok ? G.right : (G.picked || 'You picked {model}.').replace('{model}', pickedName) + ' ' + missT));
      if (game.rounds % 5 === 0) gameBar.appendChild(h('span', { class: 'game-summary' }, (G.summary || '{n} of {m} found').replace('{n}', game.score).replace('{m}', game.rounds)));
      else gameBar.appendChild(h('span', { class: 'game-score' }, game.score + ' of ' + game.rounds));
      var next = h('button', { type: 'button', class: 'btn game-next' }, [G.next, U.icon('next')]);
      next.addEventListener('click', function () { select(nextRound(chipOf(cur) || cur), true); });
      gameBar.appendChild(next);
      next.focus();
      scoreLabel();
    }
    function scoreLabel() {
      var sc = gameBtn.querySelector('.gc-score');
      sc.hidden = !game.on || !game.rounds;
      sc.textContent = game.score + ' / ' + game.rounds;
      gameBtn.querySelector('.gc-t').textContent = game.on ? G.stop : G.cta;
    }
    gameBtn.addEventListener('click', function () {
      game.on = !game.on;
      gameBtn.setAttribute('aria-pressed', String(game.on));
      host.classList.toggle('is-game', game.on);
      if (game.on) {
        game.prevRate = player.rate;
        player.prefRate = 16;
        player.setRate(16, true);
        layoutFor();
        if (RV.isStill(cur) && gameList.length) {
          cur = nextRound(chipOf(cur) || cur);
          pressChip(cur);
          player.show(slotsFor(cur), { keepTime: false, startAt: RV.leadIn(cur), moment: RV.ex(cur).moment });
          render(cur);
          syncHash();
        }
        lensFor(cur);
        player.userPaused = false; player.userStarted = Date.now();
        newRound();
        RV.sched.update(true);
        /* the instruction, the prompt and the four candidates in view at once, below the sticky bar */
        setTimeout(function () {
          var bar = document.getElementById('routebar'), off = (bar ? bar.getBoundingClientRect().height : 52) + 10;
          var gr = gameBar.getBoundingClientRect();
          if (gr.top < off || player.el.getBoundingClientRect().bottom > window.innerHeight) {
            window.scrollTo({ top: window.scrollY + gr.top - off, behavior: RV.motion.animate() ? 'smooth' : 'auto' });
          }
          gameBar.setAttribute('tabindex', '-1');
          try { gameBar.focus({ preventScroll: true }); } catch (e) { gameBar.focus(); }
        }, 60);
      } else {
        player.el.classList.remove('game-on', 'game-revealed');
        player.slots.forEach(function (s) { player.stage.insertBefore(s.tile, player.bigBtn); var b = s.tile.querySelector('.pick-btn'); if (b) b.parentNode.removeChild(b); s.tile.classList.remove('picked', 'is-answer'); });
        gameBar.hidden = true;
        notesBox.hidden = false;
        meta.hidden = false;
        player.prefRate = game.prevRate || 64;
        player.setRate(player.prefRate, true);
        layoutFor();
        lensFor(cur);
        player.refreshChrome();
      }
      scoreLabel();
    });
    select(cur, false);
    RV.modelsGo = function (slug, q) {
      if (!(all.indexOf(slug) >= 0 || chipOf(slug))) { syncHash(); return false; }
      select(slug, false);
      if (q && RV.validRate(q.r) && !game.on) { player.prefRate = +q.r; player.setRate(+q.r); }
      return true;
    };
    reels();
  });

  /* each model on its own: one contact sheet, a row per model and a column per prompt, in a single horizontal
     scroller (so the four rows always line up and move together); only the tiles in view play */
  function reels() {
    var host = $('#models-gallery');
    if (!host) return;
    var M = SEC.gallery;
    var models = M.tabs;
    var items = M.shared.map(function (s) { return { slug: s, shared: true }; })
      .concat(M.rvAndBaseOnly.map(function (s) { return { slug: s, shared: false }; }))
      .filter(function (it) { return !!RV.ex(it.slug) && !!RV.clip(it.slug, 'rv'); });
    var wrap = h('div', { class: 'reels-wrap' });
    var sc = h('div', { class: 'reels', role: 'region', 'aria-label': 'Each model on its own: one row per model, one column per prompt. Arrow keys move between videos.' });
    sc.style.setProperty('--cols', String(items.length));
    sc.appendChild(h('div', { class: 'reel-corner', 'aria-hidden': 'true' }));
    items.forEach(function (it, ci) {
      sc.appendChild(h('div', { class: 'reel-prompt', 'data-col': String(ci) }, U.prompt(it.slug, { cls: 'prompt-small', short: true })));
    });
    models.forEach(function (v) {
      sc.appendChild(h('div', { class: 'reel-name reel-name-' + v }, [h('span', null, RV.label(v, 16, true))]));
      items.forEach(function (it, ci) {
        var cell = h('div', { class: 'reel-cell reel-' + v, 'data-col': String(ci) });
        var c = RV.clip(it.slug, v);
        if (c && c.thumb) {
          var btn = RV.thumbTile(it.slug, v, { ariaFull: RV.label(v, 16, true) + ': ' + RV.ex(it.slug).prompt.replace(/\.\s*$/, '') + '. Compare the models', open: function (b) {
            if (it.shared && RV.has(it.slug, SEC.grid.order)) RV.lightbox.open(RV.modelsSpec(it.slug), b);
            else if (RV.has(it.slug, ['rv', 'base'])) RV.lightbox.open({ slug: it.slug, views: ['rv', 'base'], models: true }, b);
            else RV.lightbox.open({ slug: it.slug, views: ['rv'] }, b);
          } });
          if (btn) cell.appendChild(btn);
        } else cell.appendChild(h('span', { class: 'reel-none' }, 'RouteVid and our base model only'));
        sc.appendChild(cell);
      });
    });
    var prev = h('button', { type: 'button', class: 'tbtn reel-prev', 'aria-label': 'Scroll the prompts left' }, U.icon('prev'));
    var next = h('button', { type: 'button', class: 'tbtn reel-next', 'aria-label': 'Scroll the prompts right' }, U.icon('next'));
    var by = function (d) { sc.scrollBy({ left: d * Math.max(240, sc.clientWidth * 0.7), behavior: RV.motion.animate() ? 'smooth' : 'auto' }); };
    prev.addEventListener('click', function () { by(-1); });
    next.addEventListener('click', function () { by(1); });
    wrap.appendChild(sc);
    host.appendChild(wrap);
    host.appendChild(h('div', { class: 'reel-ctl' }, [prev, next, h('span', { class: 'lens-legend' }, 'RouteVid in its default mode (64 fps); the released models at their 16 fps. Same initial noise in every column.')]));
    sc.addEventListener('scroll', U.debounce(function () { RV.sched.update(); }, 80), { passive: true });
    var grid = models.map(function (v) {
      return items.map(function (it, ci) { return sc.querySelector('.reel-' + v + '[data-col="' + ci + '"] .thumb'); });
    });
    var flat = [];
    grid.forEach(function (row) { row.forEach(function (b) { if (b) { b.tabIndex = -1; flat.push(b); } }); });
    if (flat[0]) flat[0].tabIndex = 0;
    sc.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0], Home: [0, -1e3], End: [0, 1e3] }[e.key];
      if (!d) return;
      var r0 = -1, c0 = -1;
      grid.forEach(function (row, r) { var c = row.indexOf(document.activeElement); if (c >= 0) { r0 = r; c0 = c; } });
      if (r0 < 0) return;
      e.preventDefault();
      var r = U.clamp(r0 + d[0], 0, grid.length - 1), c = U.clamp(c0 + d[1], 0, items.length - 1), step = d[1] > 0 ? 1 : d[1] < 0 ? -1 : 0;
      var b = grid[r][c];
      while (!b && step && c > 0 && c < items.length - 1) { c += step; b = grid[r][c]; }
      if (!b) for (var rr = 0; rr < grid.length && !b; rr++) b = grid[rr][c];
      if (!b) return;
      flat.forEach(function (x) { x.tabIndex = -1; });
      b.tabIndex = 0;
      b.focus();
    });
    /* hovering or focusing a column brings its four models forward and dims the other columns */
    var hcol = null;
    function colOn(c) {
      if (c === hcol) return;
      hcol = c;
      sc.classList.toggle('has-col', c != null);
      Array.prototype.forEach.call(sc.querySelectorAll('[data-col]'), function (el) { el.classList.toggle('is-col', el.getAttribute('data-col') === c); });
    }
    var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
    sc.addEventListener('pointerover', function (e) { if (!fine) return; var c = e.target.closest && e.target.closest('[data-col]'); colOn(c ? c.getAttribute('data-col') : null); });
    sc.addEventListener('pointerleave', function () { colOn(null); });
    sc.addEventListener('focusin', function (e) { var c = e.target.closest && e.target.closest('[data-col]'); colOn(c ? c.getAttribute('data-col') : null); });
    sc.addEventListener('focusout', function (e) { if (!sc.contains(e.relatedTarget)) colOn(null); });
  }
})();
