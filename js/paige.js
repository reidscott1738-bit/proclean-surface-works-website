/* Paige (Local Marketing Manager) content, rendered in the site's own style.
   Each placeholder carries data-paige="gallery|posts|reviews|faq" and data-src (Paige's widget URL).
   The widget HTML is fetched (Paige serves it with open CORS), parsed, and rebuilt with site classes.
   Sections start hidden and only appear once Paige has content for them. */
(function () {
  "use strict";
  if (!('fetch' in window) || !('DOMParser' in window)) return;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function txt(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function load(url) {
    return fetch(url, { credentials: 'omit' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (h) { return new DOMParser().parseFromString(h, 'text/html'); });
  }
  function reveal(el) {
    var box = el.closest('[data-paige-wrap]') || el;
    box.hidden = false;
  }

  // "pressure-washing-concrete-patio-cleaning-baton-rouge-...-<uuid>.png" -> "Pressure washing concrete patio cleaning, Baton Rouge"
  function altFromUrl(url) {
    var f = decodeURIComponent(url.split('/').pop() || '').replace(/\.[a-z]+$/i, '');
    f = f.replace(/-?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, '');
    f = f.split(/-baton-rouge/i)[0];
    f = f.replace(/[^a-z0-9-]+/gi, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
    f = f.replace(/^pro ?clean( surface works)?\s*/, '');
    if (!f) return 'Pressure washing job by Pro Clean Surface Works in Baton Rouge';
    return f.charAt(0).toUpperCase() + f.slice(1) + ', Baton Rouge';
  }

  // ---------- gallery ----------
  var dlg;
  function lightbox(src, alt) {
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.className = 'pg-lightbox';
      dlg.innerHTML = '<button type="button" class="pg-close" aria-label="Close photo">&times;</button><img alt="">';
      dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.classList.contains('pg-close')) dlg.close(); });
      document.body.appendChild(dlg);
    }
    var img = dlg.querySelector('img');
    img.src = src; img.alt = alt;
    if (dlg.showModal) dlg.showModal(); else window.open(src, '_blank', 'noopener');
  }
  function gallery(el, doc) {
    var limit = parseInt(el.getAttribute('data-limit') || '0', 10);
    var urls = [];
    doc.querySelectorAll('.image-item').forEach(function (i) {
      var u = i.getAttribute('data-image-url') || (i.querySelector('img') || {}).src;
      if (!u || /team/i.test(u) || urls.indexOf(u) > -1) return; // team photos live in the About section already
      urls.push(u);
    });
    if (limit) urls = urls.slice(0, limit);
    if (!urls.length) return;
    el.innerHTML = urls.map(function (u) {
      var a = altFromUrl(u);
      return '<button type="button" class="pg-photo" data-full="' + esc(u) + '"><img src="' + esc(u) + '" alt="' + esc(a) + '" loading="lazy" decoding="async" width="400" height="300"></button>';
    }).join('');
    el.addEventListener('click', function (e) {
      var b = e.target.closest('.pg-photo');
      if (b) lightbox(b.getAttribute('data-full'), b.querySelector('img').alt);
    });
    reveal(el);
  }

  // ---------- posts ----------
  function posts(el, doc) {
    var limit = parseInt(el.getAttribute('data-limit') || '3', 10);
    var cards = [];
    doc.querySelectorAll('.post').forEach(function (p) {
      if (cards.length >= limit) return;
      var summary = txt(p.querySelector('.post-summary'));
      if (!summary) return;
      var link = p.querySelector('a[href]');
      var date = txt(p.querySelector('.post-date'));
      // Text only: the post images are Paige-made graphics that clash with the site photos.
      cards.push('<article class="svc-card pg-post">' +
        '<div class="svc-card-body">' + (date ? '<p class="pg-date">' + esc(date) + '</p>' : '') +
        '<p class="pg-summary">' + esc(summary) + '</p>' +
        (link ? '<a class="more" href="' + esc(link.getAttribute('href')) + '" target="_blank" rel="noopener">Read on Google</a>' : '') +
        '</div></article>');
    });
    if (!cards.length) return;
    el.innerHTML = cards.join('');
    reveal(el);
  }

  // ---------- FAQs: appended to the page's own FAQ list ----------
  function faq(el, doc) {
    var list = document.querySelector('.faq-section .faq');
    if (!list) return;
    var have = {};
    list.querySelectorAll('summary').forEach(function (s) { have[txt(s).toLowerCase()] = 1; });
    var out = '';
    doc.querySelectorAll('.accordion-trigger').forEach(function (t) {
      var q = txt(t);
      var item = t.closest('.accordion-item') || t.parentElement;
      var a = txt(item && item.querySelector('.accordion-content')) || txt(t.nextElementSibling);
      if (!q || !a || have[q.toLowerCase()]) return;
      have[q.toLowerCase()] = 1;
      out += '<details><summary>' + esc(q) + '<span class="faq-x" aria-hidden="true"></span></summary><p>' + esc(a) + '</p></details>';
    });
    if (out) list.insertAdjacentHTML('beforeend', out);
  }

  // ---------- Google reviews ----------
  function reviews(el, doc) {
    if (doc.querySelector('.empty-state')) return;
    var grid = doc.querySelector('.reviews-grid');
    var items = grid ? Array.prototype.slice.call(grid.children) : [];
    var html = '';
    items.slice(0, 4).forEach(function (r) {
      var body = txt(r.querySelector('[class*="text"],[class*="comment"],[class*="content"],p'));
      var name = txt(r.querySelector('[class*="name"],[class*="author"],h3,h4,strong'));
      if (body && body.length > 8) html += '<blockquote class="review"><p>' + esc(body) + '</p>' + (name ? '<footer>' + esc(name) + ' &middot; Google review</footer>' : '') + '</blockquote>';
    });
    if (html) {
      el.innerHTML = '<div class="reviews-grid">' + html + '</div>';
    } else {
      // Unknown markup: fall back to Paige's own widget rather than show nothing.
      el.innerHTML = '<iframe src="' + esc(el.getAttribute('data-src')) + '?pageSize=3" style="width:100%;border:none;min-height:320px" title="Google reviews for Pro Clean Surface Works" loading="lazy"></iframe>';
    }
    reveal(el);
  }

  var kinds = { gallery: gallery, posts: posts, faq: faq, reviews: reviews };
  function run(el) {
    var fn = kinds[el.getAttribute('data-paige')];
    var src = el.getAttribute('data-src');
    if (!fn || !src) return;
    load(src + (el.getAttribute('data-paige') === 'reviews' ? '?pageSize=4' : '')).then(function (doc) { fn(el, doc); }).catch(function () {});
  }

  // The widget HTML is small; fetch it once the page has loaded so it never competes with the hero.
  // Photos themselves still load lazily.
  function start() { document.querySelectorAll('[data-paige]').forEach(run); }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
