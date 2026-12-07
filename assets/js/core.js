/* RouteVid project page: shared helpers, media join, playback scheduler, navigation, lightbox and debug hook. */
(function () {
  'use strict';
  var RV = window.RV = window.RV || {};
  var C = RV.content;
  var M = RV.media = RV.media || {};
  ['clips', 'packs', 'strips', 'figures'].forEach(function (k) { M[k] = M[k] || {}; });
  M.missing = M.missing || [];
  var U = RV.util = {};
  RV.DEBUG = /[?&]debug=1\b/.test(location.search);
  if (!C) { document.documentElement.classList.add('no-content'); return; }

  /* ---------- DOM helpers ---------- */
  function append(el, kids) {
    if (kids == null || kids === false) return el;
    if (Array.isArray(kids)) { kids.forEach(function (k) { append(el, k); }); return el; }
    el.appendChild(typeof kids === 'object' ? kids : document.createTextNode(String(kids)));
    return el;
  }
  function setAttrs(el, attrs) {
    for (var k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.setAttribute('class', v);
      else if (k === 'text') el.textContent = v;
      else if (k === 'on') { for (var ev in v) el.addEventListener(ev, v[ev]); }
      else if (k === 'style' && typeof v === 'object') { for (var sk in v) el.style.setProperty(sk, v[sk]); }
      else el.setAttribute(k, v === true ? '' : v);
    }
    return el;
  }
  function h(tag, attrs, kids) { return append(setAttrs(document.createElement(tag), attrs || {}), kids); }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function s(tag, attrs, kids) { return append(setAttrs(document.createElementNS(SVGNS, tag), attrs || {}), kids); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  /* maxWait: a steady stream of calls (a drifting gallery lane scrolls about every 33 ms) still runs fn at least that often */
  function debounce(fn, ms, maxWait) {
    var t = 0, first = 0;
    return function () {
      var a = arguments, self = this, now = Date.now();
      if (!first) first = now;
      clearTimeout(t);
      var wait = maxWait ? Math.max(0, Math.min(ms, first + maxWait - now)) : ms;
      t = setTimeout(function () { first = 0; fn.apply(self, a); }, wait);
    };
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  U.h = h; U.s = s; U.$ = $; U.$$ = $$; U.clamp = clamp; U.debounce = debounce; U.append = append; U.pad2 = pad2;

  /* ---------- environment ---------- */
  var mqReduce = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var mqPhone = window.matchMedia ? matchMedia('(max-width: 45em)') : { matches: false };
  U.isPhone = function () { return mqPhone.matches; };
  var STORE = 'routevid-pause-motion';
  var motion = RV.motion = {
    paused: (function () { try { return localStorage.getItem(STORE) === '1'; } catch (e) { return false; } })(),
    override: false,
    reduced: function () { return !!mqReduce.matches && !motion.override; },
    autoplay: function () { return !motion.paused && !motion.reduced(); },
    animate: function () { return !motion.paused && !motion.reduced(); },
    setPaused: function (p) {
      motion.paused = !!p;
      try { localStorage.setItem(STORE, p ? '1' : '0'); } catch (e) { /* private mode */ }
      document.documentElement.classList.toggle('motion-paused', motion.paused);
      if (p) RV.players.forEach(function (pl) { pl.userStarted = 0; });
      paintPauseButtons();
      RV.sched.update(true);
      document.dispatchEvent(new CustomEvent('rv:motion'));
    }
  };
  document.documentElement.classList.toggle('motion-paused', motion.paused);
  /* "Pause motion" keeps its label; aria-pressed carries the state; with reduced motion it shows as already paused */
  function paintPauseButtons() {
    $$('[data-pause-motion]').forEach(function (b) {
      var sys = motion.reduced(), lab = b.querySelector('.label');
      b.setAttribute('aria-pressed', String(motion.paused || sys));
      b.title = sys ? 'Paused by your system setting: press to play the videos for this visit'
        : (motion.paused ? 'Motion paused: press to play videos and animations' : 'Pause all videos and animations');
      if (lab) lab.textContent = sys ? 'Motion paused (system setting)' : 'Pause motion';
      b.classList.toggle('is-system', sys);
    });
  }
  if (mqReduce.addEventListener) mqReduce.addEventListener('change', function () {
    paintPauseButtons(); RV.sched.update(true); document.dispatchEvent(new CustomEvent('rv:motion'));
  });

  /* display refresh, measured once (used only for the hint line) */
  RV.refreshHz = 60;
  (function () {
    var n = 0, t0 = 0, last = 0, deltas = [];
    function f(t) {
      if (last) deltas.push(t - last);
      last = t;
      if (++n < 40) requestAnimationFrame(f);
      else {
        deltas.sort(function (a, b) { return a - b; });
        var med = deltas[Math.floor(deltas.length / 2)];
        if (med > 2 && med < 40) RV.refreshHz = Math.round(1000 / med);
        document.dispatchEvent(new CustomEvent('rv:refresh'));
      }
    }
    requestAnimationFrame(f);
  })();

  /* ---------- content and media join ---------- */
  RV.ex = function (slug) { return C.examples[slug] || null; };
  RV.clip = function (slug, view) { return M.clips[slug + '/' + view] || null; };
  RV.pack = function (slug, fam) { return M.packs[(fam || 'hero') + '/' + slug] || null; };
  RV.has = function (slug, views) {
    return views.every(function (v) { return !!RV.clip(slug, v); });
  };
  /* our base model against RouteVid (the experts comparison: notes on what the base misses, lenses); our base model
     plays its generated 16 fps beside RouteVid at any rate */
  RV.baseCmp = function (slug) {
    var ex = RV.ex(slug);
    return !!ex && RV.has(slug, ['base', 'rv']) && !!(ex.notes && ex.notes.vsBase);
  };
  RV.clipRates = function (slug, view) {
    var c = RV.clip(slug, view);
    return c ? Object.keys(c.rates || {}).map(Number).sort(function (a, b) { return a - b; }) : [];
  };
  RV.url = function (f, sha8) {
    if (!f) return '';
    var src = typeof f === 'string' ? f : f.src;
    var v = sha8 || (typeof f === 'object' && typeof f.sha8 === 'string' ? f.sha8 : '');
    return v ? src + (src.indexOf('?') < 0 ? '?' : '&') + 'v=' + v : src;
  };
  RV.posterUrl = function (slug, view, width) {
    var c = RV.clip(slug, view);
    if (!c || !c.poster) return '';
    var w = c.poster[String(width)] ? String(width) : (c.poster['832'] ? '832' : '416');
    return RV.url(c.poster[w], (c.posterSha8 || {})[w]);
  };
  RV.label = function (view, rate, long) {
    var v = C.views[view] || { label: view };
    if (rate && v.byRate && v.byRate[String(rate)]) return v.byRate[String(rate)];
    return long && v.long ? v.long : v.label;
  };
  /* a model's name in the narrow "Compare RouteVid with" menus: the short name when it has one ("Causal Forcing") */
  RV.pickLabel = function (view) { return (C.views[view] || {}).short || RV.label(view, 16, true); };
  RV.viewKind = function (view) { return (C.views[view] || {}).kind || 'variant'; };
  RV.expert = function (key) { return C.experts[key] || C.experts.general; };

  /* ---------- small visual atoms ---------- */
  var ICON = {
    play: 'M8 5.5v13l11-6.5z', pause: 'M7 5h4v14H7zM13 5h4v14h-4z', prev: 'M15.5 6l-6 6 6 6', next: 'M8.5 6l6 6-6 6',
    close: 'M6 6l12 12M18 6L6 18', x: 'M7 7l10 10M17 7L7 17', check: 'M5 12.5l4.2 4.2L19 7', copy: 'M9 9h10v10H9zM5 15V5h10',
    expand: 'M14 5h5v5M10 19H5v-5M19 5l-6 6M5 19l6-6', shuffle: 'M4 7h3l10 10h3M4 17h3l3-3M14 10l3-3h3M18 4l3 3-3 3M18 14l3 3-3 3',
    left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6', jump: 'M4 12h11M11 7l5 5-5 5M20 5v14'
  };
  U.icon = function (name, cls) {
    var filled = name === 'play' || name === 'pause';
    return s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false', class: 'icon' + (cls ? ' ' + cls : '') },
      s('path', filled ? { d: ICON[name], fill: 'currentColor' }
        : { d: ICON[name], fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  };

  U.chip = function (expertKey, text, extra) {
    var e = RV.expert(expertKey);
    return h('span', { class: 'chip chip-' + expertKey + (extra ? ' ' + extra : ''),
                       style: { '--line': e.line, '--text': e.text, '--tint': e.tint } },
      [h('span', { class: 'chip-dot', 'aria-hidden': 'true' }), text || e.label]);
  };
  /* radio groups: one tab stop (the checked option); the arrow keys move and select within the group */
  U.roving = function (group) {
    function btns() { return $$('[role="radio"]', group).filter(function (b) { return !b.hidden && !b.disabled; }); }
    function sync() {
      var bs = btns(), on = bs.filter(function (b) { return b.getAttribute('aria-checked') === 'true'; })[0] || bs[0];
      $$('[role="radio"]', group).forEach(function (b) { b.tabIndex = b === on ? 0 : -1; });
    }
    group.addEventListener('keydown', function (e) {
      if (!/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
      var bs = btns(), i = bs.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault(); e.stopPropagation();
      var j = (i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length;
      bs[j].click(); bs[j].focus(); sync();
    });
    group.addEventListener('click', function () { setTimeout(sync, 0); });
    group.__roving = sync;
    sync();
    return sync;
  };
  /* polite announcements: inside the open lightbox (a modal dialog hides everything else from screen readers) its own
     live region speaks; elsewhere the static #rv-say of the page */
  var sayEl = null, sayT = 0;
  U.say = function (text) {
    var d = document.getElementById('lightbox'), el = d && d.open ? d.querySelector('.lb-live') : null;
    if (!el) {
      if (!sayEl) sayEl = document.getElementById('rv-say');
      if (!sayEl) { sayEl = h('span', { class: 'sr-only', 'aria-live': 'polite', id: 'rv-say' }); document.body.appendChild(sayEl); }
      el = sayEl;
    }
    clearTimeout(sayT);
    el.textContent = '';
    sayT = setTimeout(function () { el.textContent = text; }, 40);
  };
  /* scroll el's horizontal scroller (if any) just enough to show all of el; the page does not move */
  U.revealNearest = function (el) {
    var sc = el && el.parentNode;
    while (sc && sc !== document.body && !(sc.scrollWidth > sc.clientWidth + 1 && /(auto|scroll)/.test(getComputedStyle(sc).overflowX))) sc = sc.parentNode;
    if (!sc || sc === document.body) return;
    var sr = sc.getBoundingClientRect(), er = el.getBoundingClientRect(), m = 8, d = 0;
    if (er.left < sr.left + m) d = er.left - sr.left - m;
    else if (er.right > sr.right - m) d = Math.min(er.right - sr.right + m, er.left - sr.left - m);
    if (Math.abs(d) > 1) sc.scrollBy({ left: d, behavior: motion.animate() ? 'smooth' : 'auto' });
  };
  /* center el inside its horizontal scroller (the nearest ancestor that scrolls sideways); the page does not move */
  U.revealX = function (el, scroller) {
    if (!el) return;
    var sc = scroller || el.parentNode;
    while (sc && sc !== document.body && !(sc.scrollWidth > sc.clientWidth + 1 && /(auto|scroll)/.test(getComputedStyle(sc).overflowX))) sc = sc.parentNode;
    if (!sc || sc === document.body) return;
    var sr = sc.getBoundingClientRect(), er = el.getBoundingClientRect();
    if (!sr.width || !er.width) return;
    var left = sc.scrollLeft + (er.left + er.width / 2) - (sr.left + sr.width / 2);
    sc.scrollTo({ left: Math.max(0, left), behavior: motion.animate() ? 'smooth' : 'auto' });
  };
  /* bring el (a player's stage) to the middle of the screen when less than half of it is in view: a picker below or
     above its player swaps the video out of sight otherwise */
  U.revealY = function (el) {
    if (!el) return;
    var r = el.getBoundingClientRect(), vh = window.innerHeight || document.documentElement.clientHeight;
    if (!r.height) return;
    var bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar')) || 0;
    var vis = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, bar));
    if (vis < r.height / 2) el.scrollIntoView({ block: 'center', behavior: motion.animate() ? 'smooth' : 'auto' });
  };

  /* keep a box at the height of its tallest content, so content that changes by itself (a roulette, a guided pass) never
     moves the page: paint(x) renders each candidate into el synchronously (nothing paints in between), the tallest height
     becomes el's min-height, restore() puts the current content back; measured again when the width changes (never while
     focus is inside el) */
  U.reserve = function (el, list, paint, restore) {
    var lastW = -1, pending = false;
    function measure() {
      var host = el.parentNode;
      var w = host ? Math.round(host.getBoundingClientRect().width) : 0;
      if (!w || w === lastW) return;
      if (el.contains(document.activeElement)) { if (!pending) { pending = true; el.addEventListener('focusout', function f() { el.removeEventListener('focusout', f); pending = false; setTimeout(measure, 0); }); } return; }
      lastW = w;
      el.style.minHeight = '';
      var mx = 0;
      list.forEach(function (x) { paint(x); mx = Math.max(mx, el.getBoundingClientRect().height); });
      restore();
      el.style.minHeight = Math.ceil(mx) + 'px';
    }
    measure();
    if (window.ResizeObserver && el.parentNode) new ResizeObserver(debounce(measure, 80)).observe(el.parentNode);
    else window.addEventListener('resize', debounce(measure, 120));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { lastW = -1; measure(); });
    return { again: function () { lastW = -1; measure(); } };
  };

  var NOISE = (function () {
    var cells = [], v = 7;
    for (var i = 0; i < 16; i++) { v = (v * 37 + 11) % 97; cells.push(v % 3); }
    return cells;
  })();
  U.noiseTag = function (text) {
    var g = s('svg', { viewBox: '0 0 4 4', width: '12', height: '12', 'aria-hidden': 'true', class: 'noise-swatch' });
    NOISE.forEach(function (c, i) {
      g.appendChild(s('rect', { x: i % 4, y: Math.floor(i / 4), width: 1, height: 1, fill: ['#1F2937', '#6B7584', '#D5DBE3'][c] }));
    });
    return h('span', { class: 'noise-tag' }, [g, text || 'Same initial noise']);
  };
  U.note = function (kind, text, side, srPrefix) {
    if (!text) return null;
    return h('p', { class: 'note note-' + kind + (side ? ' note-' + side : '') },
      [U.icon(kind === 'gray' ? 'x' : 'check', 'note-icon'),
       h('span', { class: 'sr-only' }, srPrefix != null ? srPrefix : (kind === 'gray' ? (/^baselines:/i.test(text) ? '' : 'Misses: ') : 'Follows: ')), text]);
  };
  /* where several models share a picture, each note names its owner: "RouteVid: ...", "Baselines: ..." */
  U.ownedNote = function (kind, text, side, owner) {
    if (!text) return null;
    var m = /^baselines:\s*/i.exec(text);
    if (m) { owner = owner || 'Baselines'; text = text.slice(m[0].length); }
    var n = U.note(kind, text, side, '');
    if (n && owner) n.insertBefore(h('span', { class: 'note-owner' }, owner + ': '), n.lastChild);
    return n;
  };

  /* prompt with the paper's highlights: key (blue), span (blue on a marker, one ×4 pill after the last span word),
     object (blue in a dashed outline). opts.short uses promptShort; opts.switchFor: {key text -> element} */
  U.prompt = function (slug, opts) {
    opts = opts || {};
    var ex = RV.ex(slug);
    var text = opts.short && ex.promptShort ? ex.promptShort : ex.prompt;
    var keys = opts.plain ? [] : (ex.keys || []).slice();   /* plain: no highlights (the router game hides them) */
    var marks = [];
    /* opts.replace = { text, node, span }: that phrase becomes the given element (the style-word switch); it counts as
       span words for the ×4 pill, and key words inside it give way */
    if (opts.replace) {
      var ri = text.indexOf(opts.replace.text);
      if (ri >= 0) marks.push({ start: ri, end: ri + opts.replace.text.length, kind: opts.replace.span ? 'span' : 'key', text: opts.replace.text, node: opts.replace.node });
    }
    keys.forEach(function (k) {
      var from = 0, i;
      while ((i = text.indexOf(k.text, from)) >= 0) {
        var clash = marks.some(function (m) { return i < m.end && i + k.text.length > m.start; });
        if (!clash) { marks.push({ start: i, end: i + k.text.length, kind: k.kind, text: k.text }); break; }
        from = i + 1;
      }
    });
    marks.sort(function (a, b) { return a.start - b.start; });
    var lastSpan = -1;
    marks.forEach(function (m, i) { if (m.kind === 'span') lastSpan = i; });
    var el = h(opts.tag || 'p', { class: 'prompt' + (opts.cls ? ' ' + opts.cls : '') });
    var pos = 0, tail = null;
    var amp = function (cls) {
      return h('span', { class: 'amp-pill' + (cls ? ' ' + cls : ''), title: 'Span amplification: cross-attention values ×4' },
        ['×4', h('span', { class: 'sr-only' }, ' (span amplification)')]);
    };
    marks.forEach(function (m, i) {
      if (m.start > pos) el.appendChild(document.createTextNode(text.slice(pos, m.start)));
      var node;
      if (m.node) node = m.node;
      else if (opts.switchFor && opts.switchFor[m.text]) node = opts.switchFor[m.text];
      else node = h('span', { class: 'kw kw-' + m.kind }, m.kind === 'object' ? [m.text, h('span', { class: 'sr-only' }, ' (layout box)')] : m.text);
      el.appendChild(node);
      if (i === lastSpan) {
        /* a style-word switch that wraps on phones keeps the ×4 (and the closing quote) on the line of its last word: a
           second copy sits inside the switch, and CSS shows one of the two */
        var sws = node.classList && node.classList.contains('sw') ? node.querySelectorAll('.sw-opt') : [];
        if (sws.length) {
          var last = sws[sws.length - 1];
          tail = h('span', { class: 'sw-last' });
          last.parentNode.insertBefore(tail, last);
          tail.appendChild(last);
          tail.appendChild(amp('amp-in'));
          el.appendChild(amp('amp-out'));
        } else {
          /* a span that stops one word short of the end of its phrase ("watercolor" in "…, watercolor painting"): the ×4
             follows the whole phrase, so it does not split it */
          var nx = /^ [A-Za-z]+(?=[,.;:!?]|$)/.exec(text.slice(m.end));
          if (nx && !marks.some(function (o) { return o.start > m.start && o.start < m.end + nx[0].length; })) {
            el.appendChild(document.createTextNode(nx[0]));
            el.appendChild(amp());
            pos = m.end + nx[0].length;
            return;
          }
          el.appendChild(amp());
        }
      }
      pos = m.end;
    });
    var rest = text.slice(pos);
    if (rest) el.appendChild(document.createTextNode(rest));
    if (opts.quote !== false) {
      el.insertBefore(document.createTextNode('“'), el.firstChild);
      if (tail && !rest.trim()) { el.appendChild(h('span', { class: 'q-out' }, '”')); tail.appendChild(h('span', { class: 'q-in', 'aria-hidden': 'true' }, '”')); }
      else if (!rest && el.lastChild && el.lastChild.classList && el.lastChild.classList.contains('amp-pill')) {
        /* a prompt that ends on the ×4 pill keeps its closing quote on the pill's line (no quote alone on a new line) */
        var pill = el.lastChild, nw = h('span', { class: 'q-nw' });
        el.replaceChild(nw, pill);
        nw.appendChild(pill);
        nw.appendChild(document.createTextNode('”'));
      }
      else el.appendChild(document.createTextNode('”'));
    }
    /* our own prompts (not from VBench) carry a tag wherever they show; the highlights key says so */
    if (ex.ownPrompt && opts.own !== false) {
      var OT = C.ownPrompt || { tag: 'our prompt', title: 'Our own prompt, not from VBench' };
      el.appendChild(document.createTextNode(' '));
      el.appendChild(h('span', { class: 'prompt-own', title: OT.title }, OT.tag));
    }
    return el;
  };

  /* ---------- playback scheduler: at most 4 decoders and 250 Mpx/s on desktop, 2 and 125 on phones ---------- */
  RV.players = [];
  var sched = RV.sched = {
    lightbox: null,
    budget: function () { return U.isPhone() ? { dec: 2, mpx: 125 } : { dec: 4, mpx: 250 }; },
    update: function (now) { if (now === true) run(); else runSoon(); }
  };
  /* live <video> elements stay under a cap (Chrome on Android allows 40 media players per page): when it is exceeded, the
     players farthest from the viewport that are not visible give their videos back and show their posters */
  sched.maxVideos = function () { return U.isPhone() ? 22 : 48; };
  function liveVideos(p) { return p.attached ? p.slots.filter(function (s) { return s.video || s.pending; }).length || p.activeSlots().length : 0; }
  function capVideos(extra) {
    var cap = sched.maxVideos() + (extra || 0), n = 0;
    RV.players.forEach(function (p) { if (!p.dead) n += liveVideos(p); });
    if (n <= cap) return;
    var vh = window.innerHeight, mid = vh / 2;
    var cand = RV.players.filter(function (p) {
      return !p.dead && p.attached && !p.visible && !p.userStarted && p !== sched.lightbox && !p.opts.alwaysVisible;
    }).map(function (p) {
      var r = p.el.getBoundingClientRect();
      return { p: p, d: Math.abs((r.top + r.bottom) / 2 - mid) };
    }).sort(function (a, b2) { return b2.d - a.d; });
    for (var i = 0; i < cand.length && n > cap; i++) { n -= liveVideos(cand[i].p); cand[i].p.detach(); }
  }
  sched.capVideos = capVideos;
  /* loading order: the players in view attach first; players that are only near (within 1.2 screens; thumbs within half a
     screen) attach while no player in view is still loading or buffering, three at a time, so the player the visitor came
     for gets the bandwidth (after 8 s of loading in view, the near ones load anyway) */
  var busySince = 0, nearT = 0;
  function waitOk(p) { return !p.opts.waitFor || p.opts.waitFor(); }
  function attachNear(hidden) {
    if (hidden) return;
    var now = Date.now();
    var busy = RV.players.some(function (p) { return !p.dead && p.visible > 0 && p.isBusy && p.isBusy(); });
    if (busy) { if (!busySince) busySince = now; } else busySince = 0;
    clearTimeout(nearT);
    var cand = RV.players.filter(function (p) { return !p.dead && !p.attached && p.near && !(p.visible > 0) && waitOk(p); });
    if (!cand.length) return;
    if (busy && now - busySince < 8000) { nearT = setTimeout(runSoon, 400); return; }
    var vh = window.innerHeight;
    cand = cand.map(function (p) {
      var r = p.el.getBoundingClientRect();
      return { p: p, d: r.top > vh ? r.top - vh : (r.bottom < 0 ? -r.bottom : 0) };
    }).filter(function (x) { return !x.p.opts.thumb || x.d < vh * 0.5; }).sort(function (a, b2) { return a.d - b2.d; });
    cand.slice(0, 3).forEach(function (x) { x.p.attach(); });
    if (cand.length > 3) nearT = setTimeout(runSoon, 300);
  }
  function run() {
    var hidden = document.visibilityState === 'hidden';
    var b = sched.budget(), used = { dec: 0, mpx: 0 }, groups = {};
    var cands = [];
    RV.players.forEach(function (p) {
      /* a player in view is near, whatever order the near and far observers reported in */
      if (!p.dead && !p.near && p.visible > 0) p.near = true;
      if (!p.dead && !p.attached && p.near && p.visible > 0 && !hidden && waitOk(p)) p.attach();
    });
    attachNear(hidden);
    capVideos(0);
    RV.players.forEach(function (p) {
      if (p.dead) return;
      var ok = !hidden && p.canRun();
      if (sched.lightbox && p !== sched.lightbox) ok = false;
      if (ok && !p.userStarted && !(p.opts.autoplay !== false && motion.autoplay() && !p.userPaused)) ok = false;
      if (ok) cands.push(p); else p.admit(false);
    });
    cands.sort(function (a, b2) {
      if ((b2.userStarted || 0) !== (a.userStarted || 0)) return (b2.userStarted || 0) - (a.userStarted || 0);
      return b2.area - a.area;
    });
    cands.forEach(function (p) {
      if (p.group && groups[p.group]) { p.admit(false); return; }
      var c = p.cost();
      var fits = used.dec + c.dec <= b.dec + 1e-6 && used.mpx + c.mpx <= b.mpx + 1e-6;
      if (fits || (p.userStarted && used.dec === 0)) {
        used.dec += c.dec; used.mpx += c.mpx;
        if (p.group) groups[p.group] = true;
        p.admit(true);
      } else p.admit(false);
    });
  }
  var runSoon = debounce(run, 60, 250);
  document.addEventListener('visibilitychange', function () { run(); });
  /* thumbs attach within half a screen, which no observer reports: a settled scroll re-runs the scheduler */
  window.addEventListener('scroll', debounce(run, 120), { passive: true });

  /* visibility: one observer for the ratio, one for "near" (attach media) and one for "far" (release decoders) */
  var ioVis = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var p = e.target.__rvPlayer; if (!p) return;
      p.visible = e.isIntersecting ? e.intersectionRatio : 0;
      p.area = e.isIntersecting ? e.intersectionRect.width * e.intersectionRect.height : 0;
    });
    runSoon();
  }, { threshold: [0, 0.1, 0.25, 0.4, 0.6, 0.8, 1] });
  var ioNear = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { var p = e.target.__rvPlayer; if (p && e.isIntersecting) p.setNear(true); });
    runSoon();
  }, { rootMargin: '120% 0px 120% 0px' });
  var ioFar = new IntersectionObserver(function (entries) {
    /* entries can arrive late, batched with the near observer's (a quick jump away and back, a busy page): release a
       player only if it is still beyond the far margin now */
    var vh = window.innerHeight;
    entries.forEach(function (e) {
      var p = e.target.__rvPlayer;
      if (!p || e.isIntersecting) return;
      var r = e.target.getBoundingClientRect();
      if (r.bottom < -3.2 * vh || r.top > 4.2 * vh) p.setNear(false);
    });
  }, { rootMargin: '320% 0px 320% 0px' });
  sched.observe = function (p) {
    p.el.__rvPlayer = p;
    ioVis.observe(p.el); ioNear.observe(p.el); ioFar.observe(p.el);
  };
  sched.unobserve = function (p) { ioVis.unobserve(p.el); ioNear.unobserve(p.el); ioFar.unobserve(p.el); };

  /* autoplay refused (for example in low-power mode): retry on the first gesture */
  RV.autoplayBlocked = false;
  U.onAutoplayBlocked = function () {
    if (RV.autoplayBlocked) return;
    RV.autoplayBlocked = true;
    document.documentElement.classList.add('autoplay-blocked');
    var retry = function () {
      RV.autoplayBlocked = false;
      document.documentElement.classList.remove('autoplay-blocked');
      window.removeEventListener('pointerdown', retry, true);
      window.removeEventListener('keydown', retry, true);
      setTimeout(run, 30);
    };
    window.addEventListener('pointerdown', retry, true);
    window.addEventListener('keydown', retry, true);
  };

  /* ---------- once-visible hook (animations, count-ups) ---------- */
  var ioOnce = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting && e.target.__rvOnce) { var f = e.target.__rvOnce; e.target.__rvOnce = null; ioOnce.unobserve(e.target); f(); }
    });
  }, { threshold: 0.4 });
  U.once = function (el, fn) { el.__rvOnce = fn; ioOnce.observe(el); };
  /* lazy hook: run fn when el comes within one viewport */
  var ioLazy = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting && e.target.__rvLazy) { var f = e.target.__rvLazy; e.target.__rvLazy = null; ioLazy.unobserve(e.target); f(); }
    });
  }, { rootMargin: '100% 0px 100% 0px' });
  U.lazy = function (el, fn) { el.__rvLazy = fn; ioLazy.observe(el); };

  U.countUp = function (el, value, decimals, from) {
    var fin = value.toFixed(decimals);
    if (!motion.animate()) { el.textContent = fin; return; }
    var t0 = performance.now(), dur = 900;
    if (from == null) from = Math.floor(value * 0.9);
    (function step(t) {
      var k = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
      el.textContent = (from + (value - from) * e).toFixed(decimals);
      if (k < 1) requestAnimationFrame(step); else el.textContent = fin;
    })(t0);
  };

  /* ---------- figures from the paper ---------- */
  U.figure = function (name, hotspots, onHot) {
    var f = M.figures[name], c = C.figures[name];
    if (!f) { U.hiddenExample('figure', name, 'not rendered yet'); return null; }
    var fig = h('figure', { class: 'paper-fig', id: 'fig-' + name });
    var webp = f.webp || {}, sh = f.sha8 && typeof f.sha8 === 'object' ? f.sha8 : {};
    var w1200 = webp['1200'] && RV.url(webp['1200'], sh.webp1200), w2000 = webp['2000'] && RV.url(webp['2000'], sh.webp2000);
    var jpg = f.jpg && RV.url(f.jpg, sh.jpg);
    var pic = h('picture', null, [
      w1200 ? h('source', { type: 'image/webp', srcset: w1200 + ' 1200w' + (w2000 ? ', ' + w2000 + ' 2000w' : ''),
                            sizes: '(max-width: 1280px) 100vw, 1200px' }) : null,
      h('img', { src: jpg || w1200, alt: c.alt, width: f.w ? 1200 : null, height: f.w ? (f.h1200 || Math.round(1200 * f.h / f.w)) : null,
                 loading: 'lazy', decoding: 'async' })
    ]);
    var box = h('div', { class: 'fig-box' }, pic);
    var wrap = h('div', { class: 'fig-wrap' }, box);
    var list = (hotspots || []).length ? h('div', { class: 'hs-list', role: 'group', 'aria-label': 'Play the figure’s examples' }) : null;
    (hotspots || []).forEach(function (hs) {
      var b = hs.box, ex = RV.ex(hs.slug);
      if (!ex) return;
      var name = hs.label || (hs.target ? (hs.strip ? 'Inserted frames' : 'Frame synthesis') : ex.chip);
      var aria = hs.target ? name + ': open the Frame rate section on “' + ex.prompt + '”' : 'Play: ' + ex.prompt;
      var btn = h('button', { type: 'button', class: 'hotspot', 'aria-label': aria,
                              style: { left: (b[0] * 100) + '%', top: (b[1] * 100) + '%', width: ((b[2] - b[0]) * 100) + '%', height: ((b[3] - b[1]) * 100) + '%' } },
        h('span', { class: 'hotspot-pill' }, [U.icon('play'), 'Play']));
      btn.addEventListener('click', function () { onHot(hs, btn); });
      box.appendChild(btn);
      var lb2 = h('button', { type: 'button', class: 'hs-btn', 'aria-label': aria }, [U.icon('play'), name]);
      lb2.addEventListener('click', function () { onHot(hs, lb2); });
      list.appendChild(lb2);
    });
    if (c.kicker) fig.appendChild(h('p', { class: 'fig-kicker' }, c.kicker));
    fig.appendChild(wrap);
    if (list) fig.appendChild(list);
    var cap = h('figcaption', null, [h('span', { class: 'fig-cap' }, c.caption)]);
    fig.appendChild(cap);
    return fig;
  };

  /* ---------- lightbox ----------
     lb.open(spec, opener, set): set = { items: [spec, ...], i } steps through the collection it was opened from (‹ ›).
     Opening pushes a history entry (#watch/<slug>), so Back closes it; Close and Esc go back over that entry. */
  var lb = RV.lightbox = { el: null, player: null, opener: null, set: null, pushed: false };
  var mqLbClamp = window.matchMedia ? matchMedia('(max-width: 37.5em), (max-height: 31.25em) and (orientation: landscape)') : { matches: false };
  /* #watch/<slug>/<set>[?r=]: set = models (RouteVid and the three released models), cf (RouteVid and Causal Forcing at
     16 fps), base (our base model and RouteVid), rv (RouteVid alone) */
  function lbSet(spec) {
    var v = spec.views || [];
    if (v.length >= 4) return 'models';
    if (v.length === 1) return 'rv';
    if (spec.models) return 'cf';
    if (v[0] === 'base' || v[1] === 'base') return 'base';
    return '';
  }
  function lbHash(spec, rate) {
    var set = lbSet(spec), r = rate || spec.rate;
    return '#watch/' + spec.slug + (set ? '/' + set : '') + (r && r !== 64 ? '?r=' + r : '');
  }
  RV.lbHash = lbHash;
  U.copyText = function (text, onDone, onFail) {
    var fallback = function () {
      var ta = h('textarea', { class: 'sr-only', readonly: true, 'aria-hidden': 'true' });
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.parentNode.removeChild(ta);
      if (ok) onDone(); else if (onFail) onFail();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(onDone, fallback);
    else fallback();
  };
  lb.open = function (spec, opener, set, how) {
    var d = $('#lightbox');
    if (!d) return;
    var wasOpen = d.open;
    lb.teardown();
    if (!wasOpen) { lb.opener = opener || document.activeElement; lb.restoreY = window.scrollY; lb.restoreUntil = 0; }
    lb.set = set && set.items && set.items.length > 1 ? set : null;
    var body = $('.lb-body', d), title = $('.lb-title', d), meta = $('.lb-meta', d), foot = $('.lb-foot', d);
    body.innerHTML = ''; title.innerHTML = ''; meta.innerHTML = ''; foot.innerHTML = '';
    var ex = RV.ex(spec.slug);
    /* phones and short landscape screens clamp the title to one or two lines: the short prompt keeps its style words */
    title.appendChild(U.prompt(spec.slug, { tag: 'span', cls: 'lb-prompt', short: mqLbClamp.matches }));
    if (ex.route) meta.appendChild(U.chip(ex.expert, ex.route));
    var nav = $('.lb-nav', d);
    if (nav) {
      nav.hidden = !lb.set;
      if (lb.set) $('.lb-count', nav).textContent = (lb.set.i + 1) + ' / ' + lb.set.items.length;
    }
    if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); } else d.setAttribute('open', '');
    document.documentElement.classList.add('lb-open');
    lb.player = RV.buildLightboxPlayer ? RV.buildLightboxPlayer(spec, body, foot) : null;
    lb.spec = spec;
    sched.lightbox = lb.player;
    if (how && how.fromHash) lb.fromHash = true;
    else if (history.pushState) {
      if (!lb.pushed && !lb.fromHash) { history.pushState({ rvLightbox: 1 }, '', lbHash(spec)); lb.pushed = true; }
      else history.replaceState(lb.pushed ? { rvLightbox: 1 } : null, '', lbHash(spec));
    }
    run();
    if (!wasOpen) { var closeBtn = $('.lb-close', d); if (closeBtn) closeBtn.focus(); }
  };
  lb.step = function (dir) {
    if (!lb.set) return;
    var d = $('#lightbox'), ae = document.activeElement;
    var fromBtn = ae && ae.closest && (ae.closest('.lb-prev') || ae.closest('.lb-next'));
    var n = lb.set.items.length, i = (lb.set.i + dir + n) % n;
    lb.open(lb.set.items[i], null, { items: lb.set.items, i: i });
    /* the old body is gone: focus the button that was used, or the new stage, so keyboard users keep their place */
    var tgt = fromBtn && d.contains(fromBtn) ? fromBtn : ($('.lb-body .stage', d) || $(dir < 0 ? '.lb-prev' : '.lb-next', d));
    if (tgt && (!document.activeElement || !d.contains(document.activeElement) || document.activeElement === document.body)) {
      try { tgt.focus({ preventScroll: true }); } catch (e) { tgt.focus(); }
    }
    var live = $('.lb-live', d), ex = RV.ex(lb.set.items[i].slug);
    if (live && ex) { live.textContent = ''; setTimeout(function () { live.textContent = (i + 1) + ' of ' + n + ': ' + ex.prompt; }, 40); }
  };
  lb.teardown = function () {
    if (lb.player) { lb.player.destroy(); lb.player = null; }
    sched.lightbox = null;
  };
  /* close: fromHistory = the visitor went Back (the entry is already gone) */
  lb.close = function (silent, fromHistory) {
    var d = $('#lightbox');
    if (!d) return;
    lb.teardown();
    if (d.open) { if (typeof d.close === 'function') d.close(); else d.removeAttribute('open'); }
    document.documentElement.classList.remove('lb-open');
    if (lb.pushed) {
      lb.pushed = false;
      if (!fromHistory && history.state && history.state.rvLightbox) { lb.ignoreHash(); history.back(); }
    } else if (lb.fromHash && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    lb.fromHash = false;
    if (!silent) {
      run();
      if (lb.opener && lb.opener.focus) { try { lb.opener.focus({ preventScroll: true }); } catch (e) { lb.opener.focus(); } }
    }
    /* Back over the lightbox entry can land on a plain section hash (#experts after a route-bar jump), and the browser then
       scrolls to that section: for a second after closing, the page returns to where the visitor opened the lightbox */
    if (lb.restoreY != null) { lb.restoreUntil = Date.now() + 1000; lb.restore(); [60, 200].forEach(function (ms) { setTimeout(lb.restore, ms); }); }
  };
  lb.restore = function () {
    var d = $('#lightbox');
    if (lb.restoreY == null || (d && d.open) || Date.now() > lb.restoreUntil) return;
    if (Math.abs(window.scrollY - lb.restoreY) > 2) window.scrollTo(0, lb.restoreY);
    var op = lb.opener;
    if (op && op.focus && document.activeElement !== op && document.contains(op)) { try { op.focus({ preventScroll: true }); } catch (e) { /* optional */ } }
  };
  /* the hashchange that follows a Back over the lightbox entry must not move the page */
  var skipHash = 0;
  lb.ignoreHash = function () { skipHash = Date.now(); };
  lb.skipHash = function () { var s2 = skipHash && Date.now() - skipHash < 800; skipHash = 0; return s2; };
  window.addEventListener('popstate', function () {
    var d = $('#lightbox');
    if (d && d.open && lb.pushed) { lb.ignoreHash(); lb.close(false, true); }
    setTimeout(lb.restore, 0);
  });

  /* ---------- hash state: #experts/style/seine-oil?r=64&s=1 ---------- */
  RV.hash = {
    parse: function () {
      var raw = decodeURIComponent((location.hash || '').slice(1));
      if (!raw) return null;
      var q = {}, parts = raw.split('?');
      (parts[1] || '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) q[p[0]] = p[1]; });
      return { path: parts[0].split('/'), q: q };
    },
    set: function (path, q) {
      var str = '#' + path.join('/');
      var qs = [];
      for (var k in (q || {})) if (q[k] != null) qs.push(k + '=' + q[k]);
      if (qs.length) str += '?' + qs.join('&');
      if (location.hash !== str && history.replaceState) history.replaceState(null, '', str);
    }
  };

  /* ---------- sticky route bar ---------- */
  function initRouteBar() {
    var bar = $('#routebar');
    if (!bar) return;
    var links = $$('.rb-route ol > li > a', bar);
    var ids = links.map(function (a) { return a.getAttribute('href').slice(1); });
    var secs = ids.map(function (id) { return document.getElementById(id); });
    var fill = $('.rb-fill', bar), prog = $('.rb-progress', bar);
    var cur = -1;
    function onScroll() {
      var y = window.scrollY + window.innerHeight * 0.35, idx = 0;
      secs.forEach(function (sec, i) { if (sec && sec.offsetTop <= y) idx = i; });
      if (idx !== cur) {
        cur = idx;
        links.forEach(function (a, i) {
          a.classList.toggle('is-past', i < idx);
          a.classList.toggle('is-current', i === idx);
          if (i === idx) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
        var hr = $('.rb-here', bar), mc = $('.rb-menu-cur', bar);
        if (hr && links[idx]) hr.textContent = links[idx].textContent.trim();
        if (mc && links[idx]) mc.textContent = links[idx].textContent.trim();
        if (fill && links[idx]) {
          var ol = links[0].parentNode.parentNode.getBoundingClientRect();
          var dot = links[idx].querySelector('.rb-dot').getBoundingClientRect();
          var first = links[0].querySelector('.rb-dot').getBoundingClientRect();
          fill.style.transform = 'scaleX(' + Math.max(0, (dot.left + dot.width / 2 - (first.left + first.width / 2)) / Math.max(1, ol.width)).toFixed(4) + ')';
        }
      }
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (prog) prog.style.transform = 'scaleX(' + (max > 0 ? clamp(window.scrollY / max, 0, 1) : 0).toFixed(4) + ')';
      bar.classList.toggle('is-scrolled', window.scrollY > 8);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', debounce(function () { cur = -1; onScroll(); }, 100));
    onScroll();
    var menu = $('.rb-menu', bar), list = $('.rb-route', bar);
    if (menu) {
      var setOpen = function (open, focusMenu) {
        bar.classList.toggle('menu-open', open);
        menu.setAttribute('aria-expanded', String(open));
        if (open) {
          var c = links[cur] || links[0];
          setTimeout(function () { try { c.focus({ preventScroll: true }); } catch (e) { c.focus(); } }, 0);
        } else if (focusMenu) { try { menu.focus({ preventScroll: true }); } catch (e) { menu.focus(); } }
      };
      menu.addEventListener('click', function () { setOpen(!bar.classList.contains('menu-open')); });
      $$('.rb-route a', bar).forEach(function (a) {
        a.addEventListener('click', function () {
          setOpen(false);
          var f = a.getAttribute('data-focus');
          var fe = f && (document.getElementById(f) || $('.' + f));
          if (fe) { try { fe.focus({ preventScroll: true }); } catch (e) { fe.focus(); } a.__rvFocus = fe; }
        });
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && bar.classList.contains('menu-open')) { e.preventDefault(); setOpen(false, true); }
      });
      document.addEventListener('pointerdown', function (e) {
        if (bar.classList.contains('menu-open') && !bar.contains(e.target)) setOpen(false);
      }, true);
      bar.addEventListener('focusout', function (e) {
        if (bar.classList.contains('menu-open') && e.relatedTarget && !bar.contains(e.relatedTarget)) setOpen(false);
      });
    }
    $$('[data-pause-motion]').forEach(function (b) {
      b.addEventListener('click', function () {
        /* with the system's reduced motion, a click plays the videos for this visit (a second click pauses again) */
        if (mqReduce.matches) {
          motion.override = !motion.override;
          paintPauseButtons(); RV.sched.update(true); document.dispatchEvent(new CustomEvent('rv:motion'));
          return;
        }
        motion.setPaused(!motion.paused);
      });
    });
    paintPauseButtons();
  }

  /* ---------- in-page links: push the history entry first, then move (Back restores the old position); a jump of more
     than two screens is instant, a shorter one glides ---------- */
  function initJumps() {
    if ('scrollRestoration' in history) history.scrollRestoration = 'auto';
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || a.classList.contains('skip')) return;
      var id = a.getAttribute('href').slice(1);
      var t = id && document.getElementById(id);
      if (!t) return;
      e.preventDefault();
      var far = Math.abs(t.getBoundingClientRect().top) >= window.innerHeight * 2;
      if (history.pushState && location.hash !== '#' + id) history.pushState(null, '', '#' + id);
      document.dispatchEvent(new CustomEvent('rv:jump', { detail: { id: id, el: t } }));
      t.scrollIntoView({ block: 'start', behavior: far || !motion.animate() ? 'auto' : 'smooth' });
      var keep = a.__rvFocus && document.activeElement === a.__rvFocus;
      a.__rvFocus = null;
      if (!keep) {
        if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
        try { t.focus({ preventScroll: true }); } catch (err) { /* focus is optional */ }
      }
      run();
    });
  }

  function initRailFocus() {
    document.addEventListener('focusin', function (e) {
      var t = e.target;
      if (!t || !t.matches || !t.closest || t.closest('#hero-grid')) return;
      var vis = false;
      try { vis = t.matches(':focus-visible'); } catch (err) { vis = true; }
      if (vis) U.revealNearest(t.closest('.ex-chip, .sb-switch, .exw, .xcard, .thumb, .mini-chip, .rm-chip') || t);
    });
  }

  /* ---------- BibTeX copy ---------- */
  function initCite() {
    var pre = $('#bibtex');
    if (pre) pre.textContent = C.site.bibtex;
    var btn = $('#copy-bibtex'), live = $('#copy-status');
    if (!btn || !pre) return;
    btn.addEventListener('click', function () {
      var text = C.site.bibtex;
      var done = function () {
        btn.classList.add('is-done');
        if (live) live.textContent = 'Copied';
        setTimeout(function () { btn.classList.remove('is-done'); if (live) live.textContent = ''; }, 1500);
      };
      U.copyText(text, done, function () {
        var r = document.createRange(); r.selectNodeContents(pre);
        var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
        if (live) live.textContent = 'Copy failed: the BibTeX is selected';
      });
    });
  }

  /* ---------- debug hook ---------- */
  RV.debug = {
    players: function () {
      return RV.players.filter(function (p) { return !p.dead; }).map(function (p) { return p.debugInfo(); });
    },
    hidden: []
  };
  U.hiddenExample = function (where, slug, why) {
    RV.debug.hidden.push(where + ': ' + slug + (why ? ' (' + why + ')' : ''));
  };

  /* ---------- boot: section scripts register in RV.sections; run after the DOM is ready ---------- */
  RV.sections = RV.sections || [];
  function boot() {
    initRouteBar();
    initCite();
    initJumps();
    initRailFocus();
    var d = $('#lightbox');
    if (d) {
      $('.lb-close', d).addEventListener('click', function () { lb.close(); });
      d.addEventListener('cancel', function (e) { e.preventDefault(); lb.close(); });
      d.addEventListener('click', function (e) { if (e.target === d) lb.close(); });
      var pv = $('.lb-prev', d), nx = $('.lb-next', d);
      if (pv) pv.addEventListener('click', function () { lb.step(-1); });
      if (nx) nx.addEventListener('click', function () { lb.step(1); });
      /* ← → step through the set unless a video stage, slider, select or input has focus (they use the arrows) */
      d.addEventListener('keydown', function (e) {
        if (!lb.set || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
        var t = e.target, tag = (t.tagName || '').toLowerCase();
        if (tag === 'select' || tag === 'input' || (t.closest && (t.closest('.stage') || t.closest('[role="slider"]') || t.closest('.sw') || t.closest('.seg')))) return;
        e.preventDefault();
        lb.step(e.key === 'ArrowLeft' ? -1 : 1);
      });
    }
    window.addEventListener('hashchange', function () {
      var dd = $('#lightbox');
      if (lb.restoreY != null && Date.now() <= lb.restoreUntil) { lb.restore(); setTimeout(lb.restore, 0); }
      if (lb.skipHash()) return;
      if (/^#watch\//.test(location.hash) && dd && dd.open) return;
      if (RV.applyHash) RV.applyHash();
    });
    RV.sections.forEach(function (f) {
      try { f(); } catch (e) { if (window.console) console.error('RouteVid section failed:', e); }
    });
    if (RV.DEBUG) {
      document.documentElement.classList.add('debug');
      var panel = h('aside', { class: 'debug-panel' }, [h('strong', null, 'Debug'),
        h('p', null, 'media ' + (M.version || 'none') + ' · content ' + C.version),
        h('p', null, 'Hidden: ' + (RV.debug.hidden.join('; ') || 'none')),
        h('p', null, 'Missing: ' + ((M.missing || []).join(', ') || 'none'))]);
      document.body.appendChild(panel);
    }
    RV.applyHash && RV.applyHash();
    run();
  }
  RV.boot = boot;
  /* every script is deferred, so DOMContentLoaded fires after the section scripts have registered */
  document.addEventListener('DOMContentLoaded', boot);
})();
