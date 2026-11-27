/* RouteVid project page: the one player engine behind every video widget.
   Slots are views (one example, one source); every slot shows a poster until its video has a frame. Modes: side, wipe,
   blink, grid, single (built here) or external tiles (the hero's packs). A sync controller keeps every view on the
   master (the view with the highest frame rate): beyond half a frame it nudges playbackRate by 5% until the view is
   within a fifth of a frame; more than 4 frames or a loop wrap seek hard (a drift seek aims ahead by the view's last
   measured seek time: most clips have one keyframe, so a seek decodes from the start of the clip). A loop wrap is detected even while a
   buffering hold is on, and the loop's own seek never starts a hold. Mode tri: three views stacked as vertical bands
   with two draggable seams. Rate, example and switch changes swap files in place. */
(function () {
  'use strict';
  var RV = window.RV || (window.RV = {}), C = RV.content;
  if (!C) return;
  var U = RV.util, h = U.h, clamp = U.clamp;
  var RATES = [16, 64, 128];
  var uid = 0;

  function frameTime(t, fps, frames) {
    var n = Math.floor(t * fps + 1e-6);
    n = clamp(n, 0, Math.max(1, frames || Math.round(fps * 5) + 1) - 1);
    return (n + 0.5) / fps;
  }
  RV.frameTime = frameTime;

  function resolveFile(d, rate) {
    if (!d || !d.slug) return null;
    if (d.kind === 'pack') {
      var pk = RV.pack(d.slug, d.fam), pf = pk && pk.rates && pk.rates[rate];
      return pf ? { src: RV.url(pf), fps: pf.fps, frames: pf.frames, w: pk.w, h: pk.h } : null;
    }
    var c = RV.clip(d.slug, d.view);
    if (!c) return null;
    if (d.kind === 'thumb') {
      var t = c.thumb;
      return t ? { src: RV.url(t), fps: t.fps, frames: t.frames, w: t.w, h: t.h } : null;
    }
    var f = c.rates && c.rates[rate];
    return f ? { src: RV.url(f), fps: f.fps, frames: f.frames, w: c.w, h: c.h } : null;
  }
  function availRates(d) {
    if (!d || !d.slug) return [];
    if (d.kind === 'pack') { var pk = RV.pack(d.slug, d.fam); return pk ? Object.keys(pk.rates || {}).map(Number) : []; }
    if (d.kind === 'thumb') { var c = RV.clip(d.slug, d.view); return c && c.thumb ? [c.thumb.fps] : []; }
    return RV.clipRates(d.slug, d.view);
  }
  function isOnly16(d) {
    var c = d && RV.clip(d.slug, d.view);
    if (c && c.only16) return true;
    var k = RV.viewKind(d && d.view);
    return k === 'baseline' || (d && d.view === 'static_for_motion');
  }
  function posterOf(d) {
    if (!d || !d.slug) return null;
    if (d.kind === 'pack') { var pk = RV.pack(d.slug, d.fam); return pk && pk.poster ? { one: { src: pk.poster, sha8: pk.posterSha8 } } : null; }
    var c = RV.clip(d.slug, d.view);
    if (!c || !c.poster) return null;
    var sh = c.posterSha8 || {};
    return { p832: c.poster['832'] && { src: c.poster['832'], sha8: sh['832'] }, p416: c.poster['416'] && { src: c.poster['416'], sha8: sh['416'] } };
  }
  RV.availRates = availRates;
  /* a name with its rate, unless the name already says it ("Default mode · 4× · 64 fps") */
  function withRate(name, rate, sep) { return rate && String(name).indexOf(rate) < 0 ? name + sep + rate : name; }
  /* the keyboard help read with each stage (one shared note at the end of the page); the Frame rate section's player
     also steps frames and changes speed, so its note sits inside that player */
  function keysNote(slow, host) {
    var id = slow ? 'rv-stage-keys-slow' : 'rv-stage-keys';
    if (!document.getElementById(id)) {
      (slow && host ? host : document.body).appendChild(h('p', { id: id, class: 'sr-only' },
        'Space: play or pause. ' + (slow ? 'Left and right arrows: one frame. R: next frame rate. [ and ]: slower or faster. '
          : 'R: next frame rate. ') +
        'Where offered: W wipe, S side by side, B blink, X motion X-ray, E long exposure, L layout boxes.'));
    }
    return id;
  }
  /* the long exposure (lens): what the tiles show while it is on */
  function exposureCopy() { return (C.sections.experts && C.sections.experts.exposure) || { name: 'long exposure', rate: '81 generated frames' }; }

  function Player(opts) {
    this.id = opts.id || 'player-' + (++uid);
    this.opts = opts;
    this.mode = opts.mode || 'side';
    this.rate = opts.rate || 64;
    this.prefRate = this.rate;
    /* slow motion only where the player asks for it (the Frame rate section); everywhere else normal speed only */
    this.speeds = opts.slow ? C.speeds : C.speeds.filter(function (x) { return x[0] === 1; });
    if (!this.speeds.length) this.speeds = [[1, '1×']];
    this.speed = this.speeds.some(function (x) { return x[0] === opts.speed; }) ? opts.speed : 1;
    this.group = opts.group || null;
    this.visible = opts.alwaysVisible ? 1 : 0;
    this.area = opts.alwaysVisible ? 1e7 : 0;
    this.near = !!opts.alwaysVisible;
    this.attached = false;
    this.playing = false;
    this.userStarted = 0;
    this.userPaused = false;
    this.t = opts.startAt || 0;
    this.swapTok = 0;
    this.lens = {};
    this.wipe = 50;
    this.blinkSide = 0;
    this.blinkPinned = null;
    this.active = null;
    this.build();
    var self = this;
    this.slots = (opts.slots || []).map(function (d, i) { return self.newSlot(d, i); });
    if (opts.active) this.active = opts.active.slice();
    this.mountTiles();
    this.markTiles();
    this.refreshChrome();
    this.slots.forEach(function (s) { self.setPoster(s, s.d); });
    RV.players.push(this);
    RV.sched.observe(this);
    if (this.near) this.attach();
  }
  var P = Player.prototype;
  RV.Player = Player;

  /* ---------- structure ---------- */
  P.build = function () {
    var o = this.opts, self = this;
    this.el = o.el || h('div', { class: 'player' });
    this.el.classList.add('player', 'mode-' + this.mode);
    if (o.cls) o.cls.split(' ').forEach(function (c) { if (c) self.el.classList.add(c); });
    if (!o.el && !o.thumb) { this.el.setAttribute('role', 'group'); this.el.setAttribute('aria-label', o.label || 'Video player'); }
    if (o.tiles) this.stage = o.stageEl || this.el;
    else if (o.transport === false) {
      this.stage = h('div', { class: 'stage' });
      this.el.appendChild(this.stage);
    } else {
      this.stage = h('div', { class: 'stage', tabindex: '0', role: 'group', 'aria-roledescription': 'video',
                              'aria-label': o.stageLabel || 'Video', 'aria-describedby': keysNote(this.speeds.length > 1, this.el) });
      this.el.appendChild(this.stage);
    }
    /* phones, wipe mode: the two labels sit in a strip above the picture instead of over it */
    if (!o.tiles && o.transport !== false && (this.mode === 'wipe' || (o.modes && o.modes.indexOf('wipe') >= 0))) {
      this.wipeCap = h('div', { class: 'wipe-cap', 'aria-hidden': 'true' }, [h('span', { class: 'wc-a' }), h('span', { class: 'wc-b' })]);
      this.el.insertBefore(this.wipeCap, this.stage);
    }
    this.bigBtn = null;
    if (o.bigPlay !== false && o.transport !== false) {
      this.bigBtn = h('button', { type: 'button', class: 'bigplay', 'aria-label': 'Play' }, U.icon('play'));
      this.bigBtn.addEventListener('click', function (e) { e.stopPropagation(); self.togglePlay(true); });
      this.stage.appendChild(this.bigBtn);
    }
    if (o.transport !== false || o.tiles) {
      this.spinner = h('span', { class: 'spinner', 'aria-hidden': 'true' });
      this.stage.appendChild(this.spinner);
    }
    if (o.transport !== false) this.buildTransport();
    if (o.root) o.root.appendChild(this.el);
    this.el.addEventListener('keydown', function (e) { self.onKey(e); });
    if (this.mode === 'wipe' || (o.modes && o.modes.indexOf('wipe') >= 0)) this.ensureWipe();
    if (this.mode === 'tri' || (o.modes && o.modes.indexOf('tri') >= 0)) this.ensureTri();
    this.el.classList.toggle('blink-b', false);
  };

  P.newSlot = function (d, i) {
    var o = this.opts;
    var tile = o.tiles ? o.tiles[i] : h('div', { class: 'tile', 'data-i': String(i) });
    var frame = o.tiles ? tile : h('div', { class: 'frame' });
    if (!o.tiles) tile.appendChild(frame);
    var img = o.tiles ? tile.querySelector('img.poster') : null;
    if (!img) {
      img = h('img', { class: 'poster', alt: '', decoding: 'async', loading: o.eager ? 'eager' : 'lazy', draggable: 'false' });
      if (o.eager) img.setAttribute('fetchpriority', 'high');
      frame.insertBefore(img, frame.firstChild);
    }
    var ov = h('div', { class: 'overlays' });
    frame.appendChild(ov);
    var s = { i: i, tile: tile, frame: frame, img: img, ov: ov, video: null, file: null, d: null, pending: null };
    if (!o.tiles && o.labels !== false) {
      s.label = h('div', { class: 'vlabel' }, [h('span', { class: 'vl-name' }), h('span', { class: 'vl-rate' })]);
      tile.appendChild(s.label);
      s.speedPill = h('span', { class: 'speed-pill', hidden: true });
      tile.appendChild(s.speedPill);
    }
    if (o.tileRates) {
      s.tileBar = h('div', { class: 'tilebar' });
      tile.appendChild(s.tileBar);
    }
    if (!o.tiles && o.transport !== false) frame.setAttribute('role', 'img');
    if (RV.DEBUG) { s.dbg = h('span', { class: 'dbg-frame' }); tile.appendChild(s.dbg); }
    this.setDef(s, d);
    return s;
  };
  P.setDef = function (s, d) {
    s.d = d ? { slug: d.slug, view: d.view, kind: d.kind || 'clip', fixed: d.fixed || null, fam: d.fam || null } : null;
    var k = s.d ? (s.d.kind === 'pack' ? 'pack' : RV.viewKind(s.d.view)) : 'none';
    ['kind-rv', 'kind-base', 'kind-baseline', 'kind-variant', 'kind-pack'].forEach(function (c) { s.tile.classList.remove(c); });
    s.tile.classList.add('kind-' + k);
  };
  P.mountTiles = function () {
    if (this.opts.tiles) return;
    var self = this;
    this.slots.forEach(function (s) { self.stage.insertBefore(s.tile, self.bigBtn || self.spinner || null); });
  };

  /* ---------- transport ---------- */
  P.buildTransport = function () {
    var o = this.opts, self = this;
    var tr = this.tr = h('div', { class: 'transport' + (o.compact ? ' compact' : '') });
    this.ppBtn = h('button', { type: 'button', class: 'tbtn pp', 'aria-label': 'Play' }, [U.icon('play', 'i-play'), U.icon('pause', 'i-pause')]);
    this.ppBtn.addEventListener('click', function () { self.togglePlay(true); });
    var row1 = h('div', { class: 't-row t-main' }, this.ppBtn);
    if (o.scrub !== false) {
      this.scrub = h('input', { type: 'range', class: 'scrub-input', min: '0', max: '320', step: '1', value: '0', 'aria-label': 'Frame' });
      this.ruler = h('canvas', { class: 'ruler', 'aria-hidden': 'true' });
      this.momentTick = h('span', { class: 'moment-tick', 'aria-hidden': 'true', hidden: true });
      row1.appendChild(h('div', { class: 'scrub' }, [this.ruler, this.momentTick, this.scrub]));
      this.timeEl = h('span', { class: 'ttime', 'aria-hidden': 'true' }, '0.00 s');
      row1.appendChild(this.timeEl);
      var resume = false, dragging = false;
      var startDrag = function () {
        if (dragging) return;
        dragging = true; resume = self.playing;
        if (self.playing) self._pause();
        self.stopBlink(true);
      };
      var endDrag = function () {
        if (!dragging) return;
        dragging = false;
        if (resume) { self._play(); }
      };
      this.scrub.addEventListener('pointerdown', startDrag);
      /* only the keys that move the scrubber pause the player (Tab or Shift+Tab past it does not) */
      this.scrub.addEventListener('keydown', function (e) {
        if (!/^(Arrow(Left|Right|Up|Down)|Page(Up|Down)|Home|End)$/.test(e.key)) return;
        if (self.playing) { self.userPaused = true; self.userStarted = 0; self._pause(); }
      });
      this.scrub.addEventListener('input', function () {
        if (self.lensView === 'exposure') self.setLensView('video', false);
        if (!dragging && self.playing) startDrag();
        var m = self.master(); if (!m || !m.file) return;
        self.seek((+self.scrub.value + 0.5) / m.file.fps);
      });
      this.scrub.addEventListener('change', endDrag);
      this.scrub.addEventListener('pointerup', endDrag);
      this.scrub.addEventListener('pointercancel', endDrag);
      this._onResize = U.debounce(function () { if (!self.dead) self.drawRuler(); }, 150);
      window.addEventListener('resize', this._onResize);
    }
    if (o.step === true) {
      var prev = h('button', { type: 'button', class: 'tbtn step', 'aria-label': 'Previous frame', title: 'Previous frame (←)' }, U.icon('prev'));
      var next = h('button', { type: 'button', class: 'tbtn step', 'aria-label': 'Next frame', title: 'Next frame (→)' }, U.icon('next'));
      prev.addEventListener('click', function () { self.step(-1); });
      next.addEventListener('click', function () { self.step(1); });
      row1.appendChild(h('span', { class: 'steps' }, [prev, next]));
    }
    tr.appendChild(row1);
    var row2 = h('div', { class: 't-row t-ctl' });
    if (o.rateSelect !== false) {
      this.rateSel = h('select', { class: 'sel-rate', 'aria-label': 'Frame rate' });
      (o.rateChoices || RATES).forEach(function (r) { self.rateSel.appendChild(h('option', { value: String(r) }, C.rates[String(r)])); });
      this.rateSel.addEventListener('change', function () { self.setRate(+self.rateSel.value, true); });
      row2.appendChild(h('label', { class: 'field field-rate' }, [h('span', { class: 'field-label' }, 'Frame rate'), this.rateSel]));
    }
    if (o.speedSelect !== false && this.speeds.length > 1) {
      this.speedSel = h('select', { class: 'sel-speed', 'aria-label': 'Speed' });
      this.speeds.forEach(function (sp) { self.speedSel.appendChild(h('option', { value: String(sp[0]) }, sp[1])); });
      this.speedSel.value = String(this.speed);
      this.speedSel.addEventListener('change', function () { self.setSpeed(+self.speedSel.value); });
      row2.appendChild(h('label', { class: 'field field-speed' }, [h('span', { class: 'field-label' }, 'Speed'), this.speedSel]));
    }
    if (o.modes && o.modes.length > 1 && o.modeSeg !== false) {
      var names = { wipe: 'Wipe', side: 'Side by side', blink: 'Blink' };
      this.modeBtns = {};
      var seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'View' });
      o.modes.forEach(function (m) {
        var b = h('button', { type: 'button', class: 'seg-btn', 'aria-pressed': String(m === self.mode), title: names[m] + ' (' + m.charAt(0).toUpperCase() + ')' }, names[m]);
        b.addEventListener('click', function () { self.setMode(m); });
        self.modeBtns[m] = b;
        seg.appendChild(b);
      });
      row2.appendChild(seg);
    }
    if (o.lensSeg) {
      /* one control for mutually exclusive views of the same videos: Long exposure · Video · Motion X-ray */
      this.lensSegBtns = {};
      var ls = h('div', { class: 'seg lens-seg', role: 'radiogroup', 'aria-label': 'Lens' });
      o.lensSeg.forEach(function (it) {
        var b = h('button', { type: 'button', class: 'seg-btn ls-' + it[0], role: 'radio', 'aria-checked': 'false', title: it[1] + (it[2] ? ' (' + it[2] + ')' : '') },
          [h('span', { class: 'lens-ico', 'aria-hidden': 'true' }), it[1]]);
        b.addEventListener('click', function () { self.setLensView(it[0], true); });
        self.lensSegBtns[it[0]] = b;
        ls.appendChild(b);
      });
      row2.appendChild(ls);
      U.roving(ls);
    }
    if (o.lenses && o.lenses.length) {
      this.lensBtns = {};
      o.lenses.forEach(function (l) {
        var label = l === 'xray' ? 'Motion X-ray' : 'Layout boxes';
        var b = h('button', { type: 'button', class: 'lens-btn lens-' + l, 'aria-pressed': 'false', title: label + ' (' + (l === 'xray' ? 'X' : 'L') + ')' },
          [h('span', { class: 'lens-ico', 'aria-hidden': 'true' }), label]);
        b.addEventListener('click', function () { self.setLens(l, !self.lens[l]); });
        self.lensBtns[l] = b;
        row2.appendChild(b);
      });
    }
    (o.extra || []).forEach(function (x) { row2.appendChild(x); });
    tr.appendChild(row2);
    this.hint = h('p', { class: 'thint', hidden: true });
    var host = o.transportEl || this.el;
    host.appendChild(tr);
    host.appendChild(this.hint);
    this._onRefresh = function () { if (!self.dead) self.updateHint(); };
    document.addEventListener('rv:refresh', this._onRefresh);
  };

  /* ---------- chrome: labels, rate options, ruler, hint ---------- */
  /* the views that follow the player's rate: a view shown at 16 fps only (our base model, the released models) keeps
     playing its 16 fps clip, time-synced, beside RouteVid at 64 or 128 fps, so it never limits the rate menu (unless
     every view is 16 fps only) */
  P.following = function () {
    var fol = this.slots.filter(function (s) { return s.d && !s.d.fixed && s.d.kind !== 'thumb'; });
    var multi = fol.filter(function (s) { return !isOnly16(s.d); });
    return multi.length ? multi : fol;
  };
  P.slotRate = function (s) {
    if (!s.d) return null;
    if (s.d.kind === 'thumb') { var f = resolveFile(s.d); return f ? f.fps : null; }
    var av = availRates(s.d);
    var want = s.d.fixed || this.rate;
    if (av.indexOf(want) >= 0) return want;
    if (av.indexOf(16) >= 0) return 16;
    return av.length ? av[0] : null;
  };
  P.rateOptions = function () {
    var fol = this.following(), out = {};
    RATES.forEach(function (r) {
      var ok = fol.length > 0 && fol.every(function (s) { return availRates(s.d).indexOf(r) >= 0; });
      var why = '';
      if (!ok) why = C.notHere || 'not available for these videos';
      out[r] = { ok: ok, why: why };
    });
    return out;
  };
  P.refreshChrome = function () {
    var self = this, o = this.opts;
    var opts = this.rateOptions();
    if (o.rateChoices) RATES.forEach(function (r) { if (o.rateChoices.indexOf(r) < 0) opts[r] = { ok: false, why: '' }; });
    if (opts[this.prefRate] && opts[this.prefRate].ok) this.rate = this.prefRate;
    else if (!opts[this.rate].ok) {
      var best = [64, 128, 16].filter(function (r) { return opts[r].ok; })[0];
      if (best) this.rate = best;
    }
    var still = this.lensView === 'exposure', XC = exposureCopy();
    if (this.rateSel) {
      var xo = this.rateSel.querySelector('option.opt-exposure');
      if (still && !xo) {
        xo = h('option', { class: 'opt-exposure', value: 'exposure' }, 'Long exposure · 81 frames');
        this.rateSel.insertBefore(xo, this.rateSel.firstChild);
      } else if (!still && xo) xo.parentNode.removeChild(xo);
      var to = this.rateSel.querySelector('option.opt-tri');
      if (this.rateLock && !to) {
        to = h('option', { class: 'opt-tri', value: 'tri' }, '16 · 64 · 128 fps');
        this.rateSel.insertBefore(to, this.rateSel.firstChild);
      } else if (!this.rateLock && to) to.parentNode.removeChild(to);
      Array.prototype.forEach.call(this.rateSel.options, function (op) {
        if (op.value === 'exposure' || op.value === 'tri') return;
        var r = +op.value, x = opts[r];
        op.disabled = !x.ok;
        op.textContent = C.rates[String(r)] + (x.ok ? '' : ' (' + x.why + ')');
      });
      this.rateSel.value = still ? 'exposure' : this.rateLock ? 'tri' : String(this.rate);
      this.rateSel.disabled = still || !!this.rateLock;
      this.rateSel.title = still ? 'The long exposure shows the ' + XC.rate + '; the frame rate applies to the video.' : '';
    }
    var names = [];
    this.slots.forEach(function (s, i) {
      var r = self.slotRate(s);
      var nm = o.labelFor ? o.labelFor(s, r, self) : (s.d ? RV.label(s.d.view, r, o.longLabels) : '');
      var exHere = still && s.exShown;
      if (exHere) nm = (o.labelFor ? o.labelFor(s, 16, self) : RV.label(s.d.view, 16, o.longLabels)) + ' · ' + XC.name;
      else if (self.lens.trails && nm) nm += ' · ' + ((C.sections.frames && C.sections.frames.trails && C.sections.frames.trails.name) || 'motion trails');
      s.lab = { name: nm || '', rate: exHere ? XC.rate : (r ? C.rateShort[String(r)] : ''), rateHidden: (!r && !exHere) || o.ratePills === false };
      if (s.tileBar) self.fillTileBar(s, r);
      if (!o.tiles && !o.noTileLabels && s.frame.getAttribute('role') === 'img') {
        s.frame.setAttribute('aria-label', withRate(nm || 'Video', exHere ? XC.rate : r ? C.rateShort[String(r)] : '', ', '));
      }
      if (s.d && (!self.active || self.active.indexOf(i) >= 0)) names.push(nm || '');
      s.capName = nm;
      s.capRate = exHere ? XC.rate : (r ? C.rateShort[String(r)] : '');
    });
    if (this.stage && this.stage.getAttribute('role') === 'group' && !o.stageLabel) {
      /* each view's own rate when they differ (the released models play 16 fps next to RouteVid at 64) */
      var rates = [], parts = [];
      this.slots.forEach(function (s3, i3) {
        if (!s3.d || (self.active && self.active.indexOf(i3) < 0)) return;
        parts.push(withRate(s3.capName || 'Video', s3.capRate, ' at '));
        if (rates.indexOf(s3.capRate) < 0) rates.push(s3.capRate);
      });
      var rr = still ? XC.rate : C.rateShort[String(this.rate)] || '';
      var nms = names.filter(Boolean).filter(function (x, i2, a2) { return a2.indexOf(x) === i2; });
      this.stage.setAttribute('aria-label', rates.length > 1 ? parts.join('; ') : withRate(nms.join(' and ') || 'Video', rr, ', '));
    }
    if (!this.holdLabels) this.paintLabels();
    this.drawRuler();
    this.updateHint();
    this.updateSpeedPills();
    if (o.onChrome) o.onChrome(this);
  };
  /* the labels over the tiles and the phone wipe strip; during a swap they wait for the new files' first frame, so a
     label always names the video on screen */
  P.paintLabels = function () {
    var self = this, o = this.opts;
    this.slots.forEach(function (s) {
      if (!s.label || !s.lab) return;
      s.label.querySelector('.vl-name').textContent = s.lab.name;
      var rp = s.label.querySelector('.vl-rate');
      rp.textContent = s.lab.rate;
      rp.hidden = s.lab.rateHidden;
      s.label.hidden = !s.lab.name;
    });
    if (this.wipeCap) {
      var act = this.slots.filter(function (s2, i2) { return s2.d && (!self.active || self.active.indexOf(i2) >= 0); });
      var ca = this.wipeCap.querySelector('.wc-a'), cb = this.wipeCap.querySelector('.wc-b');
      var nb = function (t) { return String(t || '').replace(/ /g, '\u00a0'); };
      ca.textContent = act[0] ? '◀\u00a0' + act[0].capName + (act[0].capRate && o.ratePills !== false ? ' ·\u00a0' + nb(act[0].capRate) : '') : '';
      cb.textContent = act[1] ? act[1].capName + (act[1].capRate && o.ratePills !== false ? ' ·\u00a0' + nb(act[1].capRate) : '') + '\u00a0▶' : '';
    }
    if (o.onLabels) o.onLabels(this);
  };
  P.fillTileBar = function (s, r) {
    var self = this;
    s.tileBar.innerHTML = '';
    var still = this.lensView === 'exposure' && s.exShown, XC = exposureCopy();
    var name = this.opts.labelFor ? this.opts.labelFor(s, still ? 16 : r, this) : RV.label(s.d.view, still ? 16 : r, true);
    if (still) name += ' · ' + XC.name;
    s.tileBar.appendChild(h('span', { class: 'tb-name' }, name));
    /* a tile too narrow for the long menu texts (the models game's 2×2 on phones, the 2×2 on short landscape screens)
       gets the short ones, so the menu never cuts its text */
    var tw = s.tile ? s.tile.getBoundingClientRect().width : 0, narrow = tw > 0 && tw < 300;
    var sel;
    if (still) {
      sel = h('select', { class: 'sel-rate', disabled: true, 'aria-label': 'Frame rate, ' + name,
                          title: 'The long exposure shows the ' + XC.rate + '; the frame rate applies to the video.' },
        h('option', null, narrow ? 'Long exposure' : 'Long exposure · 81 frames'));
    } else if (!s.d.fixed && !isOnly16(s.d)) {
      sel = h('select', { class: 'sel-rate', 'aria-label': 'Frame rate, ' + name });
      var ro = this.rateOptions();
      var rn = narrow ? C.rateShort : C.rates;
      RATES.forEach(function (rr) {
        var op = h('option', { value: String(rr) }, rn[String(rr)] + (ro[rr].ok ? '' : ' (' + ro[rr].why + ')'));
        op.disabled = !ro[rr].ok;
        sel.appendChild(op);
      });
      sel.value = String(this.rate);
      sel.addEventListener('change', function () { self.setRate(+sel.value, true); });
    } else {
      sel = h('select', { class: 'sel-rate', disabled: true, 'aria-label': 'Frame rate, ' + name }, h('option', null, C.only16));
    }
    s.tileBar.appendChild(sel);
  };
  P.updateSpeedPills = function () {
    var txt = '';
    var self = this;
    /* a speed entry is [speed, menu label] or [speed, menu label, pill label] (the Frame rate player's "¼× at the moment") */
    this.speeds.forEach(function (sp) { if (sp[0] === self.speed) txt = sp[2] || sp[1]; });
    this.slots.forEach(function (s) { if (s.speedPill) { s.speedPill.textContent = txt; s.speedPill.hidden = self.speed === 1; } });
    if (this.opts.onSpeed) this.opts.onSpeed(this);
  };
  P.maxRate = function () {
    var self = this, m = 0;
    this.slots.forEach(function (s) { var r = self.slotRate(s); if (r && r > m) m = r; });
    return m;
  };
  /* the Frame rate section's player only (the one player with slow motion): when the screen cannot show every frame
     at this speed, the line under the transport says how slow to go; every other player plays at normal speed */
  P.updateHint = function () {
    if (!this.hint) return;
    if (this.opts.hint === false || this.speeds.length < 2) { this.hint.hidden = true; return; }
    var hz = RV.refreshHz || 60;
    var r = this.maxRate(), eff = r * this.speed;
    var show = eff > hz * 1.5 && !this.hintOff;
    this.hint.hidden = !show;
    if (show) {
      /* the slowest speed that shows every frame, among the speeds this clip offers */
      var slow = this.speeds.filter(function (x) { return x[0] < 1; });
      var pick = slow.filter(function (x) { return r * x[0] <= hz * 1.05; })[0] || slow[slow.length - 1];
      var hzT = Math.abs(hz - 60) < 6 ? 60 : hz;
      this.hint.textContent = 'This screen shows about ' + hzT + ' frames per second, so at this speed it skips most of the ' +
        r + ' fps frames: play at ' + (pick[2] || pick[1]) + (pick === slow[slow.length - 1] ? '' : ' or slower') + ' to see every inserted frame.';
    }
  };
  /* the scrubber's range follows at once; the canvas is drawn once per animation frame, and only near the viewport */
  P.drawRuler = function () {
    if (!this.ruler || !this.scrub) return;
    var m = this.master();
    var fps = m && m.file ? m.file.fps : this.maxRate() || 64;
    var frames = m && m.file ? m.file.frames : Math.round(fps * 5) + 1;
    this.scrub.max = String(frames - 1);
    if (!this.near || this._rulerRaf) return;
    var self = this;
    this._rulerRaf = requestAnimationFrame(function () { self._rulerRaf = 0; if (!self.dead) self.paintRuler(); });
  };
  P.paintRuler = function () {
    var m = this.master();
    var fps = m && m.file ? m.file.fps : this.maxRate() || 64;
    var frames = m && m.file ? m.file.frames : Math.round(fps * 5) + 1;
    var cv = this.ruler, w = cv.clientWidth, hh = cv.clientHeight;
    if (!w || !hh) return;
    var dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr);
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, hh);
    var pad = 8, span = w - 2 * pad, factor = Math.round(fps / 16);
    if (factor > 1) {
      ctx.fillStyle = 'rgba(110,159,207,0.55)';
      var step = span / ((frames - 1));
      if (step >= 1.2) {
        for (var i = 0; i < frames; i++) if (i % factor) ctx.fillRect(pad + i * step - 0.5, hh - 6, 1, 4);
      } else {
        ctx.fillStyle = 'rgba(157,195,230,0.6)';
        ctx.fillRect(pad, hh - 6, span, 4);
      }
    }
    ctx.fillStyle = getComputedStyle(cv).color || '#1F2937';
    for (var k = 0; k <= 80; k++) {
      var x = pad + span * k / 80;
      ctx.fillRect(x - 0.5, hh - (k % 16 === 0 ? 11 : 8), 1, k % 16 === 0 ? 9 : 6);
    }
    if (this.momentTick) {
      var mo = this.opts.moment;
      if (mo != null) {
        this.momentTick.hidden = false;
        this.momentTick.style.left = (pad + span * clamp(mo / 5, 0, 1)) + 'px';
        this.momentTick.title = 'The moment: ' + mo.toFixed(2) + ' s';
      } else this.momentTick.hidden = true;
    }
  };

  /* ---------- media lifecycle ---------- */
  /* near: the scheduler attaches the media (players in view first, see RV.sched); far: the media go */
  P.setNear = function (near) {
    if (this.opts.alwaysVisible) return;
    if (near && !this.near) { this.near = true; RV.sched.update(); }
    else if (!near && this.near) { this.near = false; this.detach(); }
  };
  /* still loading its files, holding for a view that buffers, or playing without data ahead */
  P.isBusy = function () {
    if (!this.attached || this.dead) return false;
    if (this.buffering || this.stage.classList.contains('is-loading')) return true;
    var m = this.master();
    return !!(this.playing && m && m.video && m.video.readyState < 3);
  };
  P.canRun = function () {
    return !this.dead && !this.held && this.near && this.visible >= (this.opts.minVisible || 0.25) && this.hasMedia();
  };
  P.setHeld = function (on) {
    if (!!on === !!this.held) return;
    this.held = !!on;
    RV.sched.update();
  };
  P.hasMedia = function () {
    var self = this;
    return this.activeSlots().some(function (s) { return !!resolveFile(s.d, self.slotRate(s)); });
  };
  P.activeSlots = function () {
    var self = this;
    return this.slots.filter(function (s, i) { return s.d && (!self.active || self.active.indexOf(i) >= 0); });
  };
  P.master = function () {
    var best = null;
    this.activeSlots().forEach(function (s) { if (s.file && (!best || s.file.fps > best.file.fps)) best = s; });
    return best;
  };
  P.time = function () {
    var m = this.master();
    return m && m.video && m.video.readyState >= 1 ? m.video.currentTime : this.t;
  };
  P.cost = function () {
    var self = this, dec = 0, mpx = 0;
    this.activeSlots().forEach(function (s) {
      var f = s.file || resolveFile(s.d, self.slotRate(s));
      if (!f) return;
      /* a 416 px thumb is a quarter of a single in pixels (a 16 fps one an eighth of the work of a 64 fps single); a
         wall pack (two 416 px tiles at 16 fps) is as light as a 64 fps thumb */
      dec += s.d.kind === 'thumb' ? (f.fps >= 64 ? 0.25 : 0.125) : s.d.fam === 'wall' ? 0.25 : 1;
      mpx += f.w * f.h * f.fps * self.speed / 1e6;
    });
    return { dec: dec, mpx: mpx };
  };

  P.makeVideo = function (src) {
    var v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.setAttribute('muted', '');
    v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    v.loop = true; v.preload = this.playing || this.userStarted ? 'auto' : 'metadata';
    v.setAttribute('disablepictureinpicture', ''); v.setAttribute('disableremoteplayback', '');
    v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
    v.src = src;
    return v;
  };
  P.killVideo = function (v) {
    if (!v) return;
    try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) { /* already gone */ }
    if (v.parentNode) v.parentNode.removeChild(v);
  };
  P.setPoster = function (s, d) {
    var p = this.opts.noPoster ? null : posterOf(d);
    if (!p) { s.img.removeAttribute('src'); s.img.removeAttribute('srcset'); s.img.hidden = true; return; }
    s.img.hidden = false;
    if (p.one) { s.img.src = RV.url(p.one); return; }
    var small = this.opts.thumb || (d && d.kind === 'thumb');
    if (small) { s.img.src = RV.url(p.p416 || p.p832); return; }
    if (p.p416 && p.p832) {
      s.img.srcset = RV.url(p.p416) + ' 416w, ' + RV.url(p.p832) + ' 832w';
      s.img.sizes = this.mode === 'side' || this.mode === 'grid' ? '(max-width: 720px) 100vw, 50vw' : '(max-width: 960px) 100vw, 900px';
    }
    s.img.src = RV.url(p.p832 || p.p416);
  };
  P.attach = function () {
    if (this.attached || this.dead) return;
    this.attached = true;
    this.apply({ keepTime: false, startAt: this.t, attach: true });
  };
  P.detach = function () {
    if (!this.attached) return;
    if (this.buffering) this.endBuffer();
    this.t = this.time();
    this._pause();
    var self = this;
    this.swapTok++;
    this.slots.forEach(function (s) {
      self.killVideo(s.video); self.killVideo(s.pending);
      s.video = null; s.pending = null; s.file = null;
    });
    this.attached = false;
    this.swapResume = false;
    this.stage.classList.remove('is-loading');
    if (this.holdLabels) { this.holdLabels = false; this.paintLabels(); }
  };

  /* Resolve what every slot should play and swap the files in place. how.keepTime: freeze, load the new files at the
     same time and crossfade (rate and switch changes); otherwise show the new posters at once and start at how.startAt. */
  P.apply = function (how) {
    how = how || {};
    var self = this, tok = ++this.swapTok;
    if (this.buffering) this.endBuffer();
    var keep = !!how.keepTime;
    var t = keep ? this.time() : (how.startAt != null ? how.startAt : 0);
    this.holdLabels = keep && this.attached;
    this.refreshChrome();
    if (!keep && !how.attach) this.slots.forEach(function (s) { self.setPoster(s, s.d); });
    /* opts.lazyInactive: hidden slots load nothing until they are shown */
    var wanted = this.slots.map(function (s, i) {
      if (self.opts.lazyInactive && self.active && self.active.indexOf(i) < 0 && (self.preloaded || []).indexOf(i) < 0) return null;
      return resolveFile(s.d, self.slotRate(s));
    });
    this.t = t;
    if (!this.attached) return;
    /* swapResume: an earlier swap paused a playing player; a newer apply inherits the duty to resume it */
    var resume = this.playing || how.play || this.swapResume;
    var changed = [];
    this.slots.forEach(function (s, i) {
      var w = wanted[i];
      if (!w) { self.killVideo(s.video); self.killVideo(s.pending); s.video = null; s.pending = null; s.file = null; return; }
      if (s.file && s.video && s.file.src === w.src) {
        /* back to the file already playing: a superseded swap's incoming video goes */
        if (s.pending) { self.killVideo(s.pending); s.pending = null; }
        s.video.classList.remove('is-stale');
        return;
      }
      changed.push(i);
    });
    if (!changed.length) {
      /* nothing to load (for example R R R back to the same rate, or a double click on a preset): cancel the swap */
      this.holdLabels = false;
      this.paintLabels();
      this.stage.classList.remove('is-loading');
      this.swapResume = false;
      if (!keep) this.seek(t);
      this.drawRuler();
      if (resume && !this.playing && this.admitted !== false) this._play();
      else RV.sched.update();
      return;
    }
    if (this.playing) {
      this.slots.forEach(function (s) { if (s.video) s.video.pause(); });
      this.playing = false;
      this.stopLoop();
      this.swapResume = true;
    }
    if (!keep) this.slots.forEach(function (s, i) { if (changed.indexOf(i) >= 0 && s.video) s.video.classList.add('is-stale'); });
    this.stage.classList.add('is-loading');
    var left = changed.length, finished = false;
    /* after 8 s, views that already have a frame are done; the others keep the spinner until their first frame (or an
       error), up to 30 s more */
    var timer = setTimeout(function () {
      var waitMore = changed.filter(function (i) { var v = self.slots[i].pending; return v && v.readyState < 2 && !self.slots[i].failed; });
      if (!waitMore.length || tok !== self.swapTok) { finish(); return; }
      timer = setTimeout(finish, 30000);
      waitMore.forEach(function (i) {
        var v = self.slots[i].pending;
        var go = function () { if (tok === self.swapTok && waitMore.every(function (j) { var pv = self.slots[j].pending; return !pv || pv.readyState >= 2 || self.slots[j].failed; })) finish(); };
        v.addEventListener('loadeddata', function () { afterFrame(v, go); }, { once: true });
        v.addEventListener('error', go, { once: true });
      });
    }, 8000);
    changed.forEach(function (i) {
      var s = self.slots[i], w = wanted[i];
      self.killVideo(s.pending);
      var v = self.makeVideo(w.src);
      v.className = 'incoming';
      s.pending = v;
      s.pendingSrc = w.src;
      s.frame.insertBefore(v, s.ov);
      var target = frameTime(t, w.fps, w.frames);
      var settled = false;
      var settle = function () {
        if (settled) return;
        settled = true;
        if (--left <= 0) finish();
      };
      v.addEventListener('loadedmetadata', function () {
        if (tok !== self.swapTok) return;
        if (Math.abs(v.currentTime - target) > 0.001) {
          v.addEventListener('seeked', function onS() { v.removeEventListener('seeked', onS); afterFrame(v, settle); });
          try { v.currentTime = target; } catch (e) { settle(); }
        } else if (v.readyState >= 2) afterFrame(v, settle);
        else v.addEventListener('loadeddata', function () { afterFrame(v, settle); }, { once: true });
      }, { once: true });
      v.addEventListener('error', function () { s.failed = w.src; settle(); }, { once: true });
      self.bindVideo(s, v);
    });
    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      if (tok !== self.swapTok) return;
      changed.forEach(function (i) {
        var s = self.slots[i];
        var old = s.video;
        s.video = s.pending; s.pending = null;
        s.file = wanted[i];
        if (s.video) { s.video.classList.remove('incoming'); s.video.classList.add('ready'); }
        if (old) { old.classList.add('outgoing'); setTimeout(function () { self.killVideo(old); }, 180); }
        self.markFailed(s);
      });
      self.stage.classList.remove('is-loading');
      self.holdLabels = false;
      self.paintLabels();
      self.drawRuler();
      if (self.lens.xray && RV.lenses) RV.lenses.xrayReset(self);
      self.lastT = null;
      self.wrapPending = false;
      self.paint(true);
      self.swapResume = false;
      if (self.lens.trails && RV.lenses) RV.lenses.trailsReset(self);
      if (resume && self.admitted !== false) { self.playing = false; self._play(); }
      else RV.sched.update();
      if (self.opts.onSwap) self.opts.onSwap(self);
    }
  };
  function afterFrame(v, cb) {
    if (v.requestVideoFrameCallback) {
      var done = false;
      var fin = function () { if (!done) { done = true; cb(); } };
      v.requestVideoFrameCallback(fin);
      setTimeout(fin, 120);
    } else requestAnimationFrame(function () { cb(); });
  }
  P.bindVideo = function (s, v) {
    var self = this;
    v.addEventListener('seeked', function () {
      if (v !== s.video) return;
      if (s.seekAt) { s.seekMs = performance.now() - s.seekAt; s.seekAt = 0; }
      if (!self.playing) self.paintSlot(s);
    });
    v.addEventListener('waiting', function () {
      if (v !== s.video || !self.playing || self.stepping) return;
      var d = v.duration || 5;
      var looped = s.lastVT != null && s.lastVT > d - 0.6 && v.currentTime < 0.6;
      /* right after a loop wrap every view re-seeks; their brief waits are not buffering */
      if (v.seeking || looped || (self.wrapAt && performance.now() - self.wrapAt < 600)) return;
      s.waiting = true;
      self.holdForBuffer();
    });
    var ready = function () { if (v === s.video && s.waiting) { s.waiting = false; self.releaseBuffer(); } };
    v.addEventListener('playing', ready);
    v.addEventListener('canplay', ready);
  };
  P.holdForBuffer = function () {
    /* opts.independent (the hero: each pack holds both of its videos): a view that buffers waits alone */
    if (this.opts.independent || this.buffering || this.activeSlots().filter(function (x) { return x.video; }).length < 2) return;
    this.buffering = true;
    this.stage.classList.add('is-buffering');
    this.activeSlots().forEach(function (x) { if (x.video && !x.waiting) x.video.pause(); });
  };
  /* release a hold only when every view has a second of data ahead (or all of it), so a slow network plays in steady
     stretches instead of bursts of a few frames */
  function aheadOk(v) {
    if (!v || v.readyState >= 4) return true;
    var b = v.buffered, t = v.currentTime, d = v.duration || 5;
    for (var i = 0; i < b.length; i++) if (b.start(i) <= t + 0.05 && b.end(i) >= t) return b.end(i) - t >= 1 || b.end(i) >= d - 0.05;
    return false;
  }
  P.releaseBuffer = function () {
    if (!this.buffering || this.activeSlots().some(function (x) { return x.waiting; })) return;
    var self = this;
    clearTimeout(this._relT);
    if (!this.activeSlots().every(function (x) { return aheadOk(x.video); }) && (this._relTries = (this._relTries || 0) + 1) < 40) {
      this._relT = setTimeout(function () { if (!self.dead) self.releaseBuffer(); }, 250);
      return;
    }
    this._relTries = 0;
    this.endBuffer();
    if (!this.playing) return;
    var sp = this.speed;
    this.activeSlots().forEach(function (x) {
      if (!x.video) return;
      x.video.playbackRate = sp;
      var pr = x.video.play(); if (pr && pr.catch) pr.catch(function () {});
    });
    /* lastT stays: a hold never moves time backwards, so the wrap test stays valid across it */
  };
  P.endBuffer = function () {
    clearTimeout(this._relT);
    this._relTries = 0;
    this.buffering = false;
    this.slots.forEach(function (x) { x.waiting = false; });
    this.stage.classList.remove('is-buffering');
  };
  /* a video that did not load: free a few far-away players (a browser may cap live media players) and retry once; after
     that the poster stays, quietly, and the next Play tries again. Never a link to the file. */
  P.markFailed = function (s) {
    if (s.failed && s.file && s.failed === s.file.src) {
      if (!s.retried) {
        var self = this;
        s.retried = true;
        RV.sched.capVideos(-6);
        setTimeout(function () { if (!self.dead) { s.failed = null; self.detach(); self.attach(); } }, 400);
        return;
      }
      s.frame.classList.add('is-failed');
    } else s.frame.classList.remove('is-failed');
  };
  P.retryFailed = function () {
    var any = false;
    this.slots.forEach(function (s) { if (s.failed) { s.failed = null; s.retried = false; s.frame.classList.remove('is-failed'); any = true; } });
    if (any && this.attached) { this.detach(); this.attach(); }
    return any;
  };

  /* opts.lazyInactive players: load inactive slots i (and only them) ahead of time, paused at time t, so showing them
     later swaps nothing */
  P.preload = function (indices, t) {
    if (!this.attached || this.dead) return;
    var self = this;
    this.preloaded = indices.slice();
    indices.forEach(function (i) {
      var s = self.slots[i];
      if (!s || (self.active && self.active.indexOf(i) >= 0)) return;
      var w = resolveFile(s.d, self.slotRate(s));
      if (!w || (s.file && s.video && s.file.src === w.src)) return;
      self.killVideo(s.pending); s.pending = null;
      self.killVideo(s.video);
      var v = self.makeVideo(w.src);
      v.preload = 'auto';
      v.classList.add('ready');
      s.frame.insertBefore(v, s.ov);
      s.video = v; s.file = w;
      self.bindVideo(s, v);
      v.addEventListener('loadedmetadata', function () {
        if (v !== s.video) return;
        try { v.currentTime = frameTime(t != null ? t : self.time(), w.fps, w.frames); } catch (e) { /* later */ }
      }, { once: true });
    });
  };

  /* ---------- play state (the scheduler decides; the visitor's play and pause win) ---------- */
  P.admit = function (yes) {
    this.admitted = yes;
    if (yes) this._play(); else this._pause();
    this.updatePP();
  };
  P._play = function () {
    if (this.dead) return;
    if (this.lensView === 'exposure' && !this.userStarted) return;
    if (!this.attached) this.attach();
    if (this.playing) return;
    if (this.stage.classList.contains('is-loading')) { this.playing = false; return; }
    var self = this, any = false;
    this.playing = true;
    this.activeSlots().forEach(function (s) {
      if (!s.video) return;
      any = true;
      if (s.video.preload !== 'auto') s.video.preload = 'auto';
      s.video.playbackRate = self.speed;
      var pr = s.video.play();
      if (pr && pr.catch) pr.catch(function (err) {
        if (err && err.name === 'NotAllowedError') { self.playing = false; self.stopLoop(); U.onAutoplayBlocked(); self.updatePP(); }
      });
    });
    this.slots.forEach(function (s, i) { if (s.video && self.active && self.active.indexOf(i) < 0) s.video.pause(); });
    if (!any) { this.playing = false; return; }
    this.checkClamp();
    this.lastT = null;
    this.loop();
    this.startBlink();
    this.updatePP();
  };
  P._pause = function () {
    if (this.stepping) { this.stepping = false; clearTimeout(this.stepTimer); }
    if (this.buffering) this.endBuffer();
    if (!this.playing) { this.updatePP(); return; }
    this.playing = false;
    this.stopLoop();
    this.slots.forEach(function (s) { if (s.video) s.video.pause(); });
    this.t = this.time();
    this.stopBlink();
    this.updatePP();
  };
  P.togglePlay = function (user) {
    if (this.lensView === 'exposure') { this.setLensView('video', true); return; }
    if (this.playing) {
      this.userPaused = true; this.userStarted = 0;
      this._pause();
    } else {
      this.userPaused = false; this.userStarted = Date.now();
      if (user && this.retryFailed()) { this.updatePP(); return; }
      RV.sched.update(true);
      if (!this.playing && this.attached && !this.stage.classList.contains('is-loading')) this._play();
    }
    this.updatePP();
  };
  P.updatePP = function () {
    var p = this.playing;
    this.el.classList.toggle('is-playing', p);
    if (this.ppBtn) this.ppBtn.setAttribute('aria-label', p ? 'Pause' : 'Play');
    var showBig = !p && (this.userPaused || !RV.motion.autoplay() || RV.autoplayBlocked) && this.opts.bigPlay !== false;
    this.el.classList.toggle('show-big', !!showBig);
    if (this.opts.onPlayState) this.opts.onPlayState(this);
  };

  /* ---------- the sync loop ---------- */
  P.loop = function () {
    if (this.raf) return;
    var self = this;
    var fn = function () {
      self.raf = 0;
      if (!self.playing || self.dead) return;
      self.sync();
      self.paint(false);
      self.raf = requestAnimationFrame(fn);
    };
    this.raf = requestAnimationFrame(fn);
  };
  P.stopLoop = function () { if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; } };
  P.sync = function () {
    if (this.stepping) return;
    var act = this.activeSlots(), m = this.master();
    if (!m || !m.video || m.video.readyState < 1) return;
    var tm = m.video.currentTime, dur = m.video.duration || 5;
    if (this.lastT != null && tm + 0.25 < this.lastT) this.wrapPending = true;
    this.lastT = tm;
    for (var q = 0; q < act.length; q++) if (act[q].video) act[q].lastVT = act[q].video.currentTime;
    if (this.buffering || m.video.readyState < 2) return;
    var wrapped = !!this.wrapPending;
    this.wrapPending = false;
    if (wrapped) this.wrapAt = performance.now();
    var fp = 1 / m.file.fps, sp = this.speed, maxd = 0;
    for (var i = 0; i < act.length; i++) {
      var s = act[i], v = s.video;
      if (s === m || !v || v.readyState < 1 || !s.file) continue;
      if (v.paused && this.playing) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
      if (this.opts.independent) continue;
      if (wrapped) { if (!v.seeking) { s.nudge = 0; v.playbackRate = sp; v.currentTime = clamp(tm + 0.03 * sp, 0, (v.duration || dur) - 0.001); } continue; }
      var d = v.currentTime - tm;
      if (Math.abs(d) > dur / 2) continue;
      var ad = Math.abs(d);
      if (ad / fp > maxd) maxd = ad / fp;
      /* hard seek beyond 4 frames; otherwise nudge by 5% from half a frame until within a fifth of a frame */
      if (ad > 4 * fp) {
        if (!v.seeking) {
          s.nudge = 0; v.playbackRate = sp;
          v.currentTime = clamp(tm + Math.min(0.75, Math.max(0.03, (s.seekMs || 0) / 1000)) * sp, 0, (v.duration || dur) - 0.001);
          s.seekAt = performance.now();
        }
      }
      else if (ad > 0.5 * fp || (s.nudge && ad > 0.2 * fp)) { s.nudge = d > 0 ? -1 : 1; v.playbackRate = sp * (1 + 0.05 * s.nudge); }
      else if (s.nudge || v.playbackRate !== sp) { s.nudge = 0; v.playbackRate = sp; }
    }
    this.drift = maxd;
    if (wrapped && this.lens.trails && RV.lenses) RV.lenses.trailsReset(this);
    if (wrapped && this.opts.onWrap) this.opts.onWrap(this);
  };
  P.paint = function (force) {
    var m = this.master();
    var t = m && m.video ? m.video.currentTime : this.t;
    if (this.scrub && m && m.file) {
      var n = clamp(Math.floor(t * m.file.fps + 1e-6), 0, m.file.frames - 1);
      if (+this.scrub.value !== n) this.scrub.value = String(n);
      var key = n + '/' + m.file.frames;
      if (this._vt !== key) { this._vt = key; this.scrub.setAttribute('aria-valuetext', 'Frame ' + (n + 1) + ' of ' + m.file.frames + ', ' + t.toFixed(2) + ' seconds'); }
    }
    if (this.timeEl) this.timeEl.textContent = t.toFixed(2) + ' s';
    var self = this;
    this.activeSlots().forEach(function (s) {
      if (self.playing || force) self.paintSlot(s);
      if (s.dbg && s.video && s.file) s.dbg.textContent = 'frame ' + Math.floor(s.video.currentTime * s.file.fps + 1e-6) + ' / ' + s.file.frames;
    });
    if (this.opts.onTime) this.opts.onTime(t, this);
  };
  P.paintSlot = function (s) {
    if (RV.lenses && this.lens.xray) RV.lenses.xrayPaint(this, s);
    if (RV.lenses && this.lens.trails) RV.lenses.trailsPaint(this, s);
  };

  /* ---------- controls ---------- */
  P.seek = function (t, keepPlaying) {
    var self = this;
    this.t = t;
    this.slots.forEach(function (s) {
      if (s.video && s.file && s.video.readyState >= 1) {
        try { s.video.currentTime = frameTime(t, s.file.fps, s.file.frames); } catch (e) { /* not seekable yet */ }
      }
    });
    this.lastT = null;
    this.wrapPending = false;
    if (this.lens.trails && RV.lenses) RV.lenses.trailsReset(this);
    if (!keepPlaying) this.paint(true);
  };
  P.step = function (dir) {
    if (this.lensView === 'exposure') this.setLensView('video', false);
    if (this.playing) { this.userPaused = true; this.userStarted = 0; this._pause(); }
    this.stopBlink(true);
    var m = this.master();
    if (!m || !m.file) return;
    var fps = m.file.fps, frames = m.file.frames;
    var n = Math.floor(this.time() * fps + 1e-6) + dir;
    n = (n % frames + frames) % frames;
    this.seek((n + 0.5) / fps);
  };
  P.setRate = function (r, user) {
    if (!this.rateOptions()[r] || !this.rateOptions()[r].ok) return;
    this.prefRate = r;
    if (r === this.rate) return;
    this.rate = r;
    this.apply({ keepTime: true });
    if (this.opts.onRate) this.opts.onRate(this, user);
  };
  P.cycleRate = function () {
    if (this.rateSel && this.rateSel.disabled) return;
    var ro = this.rateOptions(), i = RATES.indexOf(this.rate), ch = this.opts.rateChoices || RATES;
    for (var k = 1; k <= 3; k++) { var r = RATES[(i + k) % 3]; if (ro[r].ok && ch.indexOf(r) >= 0) { this.setRate(r, true); return; } }
  };
  P.setSpeed = function (sp) {
    if (!this.speeds.some(function (x) { return x[0] === sp; })) sp = 1;   /* normal speed only, except where offered */
    this.speed = sp;
    this.slots.forEach(function (s) { if (s.video) s.video.playbackRate = sp; });
    if (this.speedSel) this.speedSel.value = String(sp);
    this.checkClamp();
    this.updateHint();
    this.updateSpeedPills();
    RV.sched.update();
    if (this.opts.onSpeedChange) this.opts.onSpeedChange(this);
  };
  /* the Frame rate player's menu follows its clip (an entry may carry a short pill label, as the dog's "¼× at the moment"
     does); a speed the new list does not offer falls back to its slowest speed (or 1x if the speed was faster) */
  P.setSpeeds = function (list) {
    if (!this.opts.slow || !list || !list.length) return;
    var self = this;
    var same = list.length === this.speeds.length && list.every(function (x, i) { return x[0] === self.speeds[i][0] && x[1] === self.speeds[i][1]; });
    if (same) return;
    this.speeds = list;
    if (this.speedSel) {
      var sel = this.speedSel;
      while (sel.firstChild) sel.removeChild(sel.firstChild);
      list.forEach(function (sp) { sel.appendChild(h('option', { value: String(sp[0]) }, sp[1])); });
    }
    if (!list.some(function (x) { return x[0] === self.speed; })) {
      var slowest = list[list.length - 1][0];
      this.setSpeed(this.speed < slowest ? slowest : 1);
    } else if (this.speedSel) this.speedSel.value = String(this.speed);
    this.updateHint();
  };
  P.cycleSpeed = function (dir) {
    var list = this.speeds.map(function (x) { return x[0]; });
    var i = list.indexOf(this.speed);
    var j = clamp(i + (dir < 0 ? 1 : -1), 0, list.length - 1);
    if (j !== i) this.setSpeed(list[j]);
  };
  /* a browser that clamps playbackRate gets frame stepping at the slowed cadence instead */
  P.checkClamp = function () {
    var self = this, clamped = false;
    this.slots.forEach(function (s) {
      if (!s.video) return;
      try { s.video.playbackRate = self.speed; } catch (e) { clamped = true; return; }
      if (Math.abs(s.video.playbackRate - self.speed) > 1e-3) clamped = true;
    });
    if (clamped && this.playing && !this.stepping) this.startStepping();
    else if (!clamped && this.stepping) this.stopStepping();
  };
  P.startStepping = function () {
    var self = this;
    this.stepping = true;
    this.slots.forEach(function (s) { if (s.video) s.video.pause(); });
    var m = this.master(); if (!m) return;
    var tick = function () {
      if (!self.stepping || !self.playing) return;
      var mm = self.master(); if (!mm) return;
      var fps = mm.file.fps, n = Math.floor(self.time() * fps + 1e-6) + 1;
      self.seek(((n % mm.file.frames) + 0.5) / fps);
      self.stepTimer = setTimeout(tick, 1000 / (fps * self.speed));
    };
    tick();
  };
  /* back to native playback: restart every view that was paused for stepping */
  P.stopStepping = function () {
    this.stepping = false;
    clearTimeout(this.stepTimer);
    if (this.playing) { this.playing = false; this.stopLoop(); this._play(); }
  };

  P.hasMode = function (m) { return this.mode === m || (this.opts.modes || []).indexOf(m) >= 0; };
  /* tri: the three active views stacked, each shown as one vertical band between two draggable seams (no transforms,
     so nothing overflows); the seams start at a third and two thirds */
  P.ensureTri = function () {
    if (this.seams || this.opts.tiles) return;
    var self = this, GAP = 6;
    this.seamPos = [100 / 3, 200 / 3];
    var names = this.opts.seamNames || ['Seam between the first and second band', 'Seam between the second and third band'];
    this.seams = [0, 1].map(function (j) {
      var hd = h('div', { class: 'tri-seam tri-seam-' + j, role: 'slider', tabindex: '0', 'aria-label': names[j],
                          'aria-valuemin': '0', 'aria-valuemax': '100' },
        h('span', { class: 'wipe-knob' }, [U.icon('left'), U.icon('right')]));
      hd.addEventListener('keydown', function (e) {
        var d = { ArrowLeft: -4, ArrowRight: 4, ArrowDown: -4, ArrowUp: 4, PageDown: -15, PageUp: 15 }[e.key];
        if (e.key === 'Home') self.moveSeam(j, 0); else if (e.key === 'End') self.moveSeam(j, 100);
        else if (d) self.moveSeam(j, self.seamPos[j] + d); else return;
        e.preventDefault();
      });
      self.stage.appendChild(hd);
      return hd;
    });
    this.setSeams(this.seamPos[0], this.seamPos[1]);
    var drag = -1, pend = null;
    var xOf = function (x) { var r = self.stage.getBoundingClientRect(); return (x - r.left) / r.width * 100; };
    var near = function (x) { return Math.abs(x - self.seamPos[0]) <= Math.abs(x - self.seamPos[1]) ? 0 : 1; };
    this.stage.addEventListener('pointerdown', function (e) {
      if (self.mode !== 'tri' || (e.button && e.button !== 0) || e.target.closest('.bigplay')) return;
      var x = xOf(e.clientX), knob = e.target.closest('.tri-seam'), j = knob ? self.seams.indexOf(knob) : near(x);
      if (e.pointerType === 'touch' && !e.target.closest('.wipe-knob')) { pend = { x: e.clientX, y: e.clientY, id: e.pointerId, j: j }; return; }
      drag = j;
      try { self.stage.setPointerCapture(e.pointerId); } catch (err) { /* no capture */ }
      self.moveSeam(j, x);
    });
    this.stage.addEventListener('pointermove', function (e) {
      if (pend && e.pointerId === pend.id) {
        var dx = Math.abs(e.clientX - pend.x), dy = Math.abs(e.clientY - pend.y);
        if (dx > 8 && dx > dy) { drag = pend.j; pend = null; try { self.stage.setPointerCapture(e.pointerId); } catch (err) { /* none */ } }
        else if (dy > 10) pend = null;
      }
      if (drag >= 0) self.moveSeam(drag, xOf(e.clientX));
    });
    var end = function () { drag = -1; pend = null; };
    this.stage.addEventListener('pointerup', end);
    this.stage.addEventListener('pointercancel', end);
    this.moveSeam = function (j, x) {
      var a = this.seamPos[0], b = this.seamPos[1];
      if (j === 0) { a = clamp(x, 0, 100 - GAP); b = Math.max(b, a + GAP); }
      else { b = clamp(x, GAP, 100); a = Math.min(a, b - GAP); }
      this.setSeams(a, b);
    };
  };
  P.setSeams = function (a, b) {
    this.seamPos = [a, b];
    var st = this.stage.style;
    st.setProperty('--s1', a.toFixed(2) + '%');
    st.setProperty('--s2', b.toFixed(2) + '%');
    /* a band narrower than its label hides the label */
    this.stage.classList.toggle('tri-n0', a < 17);
    this.stage.classList.toggle('tri-n1', b - a < 17);
    this.stage.classList.toggle('tri-n2', 100 - b < 17);
    var self = this;
    (this.seams || []).forEach(function (hd, j) {
      var v = Math.round(self.seamPos[j]);
      hd.setAttribute('aria-valuenow', String(v));
      hd.setAttribute('aria-valuetext', 'Seam at ' + v + '%');
    });
  };
  P.setMode = function (m) {
    if (!this.hasMode(m) || m === this.mode) return;
    this.el.classList.remove('mode-' + this.mode);
    this.mode = m;
    this.el.classList.add('mode-' + m);
    if (m === 'wipe') this.ensureWipe();
    if (m === 'tri') this.ensureTri();
    if (this.modeBtns) for (var k in this.modeBtns) this.modeBtns[k].setAttribute('aria-pressed', String(k === m));
    if (m === 'blink') { this.blinkPinned = null; this.startBlink(); } else { this.stopBlink(); this.setBlinkSide(0); }
    if (this.lens.trails && RV.lenses) RV.lenses.trailsReset(this);
    var self = this;
    this.slots.forEach(function (s) { if (s.img.sizes) self.setPoster(s, s.d); });
    if (this.opts.onMode) this.opts.onMode(this);
  };
  P.ensureWipe = function () {
    if (this.handle || this.opts.tiles) return;
    var self = this;
    this.handle = h('div', { class: 'wipe-handle', role: 'slider', tabindex: '0', 'aria-label': 'Wipe position',
                             'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '50', 'aria-valuetext': 'Wipe at 50%' },
      h('span', { class: 'wipe-knob' }, [U.icon('left'), U.icon('right')]));
    this.stage.appendChild(this.handle);
    this.setWipe(this.wipe);
    var drag = false, pend = null;
    var fromX = function (x) { var r = self.stage.getBoundingClientRect(); self.setWipe((x - r.left) / r.width * 100); self.sweepStop = true; };
    this.stage.addEventListener('pointerdown', function (e) {
      if (self.mode !== 'wipe' || (e.button && e.button !== 0) || e.target.closest('.bigplay')) return;
      /* touch: a vertical swipe scrolls the page; the wipe follows only a horizontal move or a drag of the knob */
      if (e.pointerType === 'touch' && !e.target.closest('.wipe-knob')) { pend = { x: e.clientX, y: e.clientY, id: e.pointerId }; return; }
      drag = true;
      try { self.stage.setPointerCapture(e.pointerId); } catch (err) { /* no capture */ }
      fromX(e.clientX);
    });
    this.stage.addEventListener('pointermove', function (e) {
      if (pend && e.pointerId === pend.id) {
        var dx = Math.abs(e.clientX - pend.x), dy = Math.abs(e.clientY - pend.y);
        if (dx > 8 && dx > dy) { drag = true; pend = null; try { self.stage.setPointerCapture(e.pointerId); } catch (err) { /* none */ } }
        else if (dy > 10) pend = null;
      }
      if (drag) fromX(e.clientX);
    });
    var end = function () { drag = false; pend = null; };
    this.stage.addEventListener('pointerup', end);
    this.stage.addEventListener('pointercancel', end);
    this.handle.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: -5, ArrowRight: 5, ArrowDown: -5, ArrowUp: 5, PageDown: -20, PageUp: 20 }[e.key];
      if (e.key === 'Home') self.setWipe(0); else if (e.key === 'End') self.setWipe(100); else if (d) self.setWipe(self.wipe + d); else return;
      self.sweepStop = true;
      e.preventDefault();
    });
    if (this.opts.sweep && RV.motion.animate()) U.once(this.stage, function () { self.sweep(); });
  };
  P.setWipe = function (x) {
    this.wipe = clamp(x, 0, 100);
    this.stage.style.setProperty('--wipe', this.wipe.toFixed(2) + '%');
    /* a side narrower than its label hides the label */
    this.stage.classList.toggle('wipe-lo', this.wipe < 24);
    this.stage.classList.toggle('wipe-hi', this.wipe > 76);
    /* the right side is the wider one: a paused player's big Play moves there, off the knob */
    this.stage.classList.toggle('wipe-l', this.wipe < 50);
    if (this.handle) {
      this.handle.setAttribute('aria-valuenow', String(Math.round(this.wipe)));
      this.handle.setAttribute('aria-valuetext', 'Wipe at ' + Math.round(this.wipe) + '%');
    }
  };
  /* one sweep of the handle on first view (50 → 25 → 75 → home), so the wipe explains itself */
  P.sweep = function () {
    if (this.mode !== 'wipe' || !RV.motion.animate()) return;
    var self = this, home = this.wipe, t0 = performance.now(), dur = 1600;
    var keys = [[0, home], [0.3, home - 22], [0.7, home + 22], [1, home]];
    this.sweepStop = false;
    (function step(now) {
      if (self.sweepStop || self.dead) return;
      var k = clamp((now - t0) / dur, 0, 1), j = 1;
      while (j < keys.length - 1 && keys[j][0] < k) j++;
      var a = keys[j - 1], b = keys[j], u = (k - a[0]) / (b[0] - a[0]), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      self.setWipe(a[1] + (b[1] - a[1]) * e);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  };
  P.startBlink = function () {
    if (this.mode !== 'blink' || this.blinkTimer || this.blinkPinned != null || !this.playing || !RV.motion.animate()) return;
    var self = this;
    this.blinkTimer = setInterval(function () { if (self.playing) self.setBlinkSide(self.blinkSide ? 0 : 1); }, this.opts.blinkMs || 1000);
  };
  P.stopBlink = function (pin) {
    if (this.blinkTimer) { clearInterval(this.blinkTimer); this.blinkTimer = 0; }
    if (pin && this.mode === 'blink') this.blinkPinned = this.blinkSide;
  };
  P.setBlinkSide = function (i) {
    this.blinkSide = i;
    this.el.classList.toggle('blink-b', i === 1);
    if (this.opts.onBlink) this.opts.onBlink(this, i);
  };
  P.pinBlink = function (i) {
    this.stopBlink();
    this.blinkPinned = i;
    this.setBlinkSide(i);
  };
  P.setLensView = function (name, user) {
    var self = this;
    this.lensView = name;
    if (this.lensSegBtns) {
      for (var k in this.lensSegBtns) this.lensSegBtns[k].setAttribute('aria-checked', String(k === name));
      var lsg = this.lensSegBtns[name] && this.lensSegBtns[name].parentNode;
      if (lsg && lsg.__roving) lsg.__roving();
    }
    ['exposure', 'xray'].forEach(function (l) { if ((self.opts.lensSeg || []).some(function (it) { return it[0] === l; })) self.setLens(l, l === name); });
    this.el.classList.toggle('lens-still', name === 'exposure');
    this.refreshChrome();
    if (name === 'exposure') { this.userStarted = 0; if (this.playing) this._pause(); }
    else if (name !== 'exposure' && user && !this.playing) { this.userPaused = false; this.userStarted = Date.now(); RV.sched.update(true); }
    if (this.opts.onLensView) this.opts.onLensView(this, name, user);
  };
  P.setLens = function (name, on) {
    this.lens[name] = !!on;
    if (this.lensBtns && this.lensBtns[name]) this.lensBtns[name].setAttribute('aria-pressed', String(!!on));
    this.el.classList.toggle('lens-' + name + '-on', !!on);
    if (RV.lenses) RV.lenses.set(this, name, !!on);
    if (this.opts.onLens) this.opts.onLens(this, name, !!on);
  };
  P.markTiles = function () {
    var self = this, k = 0;
    if (this.opts.tiles) return;
    this.slots.forEach(function (s, i) {
      var on = !self.active || self.active.indexOf(i) >= 0;
      s.tile.hidden = !on;
      s.tile.classList.toggle('ab-a', on && k === 0);
      s.tile.classList.toggle('ab-b', on && k === 1);
      if (on) k++;
    });
    this.el.classList.toggle('n3', k === 3);
  };
  P.setActive = function (indices) {
    this.active = indices;
    this.markTiles();
    if (this.opts.lazyInactive) {
      this.preloaded = (this.preloaded || []).filter(function (i) { return !indices || indices.indexOf(i) < 0; });
      this.apply({ keepTime: true });
      if (this.playing && !this.stage.classList.contains('is-loading')) { this.playing = false; this.stopLoop(); this._play(); }
      if (this.lens.trails && RV.lenses) RV.lenses.trailsReset(this);
      return;
    }
    this.slots.forEach(function (s, i) { if (s.video && indices && indices.indexOf(i) < 0) s.video.pause(); });
    if (this.playing) { this.playing = false; this.stopLoop(); this._play(); }
    RV.sched.update();
  };

  /* show other examples or views: defs[i] = {slug, view} (null keeps the slot); how = {keepTime, startAt} */
  P.show = function (defs, how) {
    var self = this;
    defs.forEach(function (d, i) { if (d && self.slots[i]) self.setDef(self.slots[i], d); });
    if (how && how.moment !== undefined) this.opts.moment = how.moment;
    this.apply(how || {});
    if (this.lens.boxes && RV.lenses) RV.lenses.set(this, 'boxes', true);
    if (this.lens.exposure && RV.lenses) RV.lenses.set(this, 'exposure', true);
  };

  /* a lens key acts only while its button is offered (present, enabled, its control shown) */
  P.segKey = function (name) {
    var b = this.lensSegBtns && this.lensSegBtns[name];
    return !!b && !b.disabled && !b.parentNode.hidden;
  };
  P.onKey = function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'select' || tag === 'input' || tag === 'textarea' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.getAttribute && e.target.getAttribute('role') === 'slider') return;
    if (e.target.getAttribute && e.target.getAttribute('role') === 'radio' && /^Arrow/.test(e.key)) return;
    var k = e.key, done = true, o = this.opts;
    if (k === ' ' || k === 'Spacebar') { if (tag === 'button' || tag === 'a') return; this.togglePlay(true); }
    else if (k === 'ArrowLeft' && o.step === true) this.step(-1);
    else if (k === 'ArrowRight' && o.step === true) this.step(1);
    else if ((k === 'r' || k === 'R') && (this.rateSel || o.tileRates) && !this.rateLock) { this.cycleRate(); U.say && U.say(C.rates[String(this.rate)]); }
    else if ((k === '[' || k === ']') && this.speeds.length > 1) {
      this.cycleSpeed(k === '[' ? -1 : 1);
      var spl = ''; var sp0 = this.speed;
      this.speeds.forEach(function (x) { if (x[0] === sp0) spl = x[1]; });
      if (U.say) U.say('Speed ' + spl);
    }
    else if ((k === 'w' || k === 'W') && this.hasMode('wipe') && o.modes) this.setMode('wipe');
    else if ((k === 's' || k === 'S') && this.hasMode('side') && o.modes) this.setMode('side');
    else if ((k === 'b' || k === 'B') && this.hasMode('blink') && o.modes) this.setMode('blink');
    else if ((k === 'x' || k === 'X') && this.segKey('xray')) this.setLensView(this.lensView === 'xray' ? 'video' : 'xray', true);
    else if ((k === 'e' || k === 'E') && this.segKey('exposure')) this.setLensView(this.lensView === 'exposure' ? 'video' : 'exposure', true);
    else if ((k === 'x' || k === 'X') && (o.lenses || []).indexOf('xray') >= 0) this.setLens('xray', !this.lens.xray);
    else if ((k === 'l' || k === 'L') && (o.lenses || []).indexOf('boxes') >= 0) this.setLens('boxes', !this.lens.boxes);
    else done = o.onKey ? !!o.onKey(e, this) : false;
    if (done) e.preventDefault();
  };

  P.destroy = function () {
    var self = this;
    this.dead = true;
    this._pause();
    this.stopStepping();
    this.swapTok++;
    if (this._onResize) window.removeEventListener('resize', this._onResize);
    if (this._onRefresh) document.removeEventListener('rv:refresh', this._onRefresh);
    if (this._rulerRaf) cancelAnimationFrame(this._rulerRaf);
    clearTimeout(this._relT);
    RV.sched.unobserve(this);
    this.slots.forEach(function (s) { self.killVideo(s.video); self.killVideo(s.pending); });
    var i = RV.players.indexOf(this);
    if (i >= 0) RV.players.splice(i, 1);
    if (!this.opts.el && this.el.parentNode) this.el.parentNode.removeChild(this.el);
  };

  P.debugInfo = function () {
    var m = this.master(), tm = this.time(), drift = 0;
    var views = this.slots.map(function (s) {
      return { slug: s.d && s.d.slug, view: s.d && s.d.view, fps: s.file ? s.file.fps : null,
               t: s.video ? +s.video.currentTime.toFixed(4) : null, playbackRate: s.video ? s.video.playbackRate : null,
               ready: s.video ? s.video.readyState : 0, src: s.file ? s.file.src : null };
    });
    if (m && m.video) {
      this.activeSlots().forEach(function (s) {
        if (s !== m && s.video && s.file) {
          var d = Math.abs(s.video.currentTime - tm);
          if (d < 2.5) drift = Math.max(drift, d * m.file.fps);
        }
      });
    }
    return { id: this.id, mode: this.mode, rate: this.rate, speed: this.speed, playing: this.playing, attached: this.attached,
             visible: +this.visible.toFixed(2), t: +tm.toFixed(4), driftFrames: +drift.toFixed(2), views: views };
  };
})();
