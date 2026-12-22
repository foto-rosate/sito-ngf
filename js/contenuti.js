// NGF – contenuti modificabili dai soci (con Pages CMS)
// Legge i file nella cartella "data" e costruisce: calendario, news e avviso del corso.
// I dati NON vanno scritti qui: si cambiano da https://app.pagescms.org
(function () {
  var MESI = ['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'];
  var GIORNI = ['DOM','LUN','MAR','MER','GIO','VEN','SAB'];
  var TIPI = { ospite: 'Ospite', concorso: 'Concorso', club: 'Club', corso: 'Corso', uscita: 'Uscita', altro: 'Altro' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function giorno(s) { var p = String(s || '').slice(0, 10).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function carica(nome) { return fetch('data/' + nome + '.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw r; return r.json(); }); }
  function percorso(p) { return String(p || '').replace(/^\//, ''); }

  // Markdown essenziale: paragrafi, **grassetto**, *corsivo*, [link](indirizzo), elenchi con "- "
  function md(t) {
    function riga(s) {
      return esc(s)
        .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
        .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<em>$2</em>')
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, a, h) {
          var est = /^https?:/.test(h);
          return '<a href="' + h + '"' + (est ? ' target="_blank" rel="noopener"' : '') + '>' + a + '</a>';
        });
    }
    return String(t || '').replace(/\r/g, '').split(/\n{2,}/).map(function (b) {
      var r = b.split('\n');
      if (r.every(function (x) { return /^\s*[-*] /.test(x); }))
        return '<ul>' + r.map(function (x) { return '<li>' + riga(x.replace(/^\s*[-*] /, '')) + '</li>'; }).join('') + '</ul>';
      return b.trim() ? '<p>' + r.map(riga).join('<br>') + '</p>' : '';
    }).join('');
  }

  // ---- Avviso (fascia del corso) ----
  var fasce = document.querySelectorAll('.banner[data-avviso]');
  if (fasce.length) carica('avviso').then(function (a) {
    fasce.forEach(function (f) {
      if (!a.mostra) { f.hidden = true; return; }
      f.querySelector('h2').textContent = a.titolo || '';
      f.querySelector('p').textContent = a.testo || '';
      var b = f.querySelector('a.btn');
      if (a.pulsante && a.link) { b.textContent = a.pulsante; b.href = percorso(a.link); b.hidden = false; } else b.hidden = true;
      f.hidden = false;
    });
  }).catch(function () {});

  // ---- Calendario ----
  var cal = document.getElementById('calendario');
  if (cal) carica('serate').then(function (lista) {
    var oggi = new Date(); var inizio = new Date(oggi.getFullYear(), oggi.getMonth(), 1);
    lista = lista.filter(function (s) { return s.data && giorno(s.data) >= inizio; })
                 .sort(function (a, b) { return giorno(a.data) - giorno(b.data); });
    if (!lista.length) { cal.innerHTML = '<p class="muted">Il calendario delle prossime serate è in preparazione.</p>'; return; }
    var html = '', mese = '';
    lista.forEach(function (s) {
      var d = giorno(s.data), m = MESI[d.getMonth()] + ' ' + d.getFullYear();
      if (m !== mese) { if (mese) html += '</div>'; html += '<div class="cal-mese"><h3>' + m + '</h3>'; mese = m; }
      var t = TIPI[s.tipo] ? s.tipo : 'altro';
      html += '<div class="evento ' + t + '"><div class="data"><b>' + d.getDate() + '</b><span>' + GIORNI[d.getDay()] + '</span></div><div>' +
        '<div class="tipo ' + t + '">' + TIPI[t] + '</div><div class="titolo">' + esc(s.titolo) + '</div>' +
        (s.locandina ? '<a class="locandina" href="' + esc(percorso(s.locandina)) + '" target="_blank" rel="noopener">Vedi la locandina</a>' : '') +
        '</div></div>';
    });
    cal.innerHTML = html + '</div>';
  }).catch(function () { cal.innerHTML = '<p class="muted">Calendario non disponibile al momento.</p>'; });

  // ---- News ----
  var box = document.getElementById('news-lista');
  if (box) carica('news').then(function (lista) {
    lista = lista.filter(function (n) { return n.titolo; }).sort(function (a, b) { return giorno(b.data) - giorno(a.data); });
    if (!lista.length) { box.innerHTML = '<p class="news-vuoto">Nessuna notizia, per ora.</p>'; return; }
    box.innerHTML = lista.map(function (n) {
      var d = giorno(n.data);
      var h = '<article class="news"><p class="news-data"><time datetime="' + esc(n.data) + '">' + d.getDate() + ' ' + MESI[d.getMonth()].toLowerCase() + ' ' + d.getFullYear() + '</time>' +
        (n.etichetta ? '<span class="news-tag">' + esc(n.etichetta) + '</span>' : '') + '</p><h2>' + esc(n.titolo) + '</h2>' + md(n.testo);
      if (n.immagine) h += '<figure style="margin:26px 0;max-width:560px"><img src="' + esc(percorso(n.immagine)) + '" alt="' + esc(n.descrizione_immagine || n.titolo) + '" style="width:100%;height:auto;border-radius:4px" loading="lazy"></figure>';
      var det = (n.dettagli || []).filter(function (x) { return x && x.voce; });
      if (det.length) h += '<ul class="news-info">' + det.map(function (x) { return '<li><b>' + esc(x.voce) + '</b><span>' + esc(x.valore) + '</span></li>'; }).join('') + '</ul>';
      var all = (n.allegati || []).filter(function (x) { return x && x.file; });
      if (all.length) h += '<div class="news-allegati"><p class="etichetta">Allegati</p>' + all.map(function (x) {
        var est = (x.file.split('.').pop() || '').toUpperCase();
        return '<a class="btn ghost" href="' + esc(percorso(x.file)) + '" target="_blank" rel="noopener" data-peso>' + esc(x.nome || 'Scarica') + ' <small>' + esc(est) + '</small></a>';
      }).join('') + '</div>';
      return h + '</article>';
    }).join('');
    // Peso degli allegati, calcolato da solo
    box.querySelectorAll('a[data-peso]').forEach(function (a) {
      fetch(a.getAttribute('href'), { method: 'HEAD' }).then(function (r) {
        var b = +r.headers.get('content-length'); if (!b) return;
        a.querySelector('small').textContent += ' · ' + (b / 1048576).toFixed(1).replace('.', ',') + ' MB';
      }).catch(function () {});
    });
  }).catch(function () { box.innerHTML = '<p class="news-vuoto">Notizie non disponibili al momento.</p>'; });
})();
