/* Case study helpers.
   1. Loop videos in the newer pieces play only while on screen; before/after sliders work.
   2. Accordion sections keep the right open height. The page measures each
      section once, a second in, which comes up short when gallery images
      haven't loaded yet. This re-measures as images arrive and on resize. */
(function () {
  document.querySelectorAll('.p-cs__x-media video, .p-cs__x-duo video, .p-cs__x-grid video, .p-cs__x-split video, .p-cs__x-social video').forEach(function (v) {
    if (window.ihcObserveVideo) window.ihcObserveVideo(v);
  });

  // Before and after: the invisible range input drives the divider
  document.querySelectorAll('[data-compare]').forEach(function (frame) {
    var range = frame.querySelector('.p-cs__x-compare__range');
    if (!range) return;
    var set = function () { frame.style.setProperty('--pos', range.value + '%'); };
    range.addEventListener('input', set);
    // stop the page's drag-to-scroll and custom cursor from grabbing the slider
    ['pointerdown', 'touchstart', 'mousedown'].forEach(function (ev) { range.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });
    set();
  });

  // Audio players: play/pause, a waveform you can click, drag or arrow through, and speed.
  // Only one plays at a time, and closing its section pauses it.
  var players = [];
  document.querySelectorAll('[data-audio]').forEach(function (box) {
    var a = box.querySelector('audio'), btn = box.querySelector('.p-cs__x-audio__play'), wave = box.querySelector('.p-cs__x-audio__wave');
    var nowEl = box.querySelector('[data-audio-now]'), durEl = box.querySelector('[data-audio-dur]'), speed = box.querySelector('.p-cs__x-audio__speed');
    if (!a || !btn || !wave) return;
    players.push(a);
    var bars = Array.prototype.slice.call(wave.children), lit = 0, pending = null;
    var title = (box.querySelector('.p-cs__x-audio__title') || {}).textContent || 'audio';
    var dur = function () { return isFinite(a.duration) && a.duration > 0 ? a.duration : (+wave.getAttribute('aria-valuemax') || 0); };
    var clock = function (t) { t = Math.max(0, Math.round(t || 0)); var h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s; };
    var paint = function (t) {
      var d = dur(), k = d ? Math.round(Math.min(1, t / d) * bars.length) : 0;
      if (k !== lit) { var lo = Math.min(k, lit), hi = Math.max(k, lit); for (var i = lo; i < hi; i++) bars[i].classList.toggle('is-on', i < k); lit = k; }
      if (nowEl) nowEl.textContent = clock(t);
      wave.setAttribute('aria-valuenow', Math.round(t));
      wave.setAttribute('aria-valuetext', clock(t) + ' of ' + clock(d));
    };
    var seek = function (t) {
      var d = dur(); t = Math.max(0, d ? Math.min(d, t) : t);
      paint(t);
      if (a.readyState >= 1) a.currentTime = t;
      else { pending = t; a.preload = 'auto'; a.load(); }
    };
    a.addEventListener('loadedmetadata', function () {
      if (durEl) durEl.textContent = clock(dur());
      wave.setAttribute('aria-valuemax', Math.round(dur()));
      if (pending != null) { a.currentTime = pending; pending = null; }
    });
    a.addEventListener('timeupdate', function () { paint(a.currentTime); });
    a.addEventListener('play', function () { box.setAttribute('data-state', 'playing'); btn.setAttribute('aria-label', 'Pause ' + title); });
    a.addEventListener('pause', function () { box.setAttribute('data-state', 'paused'); btn.setAttribute('aria-label', 'Play ' + title); });
    btn.addEventListener('click', function () {
      if (a.paused) { players.forEach(function (o) { if (o !== a) o.pause(); }); a.play(); } else a.pause();
    });
    var at = function (e) { var r = wave.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * dur(); };
    var dragging = false;
    wave.addEventListener('pointerdown', function (e) { dragging = true; try { wave.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } seek(at(e)); });
    wave.addEventListener('pointermove', function (e) { if (dragging) paint(at(e)); });
    wave.addEventListener('pointerup', function (e) { if (dragging) { dragging = false; seek(at(e)); } });
    wave.addEventListener('pointercancel', function () { dragging = false; });
    wave.addEventListener('keydown', function (e) {
      var t = a.currentTime, d = dur(), map = { ArrowRight: t + 5, ArrowUp: t + 5, ArrowLeft: t - 5, ArrowDown: t - 5, PageUp: t + 30, PageDown: t - 30, Home: 0, End: d };
      if (e.key in map) { e.preventDefault(); seek(map[e.key]); }
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); btn.click(); }
    });
    var rates = [1, 1.25, 1.5, 2];
    if (speed) speed.addEventListener('click', function () {
      var r = rates[(rates.indexOf(a.playbackRate) + 1) % rates.length] || 1;
      a.playbackRate = r; speed.textContent = r + '\u00d7';
    });
    // keep the page's drag-to-scroll and custom cursor off the player
    ['pointerdown', 'touchstart', 'mousedown', 'wheel'].forEach(function (ev) { box.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });
    var block = box.closest('.p-cs__block');
    if (block && window.MutationObserver) new MutationObserver(function () { if (block.getAttribute('data-open') !== 't') a.pause(); }).observe(block, { attributes: true, attributeFilter: ['data-open'] });
  });

  // True open height of a section: lift the closed-state clamp for one
  // synchronous measurement (no paint happens in between), then put it back.
  function measure(b, c) {
    var loaded = b.getAttribute('data-loaded');
    c.style.transition = 'none';
    b.removeAttribute('data-loaded');
    c.style.maxHeight = 'none';
    var h = c.offsetHeight;
    c.style.maxHeight = '';
    b.setAttribute('data-loaded', loaded);
    void c.offsetHeight;
    c.style.transition = '';
    return h;
  }

  function fitAll() {
    document.querySelectorAll('.p-cs__block[data-loaded]').forEach(function (b) {
      var c = b.querySelector('.p-cs__block__content');
      if (!c) return;
      var h = measure(b, c);
      if (h > 0 && b.style.getPropertyValue('--block-height') !== h + 'px') b.style.setProperty('--block-height', h + 'px');
    });
  }

  var timer;
  function soon() {
    clearTimeout(timer);
    timer = setTimeout(fitAll, 150);
  }

  document.addEventListener('load', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && t.closest && t.closest('.p-cs__block__content')) soon();
  }, true);
  window.addEventListener('resize', soon);
  [1300, 2500, 5000].forEach(function (ms) { setTimeout(fitAll, ms); });
})();

// Vertical intro videos: swap the thumbnail for the Vimeo player when someone clicks play.
(function () {
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.p-cs__x-vintro__play') : null;
    if (!b) return;
    var src = b.getAttribute('data-vimeo');
    if (!src) return;
    e.preventDefault();
    var frame = document.createElement('div');
    frame.className = 'p-cs__x-vintro__frame';
    frame.style.aspectRatio = b.style.aspectRatio;
    var f = document.createElement('iframe');
    f.src = src + (src.indexOf('?') > -1 ? '&' : '?') + 'autoplay=1';
    f.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
    f.setAttribute('allowfullscreen', '');
    f.setAttribute('frameborder', '0');
    f.title = b.getAttribute('data-title') || 'Video';
    frame.appendChild(f);
    b.parentNode.replaceChild(frame, b);
    f.focus();
  });
})();
