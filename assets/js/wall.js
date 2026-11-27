/* RouteVid project page: the wall. Every base-vs-RouteVid pair of the page as one small tile. Each tile plays one
   16 fps pack (our base model above RouteVid, from the same initial noise), so flipping between the two is instant and
   frame-exact: the pack slides by half its height. Mouse: hover flips, click opens the comparison player. Touch and
   keyboard: tap or Enter flips, the corner button opens it. The switch flips every tile at once; Auto-flip alternates
   at each loop end of the first playing tile, with the playing tiles restarted in step, so each side plays one whole
   loop of 81 generated frames. */
(function () {
  'use strict';
  var RV = window.RV || (window.RV = {}), C = RV.content;
  if (!C) return;
  var U = RV.util, h = U.h, $ = U.$, $$ = U.$$;

  RV.sections.push(function wall() {
    var host = $('#experts-wall'), W = C.sections.experts && C.sections.experts.wall;
    if (!host || !W) return;
    var slugs = W.slugs.filter(function (slug) {
      var ok = !!RV.ex(slug) && !!RV.pack(slug, 'wall') && RV.has(slug, ['base', 'rv']);
      if (!ok) U.hiddenExample('wall', slug, 'wall pack or a view missing');
      return ok;
    });
    if (!slugs.length) { host.hidden = true; return; }
    var mouse = window.matchMedia ? matchMedia('(hover: hover) and (pointer: fine)') : { matches: false };
    var st = { all: 'base', filter: 'all', expanded: false, auto: 0 };
    function match(slug, f) {
      if (f === 'all') return true;
      return W.filter[slug] === f;
    }

    host.appendChild(h('header', { class: 'wall-head' }, [
      h('p', { class: 'xrow-kicker' }, h('span', { class: 'chip chip-layout chip-flip' }, [h('span', { class: 'chip-dot', 'aria-hidden': 'true' }), W.kicker])),
      h('h3', null, W.title),
      h('p', { class: 'xrow-lede' }, W.lede)
    ]));

    /* controls: filters (with counts), the flip-all switch, auto-flip */
    var bar = h('div', { class: 'wall-bar' });
    var filters = h('div', { class: 'filters wall-filters', role: 'group', 'aria-label': 'Filter the pairs' });
    W.filters.forEach(function (f) {
      var n = slugs.filter(function (s) { return match(s, f[0]); }).length;
      if (!n) return;
      var b = h('button', { type: 'button', class: 'filter', 'aria-pressed': String(f[0] === 'all'), 'data-f': f[0] },
        [f[1], h('span', { class: 'filter-n' }, String(n))]);
      b.addEventListener('click', function () { st.filter = f[0]; st.expanded = false; apply(); });
      filters.appendChild(b);
    });
    var flip = h('div', { class: 'seg wall-flip', role: 'radiogroup', 'aria-label': 'Show on every tile' });
    var flipBtns = {};
    ['base', 'rv'].forEach(function (v) {
      var b = h('button', { type: 'button', class: 'seg-btn wf-' + v, role: 'radio', 'aria-checked': String(v === st.all) },
        v === 'base' ? W.labels.base : W.labels.rv);
      b.addEventListener('click', function () { stopAuto(); setAll(v); });
      flipBtns[v] = b;
      flip.appendChild(b);
    });
    U.roving(flip);
    var autoBtn = h('button', { type: 'button', class: 'btn btn-quiet wall-auto', 'aria-pressed': 'false' }, [U.icon('shuffle'), W.labels.auto]);
    autoBtn.addEventListener('click', function () { if (st.auto) stopAuto(); else startAuto(); });
    /* surprise me: a random pair in the comparison player, most often one of the strongest (the first tiles) */
    var luck = h('button', { type: 'button', class: 'btn btn-quiet wall-luck' }, [U.icon('expand'), W.labels.surprise || 'Surprise me']);
    luck.addEventListener('click', function () {
      var shown = tiles.filter(function (x) { return match(x.slug, st.filter); });
      if (!shown.length) return;
      var top = shown.slice(0, Math.min(16, shown.length)), pool = Math.random() < 0.7 ? top : shown;
      if (pool.length > 1) pool = pool.filter(function (x) { return x !== luck.last; });
      var t = pool[Math.floor(Math.random() * pool.length)];
      luck.last = t;
      openTile(t, luck);
    });
    var count = h('span', { class: 'gal-count', 'aria-live': 'polite' });
    bar.appendChild(filters);
    bar.appendChild(h('div', { class: 'wall-ctl' }, [h('span', { class: 'field-label' }, W.labels.show), flip, autoBtn, luck]));
    host.appendChild(bar);
    host.appendChild(h('p', { class: 'wall-legend' }, [U.noiseTag('Same initial noise in every tile'), h('span', { class: 'lens-legend' }, W.legend)]));

    var grid = h('div', { class: 'wall-grid', id: 'wall-grid' });
    host.appendChild(grid);
    var more = h('button', { type: 'button', class: 'btn btn-line wall-more', 'aria-expanded': 'false', 'aria-controls': 'wall-grid' });
    more.addEventListener('click', function () {
      var before = tiles.filter(function (t) { return !t.el.hidden; }).length;
      st.expanded = !st.expanded;
      apply();
      if (!st.expanded) { host.scrollIntoView({ block: 'start' }); return; }
      /* keyboard and screen-reader users land on the first tile that just appeared */
      var shown = tiles.filter(function (t) { return !t.el.hidden; });
      if (shown[before]) shown[before].btn.focus();
    });
    host.appendChild(h('p', { class: 'wall-more-row' }, [more, count]));

    var tiles = slugs.map(function (slug, i) { return tile(slug, i); });

    function tile(slug, i) {
      var ex = RV.ex(slug), vb = (ex.notes && ex.notes.vsBase) || {};
      var t = { slug: slug, pin: null, hover: null };
      var fig = h('figure', { class: 'wtile', 'data-slug': slug });
      var media = h('div', { class: 'wt-media' });
      var btn = h('button', { type: 'button', class: 'wt-flip', 'aria-pressed': 'false' });
      var box = h('div', { class: 'wt-box' });
      btn.appendChild(box);
      var p = new RV.Player({ root: box, mode: 'single', transport: false, labels: false, thumb: true, bigPlay: false,
                              slots: [{ slug: slug, view: 'pack', kind: 'pack', fam: 'wall' }], group: null, cls: 'thumb-player wall-player',
                              onWrap: function () { tileWrapped(t); } });
      p.stage.removeAttribute('tabindex');
      t.player = p;
      var label = h('span', { class: 'wt-label', 'aria-hidden': 'true' }, [
        h('span', { class: 'wt-name wt-base' }, W.labels.base), h('span', { class: 'wt-name wt-rv' }, W.labels.rv),
        h('span', { class: 'wt-rate' }, C.rateShort['16'])
      ]);
      var open = h('button', { type: 'button', class: 'wt-open', 'aria-label': W.labels.open + ': ' + ex.prompt, title: W.labels.open }, U.icon('expand'));
      media.appendChild(btn);
      media.appendChild(label);
      media.appendChild(open);
      var notes = h('p', { class: 'wt-notes' }, [
        h('span', { class: 'wt-note wt-note-base note-gray' }, [U.icon('x', 'note-icon'), vb.base]),
        h('span', { class: 'wt-note wt-note-rv note-blue' }, [U.icon('check', 'note-icon'), vb.rv])
      ]);
      fig.appendChild(media);
      fig.appendChild(h('figcaption', null, [notes, U.prompt(slug, { cls: 'prompt-small', short: true })]));
      grid.appendChild(fig);
      t.el = fig; t.btn = btn;

      var lastPointer = '';
      btn.addEventListener('pointerdown', function (e) { lastPointer = e.pointerType || ''; });
      btn.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse' || !mouse.matches) return;
        t.hover = other(t.pin || st.all);
        stopAuto();
        paint(t);
      });
      btn.addEventListener('pointerleave', function (e) {
        if (e.pointerType !== 'mouse') return;
        t.hover = null;
        paint(t);
      });
      btn.addEventListener('click', function (e) {
        var how = e.detail === 0 ? 'key' : lastPointer;
        lastPointer = '';
        if (how === 'mouse' && mouse.matches) { openTile(t, btn); return; }
        stopAuto();
        var shown = t.pin || st.all;
        t.pin = other(shown) === st.all ? null : other(shown);
        t.hover = null;
        paint(t);
      });
      open.addEventListener('click', function () { openTile(t, open); });
      paint(t);
      return t;
    }
    function other(v) { return v === 'rv' ? 'base' : 'rv'; }
    function eff(t) { return t.hover || t.pin || st.all; }
    function paint(t) {
      var v = eff(t), ex = RV.ex(t.slug);
      t.el.classList.toggle('is-rv', v === 'rv');
      clearTimeout(t.labT);
      var lab = function () { t.el.classList.toggle('lab-rv', v === 'rv'); };
      if (!RV.motion.animate()) lab();
      else t.labT = setTimeout(lab, (parseFloat(t.el.style.getPropertyValue('--d')) || 0) + 170);
      t.btn.setAttribute('aria-pressed', String(v === 'rv'));
      t.btn.setAttribute('aria-label', (v === 'rv' ? W.labels.rv : W.labels.base) + ' (' + C.rateShort['16'] + '). ' +
        (mouse.matches ? W.labels.hintMouse : W.labels.hintTouch) + ' ' + ex.prompt);
    }
    function openTile(t, opener) {
      stopAuto();
      var shown = tiles.filter(function (x) { return match(x.slug, st.filter); });
      RV.lightbox.open(RV.compareSpec(t.slug), opener, { items: shown.map(function (x) { return RV.compareSpec(x.slug); }), i: Math.max(0, shown.indexOf(t)) });
    }
    /* flip every tile (hidden ones too, so a filter or "Show all" never reveals a tile on the other side), as a
       cascade over the visible ones */
    function setAll(v) {
      st.all = v;
      for (var k in flipBtns) flipBtns[k].setAttribute('aria-checked', String(k === v));
      if (flip.__roving) flip.__roving();
      tiles.forEach(function (t) {
        if (!t.el.hidden) return;
        t.el.style.setProperty('--d', '0');
        t.pin = null; t.hover = null;
        paint(t);
      });
      var shown = tiles.filter(function (t) { return !t.el.hidden; });
      var vh = window.innerHeight, xs = [], ys = [];
      var pos = shown.map(function (t) {
        var r = t.el.querySelector('.wt-media').getBoundingClientRect();
        return { t: t, x: Math.round(r.left), y: Math.round(r.top), vis: r.bottom > 0 && r.top < vh };
      });
      function rank(list, v) { for (var i = 0; i < list.length; i++) if (Math.abs(list[i] - v) < 8) return i; list.push(v); list.sort(function (a, b) { return a - b; }); return rank(list, v); }
      pos.forEach(function (p) { rank(xs, p.x); rank(ys, p.y); });
      pos.forEach(function (p) {
        var diag = rank(xs, p.x) + rank(ys, p.y);
        p.t.el.style.setProperty('--d', RV.motion.animate() && p.vis ? String(Math.min(600, 45 * diag)) : '0');
        p.t.pin = null;
        paint(p.t);
      });
    }
    /* auto-flip: one whole loop per side. The first visible playing tile is the clock: at its loop end every tile flips,
       and playing tiles that drifted out of step restart with it (a fallback timer covers a wall with no playing tile) */
    var LOOP = 81 / 16;
    function lead() {
      var vh = window.innerHeight;
      return tiles.filter(function (t) {
        if (t.el.hidden || !t.player.playing) return false;
        var r = t.el.getBoundingClientRect();
        return r.bottom > 0 && r.top < vh;
      })[0] || null;
    }
    function inView() { var r = host.getBoundingClientRect(); return document.visibilityState !== 'hidden' && r.bottom > 0 && r.top < window.innerHeight; }
    function flipNow() {
      st.lastFlip = Date.now();
      setAll(other(st.all));
    }
    function restartInStep(t0) {
      var lt = t0 != null ? t0 : 0;
      tiles.forEach(function (t) {
        if (t.el.hidden || !t.player.attached || !t.player.playing) return;
        if (Math.abs(t.player.time() - lt) > 0.25) t.player.seek(lt + 0.001, true);
      });
    }
    function tileWrapped(t) {
      if (!st.auto || !inView() || lead() !== t) return;
      flipNow();
      restartInStep(t.player.time());
    }
    function startAuto() {
      if (!RV.motion.animate()) return;
      st.auto = setInterval(function () {
        if (!inView()) { st.lastFlip = Date.now(); return; }
        if (!lead() && Date.now() - (st.lastFlip || 0) > LOOP * 1000 + 1200) flipNow();
      }, 1000);
      autoBtn.setAttribute('aria-pressed', 'true');
      /* start every playing tile at the first frame, so the first side plays its whole loop */
      st.lastFlip = Date.now();
      restartInStep(0);
    }
    function stopAuto() {
      if (!st.auto) return;
      clearInterval(st.auto);
      st.auto = 0;
      autoBtn.setAttribute('aria-pressed', 'false');
    }
    /* auto-flip is an animation: hidden with reduced motion or while motion is paused; playing again brings it back if
       it was flipping (and nobody touched the wall meanwhile) */
    var autoResume = false;
    function motionChanged() {
      var animate = RV.motion.animate();
      if (!animate && st.auto) { autoResume = true; stopAuto(); }
      else if (animate && autoResume) { autoResume = false; if (!st.auto) startAuto(); }
      autoBtn.hidden = !animate;
    }
    document.addEventListener('rv:motion', motionChanged);
    motionChanged();
    /* the wall flips by itself the first time it is in view (any interaction with it stops that); first seen while
       motion is paused, it starts at the first play */
    if (tiles.length) U.once(tiles[0].el, function () { if (!st.touched) { if (RV.motion.animate()) startAuto(); else autoResume = true; } });
    host.addEventListener('pointerdown', function () { st.touched = true; autoResume = false; }, true);
    host.addEventListener('keydown', function () { st.touched = true; autoResume = false; }, true);

    /* phones show fewer tiles first (two small columns) */
    var mqSmall = window.matchMedia ? matchMedia('(max-width: 37.4375em)') : { matches: false };
    function firstN() { return mqSmall.matches ? (W.firstPhone || 8) : (W.first || 16); }
    if (mqSmall.addEventListener) mqSmall.addEventListener('change', function () { apply(); });
    function apply() {
      $$('.filter', filters).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-f') === st.filter)); });
      var inF = tiles.filter(function (t) { return match(t.slug, st.filter); });
      var cap = st.expanded ? inF.length : Math.min(inF.length, firstN());
      var n = 0;
      tiles.forEach(function (t) {
        var on = match(t.slug, st.filter) && n < cap;
        if (on) n++;
        var was = !t.el.hidden;
        t.el.hidden = !on;
        t.el.style.setProperty('--d', '0');
        /* a tile that appears follows the switch (setAll already painted it; this repaints its label at once) */
        if (on && !was) { t.hover = null; paint(t); }
      });
      more.hidden = inF.length <= firstN();
      more.textContent = st.expanded ? W.labels.fewer : W.labels.more.replace('{n}', String(inF.length));
      more.setAttribute('aria-expanded', String(!!st.expanded));
      count.textContent = n + ' of ' + inF.length + ' ' + (inF.length === 1 ? W.labels.pair || 'pair' : W.labels.pairs);
      RV.sched.update();
    }
    apply();
  });
})();
