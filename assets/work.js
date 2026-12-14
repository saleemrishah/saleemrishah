/* ============================================================
   Saleem Rishah — Work renderer + project modal
   Builds sections and cards, opens the project detail modal.
   No need to edit this file when adding a project; the CMS handles content.
   ============================================================ */
(function () {
  var mount = document.getElementById('work-sections');
  if (!mount) return;

  fetch('data/work.json').then(response => response.json()).then(init).catch(error => {
    mount.textContent = document.documentElement.lang === 'en' ? 'Could not load projects.' : 'Projekte konnten nicht geladen werden.';
    console.error(error);
  });

  function init(DATA) {
    if (!DATA || !DATA.sections) return;

  /* Bilingual text: print both, CSS hides one based on html.de/.en */
  function bi(obj) {
    if (obj == null) return '';
    if (typeof obj === 'string') return obj;
    var de = obj.de != null ? obj.de : '';
    var en = obj.en != null ? obj.en : de;
    return '<span class="only-de">' + de + '</span><span class="only-en">' + en + '</span>';
  }

  function chipsHTML(arr) {
    if (!arr || !arr.length) return '';
    return '<div class="chips">' +
      arr.map(function (c) { return '<span class="chip">' + c + '</span>'; }).join('') +
      '</div>';
  }

  /* Image path: if it has a slash or http use as-is, else prefix assets/ */
  function img(src) {
    if (!src) return 'assets/og-cover.jpg';
    if (src.indexOf('http') === 0 || src.indexOf('/') !== -1) return src;
    return 'assets/' + src;
  }

  /* Index of all items by id for quick modal open */
  var byId = {};

  /* ---------- Build sections and cards ---------- */
  var html = '';
  DATA.sections.forEach(function (sec, si) {
    if (!sec.items || !sec.items.length) return;
    html += '<section class="work-section"' + (sec.id ? ' id="' + sec.id + '"' : '') +
            (si > 0 ? ' style="padding-top:0"' : '') + '>';
    html += '<div class="wrap">';
    html += '<p class="tc">' + bi(sec.eyebrow) + '</p>';
    html += '<h2>' + bi(sec.title) + '</h2>';
    if (sec.intro) html += '<p class="lead" style="margin-bottom:8px">' + bi(sec.intro) + '</p>';

    html += '<div class="work-grid">';
    sec.items.forEach(function (it) {
      byId[it.id] = it;
      var hasVideo = !!it.video;
      html += '<button class="work-card reveal" type="button" data-work="' + it.id + '">';
      html += '<span class="wc-media">';
      html += '<img src="' + img(it.cover) + '" alt="" loading="lazy">';
      if (hasVideo) html += '<span class="wc-play" aria-hidden="true">▶</span>';
      html += '</span>';
      html += '<span class="pad">';
      html += '<span class="wc-title">' + bi(it.title) + '</span>';
      html += '<span class="wc-sum">' + bi(it.summary) + '</span>';

      html += '<span class="wc-more"><span data-de="Projekt ansehen" data-en="View project">Projekt ansehen</span> →</span>';
      html += '</span>';
      html += '</button>';
    });
    html += '</div></div></section>';
  });
  mount.innerHTML = html;
  if (window.__observeReveal) window.__observeReveal(mount);
  if (window.__applyLangAgain) window.__applyLangAgain();

  /* ---------- Aspect-ratio / width helpers ---------- */
  function arClass(ar) {
    if (!ar || ar === '16:9') return '';
    return ' wm-ar-' + ar.replace(':', '-');
  }
  function wClass(w) {
    if (!w || w === 'full') return '';
    return ' wm-w-' + w;
  }

  /* ---------- Modal content for one item ---------- */
  function videoHTML(it) {
    if (!it.video) return '';
    var src = it.video;
    var cls = 'wm-video' + arClass(it.aspect_ratio) + wClass(it.media_width);
    if (/\.mp4($|\?)/i.test(src) || src.indexOf('http') !== 0 || src.indexOf('/') === 0) {
      return '<div class="' + cls + '"><video controls preload="metadata"' +
        (it.cover ? ' poster="' + img(it.cover) + '"' : '') + ' src="' + src + '"></video></div>';
    }
    var isIg = src.indexOf('instagram.com/reel') !== -1;
    if (isIg) {
      return '<div class="ig-clip"><iframe class="ig-frame" src="' + src +
        '" title="Video" scrolling="no" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>';
    }
    return '<div class="' + cls + '"><iframe src="' + src +
      '" title="Video" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>';
  }

  var cmpIdSeq = 0;
  function compareHTML(it) {
    if (!it.compare) return '';
    var c = it.compare;
    var uid = 'cmp-' + (++cmpIdSeq);
    var labelBefore = '<span class="only-de">' + c.label_before_de + '</span><span class="only-en">' + c.label_before_en + '</span>';
    var labelAfter = '<span class="only-de">' + c.label_after_de + '</span><span class="only-en">' + c.label_after_en + '</span>';
    var html = '<div class="wm-compare" id="' + uid + '" data-compare>' +
      '<img class="wm-cmp-before" src="' + img(c.before) + '" alt="">' +
      '<img class="wm-cmp-after" src="' + img(c.after) + '" alt="">' +
      '<span class="wm-cmp-tag wm-cmp-tag--before">' + labelBefore + '</span>' +
      '<span class="wm-cmp-tag wm-cmp-tag--after">' + labelAfter + '</span>' +
      '<div class="wm-cmp-handle" data-cmp-handle>' +
        '<div class="wm-cmp-line"></div>' +
        '<div class="wm-cmp-grip">↔</div>' +
      '</div>' +
    '</div>';
    if (c.caption_de || c.caption_en) {
      html += '<p class="wm-cmp-caption">' + bi({ de: c.caption_de, en: c.caption_en }) + '</p>';
    }
    return html;
  }

  function galleryHTML(it) {
    if (!it.gallery || !it.gallery.length) return '';
    return '<div class="wm-gallery">' +
      it.gallery.map(function (g) {
        var src = typeof g === 'string' ? g : g.src;
        var ar  = typeof g === 'object' ? (g.ar || 'auto') : 'auto';
        var sz  = typeof g === 'object' ? (g.size || '1') : '1';
        return '<div class="wm-gi" data-ar="' + ar + '" data-size="' + sz + '">' +
          '<img src="' + img(src) + '" alt="" loading="lazy">' +
          '</div>';
      }).join('') + '</div>';
  }

  function tracksHTML(it) {
    if (!it.tracks || !it.tracks.length) return '';
    var t = '<h3 class="process-heading" tabindex="-1">' + bi({de:'So habe ich das Projekt umgesetzt',en:'How I made it'}) + '</h3><div class="pipeline wm-pipeline">';
    it.tracks.forEach(function (tr,index) {
      t += '<div class="track">';
      t += '<p class="t-id">' + (it.id === 'print-editorial' ? tr.id : 'Track ' + String(index+1).padStart(2,'0')) + '</p>';
      t += '<h4>' + bi(tr.title) + '</h4>';
      if (tr.text) t += '<p>' + bi(tr.text) + '</p>';
      t += chipsHTML(tr.chips);
      t += '</div>';
    });
    t += '</div>';
    return t;
  }

  function linkHTML(it) {
    if (!it.link || !it.link.url) return '';
    var label = '<span class="only-de">' + (it.link.label_de || it.link.url) + '</span>' +
                '<span class="only-en">' + (it.link.label_en || it.link.label_de || it.link.url) + '</span>';
    return '<div class="btn-row"><a class="btn btn-primary" href="' + it.link.url +
           '" target="_blank" rel="noopener">' + label + '</a></div>';
  }

  function buildModal(it) {
    var h = '';

    h += '<h2 id="wm-title-inner">' + bi(it.title) + '</h2>';
    if (it.summary) h += '<p class="lead">' + bi(it.summary) + '</p>';
    h += '<div class="case-actions">';
    if (it.video) h += '<button type="button" class="btn btn-primary" data-watch>▶ ' + bi({de:'Video ansehen',en:'Watch video'}) + '</button>';
    if (it.tracks?.length) h += '<button type="button" class="btn btn-ghost" data-process>' + bi({de:'Zum Produktionsablauf',en:'View production process'}) + ' ↓</button>';
    h += '</div><div class="case-player"></div>';
    if (!it.video && !it.compare && it.cover) {
      var coverCls = 'wm-cover' + arClass(it.aspect_ratio) + wClass(it.media_width);
      h += '<div class="' + coverCls + '"><img src="' + img(it.cover) + '" alt=""></div>';
    }
    h += compareHTML(it);
    if (it.video && !it.gallery?.length) h += '<div class="wm-cover"><img src="' + img(it.cover) + '" alt=""></div>';

    if (it.body) h += '<div class="wm-text">' + bi(it.body) + '</div>';
    h += chipsHTML(it.chips);

    h += galleryHTML(it);
    h += linkHTML(it);
    h += tracksHTML(it);
    return h;
  }

  /* ---------- open/close modal ---------- */
  var modal = document.getElementById('work-modal');
  var modalBody = document.getElementById('wm-body');
  var lastFocus = null;

  function syncLang() {
    /* After filling modal, re-apply language to new data-en elements */
    var lang = document.documentElement.classList.contains('en') ? 'en' : 'de';
    modalBody.querySelectorAll('[data-en]').forEach(function (el) {
      if (!el.hasAttribute('data-de')) el.setAttribute('data-de', el.innerHTML);
      el.innerHTML = el.getAttribute(lang === 'en' ? 'data-en' : 'data-de');
    });
  }

  /* ---------- before/after compare slider drag logic ---------- */
  function initCompareSliders(root) {
    var boxes = root.querySelectorAll('[data-compare]');
    boxes.forEach(function (box) {
      var after = box.querySelector('.wm-cmp-after');
      var handle = box.querySelector('[data-cmp-handle]');
      if (!after || !handle) return;
      var dragging = false;
      handle.tabIndex = 0;
      handle.setAttribute('role','slider');
      handle.setAttribute('aria-label',document.documentElement.lang === 'de' ? 'Anteil Farbkorrektur' : 'Graded portion');
      handle.addEventListener('keydown', function(e) {
        const current = Number(handle.getAttribute('aria-valuenow'));
        const value = {ArrowLeft:current-5,ArrowDown:current-5,ArrowRight:current+5,ArrowUp:current+5,Home:0,End:100}[e.key];
        if (typeof value !== 'number') return;
        e.preventDefault();
        setPct(value);
      });

      function setPct(pct) {
        pct = Math.max(0, Math.min(100, pct));
        handle.setAttribute('aria-valuenow',Math.round(pct));
        after.style.clipPath = 'inset(0 ' + (100 - pct) + '% 0 0)';
        handle.style.left = pct + '%';
      }

      function pctFromEvent(clientX) {
        var rect = box.getBoundingClientRect();
        return ((clientX - rect.left) / rect.width) * 100;
      }

      function onMove(e) {
        if (!dragging) return;
        var clientX = e.touches ? e.touches[0].clientX : e.clientX;
        setPct(pctFromEvent(clientX));
      }
      function onUp() {
        dragging = false;
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        document.removeEventListener('touchmove', onMove);
        document.removeEventListener('touchend', onUp);
      }
      function onDown(e) {
        dragging = true;
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
        document.addEventListener('touchmove', onMove, { passive: true });
        document.addEventListener('touchend', onUp);
        e.preventDefault();
      }
      handle.addEventListener('mousedown', onDown);
      handle.addEventListener('touchstart', onDown, { passive: false });
      /* clicking/tapping anywhere on the image jumps the slider there too */
      box.addEventListener('click', function (e) {
        if (e.target === handle || handle.contains(e.target)) return;
        setPct(pctFromEvent(e.clientX));
      });
      setPct(50);
    });
  }

  function openWork(id) {
    var it = byId[id];
    if (!it) return;
    modalBody.innerHTML = buildModal(it);
    syncLang();
    const lang = document.documentElement.lang;
    const title = it.title[lang];
    const labels = {
      'julia-kallas': [
        ['Porträt im Seitenlicht','Portrait in side light'],
        ['Julia mit einer Tasse in der Küche','Julia holding a cup in the kitchen'],
        ['Gesichtsansichten und Posen als Referenz','Reference angles and poses'],
        ['Instagram Insights zur Kontoaktivität','Instagram Insights showing account activity']
      ],
      'cheetos-chips': [
        ['Pizza-Verpackung','Pizza pack'],['Übersicht der Serie','Packaging line-up'],
        ['Teuflisch scharf','Spicy pack'],['Zwiebel','Onion pack']
      ],
      'passion-cafe': [['Logo und Wortmarke auf zwei Kaffeebechern','Mark and lettering on two coffee cups']],
      'print-editorial': [['Titelseite mit Fotocollage','Cover with a photo collage']],
      'zahlen-gmbh': [['Infoblatt im Überblick','Information sheet overview'],['Seiten mit Diagrammen','Pages with charts']]
    };
    modalBody.querySelectorAll('img,iframe').forEach((el,i) => {
      if (el.tagName === 'IFRAME') el.title = title;
      else if (it.compare) el.alt = it.compare[(i ? 'label_after_' : 'label_before_') + lang];
      else {
        const description = labels[it.id]?.[i]?.[Number(lang === 'en')];
        el.alt = title + ' · ' + (description || (lang === 'en' ? 'Project view ' : 'Projektansicht ') + (i+1));
      }
    });
    if (it.id === 'zahlen-gmbh' && lang === 'en') modalBody.querySelector('.btn').textContent = 'View PDF';
    document.querySelectorAll('main,header,footer').forEach(el => el.inert = true);
    initCompareSliders(modalBody);
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    lastFocus = document.activeElement;
    var closeBtn = modal.querySelector('.wm-close');
    if (closeBtn) closeBtn.focus();
    modal.querySelector('.wm-panel').scrollTop = 0;
    modalBody.querySelector('[data-process]')?.addEventListener('click', () => {
      const heading = modalBody.querySelector('.process-heading');
      heading.focus({preventScroll:true});
      heading.scrollIntoView({block:'start'});
    });
    modalBody.querySelector('[data-watch]')?.addEventListener('click', e => {
      const player = modalBody.querySelector('.case-player');
      player.innerHTML = videoHTML(it);
      const media = player.querySelector('iframe,video');
      media.title = title;
      e.currentTarget.hidden = true;
      player.tabIndex = -1;
      player.focus({preventScroll:true});
      player.scrollIntoView({block:'nearest'});
    });
  }

  function closeWork(navigating) {
    document.querySelectorAll('main,header,footer').forEach(el => el.inert = false);
    modal.hidden = true;
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    modalBody.innerHTML = '';
    if (!navigating && Object.hasOwn(byId,location.hash.slice(1))) history.replaceState(null,'',location.pathname+location.search);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  const filters = document.querySelector('.filters');
  function filterWork() {
    const url = new URL(location.href);
    const hash = url.hash.slice(1);
    const legacy = {football:'video',motion:'video',brand:'design',ai:'video'};
    const key = url.searchParams.get('track') || hash;
    const requested = legacy[key] || key;
    const track = DATA.sections.some(s => s.id === requested) ? requested : 'all';
    filters.querySelectorAll('a').forEach(link => {
      if (link.dataset.track === track) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    for (const section of mount.children) section.hidden = track !== 'all' && track !== section.id;
    window.dispatchEvent(new Event('trackchange'));
    if (!modal.hidden) closeWork(true);
    const target = document.getElementById(legacy[hash] || hash);
    if (target && mount.contains(target)) target.scrollIntoView();
    if (Object.hasOwn(byId,hash)) openWork(hash);
  }
  filters.addEventListener('click',e => {
    const link = e.target.closest('a');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    history.pushState(null,'',link.href);
    filterWork();
  });
  window.addEventListener('popstate',filterWork);
  filterWork();

  mount.addEventListener('click', function (e) {
    var card = e.target.closest('[data-work]');
    if (card) openWork(card.getAttribute('data-work'));
  });

  modal.addEventListener('click', function (e) {
    if (e.target.hasAttribute('data-close')) closeWork();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !modal.hidden) closeWork();
  });

  /* If user switches language while modal open, re-sync */
  document.querySelectorAll('.lang-switch button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!modal.hidden) setTimeout(syncLang, 0);
    });
  });
  } /* end init */


})();
