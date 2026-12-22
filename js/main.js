// NGF – script del sito
(function () {
  // Menu mobile
  var t = document.querySelector('.menu-toggle'), n = document.getElementById('nav');
  if (t && n) t.addEventListener('click', function () {
    var o = n.classList.toggle('open'); t.setAttribute('aria-expanded', o);
  });

  var box = document.getElementById('galleria');
  if (!box) return;

  // Le foto sono elencate in data/galleria.json (si modificano da Pages CMS).
  // Online le miniature e le foto ingrandite vengono ridimensionate da Netlify,
  // così anche una foto grande caricata dai soci si apre in fretta.
  var online = /^https?:$/.test(location.protocol);
  function src(p, w) {
    p = '/' + String(p || '').replace(/^\//, '');
    return online ? '/.netlify/images?url=' + encodeURIComponent(p) + '&w=' + w : p.slice(1);
  }

  var lb = document.querySelector('.lb'), lista = [], idx = 0, dati = [];

  function apri(i) {
    idx = (i + lista.length) % lista.length;
    var d = lista[idx], im = lb.querySelector('img');
    im.onerror = function () { im.onerror = null; im.src = d.foto.replace(/^\//, ''); };
    im.src = src(d.foto, 1800);
    im.alt = (d.titolo || 'Foto') + ' – ' + d.autore;
    lb.querySelector('p').textContent = (d.titolo ? '«' + d.titolo + '» · ' : '') + 'foto di ' + d.autore;
    lb.classList.add('open'); lb.querySelector('.chiudi').focus();
  }
  if (lb) {
    lb.querySelector('.chiudi').onclick = function () { lb.classList.remove('open'); };
    lb.querySelector('.prec').onclick = function () { apri(idx - 1); };
    lb.querySelector('.succ').onclick = function () { apri(idx + 1); };
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.classList.remove('open'); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') lb.classList.remove('open');
      if (e.key === 'ArrowLeft') apri(idx - 1);
      if (e.key === 'ArrowRight') apri(idx + 1);
    });
  }

  function disegna(a) {
    lista = dati.filter(function (d) { return a === 'Tutti' || d.autore === a; });
    box.innerHTML = '';
    lista.forEach(function (d, i) {
      var fig = document.createElement('figure');
      var b = document.createElement('button'); b.type = 'button';
      b.setAttribute('aria-label', 'Ingrandisci: ' + (d.titolo || 'foto') + ' di ' + d.autore);
      var img = document.createElement('img');
      img.onerror = function () { img.onerror = null; img.src = d.foto.replace(/^\//, ''); };
      img.src = src(d.foto, 700); img.loading = 'lazy'; img.alt = (d.titolo || 'Foto') + ' – ' + d.autore;
      if (d.w && d.h) { img.width = d.w; img.height = d.h; }
      b.appendChild(img); b.onclick = function () { apri(i); };
      var cap = document.createElement('figcaption');
      cap.textContent = (d.titolo ? d.titolo + ' · ' : '') + d.autore;
      fig.appendChild(b); fig.appendChild(cap); box.appendChild(fig);
    });
  }

  fetch('data/galleria.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (arr) {
    dati = arr.filter(function (d) { return d && d.foto; }).map(function (d) { d.autore = (d.autore || '').trim() || 'NGF'; return d; });
    var autori = [];
    dati.forEach(function (d) { if (autori.indexOf(d.autore) < 0) autori.push(d.autore); });
    var filtri = document.getElementById('filtri');
    ['Tutti'].concat(autori).forEach(function (a) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = a; b.setAttribute('aria-pressed', a === 'Tutti');
      b.onclick = function () {
        filtri.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
        disegna(a);
      };
      filtri.appendChild(b);
    });
    var dalHash = decodeURIComponent(location.hash.slice(1)).replace(/-/g, ' ');
    var b0 = Array.prototype.find.call(filtri.querySelectorAll('button'), function (x) { return x.textContent === dalHash; });
    if (b0) b0.click(); else disegna('Tutti');
  }).catch(function () { box.innerHTML = '<p class="muted">Galleria non disponibile al momento.</p>'; });
})();
