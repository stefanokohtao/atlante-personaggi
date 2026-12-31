/* La parte per la scuola: percorsi guidati, quiz sulla mappa, attività. Nessun dato degli studenti viene raccolto o inviato. */
var Scuola = (function () {
  'use strict';
  var A = Logica, t = Lingue.t, E = A.sicuro, g = function () { return document.getElementById('guida'); }, per = null, n = 0, qz = null;
  function i() { return Lingue.i(); }
  function apri() {
    var s = App.stato(), c = ['#6a4fa8', '#1b8a72', '#b07a1e', '#1f7a96', '#a63a2b', '#2c52a3'];
    App.foglio('<h2>' + E(t('scuola')) + '</h2><p class="intro">' + E(t('sc_intro')) + '</p><p><button class="pieno" data-sala>★ ' + E(t('gi_b')) + '</button></p><h3>' + E(t('percorsi')) + '</h3><div class="percorsi">' + s.PERC.map(function (p, k) { return '<button class="percorso" data-per="' + k + '" style="--c:' + c[k % 6] + '"><strong>' + E(p.n[i()]) + '</strong><span>' + E(t('tappe', { n: p.t.length })) + '</span></button>'; }).join('') + '</div><h3>' + E(t('quiz')) + '</h3><p>' + E(t('quiz_i')) + '</p><div class="quizb">' + ['facile', 'medio', 'diff'].map(function (x, k) { return '<button class="pieno" data-qz="' + k + '">' + E(t(x)) + '</button>'; }).join('') + '</div><h3>' + E(t('cl_t')) + '</h3><p>' + E(t('cl_breve')) + '</p><p><button class="pieno" data-cl="ins">' + E(t('cl_t')) + '</button></p><h3>' + E(t('attiv')) + '</h3><div class="attivita">' + ['a1', 'a2', 'a3'].map(function (a) { return '<div><b>' + E(t(a + 't')) + '</b>' + E(t(a)) + '</div>'; }).join('') + '</div>');
  }
  function mostra(h) { g().innerHTML = h; g().hidden = false; }
  function basta() { per = null; qz = null; g().hidden = true; App.tocco(null); }
  /* ----- percorsi ----- */
  /* fonte aperta della tappa (strumenti/testi/percorsi_fonti.txt, controllata da strumenti/controlla_percorsi.py) e collegamento diretto #percorso=<id> */
  function fonte(f) { return f && /^https:\/\//.test(f[1]) ? '<p class="piccolo per-fonte">' + E(t('fonte_t')) + (/^fr/i.test(document.documentElement.lang || '') ? '\u00a0: ' : ': ') + '<a href="' + E(f[1]) + '" target="_blank" rel="noopener">' + E(f[0]) + '</a> · <button type="button" class="testo" data-pl>' + E(t('copia')) + '</button></p>' : ''; }
  function link() { return location.href.split('#')[0] + '#percorso=' + encodeURIComponent(App.stato().PERC[per].id); }
  function daLink(h) {
    var m = String(h || '').match(/[#&]percorso=([^&]+)/); if (!m) return false;
    var id; try { id = decodeURIComponent(m[1]); } catch (e) { return false; }
    var k = App.stato().PERC.findIndex(function (p) { return p.id === id; }); if (k < 0) return false;
    qz = null; App.tocco(null); per = k; n = 0; App.chiudiFoglio(); tappa(true); return true;
  }
  function tappa(volo) {
    var p = App.stato().PERC[per], x = p.t[n], ult = n === p.t.length;
    if (ult) mostra('<strong>' + E(t('domanda')) + '</strong><p>' + E(p.d[i()]) + '</p><div class="piedi"><span>' + E(p.n[i()]) + '</span><button class="vuoto" data-g="-1">' + E(t('indietro')) + '</button><button class="pieno" data-g="0">' + E(t('fine')) + '</button></div>');
    else {
      if (volo) App.apri(x[0]);
      mostra('<strong>' + E(App.nome(App.stato().perId[x[0]])) + '</strong><p>' + E(x[1 + i()]) + '</p>' + fonte(p.f && p.f[n]) + '<div class="piedi"><span>' + E(p.n[i()]) + ' · ' + (n + 1) + '/' + p.t.length + '</span>' + (n ? '<button class="vuoto" data-g="-1">' + E(t('indietro')) + '</button>' : '<button class="vuoto" data-g="0">' + E(t('chiudi')) + '</button>') + '<button class="pieno" data-g="1">' + E(t('avanti')) + '</button></div>');
    }
  }
  /* ----- quiz ----- */
  function nuovo(liv) { g().className = '';
    var s = App.stato(), l = s.P.filter(function (p) { return p.b !== null && p.d !== null && !(p.fl & 65); }).slice(0, [90, 400, 1800][liv]), dom = [], fr = A.mescola(Object.keys(s.SCH).filter(function (k) { return s.SCH[k].q; })), tipi = s.pronta ? [1, 3, 2, 4, 3, 1, 2, 3, 4, 1] : [1, 2, 4, 1, 2, 4, 1, 2, 4, 1], usati = {};
    function uno(ok) { for (var z = 0; z < 4000; z++) { var p = l[Math.floor(Math.random() * l.length)]; if (!usati[p.id] && (!ok || ok(p))) { usati[p.id] = 1; return p; } } return null; }
    var scarto = [250, 90, 40][liv];
    tipi.forEach(function (tp) {
      var a, o;
      if (tp === 1) { a = uno(); o = [a]; while (o.length < 4) { var q = uno(function (x) { return o.every(function (y) { return Math.abs(x.b - y.b) > scarto; }); }); if (!q) break; o.push(q); } o.sort(function (x, y) { return x.b - y.b; }); dom.push({ tp: 1, si: o[0].id, o: A.mescola(o) }); }
      else if (tp === 2) { var k = fr.pop(), alt = A.mescola(Object.keys(s.SCH).filter(function (x) { return x !== k; })).slice(0, 3); dom.push({ tp: 2, si: k, q: s.SCH[k].q, o: A.mescola([k].concat(alt).map(function (x) { return s.perId[x]; })) }); }
      else if (tp === 3) { a = uno(function (p) { return p.la !== null; }); dom.push({ tp: 3, p: a }); }
      else { a = uno(); var si = uno(function (x) { return A.insieme(a, x) > 20; }), no = []; if (!si) si = A.mescola(l).find(function (x) { return x !== a && A.insieme(a, x) > 0; }); if (!si) { a = l[1]; si = l[0]; } for (var z = 0; z < 3; z++) { var w = uno(function (x) { return A.insieme(a, x) < -scarto / 2; }); if (w) no.push(w); } dom.push({ tp: 4, p: a, si: si.id, o: A.mescola([si].concat(no)) }); }
    });
    qz = { liv: liv, d: dom, n: 0, p: 0, fatto: null }; per = null; App.chiudi(); App.anno(null); App.chiudiFoglio(); disegna();
  }
  function disegna() {
    if (qz.n >= qz.d.length) { App.tocco(null); mostra('<strong>' + E(t('punti', { p: qz.p, n: qz.d.length })) + '</strong><div class="piedi" style="margin-top:12px"><span></span><button class="vuoto" data-g="0">' + E(t('chiudi')) + '</button><button class="pieno" data-qz="' + qz.liv + '">' + E(t('ancora')) + '</button></div>'); return; }
    var d = qz.d[qz.n], f = qz.fatto, h = '<strong>' + E(t('qz' + d.tp, { n: d.p ? App.nome(d.p) : '' })) + '</strong>';
    if (d.tp === 2) h += '<p dir="auto"><em>' + E(d.q[0]) + '</em></p>' + (d.q[0] !== d.q[2 + i()] ? '<p>' + E(d.q[2 + i()]) + '</p>' : '');
    if (d.o) h += '<div class="opz">' + d.o.map(function (p) { return '<button data-r="' + p.id + '"' + (f ? ' disabled class="' + (p.id === d.si ? 'si' : p.id === f.r ? 'no' : '') + '"' : '') + '>' + E(App.nome(p)) + (f ? ' · ' + E(App.date(p)) : '') + '</button>'; }).join('') + '</div>';
    if (f) h += '<p><b>' + E(t(f.ok ? 'giusto' : 'sbagliato')) + '</b> ' + (f.km !== undefined ? E(t('km', { k: Lingue.numero(f.km) })) : '') + '</p>';
    h += '<div class="piedi"><span>' + (qz.n + 1) + '/' + qz.d.length + ' · ' + qz.p + ' ✓</span><button class="vuoto" data-g="0">' + E(t('chiudi')) + '</button>' + (f ? '<button class="pieno" data-g="q">' + E(t('avanti')) + '</button>' : '') + '</div>';
    mostra(h);
    App.tocco(d.tp === 3 && !f ? function (ll) { var k = Math.round(A.km(d.p.la, d.p.lo, ll.lat, ll.lng)), ok = k <= [1200, 700, 350][qz.liv]; segna({ ok: ok, km: k }); App.inquadra(d.p, true); } : null);
  }
  function segna(f) { qz.fatto = f; if (f.ok) qz.p++; disegna(); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || e.composedPath().some(function (x) { return x.id === 'giochi' || x.id === 'novita'; })) return; var d = b.dataset;   /* i bottoni dei giochi usano anche loro data-g: non sono nostri (composedPath: il motore ha già ridisegnato la finestra e il bottone non è più nella pagina) */
    if (d.per) { qz = null; App.tocco(null); per = +d.per; n = 0; App.chiudiFoglio(); tappa(true); }
    else if (d.pl !== undefined && per !== null) { var v = b.textContent; if (navigator.clipboard) navigator.clipboard.writeText(link()).then(function () { b.textContent = t('copiato'); setTimeout(function () { b.textContent = v; }, 1500); }, function () {}); }
    else if (d.qz) nuovo(+d.qz);
    else if (d.r && qz && !qz.fatto) segna({ r: d.r, ok: d.r === qz.d[qz.n].si });
    else if (d.g === '0') basta(); else if (d.g === 'q') { qz.n++; qz.fatto = null; disegna(); } else if (d.g) { n = Math.max(0, n + +d.g); tappa(true); }
  });
  return { apri: apri, basta: basta, daLink: daLink, persona: function () { return false; }, lingua: function () { if (per !== null) tappa(false); else if (qz) disegna(); } };
})();
