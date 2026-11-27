/* RouteVid project page: the gallery. Lanes (default): one drifting transit line per expert, every tile a station on
   it; or a mosaic of looping tiles (a few as large tiles); or the Reel. Filters, search and shuffle work in all three;
   and the hash state that restores a widget from a link. */
(function () {
  'use strict';
  var RV = window.RV || (window.RV = {}), C = RV.content;
  if (!C) return;
  var U = RV.util, h = U.h, $ = U.$, $$ = U.$$;

  var FILTERS = [
    ['all', 'All'], ['motion', 'Motion'], ['static', 'Static'], ['style', 'Style'],
    ['general', 'General'], ['span', 'Span ×4'], ['layout', 'Layout boxes']
  ];
  /* the folded mosaic fills four rows of six columns (six rows of four, twelve of two): 24 cells, a large tile counts four,
     so the first rows are full at every width */
  var FIRST_CELLS = 24;
  function matches(slug, f) {
    var ex = RV.ex(slug);
    if (f === 'all') return true;
    if (f === 'span') return ex.keys.some(function (k) { return k.kind === 'span'; });
    if (f === 'layout') return !!ex.layout;
    return ex.expert === f;
  }
  RV.galleryOpenSpec = function (slug) {
    return { slug: slug, views: ['rv'] };
  };

  RV.sections.push(function gallery() {
    var host = $('#gallery-grid'), bar = $('#gallery-filters');
    if (!host) return;
    var G = C.sections.gallery;
    var feats = G.featured || [];
    var slugs = feats.concat(G.more.filter(function (s) { return feats.indexOf(s) < 0; }));
    var tiles = [];
    var st = { f: 'all', q: '', all: false, order: null };
    slugs.forEach(function (slug) {
      var ex = RV.ex(slug);
      if (!ex || !RV.clip(slug, 'rv')) { U.hiddenExample('gallery', slug, 'RouteVid view missing'); return; }
      var feat = feats.indexOf(slug) >= 0;
      /* the search covers the prompt, the chip, the route and the "our prompt" tag the tile shows */
      var own = ex.ownPrompt ? ' ' + ((C.ownPrompt && C.ownPrompt.tag) || 'our prompt') : '';
      var t = { slug: slug, feat: feat, text: (ex.prompt + ' ' + ex.chip + ' ' + ex.route + own).toLowerCase() };
      var btn = RV.thumbTile(slug, 'rv', { aria: 'Play', open: function (b) { openTile(t, b); } });
      if (!btn) return;
      var e = RV.expert(ex.expert);
      /* the "our prompt" tag goes first here: the caption is clamped to two lines, so the clamp can only cut prompt text */
      var pr = U.prompt(slug, { cls: 'prompt-small', short: true, own: false });
      if (ex.ownPrompt) {
        var OT = C.ownPrompt || { tag: 'our prompt', title: 'Our own prompt, not from VBench' };
        pr.insertBefore(document.createTextNode(' '), pr.firstChild);
        pr.insertBefore(h('span', { class: 'prompt-own', title: OT.title }, OT.tag), pr.firstChild);
      }
      var cap = h('figcaption', { class: 'mz-cap', title: ex.prompt }, [
        pr,
        h('span', { class: 'gtile-meta' }, [U.chip(ex.expert, ex.route)])
      ]);
      var fig = h('figure', { class: 'mz-tile' + (feat ? ' mz-feat' : ''), 'data-slug': slug,
                              style: { '--line': e.line, '--text': e.text } }, [btn, cap]);
      host.appendChild(fig);
      t.el = fig;
      tiles.push(t);
    });
    /* lanes: one per expert, in the route map's order; each tile sits on its expert's line */
    var LANES = ['motion', 'static', 'style', 'general'];
    var lanesHost = h('div', { class: 'lanes', hidden: true });
    host.parentNode.insertBefore(lanesHost, host);
    var lanes = LANES.map(function (k, i) {
      var e = RV.expert(k);
      var n = tiles.filter(function (t) { return RV.ex(t.slug).expert === k; }).length;
      var track = h('div', { class: 'lane-track', tabindex: '-1' });
      var head = h('div', { class: 'lane-head' }, [U.chip(k, e.name + ' expert'), h('span', { class: 'lane-n' }, n + ' videos')]);
      var el = h('div', { class: 'lane lane-' + k, role: 'group', 'aria-label': e.name + ' expert: arrow keys move along the line', style: { '--line': e.line, '--text': e.text, '--tint': e.tint } }, [head, track]);
      lanesHost.appendChild(el);
      return { k: k, el: el, track: track, dir: i % 2 ? -1 : 1, pos: 0, hover: false, vis: false, ours: 0 };
    });
    /* the reel: one wide RouteVid player that moves to the next clip of the filter or search at each loop end, with the
       prompt as its subtitle and a rail of the clips under it */
    var reelHost = h('div', { class: 'gal-reel', hidden: true });
    host.parentNode.insertBefore(reelHost, host);
    var reel = null;
    function reelList() { return (st.order || tiles).filter(function (t) { return inView(t); }); }
    function buildReel() {
      if (reel) return;
      var list = reelList();
      if (!list.length) return;
      var cap = h('div', { class: 'gr-cap' });
      var stageHost = h('div', { class: 'gr-stage' });
      var rail = h('div', { class: 'gr-rail', role: 'group', 'aria-label': 'Clips in the reel' });
      reelHost.appendChild(cap); reelHost.appendChild(stageHost); reelHost.appendChild(rail);
      reel = { i: 0, list: list, cap: cap, rail: rail, btns: [] };
      reel.player = new RV.Player({ id: 'gallery-reel-player', root: stageHost, mode: 'single', rate: 64, speed: 1, group: 'gallery-reel',
        slots: [{ slug: list[0].slug, view: 'rv' }], label: 'Gallery reel: RouteVid, one clip after another',
        onWrap: function () { if (reel.list.length > 1) reelGo(reel.i + 1, false); } });
      reelRail();
      reelGo(0, false);
    }
    function reelRail() {
      reel.rail.innerHTML = '';
      reel.btns = reel.list.map(function (t, i) {
        var ex = RV.ex(t.slug), pu = RV.posterUrl(t.slug, 'rv', 416), e = RV.expert(ex.expert);
        var b = h('button', { type: 'button', class: 'gr-th', 'aria-pressed': 'false', 'aria-label': 'Play: ' + ex.prompt, style: { '--line': e.line } },
          [pu ? h('img', { src: pu, alt: '', loading: 'lazy', decoding: 'async', width: '416', height: '240' }) : null, h('span', { class: 'gr-th-t' }, ex.chip)]);
        b.addEventListener('click', function () { reelGo(i, true); });
        reel.rail.appendChild(b);
        return b;
      });
    }
    function reelGo(i, user) {
      var n = reel.list.length;
      if (!n) return;
      reel.i = (i + n) % n;
      var slug = reel.list[reel.i].slug, ex = RV.ex(slug);
      reel.player.show([{ slug: slug, view: 'rv' }], { keepTime: false, startAt: 0 });
      reel.cap.innerHTML = '';
      reel.cap.appendChild(U.prompt(slug, { cls: 'gr-prompt' }));
      reel.cap.appendChild(h('p', { class: 'gr-meta' }, [U.chip(ex.expert, ex.route),
        h('span', { class: 'gr-n' }, (reel.i + 1) + ' / ' + n)]));
      reel.btns.forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === reel.i)); });
      if (reel.btns[reel.i]) U.revealX(reel.btns[reel.i], reel.rail);
      if (user) { reel.player.userPaused = false; reel.player.userStarted = Date.now(); RV.sched.update(true); }
    }
    var reelNone = h('p', { class: 'gr-none', hidden: true }, 'No prompt matches. Clear the search or pick another filter.');
    reelHost.appendChild(reelNone);
    function reelRefresh() {
      if (!reel) { buildReel(); reelEmpty(!reel); return; }
      var cur = reel.list[reel.i] && reel.list[reel.i].slug;
      reel.list = reelList();
      reelRail();
      var j = reel.list.map(function (t) { return t.slug; }).indexOf(cur);
      reelEmpty(!reel.list.length);
      if (reel.list.length) { reelGo(j >= 0 ? j : 0, false); RV.sched.update(true); }
    }
    function reelEmpty(none) {
      reelNone.hidden = !none;
      if (!reel) return;
      reel.cap.hidden = none; reel.rail.hidden = none;
      reel.player.el.parentNode.hidden = none;
      /* nothing matches: pause the hidden clip; matches again: play on, unless the visitor had paused it */
      if (none && !reel.player.userPaused) { reel.emptyPaused = true; reel.player.userPaused = true; reel.player._pause(); RV.sched.update(); }
      else if (!none && reel.emptyPaused) { reel.emptyPaused = false; reel.player.userPaused = false; }
    }
    var view = 'lanes';
    var viewSeg = h('div', { class: 'seg gal-view', role: 'radiogroup', 'aria-label': 'Gallery view' });
    var viewBtns = {};
    [['lanes', 'Lanes'], ['mosaic', 'Mosaic'], ['reel', 'Reel']].forEach(function (m) {
      var b = h('button', { type: 'button', class: 'seg-btn', role: 'radio', 'aria-checked': String(m[0] === view) }, m[1]);
      b.addEventListener('click', function () { setView(m[0]); });
      viewBtns[m[0]] = b;
      viewSeg.appendChild(b);
    });
    U.roving(viewSeg);
    function setView(v) {
      view = v;
      for (var k in viewBtns) viewBtns[k].setAttribute('aria-checked', String(k === v));
      if (viewSeg.__roving) viewSeg.__roving();
      (st.order || tiles).forEach(function (t) {
        var dest = v === 'lanes' ? laneOf(t).track : host;
        if (t.el.parentNode !== dest) dest.appendChild(t.el);
      });
      lanesHost.hidden = v !== 'lanes';
      host.hidden = v !== 'mosaic';
      reelHost.hidden = v !== 'reel';
      apply(false);
      if (v === 'lanes') lanes.forEach(function (L) { if (L.dir < 0) { L.track.scrollLeft = L.track.scrollWidth; L.pos = L.track.scrollLeft; } });
    }
    function laneOf(t) { var k = RV.ex(t.slug).expert; return lanes.filter(function (L) { return L.k === k; })[0] || lanes[3]; }
    /* the drift: about 30 px/s, alternating direction, back and forth; hover, focus, a swipe, reduced or paused motion
       stop it (phones: swipe only) */
    var mqDrift = window.matchMedia ? matchMedia('(min-width: 45.0625em) and (hover: hover)') : { matches: false };
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var L = lanes.filter(function (x) { return x.el === e.target; })[0]; if (L) L.vis = e.isIntersecting; });
      kick();
    }, { threshold: 0.3 });
    lanes.forEach(function (L) {
      io.observe(L.el);
      L.el.addEventListener('pointerenter', function () { L.hover = true; });
      L.el.addEventListener('pointerleave', function () { L.hover = false; kick(); });
      L.el.addEventListener('focusin', function () { L.hover = true; });
      L.el.addEventListener('focusout', function (e) { if (!L.el.contains(e.relatedTarget)) { L.hover = false; kick(); } });
      /* the drift's own steps scroll the track about every 33 ms: only a visitor's scroll asks the scheduler at once (a
         stream of updates would keep postponing it); tick() asks it twice a second while the lanes drift */
      L.track.addEventListener('scroll', function () {
        if (Math.abs(L.track.scrollLeft - Math.round(L.pos)) > 2) { L.pos = L.track.scrollLeft; RV.sched.update(); }   /* the visitor scrolled */
      }, { passive: true });
    });
    function laneButtons(L) { return Array.prototype.filter.call(L.track.querySelectorAll('.thumb'), function (b) { return !b.closest('.mz-tile').hidden; }); }
    function laneTabs() {
      tiles.forEach(function (t) { var b = t.el.querySelector('.thumb'); if (b) b.tabIndex = view === 'lanes' ? -1 : 0; });
      if (view !== 'lanes') return;
      lanes.forEach(function (L) { var bs = laneButtons(L); if (bs[0]) bs[0].tabIndex = 0; });
    }
    lanes.forEach(function (L) {
      L.track.addEventListener('keydown', function (e) {
        var d = { ArrowLeft: -1, ArrowRight: 1, Home: -1e3, End: 1e3 }[e.key];
        if (!d || view !== 'lanes') return;
        var bs = laneButtons(L), i = bs.indexOf(document.activeElement);
        if (i < 0) return;
        e.preventDefault();
        var j = U.clamp(i + d, 0, bs.length - 1);
        bs.forEach(function (b) { b.tabIndex = -1; });
        bs[j].tabIndex = 0;
        bs[j].focus({ preventScroll: true });
        U.revealX(bs[j].closest('.mz-tile'), L.track);
      });
    });
    var raf = 0, last = 0, lastSched = 0;
    var root = document.documentElement;
    /* the lanes rest while the large player is open */
    function drifting(L) { return view === 'lanes' && L.vis && !L.hover && mqDrift.matches && RV.motion.animate() && document.visibilityState !== 'hidden' && !root.classList.contains('lb-open'); }
    function tick(now) {
      raf = 0;
      var dt = last ? Math.min(64, now - last) / 1000 : 0, any = false;
      last = now;
      lanes.forEach(function (L) {
        if (!drifting(L)) return;
        any = true;
        var max = L.track.scrollWidth - L.track.clientWidth;
        if (max <= 0) return;
        L.pos += L.dir * 30 * dt;
        if (L.pos >= max) { L.pos = max; L.dir = -1; }
        if (L.pos <= 0) { L.pos = 0; L.dir = 1; }
        L.track.scrollLeft = Math.round(L.pos);
      });
      if (any) {
        raf = requestAnimationFrame(tick);
        /* tiles that drift into view start playing */
        if (now - lastSched > 500) { lastSched = now; RV.sched.update(); }
      } else last = 0;
    }
    function kick() { if (!raf && lanes.some(drifting)) { last = 0; raf = requestAnimationFrame(tick); } }
    document.addEventListener('rv:motion', kick);
    document.addEventListener('visibilitychange', kick);
    var dlg = document.getElementById('lightbox');
    if (dlg) dlg.addEventListener('close', function () { setTimeout(kick, 0); });
    if (mqDrift.addEventListener) mqDrift.addEventListener('change', kick);

    var count = h('span', { class: 'gal-count', 'aria-live': 'polite' });
    var search = h('input', { type: 'search', class: 'gal-search', 'aria-label': 'Search prompts', placeholder: 'Search: watercolor, dog, left of…', autocomplete: 'off', spellcheck: 'false' });
    var shuffle = h('button', { type: 'button', class: 'btn btn-quiet gal-shuffle' }, [U.icon('shuffle'), 'Shuffle']);
    var more = $('#gallery-more');
    if (bar) {
      FILTERS.forEach(function (f) {
        var n = tiles.filter(function (t) { return matches(t.slug, f[0]); }).length;
        if (!n) return;
        var b = h('button', { type: 'button', class: 'filter', 'aria-pressed': String(f[0] === 'all'), 'data-f': f[0] }, [f[1], h('span', { class: 'filter-n' }, String(n))]);
        b.addEventListener('click', function () { st.f = f[0]; st.all = false; apply(true); });
        bar.appendChild(b);
      });
      var tools = h('div', { class: 'gal-tools' }, [viewSeg, search, shuffle, count]);
      bar.parentNode.insertBefore(tools, bar.nextSibling);
    }
    search.addEventListener('input', U.debounce(function () { st.q = search.value.trim().toLowerCase(); st.all = !!st.q; apply(false); }, 120));
    shuffle.addEventListener('click', function () {
      var arr = tiles.slice();
      for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = arr[i]; arr[i] = arr[j]; arr[j] = x; }
      st.order = arr;
      arr.forEach(function (t) { (view === 'lanes' ? laneOf(t).track : host).appendChild(t.el); });
      apply(false);
    });
    if (more) {
      more.setAttribute('aria-controls', 'gallery-grid');
      more.setAttribute('aria-expanded', 'false');
      more.addEventListener('click', function () {
        var before = (st.order || tiles).filter(function (t) { return !t.el.hidden; }).length;
        st.all = !st.all;
        apply(false);
        if (!st.all) { host.scrollIntoView({ block: 'start', behavior: RV.motion.animate() ? 'smooth' : 'auto' }); return; }
        var shown = (st.order || tiles).filter(function (t) { return !t.el.hidden; });
        var b = shown[before] && shown[before].el.querySelector('.thumb');
        if (b) b.focus();
      });
    }
    function inView(t) { return matches(t.slug, st.f) && (!st.q || st.q.split(/\s+/).every(function (w) { return t.text.indexOf(w) >= 0; })); }
    function shownList() {
      var list = (st.order || tiles).filter(function (t) { return !t.el.hidden; });
      if (view !== 'lanes') return list;
      var out = [];
      lanes.forEach(function (L) { out = out.concat(list.filter(function (t) { return laneOf(t) === L; })); });
      return out;
    }
    function openTile(t, b) {
      var list = shownList();
      RV.lightbox.open(RV.galleryOpenSpec(t.slug), b, { items: list.map(function (x) { return RV.galleryOpenSpec(x.slug); }), i: Math.max(0, list.indexOf(t)) });
    }
    function apply(user) {
      $$('.filter', bar).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-f') === st.f)); });
      var n = 0, total = 0, cells = 0, folded = 0, lanesView = view === 'lanes';
      var flat = st.f !== 'all' || !!st.q || !!st.order;
      (st.order || tiles).forEach(function (t) {
        var on = inView(t);
        var c = t.feat && !flat ? 4 : 1;
        var fits = on && cells + c <= FIRST_CELLS;
        if (on) total++;
        if (fits) { cells += c; folded++; }
        var show = on && (lanesView || view === 'reel' || st.all || fits);
        if (show) n++;
        t.el.hidden = !show;
      });
      lanes.forEach(function (L) {
        var k = 0;
        Array.prototype.forEach.call(L.track.children, function (c) { if (!c.hidden) k++; });
        L.el.hidden = !k;
        L.el.querySelector('.lane-n').textContent = k + (k === 1 ? ' video' : ' videos');
      });
      host.classList.toggle('mz-flat', flat);
      laneTabs();
      count.textContent = total ? n + ' of ' + total + (total === 1 ? ' video' : ' videos') : 'No prompt matches';
      if (view === 'reel') reelRefresh();
      if (more) {
        more.hidden = lanesView || view === 'reel' || folded >= total || !!st.q;
        more.textContent = st.all ? 'Show fewer' : 'Show all ' + total;
        more.setAttribute('aria-expanded', String(!!st.all));
      }
      kick();
      if (user) RV.hash.set(['gallery', st.f]);
      RV.sched.update();
    }
    setView('lanes');
    RV.galleryGo = function (f) { if (FILTERS.some(function (x) { return x[0] === f; })) { st.f = f; st.all = false; apply(false); return true; } return false; };
  });

  /* restore a widget from the hash: #experts/style/seine-oil?r=64, #frames/dog-running?r=128, #models/bund-watercolor,
     #components/no_span/canyon-van-gogh, #gallery/style, #watch/<slug> (opens that video in the lightbox) */
  RV.applyHash = function () {
    var st = RV.hash.parse();
    if (!st || st.path.length < 2) return;
    var sec = st.path[0], target = null;
    /* an outdated or mistyped link lands on its section with a clean address (a valid state, or the section alone) */
    var clean = function (to) { if (history.replaceState) history.replaceState(null, '', location.pathname + location.search + (to || '')); };
    if (sec === 'experts' && RV.expertRows) {
      var r = RV.expertRows[st.path[1]];
      if (r) { if (st.path[2]) r.go(st.path[2], st.q); target = r.el; }
      else { clean('#experts'); target = document.getElementById('experts'); }
    } else if (sec === 'frames' && RV.framesGo) {
      RV.framesGo(st.path[1], st.q);
      target = document.querySelector('#frames-scope .frames-top') || document.getElementById('frames');
    } else if (sec === 'models' && RV.modelsGo) {
      RV.modelsGo(st.path[1], st.q);
      target = document.querySelector('#models-grid .models-head') || document.getElementById('models');
    } else if (sec === 'components' && RV.componentRows) {
      var cr = RV.componentRows[st.path[1]] || RV.componentRows[Object.keys(RV.componentRows)[0]];
      if (cr) cr.go(RV.componentRows[st.path[1]] ? st.path[2] : null, st.q || {});
      target = document.querySelector('#components-rows .sb-main') || document.getElementById('components');
    } else if (sec === 'gallery' && RV.galleryGo) {
      if (!RV.galleryGo(st.path[1])) clean('#gallery');
      target = document.getElementById('gallery');
    } else if (sec === 'watch' && RV.ex(st.path[1]) && RV.clip(st.path[1], 'rv')) {
      /* #watch/<slug>/<set>: models, cf (RouteVid and Causal Forcing), base, rv; no set = the default view of the slug */
      var slug = st.path[1], ex = RV.ex(slug), set = st.path[2] || '', order = C.sections.models.grid.order, spec = null;
      var cmp = RV.baseCmp(slug);
      if (set === 'models' && RV.has(slug, order)) spec = RV.modelsSpec(slug);
      else if (set === 'cf' && RV.has(slug, ['rv', 'base'])) spec = { slug: slug, views: ['rv', 'base'], models: true };
      /* our base model with RouteVid where the example compares them; else RouteVid and Causal Forcing at 16 fps */
      else if (set === 'base' && cmp) spec = RV.compareSpec(slug);
      else if (set === 'base' && RV.has(slug, ['base', 'rv'])) spec = { slug: slug, views: ['rv', 'base'], models: true };
      else if (set === 'rv') spec = RV.galleryOpenSpec(slug);
      else spec = cmp ? RV.compareSpec(slug) : RV.galleryOpenSpec(slug);
      if (st.q.r && [16, 64, 128].indexOf(+st.q.r) >= 0) spec.rate = +st.q.r;
      RV.lightbox.open(spec, null, null, { fromHash: true });
      return;
    } else if (sec === 'watch' && history.replaceState) {
      history.replaceState(null, '', location.pathname + location.search);   /* an unknown video: drop the link quietly */
      return;
    }
    if (target) setTimeout(function () { target.scrollIntoView({ block: 'start' }); }, 50);
  };
})();
