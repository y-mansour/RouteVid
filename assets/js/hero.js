/* RouteVid project page: the hero, Figure 1 alive. Four stacked packs (base model above RouteVid, one decoder each)
   under one sync controller, the router's switchyard drawn over the white bands, a shared frame-rate row (normal speed
   only). The grid itself is static markup in index.html, so nothing shifts when this script wires it up. */
(function () {
  'use strict';
  var RV = window.RV || (window.RV = {}), C = RV.content;
  if (!C) return;
  var U = RV.util, h = U.h, s = U.s, $ = U.$, $$ = U.$$;

  /* tile geometry of a pack, as fractions of its height (base rows 0-359, band 360-407, RouteVid rows 408-767) */
  function geom(pk) {
    var H = pk.h || 768, t = pk.tiles || { base: [0, 0, 624, 360], rv: [0, 408, 624, 360] }, b = pk.band || [0, 360, 624, 48];
    return { base: [t.base[1] / H, t.base[3] / H], band: [b[1] / H, b[3] / H], rv: [t.rv[1] / H, t.rv[3] / H] };
  }

  /* the lens a comparison opens on: layout boxes for two placed objects; for a still scene (RV.isStill: static, no layout,
     a still key word or none) the long exposure, or the motion X-ray without one; a style or color word (the style expert,
     or a static prompt whose only key word is a span, such as the watercolor fox or the purple strawberry) opens as a wipe
     on the video itself */
  function lensFor(slug) {
    var ex = RV.ex(slug);
    if (ex.layout) return { mode: 'side', lens: 'boxes' };
    if (RV.isStill(slug)) return { mode: 'side', lens: RV.lenses && RV.lenses.hasExposure(slug, ['base', 'rv']) ? 'exposure' : 'xray' };
    var span = (ex.keys || []).some(function (k) { return k.kind === 'span'; });
    return { mode: ex.expert === 'style' || span ? 'wipe' : 'side' };
  }
  RV.lensFor = lensFor;
  /* the lightbox spec for a base-vs-RouteVid comparison of one example */
  RV.compareSpec = function (slug, rate) {
    var lf = lensFor(slug);
    return { slug: slug, views: ['base', 'rv'], mode: lf.mode, lens: lf.lens, rate: rate };
  };

  RV.sections.push(function hero() {
    var root = $('#hero'), grid = $('#hero-grid');
    if (!root || !grid) return;
    var cols = C.sections.hero.columns;
    var ready = cols.every(function (slug) { return !!RV.pack(slug); });
    var packs = $$('.pack', grid);
    if (!ready || packs.length !== cols.length) return fallback(root, grid, cols);
    var g = geom(RV.pack(cols[0]));
    var gutter = $('.hero-gutter', grid);

    packs.forEach(function (pack, i) {
      var slug = cols[i];
      var open = function () {
        RV.lightbox.open(RV.compareSpec(slug, player.rate), pack, { items: cols.map(function (c) { return RV.compareSpec(c, player.rate); }), i: i });
      };
      pack.addEventListener('click', function (e) { if (!e.target.closest('.bigplay')) open(); });
      pack.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });

    var yard = s('svg', { class: 'switchyard', 'aria-hidden': 'true', focusable: 'false' });
    grid.appendChild(yard);
    var panel = h('div', { class: 'hero-rvpanel', 'aria-hidden': 'true' });
    grid.appendChild(panel);   /* last child: the columns are placed by :nth-child */
    /* the dots row is in the static page (no shift on phones); the script fills it */
    var dots = $('#hero-dots') || h('div', { class: 'hero-dots', id: 'hero-dots', role: 'group', 'aria-label': 'Columns' });
    var counter = h('span', { class: 'hero-count', 'aria-hidden': 'true' }, '1 / ' + cols.length);
    cols.forEach(function (slug, i) {
      var b = h('button', { type: 'button', class: 'hero-dot', 'aria-label': 'Column ' + (i + 1) + ': ' + RV.ex(slug).chip },
        h('span', { class: 'hd-dot', 'aria-hidden': 'true' }));
      if (i === 0) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', function () { goCol(i, true); });
      dots.appendChild(b);
    });
    dots.appendChild(counter);
    if (!dots.parentNode) grid.parentNode.insertBefore(dots, grid.nextSibling);

    /* every play starts at 2.5 s, the frame of the posters, so the first motion on the page continues the picture */
    var START = 2.5;
    var mqOne = matchMedia('(max-width: 37.4375em)'), cur = 0, touched = false, autoScroll = false, autoT = 0;
    var wasPlaying = false, pulsed = false;
    var player = new RV.Player({
      id: 'hero-player', el: root, stageEl: grid, tiles: packs, mode: 'pack', rate: C.sections.hero.rate || 64,
      speed: 1, eager: true, labels: false,
      slots: cols.map(function (slug) { return { slug: slug, kind: 'pack' }; }),
      transportEl: $('#hero-controls'), scrub: false, step: false, compact: true, hint: false,
      label: 'Base model and RouteVid on ' + (['', 'one', 'two', 'three', 'four', 'five', 'six'][cols.length] || cols.length) + ' prompts', minVisible: 0.2,
      startAt: START, lazyInactive: mqOne.matches, independent: true,
      onChrome: labels, onWrap: onWrap, onTime: function (t) { carousel(t); },
      /* the overview's live crop waits for the hero's first play */
      onPlayState: function (p) {
        if (p.playing !== wasPlaying) { wasPlaying = p.playing; RV.sched.update(); }
        if (p.playing && !pulsed) { pulsed = true; pulse(); }
      }
    });
    /* the first play: one pulse leaves the router and lights each column's expert chip in turn */
    function pulse() {
      if (!RV.motion.animate()) return;
      root.classList.add('hero-pulse');
      setTimeout(function () { root.classList.remove('hero-pulse'); }, 1700);
    }
    RV.heroPlayer = player;

    /* the rate menu changes RouteVid's half; our base model keeps its generated 16 fps in every pack (each of its frames
       held 4 or 8 times at 64 and 128 fps), and its labels say so */
    function labels(p) {
      var rate = C.rateShort[String(p.rate)], base = RV.label('base', 16), rate16 = C.rateShort['16'];
      $$('.pk-cap-base .pk-cap-name, .hlg-base .hlg-name', root).forEach(function (e) { e.textContent = ''; e.appendChild(h('b', null, base)); });
      $$('.pk-cap-base .pk-cap-rate, .hlg-base .hlg-rate', root).forEach(function (e) { e.textContent = ' · ' + rate16; });
      $$('.pk-cap-rv .pk-cap-rate, .hlg-rv .hlg-rate', root).forEach(function (e) { e.textContent = ' · ' + rate; });
      $$('.hg-base .hg-name', root).forEach(function (e) { e.textContent = ''; e.appendChild(h('b', { class: 'hg-strong' }, base)); });
      $$('.hg-base .hg-rate', root).forEach(function (e) { e.textContent = rate16; });
      $$('.hg-rv .hg-rate', root).forEach(function (e) { e.textContent = rate; });
      packs.forEach(function (pk, i) {
        pk.setAttribute('aria-label', 'Open the comparison for: ' + RV.ex(cols[i]).prompt + '. Top: ' + base.toLowerCase() +
          ' at ' + rate16 + '; bottom: RouteVid at ' + rate + '.');
      });
    }

    /* phones: one column at a time, swipe or dots; untouched, each column plays one whole loop from 2.5 s back to 2.5 s,
       then the next one (loaded 1.5 s ahead) takes over at the same frame. Only the shown column (and the next one) load */
    var loop = { wrapped: false, pre: false };
    function goCol(i, user) {
      cur = (i + cols.length) % cols.length;
      if (user) touched = true;
      var col = grid.querySelector('.hero-col[data-i="' + cur + '"]');
      if (mqOne.matches && col) {
        autoScroll = !user;
        clearTimeout(autoT);
        autoT = setTimeout(function () { autoScroll = false; }, 900);
        grid.scrollTo({ left: col.offsetLeft - grid.querySelector('.hero-col').offsetLeft, behavior: RV.motion.animate() ? 'smooth' : 'auto' });
      }
      setActive();
    }
    function setActive() {
      $$('.hero-dot', dots).forEach(function (d, i) { if (i === cur) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      counter.textContent = (cur + 1) + ' / ' + cols.length;
      loop.wrapped = false; loop.pre = false;
      player.opts.lazyInactive = mqOne.matches;
      if (mqOne.matches) { player.setActive([cur]); player.seek(START, true); }
      else {
        player.preloaded = [];
        player.setActive(null);
        /* from the one-column layout (only one column loaded) back to four columns: load the others */
        if (player.attached && player.slots.some(function (sl) { return !sl.video; })) player.apply({ keepTime: true });
      }
      drawYard();
    }
    function onWrap() { if (mqOne.matches) loop.wrapped = true; }
    function carousel(t) {
      if (!mqOne.matches || touched || !RV.motion.animate() || !loop.wrapped || !player.playing) return;
      var nx = (cur + 1) % cols.length;
      if (!loop.pre && t >= START - 1.5) { loop.pre = true; player.preload([nx], START); }
      if (t >= START) goCol(nx, false);
    }
    grid.addEventListener('focusin', function (e) {
      if (!mqOne.matches) return;
      touched = true;
      var col = e.target.closest && e.target.closest('.hero-col');
      if (col && +col.getAttribute('data-i') !== cur) goCol(+col.getAttribute('data-i'), true);
    });
    grid.addEventListener('pointerdown', function () { if (mqOne.matches) touched = true; });
    grid.addEventListener('scroll', U.debounce(function () {
      if (!mqOne.matches) return;
      var c0 = grid.querySelector('.hero-col'), w = c0 ? c0.offsetWidth : grid.clientWidth;
      var i = Math.round(grid.scrollLeft / Math.max(1, w));
      if (i !== cur) { cur = U.clamp(i, 0, cols.length - 1); if (!autoScroll) touched = true; setActive(); }
    }, 120), { passive: true });
    if (mqOne.addEventListener) mqOne.addEventListener('change', function () { cur = 0; setActive(); });

    /* the switchyard: a trunk along each row of bands from the router, one branch per column in its expert colour */
    var drawn = false;
    function drawYard() {
      var g0 = grid.getBoundingClientRect();
      if (!g0.width) return;
      var sx = grid.scrollLeft || 0, W = Math.max(g0.width, grid.scrollWidth);
      var gr = { left: g0.left - sx, top: g0.top, right: g0.left - sx + W, width: W, height: g0.height };
      yard.setAttribute('viewBox', '0 0 ' + W.toFixed(1) + ' ' + gr.height.toFixed(1));
      yard.setAttribute('width', W.toFixed(1));
      yard.setAttribute('height', gr.height.toFixed(1));
      while (yard.firstChild) yard.removeChild(yard.firstChild);
      var rows = {};
      packs.forEach(function (pk, i) {
        var r = pk.getBoundingClientRect();
        if (!r.width) return;
        var key = Math.round(r.top);
        (rows[key] = rows[key] || []).push({ r: r, i: i });
      });
      var rsEl = gutter && $('.rs-dot', gutter), rs = rsEl ? rsEl.getBoundingClientRect() : { width: 0 };
      /* the soft blue panel spans the RouteVid row of the first row of packs (desktop and 2x2) */
      var firstKey = Object.keys(rows).sort(function (a, b) { return a - b; })[0];
      if (firstKey != null && !mqOne.matches) {
        var r0 = rows[firstKey], top0 = r0[0].r.top - gr.top + r0[0].r.height * (g.band[0] + g.band[1] / 2);
        var bot0 = r0[0].r.bottom - gr.top + 8;
        panel.style.cssText = 'top:' + top0.toFixed(1) + 'px;height:' + (bot0 - top0).toFixed(1) + 'px';
        panel.hidden = Object.keys(rows).length > 1;
      } else panel.hidden = true;
      var gutterOn = rs.width > 0;
      var k = 0;
      Object.keys(rows).sort(function (a, b) { return a - b; }).forEach(function (key, ri) {
        var row = rows[key];
        var y = row[0].r.top - gr.top + row[0].r.height * (g.band[0] + g.band[1] / 2);
        var x0 = gutterOn && ri === 0 ? rs.left + rs.width / 2 - gr.left : row[0].r.left - gr.left - 6;
        var x1 = row[row.length - 1].r.right - gr.left;
        yard.appendChild(s('path', { d: 'M' + x0.toFixed(1) + ' ' + y.toFixed(1) + ' H ' + x1.toFixed(1), class: 'yd-trunk', pathLength: '1', style: '--k:' + (k++) }));
        row.forEach(function (c) {
          var ex = RV.ex(cols[c.i]), e = RV.expert(ex.expert);
          var bx = c.r.left - gr.left + 14;
          var top = c.r.top - gr.top + c.r.height * g.rv[0] + 7;
          var d = 'M' + bx.toFixed(1) + ' ' + y.toFixed(1) + ' V ' + top.toFixed(1);
          yard.appendChild(s('path', { d: d, class: 'yd-case', stroke: e.text, pathLength: '1', style: '--k:' + (k + c.i) }));
          yard.appendChild(s('path', { d: d, class: 'yd-branch', stroke: e.line, pathLength: '1', style: '--k:' + (k + c.i) }));
          yard.appendChild(s('circle', { cx: bx.toFixed(1), cy: top.toFixed(1), r: '4.5', class: 'yd-dot', fill: e.line, stroke: e.text, style: '--k:' + (k + c.i) }));
          yard.appendChild(s('circle', { cx: bx.toFixed(1), cy: y.toFixed(1), r: '3', class: 'yd-node', style: '--k:' + (k + c.i) }));
        });
      });
      if (!drawn) {
        drawn = true;
        if (RV.motion.animate()) {
          root.classList.add('yard-pending');
          U.once(grid, function () { requestAnimationFrame(function () { root.classList.remove('yard-pending'); root.classList.add('yard-draw'); }); });
        }
      }
    }
    var ro = window.ResizeObserver ? new ResizeObserver(U.debounce(drawYard, 60)) : null;
    if (ro) ro.observe(grid); else window.addEventListener('resize', U.debounce(drawYard, 100));
    requestAnimationFrame(drawYard);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawYard);
    setActive();
  });

  /* until all four packs exist: a two-up player with the first column that has both clips */
  function fallback(root, grid, cols) {
    U.hiddenExample('hero', cols.filter(function (c) { return !RV.pack(c); }).join(','), 'pack missing');
    grid.innerHTML = '';
    var slug = cols.filter(function (c) { return RV.has(c, ['base', 'rv']); })[0] || null;
    root.classList.add('hero-fallback');
    if (!slug) { grid.appendChild(h('p', { class: 'hero-wait' }, 'Videos are being prepared.')); return; }
    var ex = RV.ex(slug);
    grid.appendChild(U.prompt(slug, { cls: 'hero-prompt' }));
    var host = h('div', { class: 'hero-fallback-player' });
    grid.appendChild(host);
    new RV.Player({ id: 'hero-player', root: host, mode: 'side', rate: 64, speed: 1, eager: true,
                    slots: [{ slug: slug, view: 'base' }, { slug: slug, view: 'rv' }], transportEl: $('#hero-controls'),
                    scrub: false, step: false, compact: true, moment: ex.moment });
  }
})();
