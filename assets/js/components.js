/* RouteVid project page: components, as one switchboard. Each switch is one piece of RouteVid; picking it loads RouteVid
   (left) and the variant with that one change (right, the paper's label) on prompts where the change is visible, from the
   same initial noise and at the same frame rate. Side by side, blink or wipe; the switch on the player holds one side.
   The cards are one radio group; a click on the selected card flips its piece off and on (the blink holds that side). */
(function () {
  'use strict';
  var RV = window.RV || (window.RV = {}), C = RV.content;
  if (!C) return;
  var U = RV.util, h = U.h, $ = U.$, $$ = U.$$;
  var SEC = C.sections.components;
  var LEG = (C.sections.experts && C.sections.experts.legends) || {};
  var ROW_EXPERT = { static_for_motion: 'motion', no_finetuned: 'static', no_span: 'static', routing_off: 'static', no_kv_sink: 'motion' };

  RV.sections.push(function components() {
    var host = $('#components-rows');
    if (!host) return;
    var rows = SEC.rows.map(function (row) {
      var slugs = row.examples.filter(function (slug) {
        var ok = row.variants.some(function (v) { return RV.has(slug, ['rv', v]); });
        if (!ok) U.hiddenExample('components/' + row.key, slug, 'RouteVid or variant view missing');
        return ok;
      });
      return slugs.length ? { row: row, slugs: slugs } : null;
    }).filter(Boolean);
    if (!rows.length) return;
    var st = { r: rows[0], slug: rows[0].slugs[0], variant: null };

    var board = h('div', { class: 'switchboard' });
    var panel = h('div', { class: 'sb-panel', role: 'radiogroup', 'aria-label': 'Pieces of RouteVid' });
    var main = h('div', { class: 'sb-main' });
    board.appendChild(panel); board.appendChild(main);
    host.appendChild(board);

    var cards = {};
    rows.forEach(function (R) {
      var e = RV.expert(ROW_EXPERT[R.row.key] || 'general');
      var b = h('button', { type: 'button', class: 'sb-switch', role: 'radio', 'aria-checked': 'false', 'data-key': R.row.key, 'aria-label': R.row.label,
                            title: 'Select, then click again to switch this piece off and on',
                            style: { '--line': e.line, '--text': e.text, '--tint': e.tint } }, [
        h('span', { class: 'sb-toggle', 'aria-hidden': 'true' }, h('span', { class: 'sb-knob' })),
        h('span', { class: 'sb-text' }, [h('span', { class: 'sb-name' }, R.row.short || R.row.label), h('span', { class: 'sb-label' }, R.row.label)]),
        h('span', { class: 'sb-thumbs', 'aria-hidden': 'true' }, R.slugs.slice(0, 3).map(function (slug) {
          var u = RV.posterUrl(slug, 'rv', 416);
          return u ? h('img', { src: u, alt: '', loading: 'lazy', decoding: 'async', width: '416', height: '240' }) : null;
        }))
      ]);
      b.addEventListener('click', function () {
        /* the selected card's toggle is a real switch: off holds the variant, on holds RouteVid */
        if (st.r === R && nav) {
          if (player.mode !== 'blink') player.setMode('blink');
          player.pinBlink(player.mode === 'blink' && player.blinkSide === 1 && player.blinkPinned != null ? 0 : 1);
          player.userPaused = false; player.userStarted = Date.now(); RV.sched.update(true);
          return;
        }
        selectRow(R, null, true);
      });
      cards[R.row.key] = b;
      panel.appendChild(b);
    });
    U.roving(panel);

    var head = h('header', { class: 'sb-head' });
    var promptBox = h('div', { class: 'ex-prompt' });
    var meta = h('div', { class: 'ex-meta' });
    main.appendChild(head);
    main.appendChild(promptBox);
    main.appendChild(meta);
    var sw = h('div', { class: 'cswitch seg', role: 'radiogroup', 'aria-label': 'Show' });
    var swBtns = [0, 1].map(function (i) {
      var b = h('button', { type: 'button', class: 'seg-btn cs-' + i, role: 'radio', 'aria-checked': String(i === 0) }, '');
      b.addEventListener('click', function () {
        if (player.mode !== 'blink') player.setMode('blink');
        player.pinBlink(i);
      });
      sw.appendChild(b);
      return b;
    });
    var cmpSel = h('select', { class: 'sel-compare', 'aria-label': 'Compare with' });
    var cmpField = h('label', { class: 'field field-compare', hidden: true }, [h('span', { class: 'field-label' }, 'Compare with'), cmpSel]);
    var stage = h('div', { class: 'crow-player' });
    main.appendChild(stage);
    var player = new RV.Player({
      id: 'components-player', root: stage, group: 'components', mode: st.r.row.mode, modes: ['side', 'blink', 'wipe'],
      rate: st.r.row.rate || 64, speed: 1, moment: RV.ex(st.slug).moment, lenses: ['boxes'],
      lensSeg: [['exposure', 'Long exposure', 'E'], ['video', 'Video'], ['xray', 'Motion X-ray', 'X']], extra: [sw, cmpField],
      slots: [{ slug: st.slug, view: 'rv' }, { slug: st.slug, view: st.r.row.variants[0] }],
      label: 'RouteVid and a variant with one change, from the same initial noise',
      labelFor: function (s) { return s.i === 0 ? 'RouteVid' : RV.label(s.d.view); },
      onBlink: function (p, i) { swBtns.forEach(function (b, k) { b.setAttribute('aria-checked', String(k === i)); b.tabIndex = k === i ? 0 : -1; }); toggleSide(); blinkNotes(); },
      onMode: function (p) { board.classList.toggle('is-blink', p.mode === 'blink'); toggleSide(); legend(); hash(); blinkNotes(); },
      onRate: function () { hash(); }, onLensView: function () { legend(); }
    });
    RV.componentsPlayer = player;
    function toggleSide() {
      var on = player.mode === 'blink' && player.blinkSide === 0;
      for (var k in cards) {
        cards[k].classList.toggle('shows-rv', on && k === st.r.row.key);
        cards[k].classList.toggle('shows-off', player.mode === 'blink' && player.blinkSide === 1 && k === st.r.row.key);
      }
    }
    /* the on | off switch: one tab stop, arrows move */
    swBtns.forEach(function (b, i) {
      b.tabIndex = i === 0 ? 0 : -1;
      b.addEventListener('keydown', function (e) {
        if (!/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
        e.preventDefault();
        var j = 1 - i;
        if (player.mode !== 'blink') player.setMode('blink');
        player.pinBlink(j);
        swBtns[j].focus();
      });
    });
    var lensSegEl = player.lensSegBtns && player.lensSegBtns.video.parentNode;
    var boxesBtn = player.lensBtns && player.lensBtns.boxes;
    var notesBox = h('div', { class: 'ex-notes-wrap' });
    player.el.insertBefore(notesBox, player.tr || null);
    function blinkNotes() { notesBox.setAttribute('data-blink', player.mode === 'blink' ? String(player.blinkSide) : ''); }
    var navHost = h('div', { class: 'sb-nav' });
    main.appendChild(navHost);
    var leg = h('p', { class: 'lens-legend row-legend' });
    main.appendChild(leg);
    var nav = null;

    function variantFor(R, slug, want) {
      if (want && R.row.variants.indexOf(want) >= 0 && RV.has(slug, ['rv', want])) return want;
      return R.row.variants.filter(function (v) { return RV.has(slug, ['rv', v]); })[0];
    }
    function selectRow(R, slug, user, q) {
      var changed = R !== st.r || !nav;
      st.quiet = true;
      st.r = R;
      for (var k in cards) cards[k].setAttribute('aria-checked', String(k === R.row.key));
      if (panel.__roving) panel.__roving();
      U.revealX(cards[R.row.key], panel);
      if (changed) {
        navHost.innerHTML = '';
        nav = RV.exNav(R.slugs, function (sl, u) { pickExample(sl, u); }, { label: 'Examples: ' + R.row.label, thumbs: 'rv' });
        navHost.appendChild(nav.el);
        cmpSel.innerHTML = '';
        cmpField.hidden = !R.row.compareWith;
        if (R.row.compareWith) R.row.variants.forEach(function (v) { cmpSel.appendChild(h('option', { value: v }, R.row.compareWith[v] || RV.label(v))); });
        if (player.mode !== R.row.mode) player.setMode(R.row.mode);
        player.prefRate = R.row.rate || 64;
      }
      st.rowChanged = changed;
      var i = Math.max(0, R.slugs.indexOf(slug || R.slugs[0]));
      nav.select(i, false);
      st.rowChanged = false;
      if (q && RV.validRate(q.r)) player.setRate(+q.r);
      st.quiet = false;
      if (user) { player.userPaused = false; player.userStarted = Date.now(); RV.sched.update(true); }
      if (user || q) hash();
      toggleSide();
    }
    function pickExample(slug, user) {
      st.slug = slug;
      st.variant = variantFor(st.r, slug, st.variant);
      cmpSel.value = st.variant;
      player.show([{ slug: slug, view: 'rv' }, { slug: slug, view: st.variant }], { keepTime: false, startAt: 0, moment: RV.ex(slug).moment });
      render();
      if (user) { player.userPaused = false; hash(); }
    }
    cmpSel.addEventListener('change', function () {
      if (!RV.has(st.slug, ['rv', cmpSel.value])) { cmpSel.value = st.variant; return; }
      st.variant = cmpSel.value;
      player.show([null, { slug: st.slug, view: st.variant }], { keepTime: true });
      render();
      hash();
    });
    function render() {
      var R = st.r, row = R.row, v = st.variant, ex = RV.ex(st.slug);
      var bv = (row.byVariant || {})[v] || {};
      var label = bv.label || row.label, def = bv.definition || row.definition, swl = bv.switch || row.switch;
      head.innerHTML = '';
      head.appendChild(h('p', { class: 'crow-kicker' }, [h('span', { class: 'crow-off', 'aria-hidden': 'true' }), 'One change']));
      head.appendChild(h('h3', null, label));
      head.appendChild(h('p', { class: 'crow-def' }, def));
      var vnote = (SEC.variantNote || {})[v] || (row.key === 'routing_off' ? SEC.routingNote : null);
      if (vnote) head.appendChild(h('p', { class: 'crow-stat' }, vnote));
      swBtns[0].textContent = swl[0]; swBtns[1].textContent = swl[1];
      promptBox.innerHTML = '';
      promptBox.appendChild(U.prompt(st.slug, { short: true }));
      meta.innerHTML = '';
      if (ex.route) meta.appendChild(U.chip(ex.expert, ex.route));
      meta.appendChild(U.noiseTag('Same initial noise, same frame rate'));
      var vv = ((ex.notes && ex.notes.vsVariant) || {})[v] || {};
      notesBox.innerHTML = '';
      notesBox.appendChild(RV.notesRow(U.note('blue', vv.rv, 'left'), U.note('gray', vv.variant, 'right')));
      blinkNotes();
      /* lenses only where they help: boxes for two-object prompts, long exposure and X-ray for still scenes */
      var still = RV.isStill(st.slug);
      if (boxesBtn) boxesBtn.hidden = !ex.layout;
      if (ex.layout && !player.lens.boxes) player.setLens('boxes', true);
      if (lensSegEl) {
        lensSegEl.hidden = !still;
        var hasEx = RV.lenses && RV.lenses.hasExposure(st.slug, ['rv', v]);
        player.lensSegBtns.exposure.disabled = !hasEx;
        var want = player.lensView;
        if (!still) want = 'video';
        else if (!want || st.rowChanged) want = hasEx ? 'exposure' : 'video';
        else if (want === 'exposure' && !hasEx) want = 'video';
        player.setLensView(want, false);
      }
      legend();
    }
    function legend() {
      var ex = RV.ex(st.slug), parts = [];
      if (player.mode === 'blink') parts.push('Blink: the two videos alternate every second; click a side of the switch to hold it.');
      if (ex.layout && player.lens.boxes) parts.push(RV.boxLegend(ex));
      if (player.lensView === 'exposure') parts.push(LEG.exposure);
      if (player.lensView === 'xray') parts.push(LEG.xray);
      leg.textContent = parts.join(' ');
      leg.hidden = !parts.length;
    }
    function hash() { if (st.quiet) return; RV.hash.set(['components', st.r.row.key, st.slug], { r: player.rate }); }
    selectRow(st.r, st.slug, false);
    RV.componentRows = {};
    rows.forEach(function (R) {
      RV.componentRows[R.row.key] = { player: player, go: function (slug, q) { selectRow(R, R.slugs.indexOf(slug) >= 0 ? slug : null, false, q || {}); } };
    });
  });
})();
