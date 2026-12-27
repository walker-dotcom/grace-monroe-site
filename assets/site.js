/* Grace Monroe prototype: header behavior, Church Center event list, prototype forms */
(function () {
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.menu-toggle');
  var solid = header.classList.contains('solid');

  function onScroll() { if (!solid) header.classList.toggle('scrolled', window.scrollY > 40); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  toggle.addEventListener('click', function () {
    var open = header.classList.toggle('menu-open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Close' : 'Menu';
    document.documentElement.classList.toggle('menu-lock', open);
  });
  document.querySelectorAll('.has-sub > button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.parentElement.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
  });
  document.querySelectorAll('.primary a').forEach(function (a) {
    a.addEventListener('click', function () {
      header.classList.remove('menu-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.textContent = 'Menu';
      document.documentElement.classList.remove('menu-lock');
    });
  });

  /* Prototype forms do nothing yet. Production: Planning Center People forms. */
  document.querySelectorAll('form[data-prototype]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var note = f.querySelector('.form-note') || document.createElement('p');
      note.className = 'form-note';
      note.textContent = 'Prototype only: nothing was sent.';
      if (!note.parentNode) f.appendChild(note);
    });
  });

  /* ---------- Church Center event list ----------
     Toolkit: a skimmable list (not an embedded calendar); past events removed; closed
     registration noted; someone checks it weekly.
     Reads a curated, public-only feed. In production EVENTS_URL is a server-side endpoint
     that queries the Planning Center Calendar API (token stays on the server).
     The prototype reads a static sample with the same shape. */
  // Production: set <meta name="events-endpoint"> to the deployed curated feed (tools/events-worker.js).
  // Preview with design-review sample events by adding ?sample=1 to the URL.
  var metaEp = document.querySelector('meta[name="events-endpoint"]');
  var EVENTS_URL = /[?&]sample=1/.test(location.search) ? 'data/events.sample.json'
                 : ((metaEp && metaEp.content) || 'data/events.json');
  var TZ = 'America/New_York';
  var lists = document.querySelectorAll('.event-list[data-kind], .event-grid[data-kind]');
  if (!lists.length) return;

  function fmt(iso, opts) { return new Date(iso).toLocaleString('en-US', Object.assign({ timeZone: TZ }, opts)); }

  // Ongoing = repeats on a schedule (groups, classes, weekly gatherings). Upcoming = one-time dated events.
  function isOngoing(e) { return !!e.repeats; }

  // Card layout (events page): title, Date / Time / Location rows, one button.
  function card(e, kind) {
    var el = document.createElement('article');
    el.className = 'ev-card';
    var h = document.createElement('h3'); h.textContent = e.name; el.appendChild(h);
    var dl = document.createElement('dl'); dl.className = 'ev-meta';
    function row(label, value) {
      if (!value) return;
      var d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = label; dd.textContent = value; d.appendChild(dt); d.appendChild(dd); dl.appendChild(d);
    }
    var time = e.all_day ? 'All day' : fmt(e.starts_at, { hour: 'numeric', minute: '2-digit' }) + (e.ends_at ? '\u2013' + fmt(e.ends_at, { hour: 'numeric', minute: '2-digit' }) : '');
    if ('time_label' in e) time = e.time_label; // feed can override (several times, or no set time)
    if (kind === 'ongoing') { row('When:', e.repeats); row('Time:', time); }
    else { row('Date:', e.date_label || fmt(e.starts_at, { weekday: 'short', month: 'short', day: 'numeric' })); row('Time:', time); }
    el.appendChild(dl);
    var a = document.createElement('a');
    a.className = 'btn solid'; a.href = e.church_center_url || 'https://graceformonroe.churchcenter.com/calendar';
    a.textContent = e.registration === 'closed' ? 'Registration closed' : (e.registration === 'open' ? 'Register' : 'Details');
    var row2 = document.createElement('div'); row2.className = 'btn-row'; row2.appendChild(a); el.appendChild(row2);
    return el;
  }

  function render(list, events, isSample) {
    var kind = list.dataset.kind;
    var featuredOnly = list.dataset.featured === 'true';
    var limit = parseInt(list.dataset.limit || '50', 10);
    var now = Date.now();
    // Production: drop events that already happened. Sample data has fixed dates, so skip this for the prototype.
    if (!isSample) events = events.filter(function (e) { return new Date(e.ends_at || e.starts_at).getTime() >= now; });
    events = events.filter(function (e) { return (kind === 'ongoing') === isOngoing(e); });
    events = events.slice().sort(function (a, b) { return new Date(a.starts_at) - new Date(b.starts_at); });
    if (featuredOnly) events = events.filter(function (e) { return e.featured; });
    events = events.slice(0, limit);
    list.innerHTML = '';
    if (!events.length) {
      var section = list.closest('section');
      if (section && list.dataset.hideEmpty === 'true') { section.hidden = true; return; }
      var none = 'Nothing listed right now. <a href="https://graceformonroe.churchcenter.com/calendar">See the full calendar on Church Center.</a>';
      list.innerHTML = list.classList.contains('event-grid') ? '<p class="event-loading">' + none + '</p>' : '<li class="event-loading">' + none + '</li>';
      return;
    }
    var isGrid = list.classList.contains('event-grid');
    events.forEach(function (e) {
      if (isGrid) { list.appendChild(card(e, kind)); return; }
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.className = 'event';
      a.href = e.church_center_url;
      a.innerHTML =
        '<span class="event-date"><span class="m"></span><b class="d"></b></span>' +
        '<span><span class="event-name"></span><span class="event-when"></span></span>' +
        '<span class="event-go"></span>';
      var when;
      if (kind === 'ongoing') {
        a.querySelector('.m').textContent = '';
        a.querySelector('.d').textContent = fmt(e.starts_at, { weekday: 'short' });
        when = e.repeats + ' · ' + fmt(e.starts_at, { weekday: 'long', hour: 'numeric', minute: '2-digit' });
      } else {
        a.querySelector('.m').textContent = fmt(e.starts_at, { month: 'short' });
        a.querySelector('.d').textContent = fmt(e.starts_at, { day: 'numeric' });
        when = fmt(e.starts_at, { weekday: 'long', hour: 'numeric', minute: '2-digit' });
        if (e.all_day || ('time_label' in e)) {
          // Feed labels win: all-day, several times, or no set time
          when = e.date_label || fmt(e.starts_at, { weekday: 'long', month: 'short', day: 'numeric' });
          var tl = e.all_day && !('time_label' in e) ? 'All day' : e.time_label;
          if (tl) when += ' \u00b7 ' + tl;
        }
      }
      if (e.location) when += ' · ' + e.location;
      a.querySelector('.event-name').textContent = e.name;
      a.querySelector('.event-when').textContent = when;
      var go = a.querySelector('.event-go');
      if (e.registration === 'closed') { go.textContent = 'Registration closed'; go.className += ' event-closed'; }
      else if (e.registration === 'open') { go.textContent = 'Register'; }
      else { go.textContent = 'Details'; }
      li.appendChild(a);
      list.appendChild(li);
    });
  }

  fetch(EVENTS_URL, { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) { lists.forEach(function (l) { render(l, data.events, data.sample === true); }); })
    .catch(function () {
      lists.forEach(function (l) {
        var slow = 'Events are loading slowly. <a href="https://graceformonroe.churchcenter.com/calendar">See the calendar on Church Center.</a>';
        l.innerHTML = l.classList.contains('event-grid') ? '<p class="event-loading">' + slow + '</p>' : '<li class="event-loading">' + slow + '</li>';
      });
    });

})();

/* No single-word last lines: glue the last two words of any wrapped text block. */
(function () {
  var SEL = "p, li, h1, h2, h3, h4, summary, dd, figcaption, blockquote, .btn, .lede, .eyebrow";
  function texts(el) {
    var out = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) if (n.nodeValue.trim()) out.push(n);
    return out;
  }
  function fix(el) {
    var tn = texts(el);
    if (!tn.length || el.querySelector("br")) return;
    var tops = [];
    tn.forEach(function (t) {
      var re = /\S+/g, m;
      while ((m = re.exec(t.nodeValue))) {
        var r = document.createRange();
        r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length);
        var c = r.getClientRects()[0];
        if (c && c.width) tops.push(Math.round(c.top));
      }
    });
    if (tops.length < 3) return;
    var max = Math.max.apply(null, tops), min = Math.min.apply(null, tops);
    if (max === min) return;
    var count = tops.filter(function (x) { return x === max; }).length;
    if (count !== 1) return;
    var t = tn[tn.length - 1], s = t.nodeValue;
    var i = s.replace(/\s+$/, "").lastIndexOf(" ");
    if (i > 0) t.nodeValue = s.slice(0, i) + " " + s.slice(i + 1);
  }
  function run() { document.querySelectorAll(SEL).forEach(fix); }
  var timer;
  function later() { clearTimeout(timer); timer = setTimeout(run, 150); }
  window.addEventListener("load", later);
  window.addEventListener("resize", later);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  later();
})();

/* Open the accordion named in the link (next-steps.html#rooted, #growing, #fruitful). */
(function () {
  function openFromHash() {
    var id = decodeURIComponent((location.hash || '').slice(1));
    if (!id) return;
    var d = document.getElementById(id);
    if (!d || d.tagName !== 'DETAILS') return;
    document.querySelectorAll('.faq.pathway details').forEach(function (x) { if (x !== d) x.open = false; });
    d.open = true;
    d.scrollIntoView({ block: 'start' });
  }
  window.addEventListener('load', openFromHash);
  window.addEventListener('hashchange', openFromHash);
})();

/* ---------- Motion: runs on every page (not only pages with an events list) ---------- */
(function () {
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm) return;
  var ease = 'cubic-bezier(.16,1,.3,1)';

  /* 1. Scroll reveal: sections rise softly into place, siblings arrive one after another. */
  var revealSel = '.cluster, .band-head, .three > div, .pillars > div, .story-tiles figure, .people > *, .elders > *, .event-list, .faq, .prose, .notes, .collage .photo, .split > .media, .contacts > li, .missions-split > *, .story-feature .wrap > *, .path-feature .wrap > *';
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        el.classList.add('in');
        io.unobserve(el);
        // once it has landed, hand the element back to normal CSS (so hover states are not delayed)
        setTimeout(function () { el.classList.remove('reveal', 'in'); el.style.removeProperty('--d'); }, 1700);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
    document.querySelectorAll(revealSel).forEach(function (el) {
      if (el.closest('.hero') || el.closest('.page-hero')) return;
      var idx = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty('--d', (Math.min(idx, 5) * 0.09).toFixed(2) + 's');
      el.classList.add('reveal');
      io.observe(el);
    });
  }

  /* 2. Accordions glide open and closed. */
  document.querySelectorAll('.faq details').forEach(function (d) {
    var s = d.querySelector('summary'), a = d.querySelector('.a');
    if (!s || !a) return;
    s.addEventListener('click', function (e) {
      e.preventDefault();
      if (d.dataset.busy) return;
      d.dataset.busy = '1';
      var opening = !d.open;
      if (opening) d.open = true;
      var h = a.scrollHeight;
      a.style.overflow = 'hidden';
      a.style.height = opening ? '0px' : h + 'px';
      a.style.opacity = opening ? '0' : '1';
      a.style.transition = 'height .55s ' + ease + ', opacity .45s ' + ease;
      requestAnimationFrame(function () {
        a.style.height = opening ? h + 'px' : '0px';
        a.style.opacity = opening ? '1' : '0';
      });
      setTimeout(function () {
        if (!opening) d.open = false;
        a.style.cssText = '';
        delete d.dataset.busy;
      }, 580);
    });
  });

  /* 3. Hero photo drifts slower than the page (parallax), only while the hero is on screen. */
  var heroPhoto = document.querySelector('.page-hero.has-photo .photo, .hero .photo');
  if (heroPhoto) {
    var hero = heroPhoto.parentElement, ticking = false;
    var frame = function () {
      ticking = false;
      var y = window.scrollY, h = hero.offsetHeight;
      if (y > h) return;
      heroPhoto.style.transform = 'translate3d(0,' + Math.min(y * 0.22, 90).toFixed(1) + 'px,0)';
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
    frame();
  }

  /* 4. Page changes fade out before the next page fades in (no hard cut). */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    var u;
    try { u = new URL(a.href, location.href); } catch (err) { return; }
    if (u.origin !== location.origin || u.protocol.indexOf('http') !== 0) return;
    if (u.pathname === location.pathname && u.search === location.search) return; // same page / #hash: smooth scroll handles it
    e.preventDefault();
    document.body.classList.add('leaving');
    setTimeout(function () { location.href = a.href; }, 260);
  });
  window.addEventListener('pageshow', function () { document.body.classList.remove('leaving'); });
})();

/* Latest message: if a feed address is set in <meta name="latest-message-endpoint">, swap in the newest
   Sunday message from YouTube (title, date, video, link). If it is empty or unreachable, the message
   already written into the page stays, so the page never breaks. */
(function () {
  var meta = document.querySelector('meta[name="latest-message-endpoint"]');
  var url = meta && meta.content;
  var frame = document.querySelector('iframe[data-latest="video"]');
  if (!url || !frame) return;
  fetch(url, { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (m) {
      if (!m || !m.id || /[^\w-]/.test(m.id)) return;
      var d = m.date ? new Date(m.date + 'T12:00:00') : null;
      var pretty = d && !isNaN(d) ? ('0' + (d.getMonth() + 1)).slice(-2) + '/' + ('0' + d.getDate()).slice(-2) + '/' + String(d.getFullYear()).slice(-2) : '';
      var t = document.querySelector('[data-latest="title"]'), dt = document.querySelector('[data-latest="date"]'), a = document.querySelector('[data-latest="link"]');
      if (frame.src.indexOf(m.id) === -1) {
        frame.src = 'https://www.youtube-nocookie.com/embed/' + m.id + '?modestbranding=1&rel=0&iv_load_policy=3';
        frame.title = (m.title || 'Latest message') + ', Grace Monroe';
      }
      if (t && m.title) t.textContent = m.title;
      if (dt && pretty) dt.textContent = pretty;
      if (a) a.href = 'https://www.youtube.com/watch?v=' + m.id;
    })
    .catch(function () { /* keep the message already on the page */ });
})();
