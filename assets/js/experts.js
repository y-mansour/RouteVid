/* RouteVid project page: experts vs base (four rows, each with its own display and lens) and the lightbox player.
   Every row reads top to bottom: the prompt with its key words, the two videos from the same initial noise, the
   notes under their sides, the transport, then the other examples. */
(function () {
  'use strict';
  var RV = window.RV || (window.RV = {}), C = RV.content;
  if (!C) return;
  var U = RV.util, h = U.h, $ = U.$, $$ = U.$$;
  var SEC = C.sections.experts, LEG = SEC.legends || {};

  function notesRow(left, right) {
    return h('div', { class: 'ex-notes' }, [h('div', { class: 'note-col' }, left), h('div', { class: 'note-col' }, right)]);
  }
  RV.notesRow = notesRow;

  /* example navigation: chips (or a thumbnail rail) with ‹ › and a counter */
  function exNav(slugs, onPick, opts) {
    opts = opts || {};
    var wrap = h('div', { class: 'ex-nav' + (opts.thumbs ? ' ex-nav-thumbs' : '') });
    var prev = h('button', { type: 'button', class: 'tbtn ex-prev', 'aria-label': 'Previous example' }, U.icon('prev'));
    var next = h('button', { type: 'button', class: 'tbtn ex-next', 'aria-label': 'Next example' }, U.icon('next'));
    var list = h('div', { class: 'ex-chips', role: 'group', 'aria-label': opts.label || 'Examples' });
    var count = h('span', { class: 'ex-count', 'aria-live': 'polite' });
    var btns = slugs.map(function (slug, i) {
      var ex = RV.ex(slug);
      var kids = [];
      if (opts.thumbs) {
        var pu = RV.posterUrl(slug, opts.thumbs, 416);
        var th = h('span', { class: 'ex-thumb', 'aria-hidden': 'true' }, pu ? h('img', { src: pu, alt: '', loading: 'lazy', decoding: 'async', width: '416', height: '240' }) : null);
        if (ex.layout && C.boxes[ex.layout.rel]) {
          C.boxes[ex.layout.rel].forEach(function (b, j) {
            th.appendChild(h('span', { class: 'ex-tbox ex-tbox-' + (j ? 'b' : 'a'), style: { left: (b[0] * 100) + '%', top: (b[1] * 100) + '%', width: ((b[2] - b[0]) * 100) + '%', height: ((b[3] - b[1]) * 100) + '%' } }));
          });
        }
        kids.push(th);
      }
      kids.push(h('span', { class: 'ex-chip-text' }, ex.chip));
      var b = h('button', { type: 'button', class: 'ex-chip', 'aria-pressed': 'false', 'data-slug': slug }, kids);
      b.addEventListener('click', function () { api.select(i, true); });
      b.addEventListener('pointerenter', function () { if (opts.preload) opts.preload(slug); });
      b.addEventListener('focus', function () { if (opts.preload) opts.preload(slug); });
      list.appendChild(b);
      return b;
    });
    prev.addEventListener('click', function () { api.select(api.i - 1, true); });
    next.addEventListener('click', function () { api.select(api.i + 1, true); });
    wrap.appendChild(prev); wrap.appendChild(list); wrap.appendChild(next); wrap.appendChild(count);
    var api = {
      el: wrap, i: 0, slugs: slugs,
      select: function (i, user) {
        i = (i + slugs.length) % slugs.length;
        api.i = i;
        btns.forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === i)); });
        count.textContent = U.pad2(i + 1) + ' / ' + U.pad2(slugs.length);
        var b = btns[i];
        if (b && list.scrollWidth > list.clientWidth) U.revealX(b, list);
        onPick(slugs[i], user);
      },
      /* the chip names what plays: chip i shows another example of its scene (another style word) */
      relabel: function (i, other) {
        btns.forEach(function (b, k) {
          var sl = k === i && other ? other : slugs[k], t = b.querySelector('.ex-chip-text');
          if (t.textContent !== RV.ex(sl).chip) t.textContent = RV.ex(sl).chip;
        });
      }
    };
    if (slugs.length < 2) { prev.hidden = true; next.hidden = true; count.hidden = true; }
    return api;
  }
  RV.exNav = exNav;

  /* the style-word switch: a segmented control ("Style word:") above the prompt, which quotes only the chosen word, as
     the router marked it. onPick(slug, i, byKey) swaps the videos; the caller re-renders (and refocuses option i when
     byKey). */
  RV.switchPrompt = function (slug, scene, onPick, preloadViews) {
    var seg = h('span', { class: 'sw', role: 'radiogroup', 'aria-label': 'Style word' });
    scene.options.forEach(function (o, i) {
      var on = o[1] === slug;
      var b = h('button', { type: 'button', class: 'sw-opt', role: 'radio', 'aria-checked': String(on), tabindex: on ? '0' : '-1' }, o[0]);
      b.addEventListener('click', function () { if (o[1] !== slug) onPick(o[1], i, false); });
      b.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        var j = (i + (e.key === 'ArrowRight' ? 1 : -1) + scene.options.length) % scene.options.length;
        onPick(scene.options[j][1], j, true);
      });
      if (preloadViews) b.addEventListener('pointerenter', function () { RV.preloadPosters(o[1], preloadViews); });
      seg.appendChild(b);
    });
    return h('div', { class: 'sw-wrap' }, [h('p', { class: 'sw-row' }, [h('span', { class: 'sw-label', 'aria-hidden': 'true' }, 'Style word:'), seg]),
      U.prompt(slug)]);
  };
  /* the scene of a slug among the switches whose options all have the given views */
  RV.sceneOf = function (switches, slug, views) {
    var sw = (switches || []).filter(function (sc) { return sc.options.some(function (o) { return o[1] === slug; }); })[0];
    if (!sw) return null;
    var opts = sw.options.filter(function (o) { return RV.has(o[1], views); });
    return opts.length > 1 && opts.some(function (o) { return o[1] === slug; }) ? { scene: sw.scene, options: opts } : null;
  };

  /* preload the poster of an example (hover/focus on a chip; at most 2 files) */
  RV.preloadPosters = function (slug, views) {
    views.slice(0, 2).forEach(function (v) {
      var u = RV.posterUrl(slug, v, 832);
      if (u) { var im = new Image(); im.src = u; }
    });
  };
  RV.boxLegend = function (ex) { return ex.layout && ex.layout.rel === 'none' ? LEG.boxesNone : LEG.boxes; };
  /* a "Jump to the key moment" button for examples whose difference comes late in the clip */
  RV.jumpButton = function (getPlayer, getSlug) {
    var b = h('button', { type: 'button', class: 'tbtn-text jump', hidden: true }, [U.icon('jump'), 'Jump to the key moment']);
    b.addEventListener('click', function () {
      var p = getPlayer(), mo = RV.ex(getSlug()).moment || 2.5;
      if (p.lensView === 'exposure') p.setLensView('video', false);
      p.seek(Math.max(0, mo - 1) + 0.001);
      p.userPaused = false; p.userStarted = Date.now();
      RV.sched.update(true);
    });
    b.update = function () { b.hidden = !((RV.ex(getSlug()).moment || 0) >= 3); };
    return b;
  };
  /* a still scene: the static expert, no layout boxes, and a still key word ("still frame", "tranquil tableau") or no key
     word at all; a static prompt marked only for a style or color word (fox in watercolor, purple strawberry) is not one,
     so it opens on the video rather than on the motion X-ray */
  RV.isStill = function (slug) {
    var ex = RV.ex(slug), k = ex.keys || [];
    return ex.expert === 'static' && !ex.layout && (!k.length || k.some(function (x) { return x.kind === 'key'; }));
  };
  /* the four-model lightbox */
  RV.modelsSpec = function (slug) {
    return { slug: slug, views: C.sections.models.grid.order.slice() };
  };
  RV.validRate = function (r) { return [16, 64, 128].indexOf(+r) >= 0; };
  RV.validSpeed = function (sp) { return C.speeds.some(function (x) { return x[0] === +sp; }); };
  RV.leadIn = function (slug) { var mo = RV.ex(slug).moment || 0; return Math.max(0, Math.min(3.5, mo - 1.5)); };

  /* ---------- the four rows ---------- */
  RV.sections.push(function experts() {
    /* the highlight key: open on wide screens, one tap away on phones */
    var det = $('#experts .hl-details');
    if (det && window.matchMedia) {
      var mqD = matchMedia('(max-width: 37.5em)');
      var setD = function () { det.open = !mqD.matches; };
      setD();
      if (mqD.addEventListener) mqD.addEventListener('change', setD);
    }
    var host = $('#experts-rows');
    if (!host) return;
    RV.expertRows = {};
    var built = [];
    SEC.rows.forEach(function (row) {
      var list = row.examples.concat(row.conditional || []).filter(function (slug) {
        var ok = RV.has(slug, ['base', 'rv']);
        if (!ok) U.hiddenExample('experts/' + row.key, slug, 'base or RouteVid view missing');
        return ok;
      });
      if (!list.length) return;
      buildRow(host, row, list);
      built.push(row);
    });
    crossGrid();
    /* jump links under the section lede */
    var head = $('#experts .sec-head');
    if (head && built.length) {
      var nav = h('nav', { class: 'jump-links', 'aria-label': 'Rows of this section' });
      built.forEach(function (row) { nav.appendChild(h('a', { href: '#experts-' + row.key }, row.nav || row.title)); });
      if ($('#experts-wall')) nav.appendChild(h('a', { href: '#experts-wall', class: 'jl-wall' }, 'All pairs'));
      /* the highlight key and the row links share one column (the right one on wide screens) */
      var side = h('div', { class: 'xh-side' });
      if (det) { head.insertBefore(side, det); side.appendChild(det); } else head.appendChild(side);
      side.appendChild(nav);
    }
  });

  function buildRow(host, row, slugs) {
    var exp = row.key === 'layout' || row.key === 'style' ? null : (row.key === 'still' ? 'static' : row.key);
    var color = RV.expert(exp || 'static');
    /* the row's anchor exists in the static page (links in the Sections menu); the row fills it */
    var art = document.getElementById('experts-' + row.key);
    var rowAttrs = { class: 'xrow xrow-' + row.key, id: 'experts-' + row.key,
                     style: { '--line': exp ? color.line : 'var(--ours-edge)', '--text': exp ? color.text : 'var(--ours-text)', '--tint': exp ? color.tint : 'var(--ours-tint)' } };
    if (art) { art.hidden = false; art.setAttribute('class', rowAttrs.class); for (var sk in rowAttrs.style) art.style.setProperty(sk, rowAttrs.style[sk]); }
    else art = h('article', rowAttrs);
    /* layout boxes and span amplification are the router's edits on top of an expert (span amplification rides on any
       expert), so their rows carry an edit chip; each example then shows its own route */
    var chip = row.key === 'layout' || row.key === 'style'
      ? h('span', { class: 'chip chip-layout' + (row.key === 'style' ? ' chip-span' : '') }, [h('span', { class: 'chip-dot', 'aria-hidden': 'true' }), row.chip])
      : U.chip(exp, row.chip);
    var stats = (row.stat || []).length ? h('p', { class: 'row-stats' }, [
      (row.stat || []).map(function (st) { return h('span', { class: 'row-stat' }, [h('b', null, st[0]), ' ' + st[1]]); }),
      h('span', { class: 'row-stat-note' }, SEC.statNote)
    ]) : null;
    art.appendChild(h('header', { class: 'xrow-head' }, [h('div', { class: 'xrow-kick' }, [h('p', { class: 'xrow-kicker' }, chip), stats]),
      h('h3', null, row.title)]));
    /* the row's lede follows its player (the comparison comes first after a jump; phones order it last) */
    var lede = h('p', { class: 'xrow-lede' }, row.lede);
    var top = h('div', { class: 'xrow-top' });
    var switchHint = h('p', { class: 'switch-hint is-off', hidden: !(row.switch || []).length }, SEC.switchHint);
    var promptBox = h('div', { class: 'ex-prompt' });
    var meta = h('div', { class: 'ex-meta' });
    top.appendChild(switchHint); top.appendChild(promptBox); top.appendChild(meta);
    art.appendChild(top);
    var stage = h('div', { class: 'xrow-player' });
    art.appendChild(stage);
    art.appendChild(lede);
    host.appendChild(art);

    var cur = slugs[0], scene = null;
    var jump = RV.jumpButton(function () { return player; }, function () { return cur; });
    var still = row.lens === 'exposure';
    var motionRow = row.lens === 'moment';
    var startOf = function (slug) { return RV.leadIn(slug); };
    var lensSeg = still ? [['exposure', 'Long exposure', 'E'], ['video', 'Video'], ['xray', 'Motion X-ray', 'X']] : null;
    var lenses = row.lens === 'boxes' ? ['boxes'] : null;
    var roulette = row.key === 'style' ? styleRoulette() : null;
    var mode0 = row.mode === 'wipe' || row.mode === 'blink' ? row.mode : 'side';
    /* blink rows: hold one side, or let them alternate */
    var hold = null;
    if (mode0 === 'blink') {
      hold = h('div', { class: 'seg blink-hold', role: 'radiogroup', 'aria-label': 'Blink' });
      [['alt', 'Alternate'], ['0', 'Base model'], ['1', 'RouteVid']].forEach(function (o) {
        var b = h('button', { type: 'button', class: 'seg-btn bh-' + o[0], role: 'radio', 'aria-checked': String(o[0] === 'alt'), 'data-v': o[0] }, o[1]);
        b.addEventListener('click', function () {
          if (player.mode !== 'blink') player.setMode('blink');
          if (o[0] === 'alt') { player.blinkPinned = null; player.startBlink(); if (!player.playing) { player.userPaused = false; player.userStarted = Date.now(); RV.sched.update(true); } }
          else player.pinBlink(+o[0]);
          paintHold();
        });
        hold.appendChild(b);
      });
      U.roving(hold);
    }
    function paintHold() {
      if (!hold) return;
      var v = player.blinkPinned == null ? 'alt' : String(player.blinkPinned);
      Array.prototype.forEach.call(hold.children, function (b) { b.setAttribute('aria-checked', String(b.getAttribute('data-v') === v)); });
      if (hold.__roving) hold.__roving();
      hold.hidden = player.mode !== 'blink';
      /* the note of the side on screen stays bright while the other dims */
      if (notesBox) notesBox.setAttribute('data-blink', player.mode === 'blink' ? String(player.blinkSide) : '');
    }
    /* motion row: the action zoom at each example's moment (both tiles zoom toward the action, at normal speed) */
    var ZM = SEC.zoom || {};
    var zm = motionRow ? { on: RV.motion.animate(), active: false } : null;
    var zmBtn = zm ? h('button', { type: 'button', class: 'tbtn-text zoom-btn', 'aria-pressed': String(zm.on), title: ZM.title || '' },
      [h('span', { class: 'zm-ico', 'aria-hidden': 'true' }), ZM.label || 'Action zoom']) : null;
    var extra = [];
    if (hold) extra.push(hold);
    if (zmBtn) extra.push(zmBtn);
    extra.push(jump);
    var player = new RV.Player({
      id: 'experts-' + row.key + '-player', root: stage, group: 'experts', mode: mode0,
      modes: mode0 === 'wipe' ? ['wipe', 'side'] : mode0 === 'blink' ? ['blink', 'side', 'wipe'] : ['side', 'wipe'],
      lenses: lenses, lensSeg: lensSeg, extra: extra, blinkMs: mode0 === 'blink' ? 1200 : null,
      onBlink: function () { paintHold(); },
      rate: SEC.rate || 64, speed: 1, moment: RV.ex(cur).moment, sweep: row.mode === 'wipe',
      startAt: startOf(cur),
      slots: [{ slug: cur, view: 'base' }, { slug: cur, view: 'rv' }],
      label: row.title + ' Base model and RouteVid from the same initial noise.',
      onRate: function () { syncHash(); }, onMode: function () { syncHash(); renderLegend(); paintHold(); },
      onLensView: function () { renderLegend(); },
      onTime: zm ? function (t) { zoomTick(t); } : null,
      onWrap: function () { if (roulette) roulette.wrap(); },
      /* the roulette's next word: prompt, switch and notes change when the new clip's first frame is on screen */
      onSwap: function () { if (pendingRender) { var sl = pendingRender; pendingRender = null; render(sl); } }
    });
    var pendingRender = null;
    if (row.lens === 'boxes') player.setLens('boxes', true);
    var notesBox = h('div', { class: 'ex-notes-wrap' });
    player.el.insertBefore(notesBox, player.tr || null);
    if (zm) {
      player.slots.forEach(function (sl) { sl.zm = h('span', { class: 'zm-pill', 'aria-hidden': 'true' }, ZM.pill || 'Action zoom'); sl.tile.appendChild(sl.zm); });
    }
    var film = row.lens === 'moment' ? filmstrip(function () { return player; }) : null;
    if (film) art.appendChild(film.el);
    var info = h('div', { class: 'xrow-info' });
    art.appendChild(info);
    /* the strip comes last in the row: it shows only for prompts of a style-word scene */
    var strip = row.key === 'style' ? styleStrip() : null;
    if (strip) art.appendChild(strip.el);
    var legend = h('p', { class: 'lens-legend row-legend' });

    /* a pick on the wall plays that pair in the row's player, brought into view when the wall hides it */
    var exWall = still && RV.lenses && slugs.every(function (sl) { return RV.lenses.hasExposure(sl, ['base', 'rv']); }) ? exposureWall(slugs, function (i) { nav.select(i, true); U.revealY(player.stage); }) : null;
    if (exWall) art.insertBefore(exWall.el, top);
    var nav = exNav(slugs, function (slug, user) {
      if (exWall) exWall.mark(slugs.indexOf(slug));
      if (!user && slug === cur && player.slots[0].d.slug === slug && promptBox.firstChild) { render(slug); return; }
      cur = slug;
      if (zm && zm.active) endZoom();
      player.show([{ slug: slug, view: 'base' }, { slug: slug, view: 'rv' }], { keepTime: false, startAt: startOf(slug), moment: RV.ex(slug).moment });
      render(slug);
      if (user) { player.userPaused = false; syncHash(); }
    }, { label: 'Examples: ' + row.title, thumbs: row.key === 'layout' ? 'rv' : null, relabel: row.key === 'style',
         preload: function (slug) { RV.preloadPosters(slug, ['base', 'rv']); } });
    if (!exWall) info.appendChild(nav.el);
    info.appendChild(legend);

    function sceneOf(slug) { return RV.sceneOf(row.switch, slug, ['base', 'rv']); }
    /* the parts of the row's text, each painted on its own (the style row measures them for every word it can show) */
    function paintPrompt(slug) {
      scene = sceneOf(slug);
      promptBox.innerHTML = '';
      var p;
      if (scene) {
        p = RV.switchPrompt(slug, scene, function (s2, j, byKey) {
          switchTo(s2);
          if (byKey) { var nb = promptBox.querySelectorAll('.sw-opt')[j]; if (nb) nb.focus(); }
        }, ['base', 'rv']);
      } else p = U.prompt(slug);
      promptBox.appendChild(p);
      return p;
    }
    function paintNotes(slug) {
      var ex = RV.ex(slug), vb = (ex.notes && ex.notes.vsBase) || {};
      notesBox.innerHTML = '';
      notesBox.appendChild(notesRow(U.note('gray', vb.base, 'left'), U.note('blue', vb.rv, 'right')));
    }
    function paintMeta(slug) {
      var ex = RV.ex(slug);
      meta.innerHTML = '';
      if (ex.route) meta.appendChild(U.chip(ex.expert, ex.route));   /* the route the router picked for this prompt */
      meta.appendChild(U.noiseTag(sceneOf(slug) ? SEC.switchNote : 'Same initial noise'));
    }
    function render(slug) {
      var p = paintPrompt(slug);
      if (scene) { var on = p.querySelector('.sw-opt[aria-checked="true"]'); if (on) requestAnimationFrame(function () { U.revealX(on); }); }
      /* the hint keeps its room when a prompt has no style words (nothing below it moves) */
      switchHint.classList.toggle('is-off', !scene);
      if (roulette) roulette.render(scene);
      paintNotes(slug);
      paintMeta(slug);
      jump.update();
      if (still) {
        var has = RV.lenses && RV.lenses.hasExposure(slug, ['base', 'rv']);
        if (player.lensSegBtns) player.lensSegBtns.exposure.disabled = !has;
        var want = player.lensView || (exWall ? 'video' : 'exposure');
        if (want === 'exposure' && !has) want = 'video';
        player.setLensView(want, false);
      }
      if (film) film.show(slug);
      if (row.key === 'style') {
        var own = slugs.indexOf(slug);
        if (own < 0) own = slugs.indexOf(slugs.filter(function (sl) { var sc = sceneOf(sl); return sc && sc.options.some(function (o) { return o[1] === slug; }); })[0]);
        nav.relabel(own, slug);
      }
      if (strip) strip.show(slug);
      renderLegend();
    }
    function renderLegend() {
      var ex = RV.ex(cur), t = '';
      if (row.lens === 'boxes') t = (player.mode === 'blink' ? (LEG.blink || '') + ' ' : '') + RV.boxLegend(ex);
      else if (still) t = player.lensView === 'xray' ? LEG.xray : player.lensView === 'exposure' ? LEG.exposure : '';
      else if (row.lens === 'moment') t = LEG.film;
      legend.textContent = t;
      legend.hidden = !t;
    }
    function switchTo(slug, deferRender) {
      cur = slug;
      player.show([{ slug: slug, view: 'base' }, { slug: slug, view: 'rv' }], { keepTime: true, moment: RV.ex(slug).moment });
      if (deferRender && player.stage.classList.contains('is-loading')) pendingRender = slug;
      else { pendingRender = null; render(slug); }
      syncHash();
    }
    /* the address names the visitor's choices: automatic changes (the roulette) leave it alone */
    function syncHash() {
      if (roulette && roulette.busy()) return;
      RV.hash.set(['experts', row.key, cur], { r: player.rate });
    }

    /* ---- action zoom (motion row): a 1.5x zoom toward the example's focus from just before its moment to 1.6 s after;
       the speed stays 1x ---- */
    function startZoom() {
      var f = RV.ex(cur).focus || [0.5, 0.5];
      zm.active = true;
      player.el.style.setProperty('--zx', (f[0] * 100).toFixed(1) + '%');
      player.el.style.setProperty('--zy', (f[1] * 100).toFixed(1) + '%');
      player.el.classList.add('is-zoom');
    }
    function endZoom() {
      zm.active = false;
      player.el.classList.remove('is-zoom');
    }
    function zoomTick(t) {
      if (!zm.on || !player.playing || player.lensView === 'exposure') { if (zm.active) endZoom(); return; }
      var d = t - (RV.ex(cur).moment || 2.5), inWin = d >= -0.4 && d < 1.6;
      if (inWin && !zm.active) startZoom();
      else if (!inWin && zm.active) endZoom();
    }
    /* quiet: the zoom comes back after Pause motion without starting a player that is out of view */
    function setZoom(on, quiet) {
      zm.on = !!on && RV.motion.animate();
      zmBtn.setAttribute('aria-pressed', String(zm.on));
      if (!zm.on && zm.active) endZoom();
      if (zm.on) {
        zoomTick(player.time());
        if (!quiet && !player.playing) { player.userPaused = false; player.userStarted = Date.now(); RV.sched.update(true); }
      }
      renderLegend();
    }
    if (zmBtn) {
      zmBtn.addEventListener('click', function () { setZoom(!zm.on); });
      /* Pause motion switches the zoom off and playing again brings it back (a page that opens paused gets it at the
         first play); a visitor who switched it off keeps it off */
      var zmResume = !RV.motion.animate();
      var zmMotion = function () {
        var animate = RV.motion.animate();
        if (!animate && zm.on) { zmResume = true; setZoom(false); }
        else if (animate && zmResume) { zmResume = false; setZoom(true, true); }
        zmBtn.hidden = !animate;
      };
      document.addEventListener('rv:motion', zmMotion);
      zmMotion();
    }

    if (still) player.setLensView(exWall ? 'video' : 'exposure', false);
    nav.select(0, false);
    /* the style row's text never moves the page while the roulette runs: the prompt, its tags and the notes keep the
       height of the tallest word the roulette can show */
    if (roulette) {
      var rl = roulette.list();
      U.reserve(promptBox, rl, paintPrompt, function () { paintPrompt(cur); });
      U.reserve(meta, rl, paintMeta, function () { paintMeta(cur); });
      U.reserve(notesBox, rl, paintNotes, function () { paintNotes(cur); });
    }
    /* the style roulette: while the row is in view and untouched, each loop moves to the next style word of the scene,
       then to the next scene; the base model keeps missing it while RouteVid repaints */
    function styleRoulette() {
      var list = [], seen = {};
      slugs.forEach(function (sl) {
        var sc = RV.sceneOf(row.switch, sl, ['base', 'rv']);
        if (sc) {
          if (seen[sc.scene]) return;
          seen[sc.scene] = true;
          var k = sc.options.map(function (o) { return o[1]; });
          var j = k.indexOf(sl);
          list = list.concat(k.slice(j), k.slice(0, j));
        } else list.push(sl);
      });
      var on = false, armed = false, ticking = false, resume = false;
      var btn = h('button', { type: 'button', class: 'tbtn-text roulette-btn', 'aria-pressed': 'false', title: 'Change the style word by itself at each loop' },
        [h('span', { class: 'rl-ico', 'aria-hidden': 'true' }), SEC.legends && SEC.legends.roulette || 'Auto']);
      btn.addEventListener('click', function (e) { e.stopPropagation(); set(!on, true); });
      function set(v, user) {
        on = !!v && RV.motion.animate();
        btn.setAttribute('aria-pressed', String(on));
        art.classList.toggle('roulette-on', on);
        if (user && on) step();
      }
      function step() {
        var i = list.indexOf(cur), nxt = list[(i + 1) % list.length];
        var sc = RV.sceneOf(row.switch, cur, ['base', 'rv']);
        ticking = true;
        if (sc && sc.options.some(function (o) { return o[1] === nxt; })) switchTo(nxt, true);
        else api.go(nxt);
        ticking = false;
        art.classList.remove('rl-tick');
        void art.offsetWidth;
        art.classList.add('rl-tick');
      }
      /* any choice in the row stops it for good (also one made while motion is paused) */
      var stopper = function (e) {
        if (ticking || (e.target && e.target.closest && e.target.closest('.roulette-btn'))) return;
        resume = false;
        if (on) set(false);
      };
      ['click', 'keydown', 'change', 'input'].forEach(function (ev) { art.addEventListener(ev, stopper, true); });
      /* Pause motion stops it; playing again restarts it if it was running */
      document.addEventListener('rv:motion', function () {
        var animate = RV.motion.animate();
        if (!animate && on) { resume = true; set(false); }
        else if (animate && resume) { resume = false; set(true); }
        btn.hidden = !animate;
      });
      btn.hidden = !RV.motion.animate();
      return {
        btn: btn,
        list: function () { return list.slice(); },
        busy: function () { return ticking; },
        start: function () { if (!armed) { armed = true; set(true); } },
        /* the row came into view while motion was paused: start at the first play */
        pend: function () { if (!armed) { armed = true; resume = true; } },
        disarm: function () { armed = true; resume = false; set(false); },
        wrap: function () {
          if (!on || !player.visible || player.visible < 0.4 || document.visibilityState === 'hidden') return;
          step();
        },
        render: function (scene) {
          if (!btn.parentNode || btn.parentNode !== switchHint.parentNode) switchHint.parentNode.insertBefore(btn, switchHint);
        }
      };
    }
    /* every style word at once: one live column per word of the scene (each a 16 fps pack, our base model above RouteVid,
       from the same initial noise), in step; a click picks that word for the large wipe; the ring marks the word on it.
       It shows only while the row plays a prompt of one of its scenes, and names that scene */
    function styleStrip() {
      var SS = SEC.strip || {};
      var ok = SS.slugs || [];
      var TITLE = SS.title || 'Every style word at once';
      var el = h('section', { class: 'swstrip', 'aria-label': TITLE, hidden: true });
      var titleEl = h('h4', { class: 'ss-title' }, TITLE);
      el.appendChild(h('div', { class: 'ss-head' }, [titleEl, h('p', { class: 'lens-legend ss-legend' }, SS.legend || '')]));
      var body = h('div', { class: 'ss-body' });
      body.appendChild(h('div', { class: 'ss-rows', 'aria-hidden': 'true' }, [h('span', { class: 'ss-r ss-r-base' }, SS.base || 'Base model'),
        h('span', { class: 'ss-r ss-r-rv' }, SS.rv || 'RouteVid')]));
      var colsHost = h('div', { class: 'ss-cols' });
      body.appendChild(colsHost);
      el.appendChild(body);
      var sp = null, sceneName = null, cols = [];
      function stripScene(slug) {
        var sc = sceneOf(slug);
        if (!sc) return null;
        var opts = sc.options.filter(function (o) { return ok.indexOf(o[1]) >= 0 && RV.pack(o[1], 'wall'); });
        return opts.length > 1 && opts.some(function (o) { return o[1] === slug; }) ? { scene: sc.scene, options: opts } : null;
      }
      function build(sc) {
        if (sp) { sp.destroy(); sp = null; }
        colsHost.innerHTML = '';
        sceneName = sc.scene;
        titleEl.textContent = sc.scene + ': ' + TITLE.charAt(0).toLowerCase() + TITLE.slice(1);
        el.setAttribute('aria-label', titleEl.textContent);
        var wrap = h('div', { class: 'ss-player', role: 'group', 'aria-label': sc.scene + ': ' + (SS.aria || 'each style word, our base model above RouteVid') });
        colsHost.appendChild(wrap);
        var tiles = [];
        cols = sc.options.map(function (o) {
          var pk = h('div', { class: 'ss-pack' }, [h('img', { class: 'poster', alt: '', decoding: 'async', loading: 'lazy', draggable: 'false', width: '416', height: '480' })]);
          var b = h('button', { type: 'button', class: 'ss-col', 'aria-pressed': 'false', 'data-slug': o[1], 'aria-label': (SS.pick || 'Show this style word in the large comparison') + ': ' + o[0] },
            [pk, h('span', { class: 'ss-word' }, o[0])]);
          b.addEventListener('click', function () {
            if (o[1] !== cur) switchTo(o[1]);
            player.userPaused = false; player.userStarted = Date.now(); RV.sched.update(true);
            U.revealY(player.stage);
          });
          wrap.appendChild(b);
          tiles.push(pk);
          return { slug: o[1], btn: b };
        });
        sp = new RV.Player({ el: wrap, stageEl: wrap, tiles: tiles, mode: 'pack', transport: false, labels: false, thumb: true, bigPlay: false, step: false,
                             group: null, cls: 'ss-strip-player', label: sc.scene + ' style words',
                             slots: sc.options.map(function (o) { return { slug: o[1], kind: 'pack', fam: 'wall' }; }) });
      }
      return {
        el: el,
        show: function (slug) {
          var sc = stripScene(slug);
          el.hidden = !sc;
          if (!sc) return;
          if (sc.scene !== sceneName) build(sc);
          var pressed = null;
          cols.forEach(function (c) { c.btn.setAttribute('aria-pressed', String(c.slug === slug)); if (c.slug === slug) pressed = c.btn; });
          /* phones scroll the strip sideways: bring the playing word's column into view */
          U.revealX(pressed);
        }
      };
    }
    var api = {
      el: art, player: player,
      go: function (slug, q) {
        var i = slugs.indexOf(slug);
        if (i >= 0) nav.select(i, false);
        else {
          var owner = slugs.filter(function (sl) { var sc = sceneOf(sl); return sc && sc.options.some(function (o) { return o[1] === slug; }); })[0];
          if (owner) { nav.select(slugs.indexOf(owner), false); switchTo(slug); }
          else return false;
        }
        if (q && RV.validRate(q.r)) player.setRate(+q.r);
        return true;
      }
    };
    RV.expertRows[row.key] = {
      el: art, player: player,
      go: function (slug, q) { if (roulette) roulette.disarm(); var found = api.go(slug, q); if (!found) syncHash(); return found; }
    };
    if (roulette) U.once(stage, function () { if (RV.motion.animate()) roulette.start(); else roulette.pend(); });
  }

  /* "No single configuration serves both": two prompts (rows) on the motion and the static expert (columns), one synced
     player in a 2x2; the diagonal is RouteVid (the router's pick), the other cells are the paper's variants; all four
     play the generated 16 fps frames (the variants exist at 16 fps only). Phones show one row at a time. */
  function crossGrid() {
    var X = SEC.cross, art = document.getElementById('experts-cross');
    if (!X || !art) return;
    var rows = X.rows.filter(function (r) { return r.cells.every(function (c) { return !!RV.clip(r.slug, c[1]); }); });
    if (rows.length < 2) { art.hidden = true; return; }
    var XC = X.copy || {};
    art.hidden = false;
    art.setAttribute('class', 'xrow xcross');
    /* the rows re-append themselves in order; this grid sits between the still and the motion rows */
    var mot = document.getElementById('experts-motion');
    if (mot && mot.parentNode && !mot.hidden) mot.parentNode.insertBefore(art, mot);
    art.appendChild(h('header', { class: 'xrow-head' }, [
      h('div', { class: 'xrow-kick' }, h('p', { class: 'xrow-kicker' }, h('span', { class: 'chip chip-layout chip-cross' }, [h('span', { class: 'chip-dot', 'aria-hidden': 'true' }), XC.kicker]))),
      h('h3', null, XC.title), h('p', { class: 'xrow-lede' }, XC.lede)]));
    var phone = matchMedia('(max-width: 37.5em), (max-height: 31.25em) and (orientation: landscape)');
    var portrait = matchMedia('(max-width: 37.5em)');
    var rowSeg = h('div', { class: 'seg xc-rows', role: 'radiogroup', 'aria-label': XC.rowsLabel || 'Prompt' });
    art.appendChild(rowSeg);
    var host = h('div', { class: 'xrow-player xc-player' });
    art.appendChild(host);
    var defs = [];
    rows.forEach(function (r) { r.cells.forEach(function (c) { defs.push({ slug: r.slug, view: c[1], expert: c[0] }); }); });
    var player = new RV.Player({
      id: 'experts-cross-player', root: host, group: 'experts', mode: 'grid', rate: X.rate || 16, speed: 1, cls: 'xc-grid',
      slots: defs.map(function (d) { return { slug: d.slug, view: d.view }; }), lazyInactive: true,
      active: phone.matches ? [0, 1] : null, label: XC.title + ' Two prompts on two experts, from the same initial noise in each row.',
      labelFor: function (sl) {
        var d = defs[sl.i], e = RV.expert(d.expert);
        /* short landscape keeps the column heads, so the tiles carry the short names; phones stack the tiles under no
           heads, so each tile names its configuration in full */
        if (phone.matches && !portrait.matches) return d.view === 'rv' ? 'RouteVid' : e.name + ' expert';
        return d.view === 'rv' ? 'RouteVid · ' + e.label : RV.label(d.view);
      },
      onWrap: function () { if (phone.matches && !touched && RV.motion.animate()) pickRow(1 - rowI, false); }
    });
    player.prefRate = X.rate || 16;
    var stg = player.stage, tiles = player.slots.map(function (sl) { return sl.tile; });
    /* the grid: column heads, then per row the prompt, its two tiles and their notes */
    var heads = ['motion', 'static'].map(function (k) {
      var e = RV.expert(k);
      return h('p', { class: 'xc-col xc-col-' + k, 'aria-hidden': 'true' }, U.chip(k, e.name + ' expert'));
    });
    stg.insertBefore(heads[0], tiles[0]); stg.insertBefore(heads[1], tiles[0]);
    var rowBtns = [];
    rows.forEach(function (r, ri) {
      var ex = RV.ex(r.slug), vv = (ex.notes && ex.notes.vsVariant) || {};
      var other = r.cells.filter(function (c) { return c[1] !== 'rv'; })[0][1];
      var nv = vv[other] || {};
      var head = h('div', { class: 'xc-prompt', 'data-row': String(ri) }, [U.prompt(r.slug, { cls: 'prompt-small' }),
        h('span', { class: 'xc-meta' }, [U.noiseTag('Same initial noise')])]);
      stg.insertBefore(head, tiles[2 * ri]);
      var notes = r.cells.map(function (c, ci) {
        var isRv = c[1] === 'rv';
        var n = isRv ? U.note('blue', nv.rv, ci ? 'right' : 'left') : U.note('gray', nv.variant, ci ? 'right' : 'left');
        if (n) { n.classList.add('xc-note'); n.setAttribute('data-row', String(ri)); }
        return n;
      });
      var after = tiles[2 * ri + 1].nextSibling;
      notes.forEach(function (n) { if (n) stg.insertBefore(n, after); });
      tiles[2 * ri].setAttribute('data-row', String(ri)); tiles[2 * ri + 1].setAttribute('data-row', String(ri));
      r.cells.forEach(function (c, ci) {
        if (c[1] === 'rv') tiles[2 * ri + ci].appendChild(h('span', { class: 'xc-pick', 'aria-hidden': 'true' }, XC.pick || 'The router’s pick'));
      });
      var b = h('button', { type: 'button', class: 'seg-btn', role: 'radio', 'aria-checked': String(ri === 0) }, ex.chip);
      b.addEventListener('click', function () { pickRow(ri, true); });
      rowSeg.appendChild(b);
      rowBtns.push(b);
    });
    U.roving(rowSeg);
    var rowI = 0, touched = false;
    function pickRow(i, user) {
      rowI = i;
      if (user) touched = true;
      rowBtns.forEach(function (b, k) { b.setAttribute('aria-checked', String(k === i)); });
      if (rowSeg.__roving) rowSeg.__roving();
      stg.setAttribute('data-show', String(i));
      if (phone.matches) { player.setActive([2 * i, 2 * i + 1]); player.seek(0, true); }
      if (user) { player.userPaused = false; player.userStarted = Date.now(); RV.sched.update(true); }
    }
    /* one row at a time: both rows keep the height of the taller one, so the switch at each loop moves nothing below */
    function evenRows() {
      var parts = U.$$('.xc-prompt, .xc-note', stg);
      parts.forEach(function (el) { el.style.minHeight = ''; });
      if (!phone.matches) return;
      var shown = stg.getAttribute('data-show');
      stg.removeAttribute('data-show');
      var hp = 0, hn = 0;
      U.$$('.xc-prompt', stg).forEach(function (el) { hp = Math.max(hp, el.getBoundingClientRect().height); });
      U.$$('.xc-note', stg).forEach(function (el) { hn = Math.max(hn, el.getBoundingClientRect().height); });
      if (shown != null) stg.setAttribute('data-show', shown);
      U.$$('.xc-prompt', stg).forEach(function (el) { el.style.minHeight = Math.ceil(hp) + 'px'; });
      U.$$('.xc-note', stg).forEach(function (el) { el.style.minHeight = Math.ceil(hn) + 'px'; });
    }
    function layout() {
      art.classList.toggle('xc-one', phone.matches);
      art.classList.toggle('xc-stack', portrait.matches);
      player.refreshChrome();
      if (phone.matches) pickRow(rowI, false);
      else { stg.removeAttribute('data-show'); player.setActive(null); }
      evenRows();
    }
    if (phone.addEventListener) phone.addEventListener('change', layout);
    if (portrait.addEventListener) portrait.addEventListener('change', layout);
    layout();
    var lastW = 0;
    if (window.ResizeObserver) new ResizeObserver(U.debounce(function () { var w = Math.round(art.getBoundingClientRect().width); if (w !== lastW) { lastW = w; evenRows(); } }, 100)).observe(art);
    art.appendChild(h('p', { class: 'lens-legend row-legend xc-foot' }, XC.foot));
  }

  /* the still row's wall of long exposures: every pair at once, our base model left and RouteVid right */
  function exposureWall(slugs, onPick) {
    var el = h('div', { class: 'exwall' });
    el.appendChild(h('p', { class: 'exwall-legend' }, [U.noiseTag('Same initial noise in every pair'), h('span', { class: 'lens-legend' }, LEG.exposureWall || '')]));
    var grid = h('div', { class: 'exwall-grid', role: 'group', 'aria-label': 'Still prompts: long exposures of our base model and RouteVid' });
    el.appendChild(grid);
    var btns = slugs.map(function (slug, i) {
      var ex = RV.ex(slug), pair = h('span', { class: 'exw-pair' });
      ['base', 'rv'].forEach(function (v) {
        var e = RV.lenses.exposureOf(slug, v), sm = e.small || e;
        pair.appendChild(h('span', { class: 'exw-side exw-' + v }, [
          h('img', { src: RV.url(sm.src, sm.sha8), alt: '', loading: 'lazy', decoding: 'async', width: String(sm.w || 416), height: String(sm.h || 240) }),
          h('span', { class: 'exw-tag', 'aria-hidden': 'true' }, v === 'rv' ? 'RouteVid' : 'Base model')
        ]));
      });
      var b = h('button', { type: 'button', class: 'exw', 'aria-pressed': 'false',
                            'aria-label': 'Play ' + ex.chip + ': long exposures of our base model (smeared) and RouteVid' },
        [pair, h('span', { class: 'exw-cap' }, [h('span', { class: 'exw-name' }, ex.chip)])]);
      b.addEventListener('click', function () { onPick(i); });
      grid.appendChild(b);
      return b;
    });
    return {
      el: el,
      mark: function (i) { btns.forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === i)); }); }
    };
  }

  /* motion row: two filmstrips (base model above RouteVid, generated frames at 0 to 5 s) with a playhead; hover or drag
     a strip to scrub both videos */
  function filmstrip(getPlayer) {
    var F = (RV.extras && RV.extras.filmstrips) || {};
    var el = h('div', { class: 'film', hidden: true });
    var rows = {};
    ['base', 'rv'].forEach(function (v) {
      var img = h('img', { alt: '', decoding: 'async', loading: 'lazy', draggable: 'false' });
      var head = h('span', { class: 'film-head', 'aria-hidden': 'true' });
      var strip = h('div', { class: 'film-strip', 'aria-hidden': 'true' }, [img, head]);
      var row = h('div', { class: 'film-row film-' + v }, [h('span', { class: 'film-label' }, v === 'rv' ? 'RouteVid' : 'Base model'), strip]);
      el.appendChild(row);
      rows[v] = { img: img, head: head, strip: strip };
      bind(strip);
    });
    var ticks = h('div', { class: 'film-ticks', 'aria-hidden': 'true' });
    [0, 1, 2, 3, 4, 5].forEach(function (t) { ticks.appendChild(h('span', null, t + ' s')); });
    el.appendChild(ticks);
    var resume = false, scrubbing = false;
    function tAt(strip, x) { var r = strip.getBoundingClientRect(); return U.clamp(((x - r.left) / r.width) * 6 - 0.5, 0, 5.0); }
    function begin() {
      var p = getPlayer();
      if (scrubbing) return;
      scrubbing = true; resume = p.playing;
      if (p.playing) p._pause();
      p.stopBlink && p.stopBlink(true);
    }
    function end() {
      if (!scrubbing) return;
      scrubbing = false;
      var p = getPlayer();
      if (resume) { p.userPaused = false; p._play(); }
    }
    function bind(strip) {
      var drag = false;
      strip.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { begin(); getPlayer().seek(tAt(strip, e.clientX)); } });
      strip.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || drag) { if (!scrubbing) begin(); getPlayer().seek(tAt(strip, e.clientX)); } });
      strip.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') end(); });
      strip.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse') return;
        drag = true; begin();
        try { strip.setPointerCapture(e.pointerId); } catch (err) { /* none */ }
        getPlayer().seek(tAt(strip, e.clientX));
      });
      var up = function () { if (drag) { drag = false; end(); } };
      strip.addEventListener('pointerup', up);
      strip.addEventListener('pointercancel', up);
    }
    function paint(t) {
      var x = ((U.clamp(t, 0, 5.0) + 0.5) / 6 * 100).toFixed(2) + '%';
      rows.base.head.style.left = x; rows.rv.head.style.left = x;
    }
    var api = {
      el: el,
      show: function (slug) {
        var ok = F[slug + '/base'] && F[slug + '/rv'];
        el.hidden = !ok;
        if (!ok) return;
        ['base', 'rv'].forEach(function (v) { var f = F[slug + '/' + v]; rows[v].img.src = RV.url(f.src, f.sha8); rows[v].img.width = f.w; rows[v].img.height = f.h; });
        paint(0);
      }
    };
    var p0 = getPlayer();
    var prev = p0.opts.onTime;
    p0.opts.onTime = function (t, p) { paint(t); if (prev) prev(t, p); };
    return api;
  }

  /* ---------- lightbox player ---------- */
  RV.buildLightboxPlayer = function (spec, body, foot) {
    var slug = spec.slug, ex = RV.ex(slug);
    var views = spec.views.filter(function (v) { return !!RV.clip(slug, v); });
    if (!views.length) { body.appendChild(h('p', { class: 'lb-missing' }, 'This video is being prepared.')); return null; }
    var phone = U.isPhone();
    var shortLand = window.matchMedia && matchMedia('(max-height: 31.25em) and (orientation: landscape)').matches;
    /* phones and short landscape screens: one frame-rate control (the released models stay at 16 fps, their labels say so),
       the controls right after the picture */
    var compact = phone || shortLand;
    var grid = views.length === 4;
    var pick = null;
    var modelsCmp = grid || !!spec.models;
    if (grid && (phone || shortLand)) {
      pick = h('select', { class: 'sel-compare', 'aria-label': 'Compare RouteVid with' });
      views.slice(1).forEach(function (v) { pick.appendChild(h('option', { value: v }, RV.pickLabel(v))); });
      views = ['rv', views[1]];
      grid = false;
    }
    var two = views.length === 2;
    var variant = two && views[0] === 'rv' && RV.viewKind(views[1]) === 'variant';
    if (pick) modelsCmp = true;
    var lenses = [], lensSeg = null;
    var stillPair = two && !modelsCmp && RV.isStill(slug);
    if (two && views[0] === 'base' && !modelsCmp && ex.layout) lenses.push('boxes');
    if (stillPair && (views[0] === 'base' || variant)) {
      lensSeg = [['video', 'Video'], ['xray', 'Motion X-ray', 'X']];
      if (RV.lenses && RV.lenses.hasExposure(slug, views)) lensSeg.unshift(['exposure', 'Long exposure', 'E']);
    }
    var narrow = window.matchMedia && matchMedia('(max-width: 37.5em)').matches;
    /* RouteVid beside a released model on a wide screen: each tile carries its own frame-rate bar under the picture, and
       stacked tiles (a wipe) would put both bars on one spot, so this pair plays side by side only */
    var sideOnly = two && !variant && modelsCmp && !compact;
    var mode = grid && !phone ? 'grid' : two ? (narrow || sideOnly ? 'side' : (spec.mode || 'side')) : 'single';
    var modes = two && !sideOnly ? (variant ? ['side', 'blink', 'wipe'] : ['side', 'wipe']) : null;
    var fixed16 = function (v) { return modelsCmp && v !== 'rv' ? 16 : null; };
    var jump = two ? RV.jumpButton(function () { return p; }, function () { return slug; }) : null;
    var p = new RV.Player({
      id: 'lightbox-player', root: body, alwaysVisible: true, noPoster: views.length > 1, mode: mode, modes: modes, lenses: lenses.length ? lenses : null,
      lensSeg: lensSeg, extra: jump ? [jump] : null, startAt: views.length > 1 ? RV.leadIn(slug) : 0,
      rate: spec.rate || 64, speed: spec.speed || 1, moment: ex.moment, tileRates: modelsCmp && !compact, rateSelect: !modelsCmp || compact,
      longLabels: modelsCmp, label: 'Lightbox player',
      labelFor: spec.labelFor || null,
      slots: views.map(function (v) { return { slug: slug, view: v, fixed: fixed16(v) }; })
    });
    if (jump) jump.update();
    if (spec.lens === 'boxes' && lenses.indexOf('boxes') >= 0) p.setLens('boxes', true);
    if (lensSeg) p.setLensView(spec.lens === 'exposure' && lensSeg[0][0] === 'exposure' ? 'exposure' : spec.lens === 'xray' ? 'xray' : 'video', false);
    var notesBox = h('div', { class: 'ex-notes-wrap lb-notes' });
    if (compact && p.tr) {
      if (shortLand) {
        /* short landscape: the picture on the left; notes, then controls, in a column beside it */
        var side = h('div', { class: 'lb-side' });
        p.el.appendChild(side);
        side.appendChild(notesBox);
        side.appendChild(p.tr);
        if (p.hint) side.appendChild(p.hint);
        p.el.classList.add('lb-split');
      } else p.el.appendChild(notesBox);
    } else p.el.insertBefore(notesBox, p.tr || null);
    if (pick) {
      body.insertBefore(h('label', { class: 'field field-compare field-visible' }, [h('span', { class: 'field-label' }, 'Compare RouteVid with'), pick]), body.firstChild);
      pick.addEventListener('change', function () {
        p.show([null, { slug: slug, view: pick.value, fixed: 16 }], { keepTime: true });
        fillFoot();
      });
    }
    function fillFoot() {
      foot.innerHTML = '';
      notesBox.innerHTML = '';
      var n = ex.notes || {};
      var cfOnly = modelsCmp && spec.models && !pick && spec.views.length === 2;
      if (cfOnly) {
        /* RouteVid and Causal Forcing (our base model) only: the base model's notes, never a note about other models */
        var vb0 = n.vsBase || {};
        notesBox.appendChild(notesRow(U.ownedNote('blue', vb0.rv, 'left', 'RouteVid'), U.ownedNote('gray', vb0.base, 'right', 'Causal Forcing')));
      } else if (modelsCmp) {
        /* one released model beside RouteVid (the phone's "Compare RouteVid with" menu): the gray note names that model;
           the four-model view keeps "Baselines:" */
        var vm = n.vsModels || {}, one = pick ? pick.value : (views.length === 2 ? views[1] : null);
        notesBox.appendChild(notesRow(U.ownedNote('blue', vm.rv, 'left', 'RouteVid'),
          U.ownedNote('gray', vm.baselines, 'right', one ? RV.pickLabel(one) : null)));
      } else if (variant) {
        var vv = (n.vsVariant || {})[views[1]] || {};
        notesBox.appendChild(notesRow(U.note('blue', vv.rv, 'left'), U.note('gray', vv.variant, 'right')));
      } else if (two) {
        var vb = n.vsBase || {};
        notesBox.appendChild(notesRow(U.note('gray', vb.base, 'left'), U.note('blue', vb.rv, 'right')));
      }
      var meta = h('div', { class: 'ex-meta' });
      if (views.length > 1) meta.appendChild(U.noiseTag(variant ? 'Same initial noise, same frame rate' : 'Same initial noise'));
      if (lensSeg) meta.appendChild(h('span', { class: 'lens-legend lb-lens-legend' }));
      if (lenses.indexOf('boxes') >= 0) meta.appendChild(h('span', { class: 'lens-legend' }, RV.boxLegend(ex)));
      if (modelsCmp) meta.appendChild(h('span', { class: 'lens-legend' }, cfOnly ? 'Causal Forcing generates 16 fps.' : 'The released models generate 16 fps.'));
      else if (two && views.indexOf('base') >= 0) meta.appendChild(h('span', { class: 'lens-legend' }, SEC.base16 || 'Our base model generates 16 fps.'));
      if (!two && !grid && views[0] === 'rv' && RV.baseCmp(slug)) {
        var cmp = h('button', { type: 'button', class: 'btn btn-quiet' }, 'Compare with the base model');
        cmp.addEventListener('click', function () { RV.lightbox.open(RV.compareSpec(slug, p.rate), RV.lightbox.opener); });
        meta.appendChild(cmp);
      }
      var four = C.sections.models.grid.order;
      if (!modelsCmp && RV.has(slug, four)) {
        var cm4 = h('button', { type: 'button', class: 'btn btn-quiet' }, 'Compare the four models');
        cm4.addEventListener('click', function () { RV.lightbox.open(RV.modelsSpec(slug), RV.lightbox.opener); });
        meta.appendChild(cm4);
      }
      foot.appendChild(meta);
      lensLegend();
    }
    function lensLegend() {
      var el = foot.querySelector('.lb-lens-legend');
      if (!el) return;
      var t = p.lensView === 'xray' ? LEG.xray : p.lensView === 'exposure' ? LEG.exposure : '';
      el.textContent = t; el.hidden = !t;
    }
    p.opts.onLensView = lensLegend;
    fillFoot();
    /* at open the whole picture, Play and the frame rate are on screen: beside the picture, long notes go below the
       controls; a pair that still does not fit opens in Wipe */
    if (compact && p.el.classList.contains('lb-split') && !fitsOpen(p)) p.el.querySelector('.lb-side').insertBefore(notesBox, p.hint || null);
    if (compact && two && p.mode !== 'wipe' && p.hasMode('wipe') && !fitsOpen(p)) p.setMode('wipe');
    return p;
  };
  function fitsOpen(p) {
    var d = document.getElementById('lightbox');
    if (!d || !d.open) return true;
    var top0 = d.getBoundingClientRect().top - d.scrollTop, lim = d.clientHeight - 2;
    var ctl = p.rateSel || (p.tr && p.tr.querySelector('.pp'));
    var b = p.stage.getBoundingClientRect().bottom;
    if (ctl) b = Math.max(b, ctl.getBoundingClientRect().bottom);
    return b - top0 <= lim;
  }
})();
