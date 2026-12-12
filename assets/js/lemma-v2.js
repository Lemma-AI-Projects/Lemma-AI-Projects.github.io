/* LEMMA WEB v2 — 揭示 / 导航状态 / Hero 倾斜 / 时间轴 / 磁吸
 * 设计依据：Lemma AI 官网重构计划（2026-12）
 * 所有效果都尊重 prefers-reduced-motion。
 */
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* ── 滚动揭示 ───────────────────────────────────────────────────── */
  var reveals = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window) || reduced) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); ro.unobserve(e.target); }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) { ro.observe(el); });
  }

  /* ── 导航：滚过首屏后加毛玻璃 ───────────────────────────────────── */
  var nav = document.querySelector('.site-nav');
  if (nav) {
    var onScroll = function () {
      nav.classList.toggle('is-stuck', window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ── Hero 水印：跟随鼠标做极轻的位移，制造纵深 ─────────────────── */
  var mark = document.querySelector('.hero__mark');
  if (mark && fine && !reduced) {
    var mraf = false, mx = 0, my = 0;
    window.addEventListener('mousemove', function (e) {
      var cx = window.innerWidth / 2, cy = window.innerHeight / 2;
      mx = Math.max(-14, Math.min(14, (e.clientX - cx) / cx * 12));
      my = Math.max(-10, Math.min(10, (e.clientY - cy) / cy * 8));
      if (!mraf) {
        mraf = true;
        requestAnimationFrame(function () {
          mark.style.transform = 'translate(' + mx.toFixed(1) + 'px,' + (my - 0).toFixed(1) + 'px) translateY(-50%)';
          mraf = false;
        });
      }
    }, { passive: true });
  }

  /* ── 学习空间时间轴：滚到哪一步，哪一步亮 ───────────────────────── */
  var steps = document.querySelectorAll('.story__step');
  if (steps.length) {
    if (!('IntersectionObserver' in window)) {
      steps.forEach(function (s) { s.classList.add('is-live'); });
    } else {
      var so = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          e.target.classList.toggle('is-live', e.isIntersecting);
        });
      }, { rootMargin: '-32% 0px -40% 0px', threshold: 0 });
      steps.forEach(function (s) { so.observe(s); });
    }
  }

  /* ── 磁吸按钮 ───────────────────────────────────────────────────── */
  if (fine && !reduced) {
    document.querySelectorAll('.magnetic').forEach(function (el) {
      var inner = el.querySelector('.btn');
      if (!inner) return;
      var raf = false;
      el.addEventListener('mousemove', function (e) {
        var b = el.getBoundingClientRect();
        var tx = Math.max(-6, Math.min(6, (e.clientX - (b.left + b.width / 2)) * 0.16));
        var ty = Math.max(-5, Math.min(5, (e.clientY - (b.top + b.height / 2)) * 0.22));
        if (!raf) {
          raf = true;
          requestAnimationFrame(function () {
            inner.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px)';
            raf = false;
          });
        }
      });
      el.addEventListener('mouseleave', function () { inner.style.transform = ''; });
    });
  }

  /* ── 短片：进视口才加载，静音循环，可开声 ───────────────────────── */
  var filmFrame = document.querySelector('[data-film]');
  if (filmFrame) {
    var filmVideo = filmFrame.querySelector('video');
    var soundBtn = filmFrame.querySelector('[data-film-sound]');
    var playBtn = filmFrame.querySelector('[data-film-play]');
    var soundLabel = filmFrame.querySelector('[data-film-label]');
    var filmSrc = filmVideo && filmVideo.getAttribute('data-src');
    var filmLoaded = false;
    var filmFailed = false;

    var setLabel = function (muted) {
      if (!soundLabel || !soundBtn) return;
      var t = soundBtn.getAttribute(muted ? 'data-label-off' : 'data-label-on');
      if (t) soundLabel.textContent = t;
    };
    var loadFilm = function () {
      if (filmLoaded || filmFailed || !filmVideo || !filmSrc) return;
      filmLoaded = true;
      filmVideo.src = filmSrc;
    };
    var playFilm = function () {
      if (!filmVideo || filmFailed) return;
      loadFilm();
      var p = filmVideo.play();
      if (p && p.catch) p.catch(function () {});
    };
    var setSound = function (on) {
      if (!filmVideo || filmFailed) return;
      filmVideo.muted = !on;
      filmFrame.classList.toggle('is-sound', on);
      if (soundBtn) soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      setLabel(!on);
    };
    var failToPoster = function () {
      filmFailed = true;
      filmFrame.classList.add('is-failed');
      var img = document.createElement('img');
      img.className = 'film__video';
      img.src = filmVideo.getAttribute('poster') || '';
      img.alt = filmVideo.getAttribute('aria-label') || '';
      filmVideo.parentNode.insertBefore(img, filmVideo);
      filmVideo.remove();
      filmVideo = null;
    };

    if (filmVideo) filmVideo.addEventListener('error', failToPoster);

    if (reduced) {
      filmFrame.classList.add('is-static');
      if (playBtn) playBtn.addEventListener('click', function () {
        filmFrame.classList.remove('is-static');
        setSound(true);
        playFilm();
      });
    } else if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) playFilm();
          else if (filmLoaded && filmVideo) filmVideo.pause();
        });
      }, { threshold: 0.22 }).observe(filmFrame);
    } else {
      playFilm();
    }

    if (soundBtn) soundBtn.addEventListener('click', function () {
      if (!filmVideo) return;
      setSound(!!filmVideo.muted);
      if (filmVideo.paused) playFilm();
    });
  }

  /* ── 文档页内语言切换（whylemma）────────────────────────────────── */
  var langBtns = document.querySelectorAll('.lang-toggle button');
  if (langBtns.length) {
    langBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var lang = btn.getAttribute('data-lang');
        document.documentElement.classList.remove('lang-en','lang-zh');
        document.documentElement.classList.add('lang-' + lang);
        document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
        langBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        try { localStorage.setItem('lemma-lang', lang); } catch (err) {}
      });
    });
  }
})();
