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

// IHC video player: Vimeo and YouTube embeds on case study pages get IHC controls (red play button,
// white control pill with a scrubbable playhead, time, sound and fullscreen) instead of the players'
// own. Before play it's just the poster, so no player loads until someone asks for it.
(function () {
  var SKIP = '.p-cs__layouts__gallery__collections, #vimeo-iframe, .p-cs__hero, [data-ihc-video]';
  // the IHC speech bubble (the logo's shape) as the big play button
  var RED_BLOB = '<svg class="ihc-v__blob" viewBox="0 0 231 236" aria-hidden="true"><path d="M115.458 0.18335C79.2784 0.510589 48.6094 7.91921 29.263 25.3022C9.53704 42.3579 1.14629 69.401 0.779785 101.313C1.14629 133.226 9.55013 160.269 29.263 177.324C34.5 182 40.4 186.1 47 189.5L30 234L86.5 199.2C95.7 201.1 105.4 202.2 115.458 202.443C151.638 202.116 182.307 194.707 201.653 177.324C221.379 160.269 229.769 133.226 230.136 101.313C229.769 69.401 221.366 42.3579 201.653 25.3022C182.307 7.90612 151.651 0.497499 115.458 0.18335Z"/></svg>';
  var I = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10.2-6.5a1 1 0 0 0 0-1.7L9.5 4.6A1 1 0 0 0 8 5.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>',
    sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    muted: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    full: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  var clock = function (t) { t = Math.max(0, Math.floor(t || 0)); var h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s; };
  var esc = function (s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var players = [];

  // What's in an iframe: { host: 'vimeo', id, hash } or { host: 'youtube', id }, or null
  function sourceOf(src) {
    src = String(src || '');
    var m = /player\.vimeo\.com\/video\/(\d+)(?:\?([^#]*))?/.exec(src);
    if (m) {
      if (/(^|&)background=1/.test(m[2] || '')) return null;
      var hm = /(?:^|&)h=([0-9a-f]+)/.exec(m[2] || '');
      return { host: 'vimeo', id: m[1], hash: hm ? hm[1] : '' };
    }
    if (/cdn\.embedly\.com\/widgets\/media\.html/.test(src)) {
      try { var u = new URL(src, location.href); return sourceOf(u.searchParams.get('src') || u.searchParams.get('url') || ''); } catch (e) { return null; }
    }
    m = /(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=|shorts\/)|youtu\.be\/)([\w-]{11})/.exec(src);
    return m ? { host: 'youtube', id: m[1] } : null;
  }
  function load(src, ready) {
    return new Promise(function (res, rej) {
      if (ready()) return res();
      var s = document.createElement('script'); s.src = src; s.async = true;
      s.onload = function () { res(); }; s.onerror = rej; document.head.appendChild(s);
    });
  }
  var ytReady;
  function youtubeApi() {
    if (window.YT && window.YT.Player) return Promise.resolve();
    if (ytReady) return ytReady;
    ytReady = new Promise(function (res) {
      var prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () { if (prev) try { prev(); } catch (e) {} res(); };
      load('https://www.youtube.com/iframe_api', function () { return false; });
    });
    return ytReady;
  }
  function posterFor(v, iframe) {
    if (iframe && iframe.dataset.thumb) return Promise.resolve(iframe.dataset.thumb);
    if (v.host === 'youtube') return Promise.resolve('https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg');
    var url = 'https://vimeo.com/' + v.id + (v.hash ? '/' + v.hash : '');
    return fetch('https://vimeo.com/api/oembed.json?width=1280&url=' + encodeURIComponent(url)).then(function (r) { return r.json(); })
      .then(function (d) { return d.thumbnail_url || ''; }).catch(function () { return ''; });
  }

  function mount(host, v, opts) {
    opts = opts || {};
    var title = opts.title || 'video';
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.classList.add('ihc-v');
    host.setAttribute('data-ihc-video', '');
    host.setAttribute('data-state', 'idle');
    var html =
      '<button type="button" class="ihc-v__start" aria-label="Play ' + esc(title) + '"><img class="ihc-v__poster" alt="" decoding="async" loading="lazy" />' +
        '<span class="ihc-v__big">' + RED_BLOB + I.play + '</span></button>' +
      '<div class="ihc-v__hit" aria-hidden="true"><span class="ihc-v__big">' + RED_BLOB + I.play + '</span></div>' +
      '<div class="ihc-v__bar">' +
        '<button type="button" class="ihc-v__pp" aria-label="Play">' + I.play + I.pause + '</button>' +
        '<div class="ihc-v__track" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0" aria-valuetext="0:00">' +
          '<i class="ihc-v__buf"></i><i class="ihc-v__fill"></i><b class="ihc-v__head"></b></div>' +
        '<span class="ihc-v__time"><span class="ihc-v__now">0:00</span> / <span class="ihc-v__dur">0:00</span></span>' +
        '<button type="button" class="ihc-v__mute" aria-label="Mute">' + I.sound + I.muted + '</button>' +
        '<button type="button" class="ihc-v__fs" aria-label="Full screen">' + I.full + '</button>' +
      '</div>';
    host.insertAdjacentHTML('beforeend', html);
    var q = function (s) { return host.querySelector(s); };
    var start = q('.ihc-v__start'), poster = q('.ihc-v__poster'), hit = q('.ihc-v__hit'), pp = q('.ihc-v__pp'), track = q('.ihc-v__track'),
      fill = q('.ihc-v__fill'), buf = q('.ihc-v__buf'), head = q('.ihc-v__head'), nowEl = q('.ihc-v__now'), durEl = q('.ihc-v__dur'), mute = q('.ihc-v__mute'), fs = q('.ihc-v__fs');
    posterFor(v, opts.iframe).then(function (src) { if (src) poster.src = src; else host.classList.add('no-poster'); });

    var api = null, cur = 0, dur = 0, isMuted = false, hideT, dragging = false;
    var state = function (s) {
      host.setAttribute('data-state', s);
      pp.setAttribute('aria-label', s === 'playing' ? 'Pause' : 'Play');
      if (s === 'playing') players.forEach(function (o) { if (o !== self && o.playing()) o.pause(); });
      wake();
    };
    var paint = function (t, d) {
      if (d) dur = d;
      if (!dragging) cur = t;
      var pct = dur ? Math.min(100, (cur / dur) * 100) : 0;
      fill.style.width = pct + '%'; head.style.left = pct + '%';
      nowEl.textContent = clock(cur); durEl.textContent = clock(dur);
      track.setAttribute('aria-valuemax', String(Math.round(dur))); track.setAttribute('aria-valuenow', String(Math.round(cur)));
      track.setAttribute('aria-valuetext', clock(cur) + ' of ' + clock(dur));
    };
    var setMuted = function (m) { isMuted = m; host.classList.toggle('is-muted', m); mute.setAttribute('aria-label', m ? 'Turn sound on' : 'Mute'); };
    var wake = function () {
      host.classList.remove('idle-ui'); clearTimeout(hideT);
      if (host.getAttribute('data-state') === 'playing') hideT = setTimeout(function () { if (!host.contains(document.activeElement) || document.activeElement === hit) host.classList.add('idle-ui'); }, 2600);
    };

    function begin() {
      if (api) return api.play();
      state('loading');
      var frame = document.createElement('iframe');
      frame.className = 'ihc-v__frame';
      frame.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture; encrypted-media');
      frame.setAttribute('allowfullscreen', '');
      frame.setAttribute('frameborder', '0');
      frame.title = title;
      if (v.host === 'vimeo') {
        frame.src = 'https://player.vimeo.com/video/' + v.id + '?' + (v.hash ? 'h=' + v.hash + '&' : '') + 'controls=0&autoplay=1&playsinline=1&dnt=1&title=0&byline=0&portrait=0&keyboard=0';
        host.insertBefore(frame, start);
        load('https://player.vimeo.com/api/player.js', function () { return !!window.Vimeo; }).then(function () {
          var p = new window.Vimeo.Player(frame);
          api = { play: function () { return p.play().catch(function () { p.setMuted(true); setMuted(true); return p.play(); }); }, pause: function () { return p.pause(); }, seek: function (s) { return p.setCurrentTime(s); }, mute: function (m) { return p.setMuted(m); }, fs: function () { return p.requestFullscreen(); } };
          p.on('play', function () { state('playing'); });
          p.on('pause', function () { state('paused'); });
          p.on('ended', function () { state('paused'); paint(0); });
          p.on('timeupdate', function (d) { paint(d.seconds, d.duration); });
          p.on('progress', function (d) { buf.style.width = Math.min(100, (d.percent || 0) * 100) + '%'; });
          p.getDuration().then(function (d) { paint(cur, d); });
          p.getMuted().then(setMuted);
          api.play();
        }, function () { state('paused'); });
      } else {
        frame.src = 'https://www.youtube-nocookie.com/embed/' + v.id + '?enablejsapi=1&controls=0&autoplay=1&playsinline=1&modestbranding=1&rel=0&iv_load_policy=3&fs=0&disablekb=1&origin=' + encodeURIComponent(location.origin);
        host.insertBefore(frame, start);
        youtubeApi().then(function () {
          var poll;
          var yt = new window.YT.Player(frame, { events: {
            onReady: function (e) { paint(0, e.target.getDuration()); setMuted(e.target.isMuted()); e.target.playVideo(); },
            onStateChange: function (e) {
              var S = window.YT.PlayerState;
              if (e.data === S.PLAYING) { state('playing'); clearInterval(poll); poll = setInterval(function () { paint(yt.getCurrentTime(), yt.getDuration()); buf.style.width = (yt.getVideoLoadedFraction() * 100) + '%'; }, 250); }
              else if (e.data === S.PAUSED) { state('paused'); clearInterval(poll); }
              else if (e.data === S.ENDED) { state('paused'); clearInterval(poll); paint(0); }
            }
          } });
          api = { play: function () { yt.playVideo(); }, pause: function () { yt.pauseVideo(); }, seek: function (s) { yt.seekTo(s, true); paint(s); }, mute: function (m) { if (m) yt.mute(); else yt.unMute(); setMuted(m); }, fs: null };
        });
      }
    }
    var toggle = function () { if (!api) return begin(); if (host.getAttribute('data-state') === 'playing') api.pause(); else api.play(); };
    var self = { pause: function () { if (api && host.getAttribute('data-state') === 'playing') api.pause(); }, playing: function () { return host.getAttribute('data-state') === 'playing'; } };
    players.push(self);

    start.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); begin(); });
    hit.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
    hit.addEventListener('dblclick', function (e) { e.stopPropagation(); fs.click(); });
    pp.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
    mute.addEventListener('click', function (e) { e.stopPropagation(); if (api) { var m = !isMuted; api.mute(m); setMuted(m); } });
    var canFs = !!(host.requestFullscreen || host.webkitRequestFullscreen);
    if (!canFs && v.host === 'youtube') fs.hidden = true;
    fs.addEventListener('click', function (e) {
      e.stopPropagation();
      var on = document.fullscreenElement || document.webkitFullscreenElement;
      if (on) return (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      if (canFs) return (host.requestFullscreen || host.webkitRequestFullscreen).call(host);
      if (api && api.fs) api.fs();
    });

    // seeking: click or drag the track, or use the arrow keys on it
    var at = function (e) { var r = track.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * dur; };
    track.addEventListener('pointerdown', function (e) {
      if (!api || !dur) return;
      e.preventDefault(); e.stopPropagation(); dragging = true; track.setPointerCapture(e.pointerId); cur = at(e); paint(cur);
    });
    track.addEventListener('pointermove', function (e) { if (dragging) { cur = at(e); paint(cur); } });
    var drop = function () { if (!dragging) return; dragging = false; api.seek(cur); };
    track.addEventListener('pointerup', drop); track.addEventListener('pointercancel', drop);
    track.addEventListener('keydown', function (e) {
      if (!api || !dur) return;
      var d = { ArrowRight: 5, ArrowLeft: -5, PageUp: 30, PageDown: -30 }[e.key];
      var to = e.key === 'Home' ? 0 : e.key === 'End' ? dur - 1 : d != null ? cur + d : null;
      if (to == null) return;
      e.preventDefault(); cur = Math.max(0, Math.min(dur, to)); paint(cur); api.seek(cur);
    });
    host.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'k') && e.target !== track && e.target.tagName !== 'BUTTON') { e.preventDefault(); toggle(); } });
    ['pointermove', 'pointerdown', 'focusin'].forEach(function (ev) { host.addEventListener(ev, wake); });
    // keep gallery swipes and the custom cursor from reacting to the controls
    q('.ihc-v__bar').addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    // pause when the section it's in closes
    var block = host.closest('.p-cs__block');
    if (block && window.MutationObserver) new MutationObserver(function () { if (block.getAttribute('data-open') !== 't') self.pause(); }).observe(block, { attributes: true, attributeFilter: ['data-open'] });
    if (opts.autoplay) begin();
    return self;
  }

  // Swap an embed for the IHC player. Iframes put in by a click (gallery slides) start right away.
  var lastClick = 0;
  document.addEventListener('pointerdown', function () { lastClick = Date.now(); }, true);
  function upgrade(iframe) {
    if (!iframe.parentNode || iframe.closest(SKIP)) return;
    var v = sourceOf(iframe.getAttribute('src') || iframe.getAttribute('data-src'));
    if (!v) return;
    var host = iframe.parentNode;
    var sized = host.classList.contains('w-video') || host.classList.contains('p-cs__x-vintro__frame') || host.clientHeight > 40;
    if (!sized) { var wrap = document.createElement('div'); wrap.style.paddingTop = ((+iframe.height || 9) / (+iframe.width || 16) * 100) + '%'; host.insertBefore(wrap, iframe); wrap.appendChild(iframe); host = wrap; }
    var opts = { title: iframe.title, iframe: iframe, autoplay: Date.now() - lastClick < 1200 };
    iframe.remove();
    mount(host, v, opts);
  }
  window.ihcVideo = { upgrade: upgrade, mount: mount, sourceOf: sourceOf };
  var scan = function (root) { (root.querySelectorAll ? root.querySelectorAll('iframe') : []).forEach(upgrade); };
  var go = function () {
    scan(document);
    if (window.MutationObserver) new MutationObserver(function (ms) {
      ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType !== 1) return; if (n.tagName === 'IFRAME') upgrade(n); else scan(n); }); });
    }).observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();

// Vertical intro videos: the thumbnail turns into the IHC player when someone clicks play.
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
    var img = b.querySelector('img');
    b.parentNode.replaceChild(frame, b);
    var v = window.ihcVideo && window.ihcVideo.sourceOf(src);
    if (v) {
      var fake = document.createElement('iframe');
      if (img) fake.dataset.thumb = img.getAttribute('src');
      window.ihcVideo.mount(frame, v, { title: b.getAttribute('data-title') || 'Video', iframe: fake, autoplay: true });
    }
  });
})();
