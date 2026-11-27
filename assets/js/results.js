/* RouteVid project page: results (the scoreboard, the paper's timeline figure, both parts add up, ranking figure). */
(function () {
  'use strict';
  var RV = window.RV || (window.RV = {}), C = RV.content;
  if (!C) return;
  var U = RV.util, h = U.h, $ = U.$, $$ = U.$$;

  RV.sections.push(function results() {
    var fig = $('#results-figure'), pf = fig && U.figure('progress');
    if (fig) { if (pf) fig.appendChild(pf); else fig.hidden = true; }
    /* the headline numbers count up from our base model's 85.31 when they come into view; the page text keeps the true
       values (a visually hidden copy next to the animated digits), and the start value is set only just before */
    var counted = false;
    var counts = $$('[data-count]').map(function (el) {
      var v = parseFloat(el.getAttribute('data-count')), dec = (el.getAttribute('data-count').split('.')[1] || '').length;
      var from = parseFloat(el.getAttribute('data-from') || 'NaN');
      el.textContent = v.toFixed(dec);
      var c = { el: el, v: v, dec: dec, from: from, done: false };
      if (!RV.motion.animate() || isNaN(from) || from === v) { c.done = true; return c; }
      U.lazy(el, function () {
        if (!RV.motion.animate() || c.done) return;
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) return;
        el.textContent = from.toFixed(dec);
        U.once(el, function () { if (!c.done) { c.done = true; U.countUp(el, v, dec, from); } });
      });
      return c;
    });
    document.addEventListener('rv:jump', function (e) {
      var id = e.detail && e.detail.id;
      if (id !== 'results' || counted || !RV.motion.animate()) return;
      counted = true;
      counts.forEach(function (c) {
        if (c.done) return;
        c.done = true;
        c.el.textContent = c.from.toFixed(c.dec);
        setTimeout(function () { U.countUp(c.el, c.v, c.dec, c.from); }, 120);
      });
    });
    var rk = $('#ranking-figure');
    if (rk) {
      var rf = RV.media.figures.ranking && U.figure('ranking');
      if (rf) rk.appendChild(rf);
      else { var d = rk.closest('details'); if (d) d.hidden = true; }
    }
    buildup();
  });

  /* the paper's Table 2 as a chain (base model, + prompt-routed experts, + frame synthesis = RouteVid; the quality mode
     below); a click plays that configuration */
  function buildup() {
    var host = $('#buildup');
    if (!host) return;
    var B = C.numbers.buildup;
    var demos = C.sections.results.buildup.demo.filter(function (slug) {
      return RV.clipRates(slug, 'rv').length === 3 && RV.baseCmp(slug);
    });
    var cells = [
      { key: 'base', view: 'base', rate: 16, v: B.base, label: 'Base model', sub: '16 fps' },
      { key: 'experts', view: 'rv', rate: 16, v: B.experts, label: '+ prompt-routed experts', sub: '16 fps',
        gain: ['bu-g-left', B.expertGain[0]] },
      { key: 'both', view: 'rv', rate: 64, v: B.both, label: '+ frame synthesis = RouteVid', sub: 'default mode · 64 fps',
        gain: ['bu-g-bottom', B.fsGain[0]] }
    ];
    var sq = h('div', { class: 'bu-chain', role: 'group', 'aria-label': 'VBench Total as the two parts are added' });
    var btns = {};
    cells.forEach(function (c, i) {
      if (c.gain) sq.appendChild(h('span', { class: 'bu-gain ' + c.gain[0], 'aria-hidden': 'true', style: { '--step': String(i) } },
        [h('span', { class: 'bu-arrow' }, '↓'), '+' + c.gain[1].toFixed(2)]));
      var b = h('button', { type: 'button', class: 'bu-cell bu-' + c.key, 'aria-pressed': 'false', style: { '--step': String(i) },
                            'aria-label': c.label + ', ' + c.sub + ': VBench Total ' + c.v.toFixed(2) +
                                          (c.gain ? ' (+' + c.gain[1].toFixed(2) + ')' : '') + '. Play this configuration.' },
        [h('span', { class: 'bu-v' }, c.v.toFixed(2)), h('span', { class: 'bu-l' }, c.label), h('span', { class: 'bu-s' }, c.sub)]);
      b.addEventListener('click', function () { pick(c.view, c.rate, true); });
      btns[c.key] = b;
      sq.appendChild(b);
    });
    var q = h('button', { type: 'button', class: 'bu-quality', 'aria-pressed': 'false', 'aria-label': 'Quality mode, 128 fps: VBench Total ' + B.quality.toFixed(2) + '. Play it.' },
      [h('span', { class: 'bu-l' }, 'Quality mode · 8× · 128 fps'), h('span', { class: 'bu-v' }, B.quality.toFixed(2))]);
    q.addEventListener('click', function () { pick('rv', 128, true); });
    btns.quality = q;
    var left = h('div', { class: 'bu-left' }, [sq, q]);
    host.appendChild(left);
    if (!demos.length) return;
    var right = h('div', { class: 'bu-right' });
    host.appendChild(right);
    var slug = demos[0], view = 'rv', rate = 64;
    var promptBox = h('div', { class: 'ex-prompt bu-prompt' });
    right.appendChild(promptBox);
    /* two-up: our base model at 16 fps stays on the left; the clicked configuration plays on the right */
    var player = new RV.Player({
      id: 'buildup-player', root: right, mode: 'wipe', modes: ['wipe', 'side'], rate: 64, speed: 1, moment: RV.ex(slug).moment,
      startAt: RV.leadIn ? RV.leadIn(slug) : 0, hint: false, sweep: true,
      slots: [{ slug: slug, view: 'base', fixed: 16 }, { slug: slug, view: 'rv' }], label: 'Our base model and the selected configuration',
      labelFor: function (s, r) { return s.i === 0 ? 'Base model' : RV.label(s.d.view, r); },
      onRate: function (p) { rate = p.rate; mark(); notes(); }
    });
    var BN = C.sections.results.notes || {};
    var notesBox = h('div', { class: 'ex-notes-wrap bu-notes' });
    player.el.insertBefore(notesBox, player.tr || null);
    right.appendChild(h('div', { class: 'ex-meta bu-meta' }, [U.noiseTag('Same prompt, same initial noise in every step'),
      h('span', { class: 'lens-legend' }, BN.left || 'Left: our base model at 16 fps, for reference.')]));
    /* what to look for in the selected cell: the base model's miss on the left; RouteVid's fix, or what frame synthesis adds */
    function noteSet(sl, v, r) {
      var ex = RV.ex(sl), vb = (ex.notes && ex.notes.vsBase) || {};
      var right2;
      if (v === 'base') {
        /* our base model plays its generated 16 fps on both sides */
        right2 = h('p', { class: 'note note-neutral note-right' }, BN.same16 || '');
      } else {
        right2 = U.note('blue', vb.rv + (r === 128 && BN.ins128 ? ' · ' + BN.ins128 : r === 64 && BN.ins64 ? ' · ' + BN.ins64 : ''), 'right');
      }
      return RV.notesRow(U.note('gray', vb.base, 'left'), right2);
    }
    function paintNotes(c) { notesBox.innerHTML = ''; notesBox.appendChild(noteSet(c[0], c[1], c[2])); }
    function notes() {
      paintNotes([slug, view, rate]);
    }
    var nav = RV.exNav(demos, function (sl) {
      slug = sl;
      player.show([{ slug: sl, view: 'base', fixed: 16 }, { slug: sl, view: view }], { keepTime: false, startAt: RV.leadIn ? RV.leadIn(sl) : 0, moment: RV.ex(sl).moment });
      promptBox.innerHTML = '';
      promptBox.appendChild(U.prompt(sl, { cls: 'prompt-small' }));
      notes();
    }, { label: 'Demo prompts' });
    right.appendChild(nav.el);
    function pick(v, r, user, restart) {
      var viewChanged = v !== view;
      view = v; rate = r;
      /* the guided pass starts every step 1.5 s before the moment, so each step shows it */
      if (restart && RV.leadIn) player.seek(RV.leadIn(slug) + 0.001, true);
      /* the rate the cell asks for wins over the player's preferred rate */
      player.prefRate = r;
      if (viewChanged) {
        player.rate = r;
        player.show([null, { slug: slug, view: v }], { keepTime: true });
      } else player.setRate(r, user);
      mark();
      notes();
      if (user) { player.userPaused = false; player.userStarted = Date.now(); RV.sched.update(true); revealPlayer(); }
    }
    /* on phones the chain sits above the player: a tap scrolls just enough to show the whole player, so the chain stays
       in view for the next tap (never past the sticky bar) */
    function revealPlayer() {
      var r = player.stage.getBoundingClientRect(), vh = window.innerHeight || document.documentElement.clientHeight;
      var bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar')) || 0;
      if (!r.height || (r.top >= bar && r.bottom <= vh)) return;
      var dy = r.bottom - (vh - 8);
      if (r.top - dy < bar + 8) dy = r.top - (bar + 8);
      if (Math.abs(dy) > 2) window.scrollBy({ top: dy, behavior: RV.motion.animate() ? 'smooth' : 'auto' });
    }
    var GAINS = { experts: ['bu-g-left'], both: ['bu-g-bottom'] };
    function mark() {
      /* our base model is shown at its generated 16 fps only (the rate menu applies to RouteVid) */
      var key = view === 'base' ? 'base' : (rate === 16 ? 'experts' : rate === 64 ? 'both' : 'quality');
      for (var k in btns) btns[k].setAttribute('aria-pressed', String(k === key));
      $$('.bu-gain', sq).forEach(function (g) { g.classList.toggle('is-lit', (GAINS[key] || []).some(function (c) { return g.classList.contains(c); })); });
    }
    nav.select(0, false);
    mark();
    /* the notes keep the height of the tallest state of any demo (every view and rate the player can reach), so the
       guided pass never moves the page */
    var combos = [];
    demos.forEach(function (sl) { [['base', 16], ['rv', 16], ['rv', 64], ['rv', 128]].forEach(function (c) { combos.push([sl, c[0], c[1]]); }); });
    U.reserve(notesBox, combos, paintNotes, function () { paintNotes([slug, view, rate]); });

    /* one guided pass on first view: base model, + prompt-routed experts, + frame synthesis (5 s), quality mode (3 s
       each otherwise); the first click or key in the block ends it */
    var tour = null;
    function stopTour() { if (tour) { clearTimeout(tour); tour = null; host.classList.remove('is-touring'); } }
    ['click', 'keydown'].forEach(function (ev) { host.addEventListener(ev, function (e) { if (e.isTrusted !== false) stopTour(); }, true); });
    document.addEventListener('rv:motion', function () { if (!RV.motion.animate()) stopTour(); });
    var steps = [['base', 16], ['rv', 16], ['rv', 64], ['rv', 128]];
    U.once(sq, function () {
      if (!RV.motion.animate()) return;
      var i = 0;
      host.classList.add('is-touring');
      (function next() {
        if (document.visibilityState === 'hidden') { tour = setTimeout(next, 1000); return; }
        var st2 = steps[i];
        pick(st2[0], st2[1], false, true);
        i++;
        tour = i < steps.length ? setTimeout(next, st2[0] === 'rv' && st2[1] === 64 ? 5000 : 3000) : null;
        if (!tour) host.classList.remove('is-touring');
      })();
    });
  }
})();
