/* RouteVid project page: lenses drawn over any player.
   Long exposure: the mean of all 81 generated frames of each view, one still image per side (a still scene stays sharp,
   any motion smears). Motion X-ray: |current frame - first frame| at 208x120, values below 8 of 255 set to 0, shown grey
   and brightened, so black means unchanged since the first frame. Motion trails: each displayed frame is blended over
   the last ones with a weight that decays in real time (time constant 90 ms, about 0.17 per frame of a 60 Hz screen), so
   a 16 fps video leaves separate stepped copies and a 128 fps one a continuous streak. Layout boxes: the router's two
   boxes as dashed outlines. */
(function () {
  'use strict';
  var RV = window.RV || (window.RV = {}), C = RV.content;
  if (!C) return;
  var U = RV.util, h = U.h;
  var W = 208, H = 120;
  var L = RV.lenses = {};

  L.set = function (p, name, on) {
    if (name === 'xray') { if (on) xrayOn(p); else xrayOff(p); }
    if (name === 'trails') { if (on) trailsOn(p); else trailsOff(p); }
    if (name === 'boxes') boxes(p, on);
    if (name === 'exposure') exposure(p, on);
  };
  L.exposureOf = function (slug, view) { var X = RV.extras && RV.extras.exposures; return X ? X[slug + '/' + view] || null : null; };
  L.hasExposure = function (slug, views) { return views.every(function (v) { return !!L.exposureOf(slug, v); }); };
  function exposure(p, on) {
    var changed = false;
    p.slots.forEach(function (sl) {
      var e = on && sl.d ? L.exposureOf(sl.d.slug, sl.d.view) : null;
      var was = !!sl.exShown;
      sl.exShown = !!e;
      if (was !== sl.exShown) changed = true;
      if (!e) { if (sl.exImg) sl.exImg.hidden = true; return; }
      if (!sl.exImg) {
        sl.exImg = h('img', { class: 'exposure', alt: '', decoding: 'async', loading: 'lazy', draggable: 'false', width: '832', height: '480' });
        sl.ov.appendChild(sl.exImg);
      }
      var url = RV.url(e.src, e.sha8);
      if (sl.exImg.getAttribute('src') !== url) { sl.exImg.src = url; changed = true; }
      sl.exImg.alt = (RV.label(sl.d.view) || 'Video') + ': long exposure, all 81 generated frames averaged';
      sl.exImg.hidden = false;
    });
    /* the labels say what the tiles show: "<name> · long exposure", "81 generated frames" */
    if (changed && p.lensView === 'exposure') p.refreshChrome();
  }

  var TAU = 0.09;
  function trailsOn(p) {
    p.slots.forEach(function (sl) {
      if (!sl.tr) {
        var cv = h('canvas', { class: 'trails', 'aria-hidden': 'true' });
        sl.tr = { cv: cv, ctx: null, fresh: true, last: 0 };
        sl.ov.appendChild(cv);
      }
      sl.tr.cv.hidden = false;
      sl.tr.fresh = true;
      L.trailsPaint(p, sl);
    });
  }
  function trailsOff(p) { p.slots.forEach(function (sl) { if (sl.tr) { sl.tr.cv.hidden = true; sl.tr.last = 0; } }); }
  L.trailsReset = function (p) { p.slots.forEach(function (sl) { if (sl.tr) sl.tr.fresh = true; }); };
  L.trailsPaint = function (p, sl) {
    var t = sl.tr;
    if (!t || t.cv.hidden || !sl.video || sl.video.readyState < 2 || !sl.file) return;
    var w = sl.file.w || 832, hh = sl.file.h || 480;
    if (t.cv.width !== w || t.cv.height !== hh) { t.cv.width = w; t.cv.height = hh; t.fresh = true; }
    var ctx = t.ctx || (t.ctx = t.cv.getContext('2d'));
    var now = performance.now(), dt = t.last ? Math.min(0.1, (now - t.last) / 1000) : 0;
    t.last = now;
    ctx.globalAlpha = t.fresh || !p.playing || p.stepping ? 1 : 1 - Math.exp(-dt / TAU);
    t.fresh = false;
    try { ctx.drawImage(sl.video, 0, 0, w, hh); } catch (e) { /* not drawable yet */ }
    ctx.globalAlpha = 1;
  };

  function xrayOn(p) {
    p.slots.forEach(function (sl) {
      if (!sl.xr) {
        var cv = h('canvas', { class: 'xray', width: String(W), height: String(H), role: 'img',
                               'aria-label': 'Motion X-ray: black where nothing changed since the first frame' });
        var f0 = document.createElement('canvas');
        f0.width = W; f0.height = H;
        sl.xr = { cv: cv, f0: f0, ready: false, src: null };
        sl.ov.appendChild(cv);
      }
      sl.xr.cv.hidden = false;
      capture(p, sl);
    });
  }
  function xrayOff(p) { p.slots.forEach(function (sl) { if (sl.xr) sl.xr.cv.hidden = true; }); }
  L.xrayReset = function (p) {
    p.slots.forEach(function (sl) { if (sl.xr && !sl.xr.cv.hidden) capture(p, sl); });
  };
  function hideToggle(p) {
    if (p.lensBtns && p.lensBtns.xray) p.lensBtns.xray.hidden = true;
    p.slots.forEach(function (sl) { if (sl.xr) sl.xr.cv.hidden = true; });
    p.lens.xray = false;
    p.el.classList.remove('lens-xray-on');
  }
  /* frame 0 of the playing file, from a short-lived helper video (frame 0 is the same at every rate) */
  function capture(p, sl) {
    if (!sl.file) return;
    var src = sl.file.src, fps = sl.file.fps;
    if (sl.xr.src === src) { if (sl.xr.ready) L.xrayPaint(p, sl); return; }
    sl.xr.src = src;
    sl.xr.ready = false;
    var v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    var fin = function () { try { v.removeAttribute('src'); v.load(); } catch (e) { /* gone */ } };
    v.addEventListener('loadedmetadata', function () { v.currentTime = 0.5 / fps; }, { once: true });
    v.addEventListener('seeked', function () {
      if (sl.xr.src !== src) { fin(); return; }
      try {
        var ctx = sl.xr.f0.getContext('2d');
        ctx.drawImage(v, 0, 0, W, H);
        sl.xr.ready = true;
        L.xrayPaint(p, sl);
      } catch (e) { hideToggle(p); }
      fin();
    }, { once: true });
    v.addEventListener('error', fin, { once: true });
    v.src = src;
  }
  L.xrayPaint = function (p, sl) {
    var x = sl.xr;
    if (!x || !x.ready || x.cv.hidden || !sl.video || sl.video.readyState < 2) return;
    var ctx = x.ctx || (x.ctx = x.cv.getContext('2d', { willReadFrequently: true }));
    try {
      ctx.globalCompositeOperation = 'copy';
      ctx.drawImage(sl.video, 0, 0, W, H);
      ctx.globalCompositeOperation = 'difference';
      ctx.drawImage(x.f0, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      if (!x.noData) {
        try {
          var id = ctx.getImageData(0, 0, W, H), d = id.data;
          for (var i = 0; i < d.length; i += 4) {
            if (d[i] < 8) d[i] = 0;
            if (d[i + 1] < 8) d[i + 1] = 0;
            if (d[i + 2] < 8) d[i + 2] = 0;
          }
          ctx.putImageData(id, 0, 0);
        } catch (e) { x.noData = true; }
      }
    } catch (e) { hideToggle(p); }
  };

  /* layout boxes: [x0, y0, x1, y1] fractions, a = the placed object (first named when there is no relation) */
  function boxes(p, on) {
    p.slots.forEach(function (sl) {
      if (sl.bx) { if (sl.bx.parentNode) sl.bx.parentNode.removeChild(sl.bx); sl.bx = null; }
      if (!on || !sl.d) return;
      var ex = RV.ex(sl.d.slug);
      if (!ex || !ex.layout) return;
      var bb = C.boxes[ex.layout.rel] || C.boxes.left;
      var wrap = h('div', { class: 'lboxes', 'aria-hidden': 'true' });
      [[bb[0], ex.layout.a, 'a'], [bb[1], ex.layout.b, 'b']].forEach(function (x) {
        var b = x[0];
        wrap.appendChild(h('div', { class: 'lbox lbox-' + x[2], style: { left: (b[0] * 100) + '%', top: (b[1] * 100) + '%',
                                    width: ((b[2] - b[0]) * 100) + '%', height: ((b[3] - b[1]) * 100) + '%' } },
          h('span', { class: 'lbox-tag' + (bb === C.boxes.top || bb === C.boxes.bottom ? ' lbox-tag-side' : '') }, x[1])));
      });
      sl.ov.appendChild(wrap);
      sl.bx = wrap;
    });
  }
  L.hasLayout = function (slug) { var ex = RV.ex(slug); return !!(ex && ex.layout); };
})();
