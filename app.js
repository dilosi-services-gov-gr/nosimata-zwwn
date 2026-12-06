/* ==========================================================================
   Νοσήματα των Παραγωγικών Ζώων — offline HTML5 edition
   Renders the original AutoPlay Media Studio pages natively at 790 × 545.
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.SITE_DATA;
  if (!DATA || !DATA.pages) { return; }

  var SITE_NAME = 'Νοσήματα των Παραγωγικών Ζώων';
  var STAGE_W = DATA.stage ? DATA.stage.w : 790;
  var STAGE_H = DATA.stage ? DATA.stage.h : 545;

  var byName = Object.create(null);
  DATA.pages.forEach(function (p) { byName[p.n] = p; });

  var stage = document.getElementById('stage');
  var pageEl = document.getElementById('page');
  var toolbar = document.getElementById('toolbar');
  var btnBack = document.getElementById('btnBack');
  var btnHome = document.getElementById('btnHome');
  var btnSound = document.getElementById('btnSound');
  var btnFull = document.getElementById('btnFull');
  var exitOverlay = document.getElementById('exitOverlay');
  var exitBack = document.getElementById('exitBack');
  var barTitle = document.getElementById('barTitle');

  var currentName = null;
  var backStack = [];
  var sound = new Audio();
  var muted = false;

  try {
    muted = localStorage.getItem('skoufos.muted') === '1';
  } catch (e) { /* storage unavailable */ }

  /* ------------------------------------------------------------------ */
  /* responsive stage                                                    */
  /* ------------------------------------------------------------------ */

  function resize() {
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var barH = toolbar ? toolbar.offsetHeight : 0;
    var availH = Math.max(160, vh - barH);
    var scale = Math.min(vw / STAGE_W, availH / STAGE_H);
    scale = Math.max(0.15, Math.min(scale, 2.4));
    stage.style.transform = 'scale(' + scale + ')';
    stage.style.left = Math.round((vw - STAGE_W * scale) / 2) + 'px';
    stage.style.top = Math.round((availH - STAGE_H * scale) / 2) + 'px';
  }

  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', function () {
    window.setTimeout(resize, 120);
  });

  /* ------------------------------------------------------------------ */
  /* sound                                                               */
  /* ------------------------------------------------------------------ */

  sound.preload = 'auto';
  sound.volume = 0.32;
  try {
    sound.src = sound.canPlayType('audio/mpeg')
      ? 'assets/audio/Click1.mp3'
      : 'assets/audio/Click1.ogg';
  } catch (e) {
    sound.src = 'assets/audio/Click1.ogg';
  }

  function applyMute() {
    btnSound.classList.toggle('muted', muted);
    btnSound.setAttribute('aria-pressed', muted ? 'false' : 'true');
    btnSound.title = muted ? 'Ενεργοποίηση ήχου (M)' : 'Σίγαση (M)';
  }

  function playClick() {
    if (muted) { return; }
    try {
      sound.currentTime = 0;
      var p = sound.play();
      if (p && typeof p.catch === 'function') { p.catch(function () {}); }
    } catch (e) { /* ignore */ }
  }

  applyMute();

  /* ------------------------------------------------------------------ */
  /* routing                                                             */
  /* ------------------------------------------------------------------ */

  function pageFromHash() {
    var raw = window.location.hash.replace(/^#\/?/, '');
    if (!raw) { return ''; }
    try { return decodeURIComponent(raw); } catch (e) { return raw; }
  }

  function displayTitle(page) {
    var pic = /^(.*)_pic(\d+)$/.exec(page.n);
    if (pic && byName[pic[1]]) {
      var parent = byName[pic[1]];
      var pt = clean(parent.title || parent.n.replace(/_/g, ' '));
      if (!pt || pt === 'ΤΕΙ ΗΠΕΙΡΟΥ') { pt = prettyName(parent.n); }
      return pt + ' — εικόνα ' + pic[2];
    }
    var video = /^video(\d+)$/.exec(page.n);
    if (video) { return 'Video ' + video[1]; }
    var t = clean(page.title || '');
    if (!t || t === 'ΤΕΙ ΗΠΕΙΡΟΥ') { t = prettyName(page.n); }
    return t;
  }

  function clean(s) {
    return String(s).replace(/\s+/g, ' ').trim();
  }

  function prettyName(n) {
    return n.replace(/_/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }

  function navigate(name) {
    if (!byName[name] || name === currentName) { return; }
    window.location.hash = '#' + encodeURIComponent(name);
  }

  function goBack() {
    if (backStack.length) {
      window.history.back();
    } else if (currentName !== 'HOME') {
      navigate('HOME');
    }
  }

  function goHome() {
    navigate('HOME');
  }

  window.addEventListener('hashchange', function () {
    var next = pageFromHash();
    if (!byName[next]) { next = 'HOME'; }
    if (next === currentName) { return; }

    if (backStack.length && backStack[backStack.length - 1] === next) {
      backStack.pop();
    } else if (currentName) {
      backStack.push(currentName);
    }
    render(next);
  });

  /* ------------------------------------------------------------------ */
  /* object builders                                                     */
  /* ------------------------------------------------------------------ */

  var ALIGN = ['left', 'center', 'right'];
  var JUSTIFY = ['flex-start', 'center', 'flex-end'];

  function fontStack(name) {
    if (!name) { return 'Tahoma, Verdana, "Segoe UI", Arial, sans-serif'; }
    var safe = String(name).replace(/["'\\]/g, '');
    return '"' + safe + '", Tahoma, Verdana, "Segoe UI", Arial, sans-serif';
  }

  function applyBox(el, o) {
    el.style.left = o.x + 'px';
    el.style.top = o.y + 'px';
    el.style.width = Math.max(1, o.w) + 'px';
    el.style.height = Math.max(1, o.h) + 'px';
  }

  function styleText(el, o) {
    el.style.fontFamily = fontStack(o.f);
    el.style.fontSize = (o.s || 11) + 'px';
    el.style.fontWeight = o.b ? '700' : '400';
    el.style.color = o.c || '#000000';
    el.style.textAlign = ALIGN[o.a] || 'left';
  }

  function makeLink(el, o) {
    if (!o.go) { return; }
    el.classList.add('link');
    el.setAttribute('role', 'button');
    el.tabIndex = 0;
    if (o.tip) { el.title = o.tip; }

    function activate(ev) {
      ev.preventDefault();
      playClick();
      if (o.go === '__exit') { showExit(); }
      else { navigate(o.go); }
    }

    el.addEventListener('click', activate);
    el.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') {
        activate(ev);
      }
    });
  }

  function makeText(o, isLabel) {
    var el = document.createElement('div');
    el.className = 'obj text ' + (isLabel ? 'label' : 'para');
    applyBox(el, o);
    /* GDI and browser text metrics differ by a few pixels; widen the
       wrapping box a little so lines break where the original broke. */
    var grow = 10;
    var align = o.a | 0;
    if (align === 1) { el.style.left = (o.x - grow / 2) + 'px'; }
    else if (align === 2) { el.style.left = (o.x - grow) + 'px'; }
    el.style.width = Math.max(1, o.w + grow) + 'px';
    styleText(el, o);
    el.textContent = o.txt || '';
    if (o.tip) { el.title = o.tip; }
    if (!isLabel) { el.dataset.scroll = '1'; }
    if (o.go) { el.classList.add('link-text'); }
    makeLink(el, o);
    return el;
  }

  function makeButton(o) {
    var hasGo = !!o.go;
    var el = document.createElement(hasGo ? 'button' : 'div');
    if (hasGo) {
      el.type = 'button';
      el.className = 'obj btn';
    } else {
      el.className = 'obj btn empty';
    }
    applyBox(el, o);

    if (o.skin) {
      el.dataset.skin = o.skin;
      el.style.backgroundImage = 'url("assets/buttons/' + encodeURI(o.skin) + '/up.png")';
    }
    el.style.justifyContent = JUSTIFY[o.a] || 'center';

    var span = document.createElement('span');
    span.textContent = o.txt || '';
    span.style.textAlign = ALIGN[o.a] || 'center';
    if (o.f || o.s) {
      span.style.fontFamily = fontStack(o.f);
      span.style.fontSize = (o.s || 11) + 'px';
      span.style.fontWeight = o.b ? '700' : '400';
      span.style.color = o.c || '#FFFFFF';
    }
    el.appendChild(span);

    if (o.tip) { el.title = o.tip; }
    else if (o.txt) { el.title = o.txt; }
    else if (o.go) { el.title = clean(o.go.replace(/_/g, ' ')); }
    if (!o.txt) { el.setAttribute('aria-label', o.tip || ('Μετάβαση: ' + clean(String(o.go || '').replace(/_/g, ' ')))); }

    if (o.skin) {
      var base = 'url("assets/buttons/' + encodeURI(o.skin) + '/';
      el.addEventListener('mouseenter', function () { el.style.backgroundImage = base + 'over.png")'; });
      el.addEventListener('mouseleave', function () { el.style.backgroundImage = base + 'up.png")'; });
      el.addEventListener('mousedown', function () { el.style.backgroundImage = base + 'down.png")'; });
      el.addEventListener('mouseup', function () { el.style.backgroundImage = base + 'over.png")'; });
      el.addEventListener('focus', function () { el.style.backgroundImage = base + 'over.png")'; });
      el.addEventListener('blur', function () { el.style.backgroundImage = base + 'up.png")'; });
    }

    if (hasGo) {
      el.addEventListener('click', function (ev) {
        ev.preventDefault();
        playClick();
        if (o.go === '__exit') { showExit(); }
        else { navigate(o.go); }
      });
    }
    return el;
  }

  function makeImage(o) {
    var wrapper = document.createElement('div');
    wrapper.className = 'obj' + (o.go ? ' link-img' : '');
    applyBox(wrapper, o);
    if (o.go) { wrapper.classList.add('link'); }

    var img = document.createElement('img');
    img.className = 'img';
    img.src = o.src;
    img.alt = o.tip || '';
    img.decoding = 'async';
    img.draggable = false;
    wrapper.appendChild(img);

    if (o.tip) { wrapper.title = o.tip; }
    makeLink(wrapper, o);
    return wrapper;
  }

  function makeVideo(o) {
    var v = document.createElement('video');
    v.className = 'obj video';
    applyBox(v, o);
    v.src = o.src;
    v.controls = true;
    v.preload = 'metadata';
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('controlsList', 'nodownload');
    v.setAttribute('aria-label', 'Βίντεο');
    return v;
  }

  /* ------------------------------------------------------------------ */
  /* render                                                              */
  /* ------------------------------------------------------------------ */

  function render(name) {
    var page = byName[name] || byName.HOME;
    if (!page) { return; }

    currentName = page.n;

    var title = displayTitle(page);
    document.title = page.n === 'HOME'
      ? SITE_NAME + ' — Τ.Ε.Ι. Ηπείρου'
      : title + ' · ' + SITE_NAME;

    var oldVideos = pageEl.querySelectorAll('video');
    for (var i = 0; i < oldVideos.length; i++) {
      try { oldVideos[i].pause(); } catch (e) { /* ignore */ }
      oldVideos[i].removeAttribute('src');
      try { oldVideos[i].load(); } catch (e) { /* ignore */ }
    }

    var frag = document.createDocumentFragment();
    for (var k = 0; k < page.o.length; k++) {
      var o = page.o[k];
      var el = null;
      try {
        if (o.t === 0) { el = makeButton(o); }
        else if (o.t === 1) { el = makeText(o, true); }
        else if (o.t === 2) { el = makeText(o, false); }
        else if (o.t === 3 && o.src) { el = makeImage(o); }
        else if (o.t === 5 && o.src) { el = makeVideo(o); }
      } catch (e) { el = null; }
      if (el) { frag.appendChild(el); }
    }

    while (pageEl.firstChild) { pageEl.removeChild(pageEl.firstChild); }
    pageEl.appendChild(frag);

    stage.setAttribute('aria-label', title);
    if (barTitle) { barTitle.textContent = page.n === 'HOME' ? SITE_NAME + ' — Τ.Ε.Ι. Ηπείρου' : title; }
    resize();
  }

  /* ------------------------------------------------------------------ */
  /* exit overlay                                                        */
  /* ------------------------------------------------------------------ */

  function showExit() {
    exitOverlay.hidden = false;
    try { exitBack.focus(); } catch (e) { /* ignore */ }
  }

  function hideExit() {
    exitOverlay.hidden = true;
  }

  exitBack.addEventListener('click', function () {
    hideExit();
    navigate('HOME');
  });

  exitOverlay.addEventListener('click', function (ev) {
    if (ev.target === exitOverlay) { hideExit(); }
  });

  /* ------------------------------------------------------------------ */
  /* toolbar & keyboard                                                  */
  /* ------------------------------------------------------------------ */

  btnBack.addEventListener('click', function () { playClick(); goBack(); });
  btnHome.addEventListener('click', function () { playClick(); goHome(); });

  btnSound.addEventListener('click', function () {
    muted = !muted;
    try { localStorage.setItem('skoufos.muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
    applyMute();
    if (!muted) { playClick(); }
  });

  function fullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function toggleFullscreen() {
    var el = document.documentElement;
    if (!fullscreenElement()) {
      var req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) {
        try {
          var p = req.call(el);
          if (p && typeof p.catch === 'function') { p.catch(function () {}); }
        } catch (e) { /* ignore */ }
      }
    } else {
      var exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) {
        try {
          var q = exit.call(document);
          if (q && typeof q.catch === 'function') { q.catch(function () {}); }
        } catch (e) { /* ignore */ }
      }
    }
  }

  function syncFullscreen() {
    btnFull.classList.toggle('on', !!fullscreenElement());
  }

  if (!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)) {
    btnFull.style.display = 'none';
  }

  btnFull.addEventListener('click', function () {
    playClick();
    toggleFullscreen();
    window.setTimeout(syncFullscreen, 250);
  });

  document.addEventListener('fullscreenchange', function () { syncFullscreen(); resize(); });
  document.addEventListener('webkitfullscreenchange', function () { syncFullscreen(); resize(); });

  document.addEventListener('keydown', function (ev) {
    if (ev.defaultPrevented) { return; }
    var tag = ev.target && ev.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') { return; }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) { return; }

    if (ev.key === 'Escape') {
      if (!exitOverlay.hidden) { hideExit(); }
      return;
    }
    if (ev.key === 'ArrowLeft' || ev.key === 'Backspace') {
      ev.preventDefault();
      goBack();
    } else if (ev.key === 'Home') {
      ev.preventDefault();
      goHome();
    } else if (ev.key === 'f' || ev.key === 'F') {
      toggleFullscreen();
    } else if (ev.key === 'm' || ev.key === 'M') {
      muted = !muted;
      try { localStorage.setItem('skoufos.muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      applyMute();
    }
  });

  /* ------------------------------------------------------------------ */
  /* image preloading                                                    */
  /* ------------------------------------------------------------------ */

  function preloadSkins() {
    var skins = Object.create(null);
    DATA.pages.forEach(function (p) {
      p.o.forEach(function (o) { if (o.skin) { skins[o.skin] = true; } });
    });
    Object.keys(skins).forEach(function (skin) {
      ['up', 'over', 'down'].forEach(function (state) {
        var im = new Image();
        im.src = 'assets/buttons/' + skin + '/' + state + '.png';
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* boot                                                                */
  /* ------------------------------------------------------------------ */

  function boot() {
    var start = pageFromHash();
    if (!byName[start]) {
      start = 'HOME';
      try {
        window.history.replaceState(null, '', '#' + encodeURIComponent('HOME'));
      } catch (e) { /* file:// without history support */ }
    }
    render(start);
    resize();
  }

  preloadSkins();
  boot();
})();
