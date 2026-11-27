/* RouteVid project page: frame rate, the page's dark screening room. The microscope (RouteVid's generated frames at
   16 fps against our frame synthesis at 128 or 64 fps, synced) side by side, as a wipe, or as one picture in three
   bands (16 | 64 | 128) with draggable seams; an automatic slow motion that eases into 1/4x at each example's moment; live frame
   counters (counted from 1); a flipbook and a strip of the inserted frames that scrubs the player; the cost cards and
   the clock race. The only player of the page with slow motion (every other player plays at normal speed): 1x, 1/2x and
   1/4x on every clip, 1/8x only on the clips of sections.frames.eighth. A steady 1/4x plays over the whole loop on the
   clips of sections.frames.quarter (and eighth); on the others (the dog) 1/4x plays inside the automatic slow motion's
   1/4x window and 1/2x outside it. */
(function () {
  'use strict';
  var RV = window.RV || (window.RV = {}), C = RV.content;
  if (!C) return;
  var U = RV.util, h = U.h, $ = U.$, $$ = U.$$;
  var SEC = C.sections.frames;

  RV.sections.push(function frames() {
    var host = $('#frames-scope');
    if (!host) return;
    var slugs = SEC.examples.filter(function (slug) {
      var ok = RV.clipRates(slug, 'rv').length === 3;
      if (!ok) U.hiddenExample('frames', slug, 'RouteVid rates missing');
      return ok;
    });
    if (!slugs.length) return;
    var first = slugs[0], cur = first, view = 'side';
    /* the slowest step of the automatic slow motion and of Hold to slow time; the steady speed without the automatic slow
       motion (1x: the visitor slows down with the speed menu or by holding) */
    var SLOW = 0.25, HALF = 0.5, STEADY = SEC.speed || 1, EIGHTH = SEC.eighth || [], QUARTER = SEC.quarter || [];
    /* the automatic slow motion's 1/4x window, in seconds from the example's moment */
    var W0 = -0.42, W1 = 0.36;
    var inWindow = function (slug, t) { var d = t - (RV.ex(slug).moment || 2.5); return d >= W0 && d < W1; };
    /* a steady 1/4x over the whole loop: the clips of sections.frames.quarter and eighth */
    var quarterAll = function (slug) { return QUARTER.indexOf(slug) >= 0 || EIGHTH.indexOf(slug) >= 0; };
    /* the menu of a clip: [speed, menu label, pill label]; on the other clips the 1/4x option says that it plays 1/4x at
       the moment (1/2x elsewhere) */
    var speedsFor = function (slug) {
      return C.speeds.filter(function (x) { return x[0] >= SLOW || EIGHTH.indexOf(slug) >= 0; }).map(function (x) {
        return x[0] < HALF && !quarterAll(slug) ? [x[0], x[1] + ' ' + (SEC.atMoment || 'at the moment'), x[1]] : x;
      });
    };
    /* the speed that plays at time t for a speed the visitor asked for */
    var capAt = function (slug, t, sp) { return sp >= HALF || quarterAll(slug) || inWindow(slug, t) ? sp : HALF; };
    /* a second of real time before the automatic slow motion eases into the moment (at 1x, 1.5 s of video) */
    var startOf = function (slug) { return Math.max(0, (RV.ex(slug).moment || 2.5) - 1.5); };
    var mqNarrow = window.matchMedia ? matchMedia('(max-width: 37.5em)') : { matches: false };
    var subjectX = function (slug) {
      if (mqNarrow.matches) return 50;
      var st = RV.media.strips[slug];
      return st && st.crop ? U.clamp((st.crop[0] + st.crop[2] / 2) / 832 * 100, 32, 68) : 50;
    };
    var defs = function (slug) { return [{ slug: slug, view: 'rv', fixed: 16 }, { slug: slug, view: 'rv', fixed: 64 }, { slug: slug, view: 'rv' }]; };
    var total = h('p', { class: 'ftotal' });

    /* view control: Side by side · Wipe · 16 · 64 · 128, and "Hold to slow time" (one tab stop; arrows move) */
    var seg = h('div', { class: 'seg frames-view', role: 'radiogroup', 'aria-label': 'View' });
    var segBtns = {}, order = ['side', 'wipe', 'tri'];
    order.forEach(function (m, i) {
      var b = h('button', { type: 'button', class: 'seg-btn', role: 'radio', 'aria-checked': String(m === view), tabindex: m === view ? '0' : '-1' }, SEC.modes[m]);
      b.addEventListener('click', function () { setView(m, true); });
      b.addEventListener('keydown', function (e) {
        if (!/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
        e.preventDefault();
        var j = (i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + order.length) % order.length;
        setView(order[j], true);
        segBtns[order[j]].focus();
      });
      segBtns[m] = b;
      seg.appendChild(b);
    });
    var hold = h('button', { type: 'button', class: 'tbtn-text hold', title: SEC.holdTitle || '¼× while you hold it' }, [h('span', { class: 'hold-ico', 'aria-hidden': 'true' }), SEC.hold]);
    /* the automatic slow motion: each loop plays at 1x, eases to 1/2x half a second before the example's moment, holds 1/4x
       from 0.42 s before to 0.36 s after it (about three seconds on screen) and eases back through 1/2x to 1x at 0.42 s
       after it, in every view (in the 16 · 64 · 128 view it slows all three bands); the visitor's own speed, the trails,
       Pause motion or reduced motion switch it off (steady 1x), Hold to slow time only while it is held; the transport
       toggle brings it back */
    var RP = SEC.slowmo || {};
    var smoBtn = h('button', { type: 'button', class: 'tbtn-text slowmo-btn', 'aria-pressed': 'false', title: RP.title || '' },
      [h('span', { class: 'rp-ico', 'aria-hidden': 'true' }), RP.label || 'Auto slow-mo']);
    var smo = { on: false, applying: false, sp: null };
    /* the visitor's own speed (menu, keys, a link) and, while Hold to slow time is pressed, the speed before the hold and
       whether the automatic slow motion was running before it */
    var want = STEADY, held = null, heldSmo = false;
    /* motion trails: every frame fades over the next few, so the 16 fps steps show as separate copies at full speed */
    var TR = SEC.trails || {};
    var trBtn = h('button', { type: 'button', class: 'tbtn-text trails-btn', 'aria-pressed': 'false', title: TR.title || '' },
      [h('span', { class: 'tr-ico', 'aria-hidden': 'true' }), TR.label || 'Motion trails']);
    var trLeg = h('p', { class: 'lens-legend trails-legend', hidden: true }, TR.legend || '');
    var player = new RV.Player({
      id: 'frames-player', root: host, mode: 'side', modes: ['side', 'wipe', 'tri'], modeSeg: false, rate: SEC.right || 128,
      rateChoices: [16, 64, 128], speed: STEADY, slow: true, step: true, moment: RV.ex(first).moment,
      startAt: startOf(first), sweep: true,
      slots: defs(first), active: [0, 2], lazyInactive: true, extra: [seg, hold, smoBtn, trBtn],
      seamNames: ['Seam between 16 and 64 fps', 'Seam between 64 and 128 fps'],
      labelFor: function (s, r) { return C.rates[String(r)]; }, ratePills: false,
      label: 'Frame-rate microscope: generated frames against frame synthesis, synced',
      onTime: function (t, p) { counters(t, p); smoTick(t); gate(t); },
      onRate: function () { renderTotals(); stripNote(); renderNotes(); syncHash(); },
      onSpeedChange: function () {
        if (smo.applying || !player) return;
        smoResume = false; heldSmo = false;
        if (smo.on) setSmo(false, true);
        want = player.speed;
        gate(player.time());
        syncHash();
      }
    });
    RV.framesPlayer = player;
    setSpeedsFor(first);
    player.setWipe(subjectX(first));
    player.slots.forEach(function (s) {
      s.fc = h('span', { class: 'fc-pill', 'aria-hidden': 'true' }); s.tile.appendChild(s.fc);
      s.rp = h('span', { class: 'rp-pill', 'aria-hidden': 'true' }, RP.pill || 'Slow motion · ¼×'); s.tile.appendChild(s.rp);
    });
    /* the speed menu follows the clip: 1/8x only on the clips of sections.frames.eighth, 1/4x "at the moment" on the clips
       that play 1/4x only in the automatic slow motion's window */
    function setSpeedsFor(slug) {
      var list = speedsFor(slug), slowest = list[list.length - 1][0];
      smo.applying = true;
      player.setSpeeds(list);
      smo.applying = false;
      /* a speed the new clip does not offer falls back to its slowest one (1/8x on the dog lands on 1/4x) */
      if (!list.some(function (x) { return x[0] === want; })) want = want < slowest ? slowest : 1;
      hold.title = quarterAll(slug) ? (SEC.holdTitle || '¼× while you hold it') : (SEC.holdTitleMoment || SEC.holdTitle || '');
      gate(player.time());
    }
    function speedTo(sp) {
      if (player.speed === sp) return;
      smo.applying = true;
      player.setSpeed(sp);
      smo.applying = false;
    }
    function smoTick(t) {
      if (!smo.on || held != null) return;
      var m = RV.ex(cur).moment || 2.5, d = t - m, sp = 1;
      if (d >= -0.5 && d < W0) sp = HALF;
      else if (d >= W0 && d < W1) sp = SLOW;
      else if (d >= W1 && d < 0.42) sp = HALF;
      speedTo(sp);
      host.classList.toggle('rp-slow', sp === SLOW);
    }
    /* without the automatic slow motion: the visitor's speed (Hold to slow time on top of it), below 1/2x only where the
       clip's menu offers it; the menu keeps showing the speed asked for */
    function gate(t) {
      if (smo.on || !player) return;
      var w = held != null ? Math.min(held, SLOW) : want;
      speedTo(capAt(cur, t, w));
      if (player.speedSel && player.speedSel.value !== String(w)) player.speedSel.value = String(w);
    }
    function setSmo(on, quiet) {
      smo.on = !!on && RV.motion.animate();
      smoBtn.setAttribute('aria-pressed', String(smo.on));
      player.hintOff = smo.on || !!player.lens.trails;
      host.classList.toggle('rp-on', smo.on);
      if (!smo.on) { host.classList.remove('rp-slow'); if (!quiet) { want = STEADY; gate(player.time()); } }
      else smoTick(player.time());
      player.updateHint();
    }
    function setTrails(on) {
      player.setLens('trails', !!on);
      trBtn.setAttribute('aria-pressed', String(!!on));
      trLeg.hidden = !on;
      host.classList.toggle('is-trails', !!on);
      player.hintOff = !!on || smo.on;
      if (on) {
        smoResume = false;
        if (smo.on) setSmo(false, true);
        if (view === 'tri') setView('side', true);
        want = 1;
        gate(player.time());
        if (!player.playing) { player.userPaused = false; player.userStarted = Date.now(); RV.sched.update(true); }
      }
      player.refreshChrome();
      syncHash();
    }
    trBtn.addEventListener('click', function () { setTrails(!player.lens.trails); });
    smoBtn.addEventListener('click', function () {
      setSmo(!smo.on);
      if (smo.on && !player.playing) { player.userPaused = false; player.userStarted = Date.now(); RV.sched.update(true); }
      syncHash();
    });
    /* Pause motion (or reduced motion) switches the automatic slow motion off; playing again brings it back, unless the
       visitor picked a speed or the trails meanwhile. A page that opens paused gets it at the first play */
    var smoResume = !RV.motion.animate();
    document.addEventListener('rv:motion', function () {
      var animate = RV.motion.animate();
      if (!animate && smo.on) { smoResume = true; setSmo(false); }
      else if (animate && smoResume) { smoResume = false; if (!player.lens.trails && held == null) setSmo(true); }
      smoBtn.hidden = !animate;
      /* the 16 · 64 · 128 view needs three decoders, more than a phone's budget of two, so it plays only while the player
         counts as started by the visitor; Pause motion clears that mark on every player, so playing again restores it
         here (unless the visitor paused this player) */
      if (animate && view === 'tri' && !player.userPaused) { player.userStarted = Date.now(); RV.sched.update(true); }
    });
    smoBtn.hidden = !RV.motion.animate();

    /* the 16 · 64 · 128 view shows every rate at once (its third band at 128 fps) and keeps the speed: the automatic slow
       motion slows all three bands at the moment, a speed the visitor picked stays (below 1/2x only where the clip's
       menu offers it); leaving it brings back the rate the other views had */
    var triPrevRate = null;
    function setView(m, user) {
      var was = view;
      view = m;
      for (var k in segBtns) { segBtns[k].setAttribute('aria-checked', String(k === m)); segBtns[k].tabIndex = k === m ? 0 : -1; }
      if (m === 'tri') {
        if (was !== 'tri') triPrevRate = player.rate;
        player.setMode('tri');
        player.setActive([0, 1, 2]);
        if (player.rate !== 128) player.setRate(128, true);
        /* three decoders exceed a phone's playback budget (two): the visitor's pick keeps the player running there too,
           unless they had paused it */
        if (user && !player.userPaused) { player.userStarted = Date.now(); RV.sched.update(true); }
      } else {
        player.setMode(m);
        player.setActive([0, 2]);
        if (was === 'tri' && triPrevRate && triPrevRate !== player.rate && (player.rateOptions()[triPrevRate] || {}).ok) player.setRate(triPrevRate, true);
        triPrevRate = null;
        if (m === 'wipe') player.setWipe(subjectX(cur));
      }
      /* the three-rate view shows every rate at once: the rate select (and R) rest */
      player.rateLock = m === 'tri';
      player.refreshChrome();
      host.classList.toggle('is-tri', m === 'tri');
      renderTotals();
      renderNotes();
      counters(player.time(), player);
      if (user) syncHash();
    }
    /* hold to slow time: ¼× while pressed (a slower speed the visitor picked stays; on a clip that plays ¼× only at the
       moment, ¼× there and ½× elsewhere), back on release to the speed picked before. The automatic slow motion rests
       only while the button is held: on release it comes back if it was running (a speed picked or the trails switched
       on meanwhile cancel that, and with motion paused it comes back at the next play) */
    var holdOn = function (e) {
      if (e) e.preventDefault();
      if (held != null) return;
      heldSmo = smo.on;
      held = smo.on ? STEADY : want;
      if (smo.on) setSmo(false, true);
      gate(player.time());
      hold.classList.add('is-held');
      if (!player.playing) player.togglePlay(true);
    };
    var holdOff = function () {
      if (held == null) return;
      want = held; held = null;
      hold.classList.remove('is-held');
      var back = heldSmo && !player.lens.trails;
      heldSmo = false;
      if (back && RV.motion.animate()) setSmo(true);
      else { if (back) smoResume = true; gate(player.time()); }
      syncHash();
    };
    hold.addEventListener('pointerdown', holdOn);
    ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(function (ev) { hold.addEventListener(ev, holdOff); });
    hold.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.stopPropagation(); holdOn(e); } });
    hold.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') holdOff(); });

    var top = h('div', { class: 'frames-top' });
    var promptBox = h('div', { class: 'ex-prompt' });
    var meta = h('div', { class: 'ex-meta' });
    top.appendChild(promptBox); top.appendChild(meta);
    host.insertBefore(top, player.el);
    var notesBox = h('div', { class: 'ex-notes-wrap' });
    player.el.insertBefore(notesBox, player.tr || null);
    player.el.insertBefore(trLeg, player.tr || null);
    var info = h('div', { class: 'frames-info' });
    var stripBox = h('div', { class: 'strip-wrap' });
    var nav = RV.exNav(slugs, function (slug, user) {
      if (!user && slug === cur && player.slots[2].d.slug === slug && promptBox.firstChild) { render(slug); return; }
      cur = slug;
      setSpeedsFor(slug);
      player.show(defs(slug), { keepTime: false, startAt: startOf(slug), moment: RV.ex(slug).moment });
      player.setWipe(subjectX(slug));
      render(slug);
      if (user) syncHash();
    }, { label: 'Frame-rate examples', thumbs: 'rv' });
    info.appendChild(nav.el);
    info.appendChild(h('p', { class: 'frames-hint' }, SEC.hint));
    host.appendChild(info);
    var headStats = $$('#frames .sec-head .sec-stats, #frames .sec-head .sec-note'), headEl = $('#frames .sec-head');
    var statsBox = h('div', { class: 'frames-stats-phone' });
    host.appendChild(statsBox);
    host.appendChild(stripBox);
    function placeStats() {
      headStats.forEach(function (el) { (mqNarrow.matches ? statsBox : headEl).appendChild(el); });
    }
    if (headEl && headStats.length) { placeStats(); if (mqNarrow.addEventListener) mqNarrow.addEventListener('change', placeStats); }

    function render(slug) {
      var ex = RV.ex(slug), fr = (ex.notes && ex.notes.frames) || {};
      promptBox.innerHTML = '';
      promptBox.appendChild(U.prompt(slug));
      meta.innerHTML = '';
      if (ex.route) meta.appendChild(U.chip(ex.expert, ex.route));
      metaLine = h('span', { class: 'lens-legend' }, view === 'tri' ? SEC.metaTri : SEC.metaSide);
      meta.appendChild(metaLine);
      renderNotes();
      renderStrip(slug);
      renderTotals();
    }
    var metaLine = null;
    /* the notes describe what plays: at 16 fps on both sides one neutral line replaces them */
    function renderNotes() {
      var fr = (RV.ex(cur).notes && RV.ex(cur).notes.frames) || {};
      var r = player.slotRate(player.slots[2]);
      notesBox.innerHTML = '';
      if (view !== 'tri' && r === 16) notesBox.appendChild(h('p', { class: 'note note-gray note-same' }, SEC.same16 || 'Both sides: the generated frames at 16 fps.'));
      else notesBox.appendChild(RV.notesRow(U.note('gray', fr.left, 'left', 'At 16 fps: '), U.note('blue', fr.right, 'right', 'With frame synthesis: ')));
      if (metaLine) metaLine.textContent = view === 'tri' ? SEC.metaTri : SEC.metaSide;
    }
    function renderTotals() {
      var r = player.slotRate(player.slots[2]);
      var frames = r === 128 ? 641 : r === 64 ? 321 : 81;
      total.textContent = view === 'tri' ? '81 generated frames · 81 + 240 = 321 · 81 + 560 = 641'
        : frames === 81 ? '81 generated frames on both sides' : '81 generated + ' + (frames - 81) + ' inserted = ' + frames + ' frames';
    }
    var noteEl = null, loupeApi = null;
    function stripNote() {
      if (!noteEl) return;
      var r = player.slotRate(player.slots[2]);
      noteEl.textContent = (r === 128 ? '' : 'The strip always shows the quality mode’s inserted frames. ') +
        'Hover, drag or click a frame to show it in the player. The dots mark the frames each rate shows.';
    }
    function renderStrip(slug) {
      stripBox.innerHTML = '';
      noteEl = null;
      if (loupeApi) { loupeApi.stop(); loupeApi = null; }
      var st = RV.media.strips[slug];
      if (!st || !st.frames || st.frames.length < 3) return;
      var k = st.k, n = st.frames.length - 1;
      var urls = st.frames.map(function (src, i) { return RV.url(src, (st.sha8 || [])[i]); });
      loupeApi = loupe(urls, k, n, st.crop);
      var head = h('div', { class: 'strip-head' }, [
        h('h3', null, 'Between generated frames ' + (k + 1) + ' and ' + (k + 2)),
        h('p', { class: 'strip-sub' }, 'Seven inserted frames of the quality mode (' + (8 * k + 2) + ' to ' + (8 * k + 8) + ' of 641), cropped where the motion is.'),
        total, loupeApi.controls
      ]);
      stripBox.appendChild(h('div', { class: 'strip-top' }, [loupeApi.el, head]));
      var row = h('div', { class: 'strip-row' });
      var ol = h('ol', { class: 'strip', style: { '--n': String(st.frames.length) } });
      urls.forEach(function (url, i) {
        var gen = i === 0 || i === n;
        var lab = gen ? 'generated · frame ' + (i === 0 ? k + 1 : k + 2) : 'inserted · ' + i + '/' + n;
        var b = h('button', { type: 'button', class: 'sf ' + (gen ? 'sf-gen' : 'sf-ins'), 'aria-label': lab + ', show this frame' }, [
          h('span', { class: 'sf-img' }, h('img', { src: url, alt: '', loading: 'lazy', decoding: 'async', width: String((st.crop || [0, 0, 288])[2]), height: String((st.crop || [0, 0, 288, 360])[3]) })),
          h('span', { class: 'sf-label' }, [h('span', { class: 'sf-kind' }, gen ? 'generated' : 'inserted'), h('span', { class: 'sf-t' }, gen ? 'frame ' + (i === 0 ? k + 1 : k + 2) : i + '/' + n)])
        ]);
        b.addEventListener('click', function () {
          /* the flipbook beside the strip holds the chosen frame (the player is out of view; a tap in Safari leaves no
             focus to pin it) */
          if (loupeApi) loupeApi.show(i);
          if (view === 'tri') setView('side', true);
          if (player.rate !== 128 && player.rateOptions()[128].ok) player.setRate(128, true);
          /* the player keeps the chosen frame: leaving the strip after a click does not resume it */
          resume = false;
          player.userPaused = true; player.userStarted = 0; player._pause();
          setTimeout(function () { player.seek((k * n + i + 0.5) / (16 * n)); }, player.stage.classList.contains('is-loading') ? 600 : 0);
        });
        b.addEventListener('pointerenter', function (e) { loupeApi && loupeApi.show(i); if (e.pointerType === 'mouse') scrubTo(i); });
        b.addEventListener('focus', function () { loupeApi && loupeApi.show(i); });
        ol.appendChild(h('li', null, b));
      });
      var scrubbing = false, resume = false;
      function scrubTo(i) {
        if (view === 'tri' || player.stage.classList.contains('is-loading')) return;
        if (!scrubbing) { scrubbing = true; resume = player.playing; if (player.playing) player._pause(); }
        player.seek((k * n + i + 0.5) / (16 * n));
      }
      function scrubEnd() {
        if (!scrubbing) return;
        scrubbing = false;
        if (resume) { player.userPaused = false; player._play(); }
      }
      ol.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse') return;
        var cell = e.target.closest && e.target.closest('.sf');
        if (cell) scrubTo(Array.prototype.indexOf.call(ol.querySelectorAll('.sf'), cell));
      });
      ol.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'mouse' || !scrubbing) return;
        var el = document.elementFromPoint(e.clientX, e.clientY), cell = el && el.closest && el.closest('.sf');
        if (cell && ol.contains(cell)) { var j = Array.prototype.indexOf.call(ol.querySelectorAll('.sf'), cell); loupeApi && loupeApi.show(j); scrubTo(j); }
      });
      ['pointerup', 'pointercancel'].forEach(function (ev) { ol.addEventListener(ev, function (e) { if (e.pointerType !== 'mouse') scrubEnd(); }); });
      ol.addEventListener('pointerleave', function (e) { loupeApi && loupeApi.resume(); if (e.pointerType === 'mouse') scrubEnd(); });
      ol.addEventListener('focusout', function (e) { if (!ol.contains(e.relatedTarget) && loupeApi) loupeApi.resume(); });
      /* a guide line at the same x in every crop follows the pointer (only while it is over the strip) */
      ol.addEventListener('pointermove', function (e) {
        var im = e.target.closest && e.target.closest('.sf-img');
        if (!im) return;
        var r = im.getBoundingClientRect();
        ol.style.setProperty('--gx', U.clamp((e.clientX - r.left) / r.width * 100, 0, 100).toFixed(1) + '%');
      });
      row.appendChild(ol);
      var rows = h('div', { class: 'strip-rates', 'aria-hidden': 'true', style: { '--n': String(st.frames.length) } });
      [[16, C.rates['16'], function (i) { return i === 0 || i === n; }],
       [64, C.rates['64'], function (i) { return i % 2 === 0; }],
       [128, C.rates['128'], function () { return true; }]].forEach(function (rr) {
        var line = h('div', { class: 'sr-line sr-' + rr[0] }, [h('span', { class: 'sr-name' }, rr[1])]);
        var track = h('span', { class: 'sr-track' });
        for (var i = 0; i <= n; i++) track.appendChild(h('i', { class: rr[2](i) ? 'on' : '' }));
        line.appendChild(track);
        rows.appendChild(line);
      });
      row.appendChild(rows);
      stripBox.appendChild(row);
      noteEl = h('p', { class: 'strip-note' });
      stripBox.appendChild(noteEl);
      stripNote();
    }
    /* the flipbook: the nine crops as a loop at their own size. "Generated frames only" holds generated frame k, then
       jumps to k+1 (what 16 fps shows); "With the 7 inserted frames" plays all nine (what 128 fps shows); both loops last
       the same 1.2 s. Until the visitor picks one, it alternates every two loops. */
    function loupe(urls, k, n, crop) {
      var L = SEC.loupe || {};
      var el = h('figure', { class: 'loupe' });
      var stage = h('div', { class: 'loupe-stage' });
      var img = h('img', { src: urls[0], alt: '', decoding: 'async', loading: 'lazy', width: String((crop || [0, 0, 288])[2]), height: String((crop || [0, 0, 288, 360])[3]) });
      var tag = h('span', { class: 'loupe-tag', 'aria-hidden': 'true' });
      var ticks = h('span', { class: 'loupe-ticks', 'aria-hidden': 'true' }, urls.map(function (u, i) { return h('i', { class: i === 0 || i === n ? 'lt-gen' : 'lt-ins' }); }));
      stage.appendChild(img); stage.appendChild(tag); stage.appendChild(ticks);
      var modes = [['gen', L.gen || 'Generated frames only'], ['ins', L.ins || 'With the 7 inserted frames']];
      var segL = h('div', { class: 'seg loupe-seg', role: 'radiogroup', 'aria-label': 'Flipbook' });
      var mode = 'ins', auto = true, btns = {};
      modes.forEach(function (m, i) {
        var b = h('button', { type: 'button', class: 'seg-btn', role: 'radio', 'aria-checked': String(m[0] === mode), tabindex: m[0] === mode ? '0' : '-1' }, m[1]);
        b.addEventListener('click', function () { auto = false; setMode(m[0]); });
        b.addEventListener('keydown', function (e) {
          if (!/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
          e.preventDefault();
          auto = false;
          var nx = modes[(i + 1) % 2][0];
          setMode(nx); btns[nx].focus();
        });
        btns[m[0]] = b;
        segL.appendChild(b);
      });
      el.appendChild(stage);
      el.appendChild(h('figcaption', { class: 'sr-only' }, (L.title || 'Flipbook') + ': the crops between generated frames ' + (k + 1) + ' and ' + (k + 2) + ' as a loop.'));
      var controls = h('div', { class: 'loupe-ctl' }, [h('p', { class: 'loupe-title' }, L.title || 'Flipbook'), segL, h('p', { class: 'loupe-note' }, L.note || '')]);
      U.lazy(el, function () { urls.forEach(function (u) { var im = new Image(); im.src = u; }); });
      function setMode(m) {
        mode = m;
        for (var x in btns) { btns[x].setAttribute('aria-checked', String(x === m)); btns[x].tabIndex = x === m ? 0 : -1; }
        el.classList.toggle('is-gen', m === 'gen');
      }
      var shown = -1, pinned = -1;
      function paint(i) {
        if (i === shown) return;
        shown = i;
        img.src = urls[i];
        var gen = i === 0 || i === n;
        tag.textContent = gen ? 'generated · frame ' + (i === 0 ? k + 1 : k + 2) : 'inserted · ' + i + '/' + n;
        tag.classList.toggle('is-ins', !gen);
        Array.prototype.forEach.call(ticks.children, function (t, j) { t.classList.toggle('is-on', j === i); });
      }
      var LOOP = 1200, raf = 0, t0 = 0, visible = false, loops = 0;
      function frameAt(t) {
        var u = (t % LOOP) / LOOP;
        if (mode === 'gen') return u < 0.5 ? 0 : n;
        return Math.min(n, Math.floor(u * (n + 1)));
      }
      function tick(now) {
        raf = 0;
        if (!visible || pinned >= 0 || !RV.motion.animate()) return;
        if (!t0) t0 = now;
        var t = now - t0, lp = Math.floor(t / LOOP);
        if (lp !== loops) {
          loops = lp;
          if (auto && lp % 2 === 0) setMode(mode === 'ins' ? 'gen' : 'ins');
        }
        paint(frameAt(t));
        raf = requestAnimationFrame(tick);
      }
      function kick() { if (!raf && visible && pinned < 0 && RV.motion.animate()) raf = requestAnimationFrame(tick); }
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { visible = e.isIntersecting; }); kick(); }, { threshold: 0.3 });
      io.observe(el);
      var onMotion = function () { kick(); if (!RV.motion.animate()) paint(0); };
      document.addEventListener('rv:motion', onMotion);
      /* a click on the picture steps it by hand (the only way when motion is paused or reduced) */
      stage.addEventListener('click', function () {
        if (RV.motion.animate() && pinned < 0) return;
        var nx = mode === 'gen' ? (shown === 0 ? n : 0) : (shown + 1) % (n + 1);
        pinned = nx; paint(nx);
      });
      setMode(mode);
      paint(0);
      return {
        el: el, controls: controls,
        show: function (i) { pinned = i; paint(i); },
        resume: function () { pinned = -1; t0 = 0; loops = 0; kick(); },
        stop: function () { io.disconnect(); document.removeEventListener('rv:motion', onMotion); if (raf) cancelAnimationFrame(raf); raf = 0; visible = false; }
      };
    }
    /* live counters on the tiles: each ticks at its own rate */
    function counters(t, p) {
      var sw = view === 'wipe' ? p.stage.clientWidth : 0;
      p.slots.forEach(function (sl) {
        if (!sl.fc) return;
        if (!sl.file || sl.tile.hidden) { sl.fc.textContent = ''; return; }
        var fps = sl.file.fps, f = Math.round(fps / 16), frames = sl.file.frames;
        var n = U.clamp(Math.floor(t * fps + 1e-6), 0, frames - 1), k = Math.floor(n / f), j = n % f;
        /* a wipe side narrower than the long counter (phones, or the handle far to one side) gets the short form */
        var short = sw > 0 && sw * (sl.tile.classList.contains('ab-b') ? 100 - p.wipe : p.wipe) / 100 < 260;
        var txt = short ? (n + 1) + '/' + frames + ' · ' + (f > 1 && j !== 0 ? 'inserted' : 'generated')
          : f === 1 ? 'frame ' + (n + 1) + ' of ' + frames + ' · generated'
          : 'frame ' + (n + 1) + ' of ' + frames + ' · ' + (j === 0 ? 'generated ' + (k + 1) : 'inserted ' + j + '/' + f);
        if (sl.fc.textContent !== txt) sl.fc.textContent = txt;
        sl.fc.classList.toggle('is-ins', f > 1 && j !== 0);
      });
    }
    function syncHash() { RV.hash.set(['frames', cur], { r: player.rate, s: smo.on ? null : want, v: view === 'side' ? null : view, t: player.lens.trails ? 1 : null }); }
    nav.select(0, false);
    if (RV.motion.animate()) setSmo(true);
    if (mqNarrow.addEventListener) mqNarrow.addEventListener('change', function () { player.setWipe(subjectX(cur)); });

    RV.framesGo = function (slug, o) {
      var i = slugs.indexOf(slug);
      if (i >= 0) nav.select(i, true);
      if (o && o.v && segBtns[o.v]) {
        setView(o.v, false);
        /* a link to the 16 · 64 · 128 view is an explicit pick: like a click on it, it keeps the player running on phones
           (three decoders, over their budget of two), unless motion is paused or the visitor paused this player */
        if (o.v === 'tri' && RV.motion.autoplay() && !player.userPaused) { player.userStarted = Date.now(); RV.sched.update(true); }
      }
      if (o && o.t === '1') setTrails(true);
      if (o && o.strip) {
        var st = RV.media.strips[slug];
        if (st) setTimeout(function () {
          player.userPaused = true; player.userStarted = 0; player._pause();
          player.seek((st.k * 8 + 0.5) / 128);
        }, 900);
      }
      if (o && RV.validRate(o.r) && view !== 'tri') player.setRate(+o.r);
      if (o && RV.validSpeed(o.s)) {
        /* a link with a speed this clip does not offer (1/8x on the dog) lands on the slowest one it offers */
        var sp = +o.s;
        if (!player.speeds.some(function (x) { return x[0] === sp; })) sp = SLOW;
        if (smo.on) setSmo(false, true);
        want = sp;
        gate(player.time());
      }
      syncHash();
    };
    clockRace();
  });

  /* four bars on one 0 to 20 s axis, played once at 4× when visible; the axis is one more row of the same grid, so its
     ticks sit exactly on the bars' scale */
  function clockRace() {
    var host = $('#clock-race');
    if (!host) return;
    var cost = C.numbers.cost, AX = 20;
    var bars = [
      { cls: 'cr-play', label: 'Playing the clip', v: cost.clip },
      { cls: 'cr-rv', label: 'RouteVid streams it (default mode, 64 fps)', v: cost.stream },
      { cls: 'cr-rv cr-q', label: 'RouteVid, quality mode (128 fps)', v: cost.stream8x },
      { cls: 'cr-all', label: 'The video model generating all 321 frames', v: cost.all }
    ];
    var clock = h('span', { class: 'cr-clock', 'aria-hidden': 'true' }, '0.0 s');
    var again = h('button', { type: 'button', class: 'btn btn-quiet cr-again' }, 'Run again');
    var list = h('div', { class: 'cr-bars', role: 'img', 'aria-label': 'Seconds per five-second clip: ' + bars.map(function (b) { return b.label + ' ' + b.v + ' s'; }).join('; ') + '.' });
    bars.forEach(function (b) {
      b.fill = h('span', { class: 'cr-fill' });
      b.val = h('span', { class: 'cr-val' }, b.v.toFixed(b.v % 1 ? 2 : 0) + ' s');
      list.appendChild(h('div', { class: 'cr-row ' + b.cls }, [
        h('span', { class: 'cr-label' }, b.label),
        h('span', { class: 'cr-track' }, [b.fill, h('span', { class: 'cr-end', style: { left: (b.v / AX * 100) + '%' } })]),
        b.val
      ]));
    });
    var axis = h('span', { class: 'cr-axis' });
    [0, 5, 10, 15, 20].forEach(function (x) { axis.appendChild(h('span', { style: { left: (x / AX * 100) + '%' } }, x + ' s')); });
    list.appendChild(h('div', { class: 'cr-row cr-axis-row', 'aria-hidden': 'true' }, [h('span', { class: 'cr-label' }), axis, h('span', { class: 'cr-val' })]));
    host.appendChild(h('div', { class: 'cr-top' }, [h('h3', null, 'Faster than real time'), clock, again]));
    host.appendChild(list);
    var raf = 0;
    function set(tSec) {
      bars.forEach(function (b) { b.fill.style.transform = 'scaleX(' + (Math.min(tSec, b.v) / AX).toFixed(4) + ')'; b.fill.parentNode.parentNode.classList.toggle('done', tSec >= b.v); });
      clock.textContent = tSec.toFixed(1) + ' s';
    }
    function run() {
      cancelAnimationFrame(raf);
      if (!RV.motion.animate()) { set(AX); return; }
      var t0 = performance.now();
      (function step(now) {
        var t = Math.min(AX, (now - t0) / 1000 * 4);
        set(t);
        if (t < AX) raf = requestAnimationFrame(step);
      })(t0);
    }
    set(RV.motion.animate() ? 0 : AX);
    again.addEventListener('click', run);
    U.once(host, run);
  }
})();
