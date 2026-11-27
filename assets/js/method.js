/* RouteVid project page: method (the paper's figure with hotspots; the station line, run once by a dot; "Route a
   prompt", a transit map from the prompt through the router to the four experts, whose cards are the end stations) and
   the overview (the clickable teaser and a live 16 vs 128 fps crop in the frame-synthesis card). */
(function () {
  'use strict';
  var RV = window.RV || (window.RV = {}), C = RV.content;
  if (!C) return;
  var U = RV.util, h = U.h, s = U.s, $ = U.$, $$ = U.$$;

  /* a looping preview tile (thumb) that opens the full player */
  RV.thumbTile = function (slug, view, opts) {
    opts = opts || {};
    var ex = RV.ex(slug), c = RV.clip(slug, view);
    if (!c || !c.thumb) return null;
    var btn = h('button', { type: 'button', class: 'thumb' + (opts.cls ? ' ' + opts.cls : ''), 'aria-label': opts.ariaFull || ((opts.aria || 'Open') + ': ' + ex.prompt) });
    var box = h('div', { class: 'thumb-box' });
    btn.appendChild(box);
    btn.appendChild(h('span', { class: 'thumb-rate' }, C.rateShort[String(c.thumb.fps)] || ''));
    btn.appendChild(h('span', { class: 'thumb-open', 'aria-hidden': 'true' }, U.icon('expand')));
    var p = new RV.Player({ root: box, mode: 'single', transport: false, labels: false, thumb: true, bigPlay: false,
                            noTileLabels: true, slots: [{ slug: slug, view: view, kind: 'thumb' }], group: null, cls: 'thumb-player' });
    p.stage.removeAttribute('tabindex');
    btn.addEventListener('click', function () { if (opts.open) opts.open(btn, btn.__slug || slug); });
    btn.__player = p;
    btn.__slug = slug;
    return btn;
  };

  RV.sections.push(function overview() {
    /* the abstract opens on demand (its full text is always in the page) */
    var ab = $('#abstract'), more = ab && $('.abstract-more', ab), O = C.sections.overview;
    if (more) more.addEventListener('click', function () {
      var open = ab.classList.contains('is-clamped');
      ab.classList.toggle('is-clamped', !open);
      more.setAttribute('aria-expanded', String(open));
      more.textContent = open ? (O.less || 'Show less') : (O.more || 'Read the full abstract');
      if (!open) ab.scrollIntoView({ block: 'nearest' });
    });
    glanceDemo();
    /* the first card reads a prompt once: the router's line passes, the key word lights up, the expert drops in */
    var gr = $('.gl-router');
    if (gr) { if (RV.motion.animate()) U.once(gr, function () { gr.classList.add('gl-run'); }); else gr.classList.add('gl-done'); }
    /* side by side, the clamped abstract ends where the glance cards end (whole lines, at least four) */
    var gl = ab && $('.glance', ab.parentNode), abBody = $('#abstract-body');
    function fitAbstract() {
      if (!ab || !gl || !abBody) return;
      var side = getComputedStyle(ab.parentNode).gridTemplateColumns.split(' ').length > 1;
      if (!ab.classList.contains('is-clamped') || !side) { abBody.style.maxHeight = ''; return; }
      var pEl = abBody.querySelector('p'), lh = parseFloat(getComputedStyle(pEl || abBody).lineHeight) || 28;
      abBody.style.maxHeight = '';
      var chrome = ab.getBoundingClientRect().height - abBody.getBoundingClientRect().height;
      var lines = Math.max(4, Math.floor((gl.getBoundingClientRect().height - chrome) / lh));
      abBody.style.maxHeight = (lines * lh) + 'px';
    }
    if (gl && window.ResizeObserver) new ResizeObserver(U.debounce(fitAbstract, 60)).observe(gl);
    if (more) more.addEventListener('click', function () { setTimeout(fitAbstract, 0); });
    fitAbstract();
    var host = $('#overview-figure');
    if (!host) return;
    var hs = C.sections.overview.hotspots || [];
    var fig = U.figure('teaser', hs, function (spot, btn) {
      if (RV.has(spot.slug, ['base', 'rv'])) RV.lightbox.open(RV.compareSpec(spot.slug), btn,
        { items: hs.map(function (x) { return RV.compareSpec(x.slug); }), i: hs.indexOf(spot) });
    });
    if (!fig) { host.hidden = true; return; }
    host.appendChild(fig);
    if (RV.media.figures.teaser) {
      var cap = fig.querySelector('figcaption');
      if (cap) cap.appendChild(h('span', { class: 'fig-hint' }, C.sections.overview.clickHint));
    }
  });

  function glanceDemo() {
    var host = $('#gl-demo'), D = C.sections.overview.demo;
    if (!host || !D || RV.clipRates(D.slug, 'rv').length < 3) { if (host) host.hidden = true; return; }
    var st = RV.media.strips[D.slug], c = RV.clip(D.slug, 'rv');
    /* a moderate zoom between the frame's centre and the strip's crop, so the moving subject stays in the picture */
    var ox = 50, oy = 55;
    if (st && st.crop && c) { ox = (50 + (st.crop[0] + st.crop[2] / 2) / (c.w || 832) * 100) / 2; oy = (55 + (st.crop[1] + st.crop[3] / 2) / (c.h || 480) * 100) / 2; }
    var btn = h('button', { type: 'button', class: 'gld-btn', 'aria-label': D.aria });
    var box = h('div', { class: 'gld-box', style: { '--ox': ox.toFixed(1) + '%', '--oy': oy.toFixed(1) + '%' } });
    btn.appendChild(box);
    var caps = h('span', { class: 'gld-caps', 'aria-hidden': 'true' }, [
      h('span', { class: 'gld-cap gld-gen' }, C.rates[String(D.left)]), h('span', { class: 'gld-cap gld-q' }, C.rates[String(D.right)])
    ]);
    btn.appendChild(caps);
    host.appendChild(btn);
    host.appendChild(h('p', { class: 'gld-note' }, D.note));
    /* it loads after the hero plays (or when the hero is out of view), so the first screen gets the bandwidth */
    var heroFirst = function () { var hp = RV.heroPlayer; return !hp || hp.playing || !(hp.visible > 0.2) || !RV.motion.autoplay(); };
    new RV.Player({ root: box, mode: 'side', transport: false, labels: false, bigPlay: false, thumb: true, cls: 'thumb-player gld-player', waitFor: heroFirst,
                    speed: 1, startAt: Math.max(0, (RV.ex(D.slug).moment || 2.5) - 1),
                    slots: [{ slug: D.slug, view: 'rv', fixed: D.left }, { slug: D.slug, view: 'rv', fixed: D.right }] });
    btn.addEventListener('click', function () {
      if (RV.framesGo) RV.framesGo(D.slug, {});
      var t = document.getElementById('frames');
      if (!t) return;
      if (history.pushState) history.pushState(null, '', '#frames');
      t.scrollIntoView({ block: 'start' });
    });
  }

  RV.sections.push(function method() {
    var figHost = $('#method-figure');
    var mfig = figHost && U.figure('method', C.sections.method.hotspots || [], function (spot, btn) {
        if (spot.target) {
          if (RV.framesGo) RV.framesGo(spot.slug, { strip: !!spot.strip });
          var t = document.querySelector(spot.target);
          if (t) {
            if (history.pushState && location.hash !== spot.target) history.pushState(null, '', spot.target);
            t.scrollIntoView({ block: 'start' });
          }
          return;
        }
        if (spot.view === 'rv-only') RV.lightbox.open({ slug: spot.slug, views: ['rv'] }, btn);
        else RV.lightbox.open(RV.compareSpec(spot.slug), btn);
      });
    if (figHost) { if (mfig) figHost.appendChild(mfig); else figHost.hidden = true; }
    routeMap();
    var line = $('.stations');
    if (line && RV.motion.animate()) {
      line.classList.add('st-ready');
      U.once(line, function () { if (RV.motion.animate()) line.classList.add('st-run'); else line.classList.remove('st-ready'); });
    }
    var foot = $('#expert-cards-foot');
    if (foot) foot.textContent = C.sections.method.footer;
  });

  /* ---------- Route a prompt ---------- */
  function routeMap() {
    var host = $('#route-map');
    if (!host) return;
    var M = C.sections.method, R = M.route || {}, RD = M.decide || {}, G = M.guess || {};
    var order = ['motion', 'static', 'style', 'general'];
    var slugs = (R.slugs || []).filter(function (sl) { return RV.ex(sl) && RV.clip(sl, 'rv'); });
    var top = h('div', { class: 'rm-top' });
    var chipsBox = h('div', { class: 'rm-chips', role: 'group', 'aria-label': 'Prompts to route' });
    var guessBtn = h('button', { type: 'button', class: 'btn btn-quiet rm-guess-btn', 'aria-pressed': 'false', title: G.title || '' },
      [h('span', { class: 'rm-guess-ico', 'aria-hidden': 'true' }), G.label || 'Guess first']);
    top.appendChild(chipsBox); top.appendChild(guessBtn);
    var promptBox = h('div', { class: 'rm-prompt', 'aria-live': 'polite' });
    var guessBar = h('div', { class: 'rm-guessbar', hidden: true, 'aria-live': 'polite' });
    var svg = s('svg', { class: 'rm-map', 'aria-hidden': 'true', focusable: 'false' });
    var cardsBox = h('div', { class: 'xcards rm-cards' });
    host.appendChild(top);
    host.appendChild(promptBox);
    host.appendChild(guessBar);
    host.appendChild(svg);
    host.appendChild(cardsBox);

    /* the four end stations */
    var cards = {};
    function withBase(expert, sl) {
      return expert !== 'general' && RV.baseCmp(sl);
    }
    function cardAria(expert, sl) { return (withBase(expert, sl) ? 'Compare with the base model' : 'Play') + ': ' + RV.ex(sl).prompt; }
    M.cards.forEach(function (cd, ci) {
      var e = RV.expert(cd.expert);
      var card = h('article', { class: 'xcard xcard-' + cd.expert, 'data-expert': cd.expert, style: { '--line': e.line, '--text': e.text, '--tint': e.tint } });
      var slot = { el: card, slug: cd.slug, home: cd.slug, expert: cd.expert };
      var tile = RV.thumbTile(cd.slug, 'rv', { ariaFull: cardAria(cd.expert, cd.slug), open: function (btn, sl) { openCard(slot, btn); } });
      card.addEventListener('pointerenter', function () { slot.hover = true; dimCard(slot); });
      card.addEventListener('pointerleave', function () { slot.hover = false; dimCard(slot); });
      card.addEventListener('focusin', function () { slot.hover = true; dimCard(slot); });
      card.addEventListener('focusout', function (ev) { if (!card.contains(ev.relatedTarget)) { slot.hover = false; dimCard(slot); } });
      card.appendChild(h('header', { class: 'xcard-head' }, [
        h('span', { class: 'xcard-dot', 'aria-hidden': 'true' }),
        h('h3', null, e.name + ' expert'),
        h('p', { class: 'xcard-count' }, [e.when + ' · ', h('b', null, String(cd.prompts || e.prompts)), ' of 946 prompts'])
      ]));
      /* the guessing game: each card is an answer (keys 1 to 4) */
      var ans = h('button', { type: 'button', class: 'xcard-answer', hidden: true, 'aria-label': (G.answer || 'My guess') + ': the ' + e.label + ' (key ' + (ci + 1) + ')' },
        [h('span', { class: 'xa-key', 'aria-hidden': 'true' }, String(ci + 1)), (G.answer || 'My guess') + ': ' + e.name]);
      ans.addEventListener('click', function () { answer(cd.expert); });
      card.appendChild(ans);
      slot.ans = ans;
      if (tile) card.appendChild(tile);
      slot.tile = tile;
      slot.promptEl = h('div', { class: 'xcard-prompt-box' }, U.prompt(cd.slug, { cls: 'xcard-prompt' }));
      card.appendChild(slot.promptEl);
      card.appendChild(h('dl', { class: 'xcard-spec' }, [
        h('div', null, [h('dt', null, 'Weights'), h('dd', null, e.weights)]),
        h('div', null, [h('dt', null, 'Self-attention'), h('dd', null, e.selfAttn)]),
        h('div', null, [h('dt', null, 'Cross-attention'), h('dd', null, e.crossAttn)]),
        h('div', null, [h('dt', null, 'Targets'), h('dd', null, e.targets)])
      ]));
      cards[cd.expert] = slot;
      cardsBox.appendChild(card);
    });
    if (window.IntersectionObserver) {
      var ioc = new IntersectionObserver(function (es) {
        var rail = cardsBox.scrollWidth > cardsBox.clientWidth + 4;
        es.forEach(function (e) {
          var sl = null;
          for (var k in cards) if (cards[k].el === e.target) sl = cards[k];
          if (!sl) return;
          sl.center = rail && e.intersectionRatio >= 0.6;
          dimCard(sl);
        });
      }, { root: cardsBox, threshold: [0, 0.6, 1] });
      for (var ck in cards) ioc.observe(cards[ck].el);
    }
    function openCard(slot, btn) {
      var sl = slot.slug;
      if (withBase(slot.expert, sl)) RV.lightbox.open(RV.compareSpec(sl), btn);
      else RV.lightbox.open({ slug: sl, views: ['rv'] }, btn);
    }
    function dimCard(slot) {
      var dim = !!slot.dim && !slot.hover && !slot.center;
      slot.el.classList.toggle('is-dim', dim);
      if (slot.tile && slot.tile.__player) slot.tile.__player.setHeld(dim);
    }
    function setCard(slot, slug) {
      if (slot.slug === slug) return;
      slot.slug = slug;
      if (slot.tile) {
        slot.tile.__slug = slug;
        slot.tile.setAttribute('aria-label', cardAria(slot.expert, slug));
        slot.tile.__player.show([{ slug: slug, view: 'rv', kind: 'thumb' }], { keepTime: false, startAt: 0 });
      }
      slot.promptEl.innerHTML = '';
      slot.promptEl.appendChild(U.prompt(slug, { cls: 'xcard-prompt' }));
    }

    /* how the router decides, in the paper's precedence: the first rule that applies picks the expert */
    var STEPS = RD.steps || [];
    var decideBox = h('section', { class: 'rm-decide', 'aria-label': RD.title || 'How the router decides' });
    decideBox.appendChild(h('div', { class: 'rd-head' }, [h('h4', { class: 'rd-title' }, RD.title || 'How the router decides'), h('p', { class: 'rd-lede' }, RD.lede || '')]));
    var stepEls = STEPS.map(function (st, i) {
      var e = RV.expert(st.expert);
      var words = h('span', { class: 'rd-words' });
      var li = h('li', { class: 'rd-step rd-' + st.expert, style: { '--line': e.line, '--text': e.text, '--tint': e.tint } }, [
        h('span', { class: 'rd-n', 'aria-hidden': 'true' }, String(i + 1)),
        h('span', { class: 'rd-q' }, st.q),
        h('span', { class: 'rd-to' }, [h('span', { class: 'rd-arrow', 'aria-hidden': 'true' }, '→ '), U.chip(st.expert, e.name + ' expert')]),
        st.note ? h('span', { class: 'rd-note' }, st.note) : null,
        words
      ]);
      li.__words = words;
      return li;
    });
    decideBox.appendChild(h('ol', { class: 'rd-steps' }, stepEls));
    var qs = RD.questions || [];
    if (qs.length) {
      var det = h('details', { class: 'rd-all' }, [h('summary', null, RD.allLabel || 'All 14 questions')]);
      qs.forEach(function (grp) { det.appendChild(h('div', { class: 'rd-group' }, [h('p', { class: 'rd-gt' }, grp[0]), h('ul', null, grp[1].map(function (q) { return h('li', null, q); }))])); });
      decideBox.appendChild(det);
    }
    host.appendChild(decideBox);
    function kw(slug, kind) { return (RV.ex(slug).keys || []).filter(function (k) { return k.kind === kind; }).map(function (k) { return k.text; }); }
    function decide(slug) {
      var ex = RV.ex(slug), spans = kw(slug, 'span'), rel = ex.layout && ex.layout.rel !== 'none';
      if (ex.expert === 'motion') return { step: 0, words: kw(slug, 'key'), spans: spans };
      if (ex.expert === 'style' || (ex.expert === 'static' && (spans.length || rel))) return { step: 1, spans: spans, layout: rel ? ex.layout : null, still: ex.expert === 'static', words: kw(slug, 'key') };
      if (ex.expert === 'static') return { step: 2, words: kw(slug, 'key'), layout: ex.layout || null };
      return { step: 3 };
    }
    var q = function (arr) { return arr.map(function (t) { return '“' + t + '”'; }).join(' and '); };
    function why(slug) {
      var d = decide(slug), out = '';
      if (d.step === 0) out = (d.words.length ? q(d.words) + ' asks for visible motion' : 'it asks for visible motion') + (d.spans.length ? '; ' + q(d.spans) + ' still gets ×4' : '');
      else if (d.step === 1) out = (d.spans.length ? q(d.spans) + ' gets ×4' : 'the ' + d.layout.a + ' and the ' + d.layout.b + ' get layout boxes') + (d.still ? ', and the scene should stay completely static' : '');
      else if (d.step === 2) out = (d.words.length ? q(d.words) + ' asks for a still scene' : 'a still scene') + (d.layout ? '; the two objects get layout boxes' : '');
      else out = 'no call for clearly visible movement, no style or color word to amplify and no still scene';
      return out;
    }
    function paintDecide(slug) {
      var d = slug ? decide(slug) : null;
      stepEls.forEach(function (li, i) {
        var on = !!d && i === d.step;
        li.classList.toggle('is-on', on);
        li.classList.toggle('is-past', !!d && i < d.step);
        li.__words.innerHTML = '';
        if (!on) return;
        var bits = [];
        (d.words || []).forEach(function (t) { bits.push(h('span', { class: 'kw kw-key' }, t)); });
        (d.spans || []).forEach(function (t) { bits.push(h('span', { class: 'kw kw-span' }, t)); });
        if (d.spans && d.spans.length) bits.push(h('span', { class: 'amp-pill' }, '×4'));
        if (d.layout) { bits.push(h('span', { class: 'kw kw-object' }, d.layout.a)); bits.push(h('span', { class: 'kw kw-object' }, d.layout.b)); }
        if (d.still && d.step === 1) bits.push(h('span', { class: 'rd-still' }, RD.still || 'completely static → static expert'));
        if (bits.length) { li.__words.appendChild(h('span', { class: 'rd-copied' }, RD.copied || 'Router’s words:')); bits.forEach(function (b) { li.__words.appendChild(b); }); }
      });
      decideBox.classList.toggle('has-step', !!d);
    }

    var btns = slugs.map(function (sl, i) {
      var ex = RV.ex(sl), e = RV.expert(ex.expert);
      var b = h('button', { type: 'button', class: 'ex-chip rm-chip', 'aria-pressed': 'false', style: { '--line': e.line, '--text': e.text } },
        [h('span', { class: 'rm-chip-dot', 'aria-hidden': 'true' }), ex.chip]);
      b.addEventListener('click', function () { stopAuto(); autoResume = false; route(i, true); });
      chipsBox.appendChild(b);
      return b;
    });

    /* the map: a trunk from the prompt down to the router, four branches from the router to the cards */
    var geo = null, paths = {}, dot = null, trunk = null, routerG = null, raf = 0, cur = -1;
    function layout() {
      var sr = svg.getBoundingClientRect();
      if (!sr.width || getComputedStyle(svg).display === 'none') { geo = null; return; }
      var W = sr.width, H = sr.height;
      svg.setAttribute('viewBox', '0 0 ' + W.toFixed(1) + ' ' + H.toFixed(1));
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var xr = W / 2, yr = Math.round(H * 0.38);
      geo = { W: W, H: H, xr: xr, yr: yr, x: {} };
      trunk = s('path', { class: 'rm-trunk', d: 'M' + xr + ' 0 V ' + yr });
      svg.appendChild(trunk);
      order.forEach(function (k) {
        var c = cards[k];
        if (!c) return;
        var r = c.el.getBoundingClientRect();
        var x = r.left + r.width / 2 - sr.left;
        geo.x[k] = x;
        var e = RV.expert(k);
        var d = 'M' + xr + ' ' + yr + ' C ' + xr + ' ' + (yr + (H - yr) * 0.55) + ', ' + x + ' ' + (yr + (H - yr) * 0.35) + ', ' + x + ' ' + H;
        svg.appendChild(s('path', { class: 'rm-case', d: d, stroke: e.text }));
        paths[k] = s('path', { class: 'rm-branch', d: d, stroke: e.line, 'data-k': k });
        svg.appendChild(paths[k]);
        svg.appendChild(s('circle', { class: 'rm-end', cx: x.toFixed(1), cy: (H - 5).toFixed(1), r: '5', fill: e.line, stroke: e.text }));
      });
      routerG = s('g', { class: 'rm-router' }, [
        s('circle', { cx: xr, cy: yr, r: '11', class: 'rm-node' }),
        s('text', { x: xr + 20, y: yr - 4, class: 'rm-r1' }, 'Router'),
        s('text', { x: xr + 20, y: yr + 12, class: 'rm-r2' }, 'Qwen2.5-14B-Instruct · 14 short questions')
      ]);
      svg.appendChild(routerG);
      dot = s('circle', { class: 'rm-dot', r: '6.5', cx: xr, cy: '0', opacity: '0' });
      svg.appendChild(dot);
      if (cur >= 0 && !guess.waiting) mark(RV.ex(slugs[cur]).expert, true);
    }
    function mark(k, on) {
      for (var x in paths) paths[x].classList.toggle('is-on', on && x === k);
      svg.classList.toggle('has-route', !!on);
      if (on && geo && dot) {
        var p = paths[k];
        if (p) { var L = p.getTotalLength(), pt = p.getPointAtLength(L); dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); dot.setAttribute('opacity', '1'); }
      } else if (dot && !on) dot.setAttribute('opacity', '0');
    }
    function lightCard(k) {
      order.forEach(function (x) {
        var c = cards[x];
        if (!c) return;
        c.el.classList.toggle('is-on', x === k);
        c.dim = k != null && x !== k;
        dimCard(c);
      });
    }
    function describe(slug) {
      var ex = RV.ex(slug), e = RV.expert(ex.expert);
      var spans = ex.keys.filter(function (k) { return k.kind === 'span'; }).map(function (k) { return '“' + k.text + '”'; });
      var t = 'Routed to the ' + e.label;
      if (spans.length) t += ', with span amplification on ' + spans.join(' and ');
      if (ex.layout) t += ', with layout boxes for the ' + ex.layout.a + ' and the ' + ex.layout.b;
      return t + '.';
    }
    /* the guessing game: the route stays hidden until a card is picked */
    var guess = { on: false, waiting: false, score: 0, rounds: 0 };
    function route(i, user, reveal) {
      cancelAnimationFrame(raf);
      cur = i;
      var slug = slugs[i], ex = RV.ex(slug), k = ex.expert;
      btns.forEach(function (b, j) { b.setAttribute('aria-pressed', String(j === i)); });
      var hide = guess.on && !reveal;
      guess.waiting = hide;
      host.classList.toggle('rm-guessing', hide);
      for (var ck2 in cards) cards[ck2].ans.hidden = !hide;
      promptBox.innerHTML = '';
      promptBox.appendChild(hide ? U.prompt(slug, { cls: 'rm-prompt-text', plain: true }) : U.prompt(slug, { cls: 'rm-prompt-text' }));
      if (!hide) {
        var res = h('p', { class: 'rm-result' }, [U.chip(ex.expert, ex.route), h('span', { class: 'sr-only' }, describe(slug))]);
        promptBox.appendChild(res);
      }
      host.classList.remove('rm-arrived');
      lightCard(null);
      paintDecide(null);
      if (hide) {
        mark(k, false);
        guessBar.hidden = false;
        guessBar.innerHTML = '';
        guessBar.appendChild(h('span', { class: 'rm-ask' }, (G.ask || 'Which expert will the router pick?') + (matchMedia('(pointer: fine)').matches ? ' ' + (G.keys || 'Keys 1 to 4.') : '')));
        if (guess.rounds) guessBar.appendChild(h('span', { class: 'game-score' }, guess.score + ' of ' + guess.rounds));
        return;
      }
      var done = function () {
        host.classList.add('rm-arrived');
        lightCard(k);
        if (cards[k]) setCard(cards[k], slug);
        mark(k, true);
        paintDecide(slug);
        /* phones: the routed card and its chip come into view inside their rails (the page does not move) */
        if (cards[k]) U.revealX(cards[k].el, cardsBox);
        U.revealX(btns[i], chipsBox);
      };
      if (!geo || !RV.motion.animate() || !paths[k]) { done(); return; }
      mark(k, false);
      var p = paths[k], L1 = geo.yr, L2 = p.getTotalLength(), t0 = performance.now(), dur = 900;
      svg.classList.add('has-route');
      paths[k].classList.add('is-on');
      (function step(now) {
        var u = U.clamp((now - t0) / dur, 0, 1), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        var d = e * (L1 + L2), x, y;
        if (d <= L1) { x = geo.xr; y = d; }
        else { var pt = p.getPointAtLength(d - L1); x = pt.x; y = pt.y; }
        dot.setAttribute('cx', x.toFixed(1)); dot.setAttribute('cy', y.toFixed(1)); dot.setAttribute('opacity', '1');
        var busy = d > L1 * 0.8 && d < L1 * 1.25;
        routerG.classList.toggle('is-busy', busy);
        promptBox.classList.toggle('rm-reading', busy);
        if (u < 1) raf = requestAnimationFrame(step); else done();
      })(t0);
    }
    function answer(k) {
      if (!guess.waiting || cur < 0) return;
      var slug = slugs[cur], ex = RV.ex(slug), e = RV.expert(ex.expert), ok = k === ex.expert;
      guess.rounds++;
      if (ok) guess.score++;
      route(cur, true, true);
      var w = why(slug);
      var line = ok ? (G.right || 'Right: the {expert}.').replace('{expert}', e.label) + ' ' + w.charAt(0).toUpperCase() + w.slice(1) + '.'
        : (G.wrong || 'The router picked the {expert}:').replace('{expert}', e.label) + ' ' + w + '.';
      guessBar.hidden = false;
      guessBar.innerHTML = '';
      guessBar.appendChild(h('span', { class: 'game-result ' + (ok ? 'ok' : 'miss') }, line));
      guessBar.appendChild(h('span', { class: 'game-score' }, guess.score + ' of ' + guess.rounds));
      var nx = h('button', { type: 'button', class: 'btn game-next' }, [G.next || 'Next prompt', U.icon('next')]);
      nx.addEventListener('click', function () { route((cur + 1) % slugs.length, true); var a = cards[order[0]] && cards[order[0]].ans; if (a && !a.hidden) a.focus({ preventScroll: true }); });
      guessBar.appendChild(nx);
      try { nx.focus({ preventScroll: true }); } catch (err) { nx.focus(); }
    }
    function setGuess(on) {
      guess.on = !!on;
      guessBtn.setAttribute('aria-pressed', String(guess.on));
      host.classList.toggle('rm-game', guess.on);
      stopAuto(); autoResume = false;
      if (!guess.on) { guessBar.hidden = true; guess.waiting = false; host.classList.remove('rm-guessing'); for (var c3 in cards) cards[c3].ans.hidden = true; }
      route(cur < 0 ? 0 : (guess.on ? (cur + 1) % slugs.length : cur), true, !guess.on);
    }
    guessBtn.addEventListener('click', function () { setGuess(!guess.on); });
    host.addEventListener('keydown', function (e) {
      if (!guess.waiting || e.metaKey || e.ctrlKey || e.altKey || !/^[1-4]$/.test(e.key)) return;
      var t = (e.target.tagName || '').toLowerCase();
      if (t === 'input' || t === 'select' || t === 'textarea') return;
      e.preventDefault();
      answer(order[+e.key - 1]);
    });
    /* auto-cycle while the map is in view, until the visitor picks a prompt */
    var auto = 0;
    function startAuto() {
      if (!RV.motion.animate() || auto || guess.on) return;
      auto = setInterval(function () {
        var r = host.getBoundingClientRect();
        if (document.visibilityState === 'hidden' || r.bottom < 0 || r.top > window.innerHeight) return;
        route((cur + 1) % slugs.length, false);
      }, 4200);
    }
    function stopAuto() { if (auto) { clearInterval(auto); auto = 0; } }
    /* Pause motion stops the cycle; playing again restarts it if it was running (a pick in the map cancels that) */
    var autoResume = false;
    document.addEventListener('rv:motion', function () {
      if (!RV.motion.animate()) { if (auto) autoResume = true; stopAuto(); }
      else if (autoResume) { autoResume = false; startAuto(); }
    });
    var ro = window.ResizeObserver ? new ResizeObserver(U.debounce(layout, 80)) : null;
    if (ro) ro.observe(host); else window.addEventListener('resize', U.debounce(layout, 120));
    requestAnimationFrame(function () { layout(); });
    U.once(promptBox, function () { layout(); route(cur < 0 ? 0 : cur, false); if (RV.motion.animate()) startAuto(); else autoResume = true; });
    if (!RV.motion.animate()) route(0, false);
  }
})();
