/* Logica senza mappa né rete: si prova da sola con node (strumenti/prova.js). */
var Logica = (function () {
  'use strict';
  function sicuro(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function semplice(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f\u02bb-\u02bf'’`]/g, '').toLowerCase().replace(/[-_.,()]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function spoglio(s) { return String(s || '').replace(/\s*\([^)]*\)\s*$/, ''); }
  function km(a, b, c, d) { var p = Math.PI / 180, h = Math.pow(Math.sin((c - a) * p / 2), 2) + Math.cos(a * p) * Math.cos(c * p) * Math.pow(Math.sin((d - b) * p / 2), 2); return 12742 * Math.asin(Math.sqrt(Math.min(1, h))); }
  /* La scala del tempo dà più spazio ai secoli con più persone. */
  var S = [[-3100, 0], [-1000, 0.11], [0, 0.27], [1000, 0.43], [1500, 0.6], [1800, 0.8], [2020, 1]];
  function posto(a) { if (a <= S[0][0]) return 0; for (var i = 1; i < S.length; i++) if (a <= S[i][0]) return S[i - 1][1] + (a - S[i - 1][0]) / (S[i][0] - S[i - 1][0]) * (S[i][1] - S[i - 1][1]); return 1; }
  function annoDa(x) { for (var i = 1; i < S.length; i++) if (x <= S[i][1]) return Math.round(S[i - 1][0] + (x - S[i - 1][1]) / (S[i][1] - S[i - 1][1]) * (S[i][0] - S[i - 1][0])); return 2020; }
  /* Fine della vita: se manca, si stima 60 anni e chi legge viene avvisato. */
  function fine(p) { return p.d === null ? p.b + 60 : p.d; }
  function vivo(p, a) { return p.b !== null && p.b <= a && fine(p) >= a; }
  function insieme(p, q) { return Math.min(fine(p), fine(q)) - Math.max(p.b, q.b); }
  function eta(p) { if (p.b === null || p.d === null || p.fl & 64) return null; return p.d - p.b - (p.b < 0 && p.d > 0 ? 1 : 0); }
  function mescola(a, r) { r = r || Math.random; a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function vicinoAnno(anni, a) { var m = anni[0]; anni.forEach(function (x) { if (x <= a) m = x; }); return m; }
  function spezza(t, n) { var f = t.match(/[^.!?。！？\n]+[.!?。！？\n]*\s*/g) || [t], o = [''], i; for (i = 0; i < f.length; i++) { if (o[o.length - 1].length + f[i].length > n) o.push(''); o[o.length - 1] += f[i]; } return o.filter(Boolean); }
  /* Nomi propri protetti dal traduttore automatico (Metodo Atlanti, punto 3; modello: proteggiNomi della Fauna, dove «sterna» diventava «stern»).
     nomi: [[forma nel testo, forma da rimettere]]. Ogni forma intera (non dentro un'altra parola) diventa un segnaposto «XQZ1Z»
     che il traduttore lascia stare; dopo la traduzione rimetti() lo sostituisce con il nome giusto. */
  function proteggiNomi(testo, nomi) {
    var segni = [], lettere = '0-9A-Za-z\u00C0-\u024F';
    (nomi || []).filter(function (n) { return n && n[0] && n[0].length >= 3; }).sort(function (a, b) { return b[0].length - a[0].length; }).forEach(function (n) {
      var re = new RegExp('(^|[^' + lettere + '])' + n[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![' + lettere + '])', 'g'), k = 'XQZ' + (segni.length + 1) + 'Z', usato = false;
      testo = testo.replace(re, function (_, prima) { usato = true; return prima + k; });
      if (usato) segni.push([k, n[1]]);
    });
    return { testo: testo, segni: segni };
  }
  function rimettiNomi(testo, segni) {
    (segni || []).forEach(function (s) { testo = testo.replace(new RegExp(s[0].replace(/(\d+)/, '\\s*$1\\s*'), 'gi'), s[1]); });
    return testo;
  }
  /* Testo semplice da un campo di Wikimedia Commons (Artist, LicenseShortName) che può contenere HTML: niente etichette, codici letti, al massimo 100 lettere. Va comunque passato da sicuro() prima di metterlo nella pagina. */
  function testoCommons(x) {
    var s = String(x === null || x === undefined ? '' : x).replace(/<[^>]*>/g, ' ').replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, function (m, c) { c = c.toLowerCase(); if (c[0] === '#') { var n = c[1] === 'x' ? parseInt(c.slice(2), 16) : +c.slice(1); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''; } return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }[c]; }).replace(/\s+/g, ' ').trim();
    return s.length > 100 ? s.slice(0, 99).trim() + '…' : s;
  }
  /* Inizio della voce di Wikipedia nella scheda (29/12/2026): si mostra solo se è davvero la persona giusta.
     pag = una pagina dell'API di Wikipedia (extract, pageprops). Con un codice Wikidata (Q…) deve coincidere con quello della voce;
     senza, nel testo deve comparire l'anno di nascita o di morte (le date stimate non bastano da sole). Mai le pagine di disambiguazione. */
  function introGiusta(pag, p) {
    if (!pag || !pag.extract || pag.extract.length < 60) return false;
    var pp = pag.pageprops || {}; if ('disambiguation' in pp) return false;
    if (/^Q\d+$/.test(p.id) && pp.wikibase_item) return pp.wikibase_item === p.id;
    var t = pag.extract.slice(0, 700), anni = [];
    if (p.b !== null && p.b !== undefined && !(p.fl & 8)) anni.push(Math.abs(p.b));
    if (p.d !== null && p.d !== undefined && !(p.fl & 72)) anni.push(Math.abs(p.d));
    return anni.some(function (a) { return new RegExp('(^|[^0-9])' + a + '([^0-9]|$)').test(t); });
  }
  /* L'inizio della voce, ripulito e accorciato a frasi intere (al massimo n caratteri, almeno la prima frase). */
  function introBreve(testo, n) {
    n = n || 900;
    var s = String(testo || '').replace(/[\u200b\u200e\u200f]/g, '').replace(/\(\s*(?:pronunciad[oa]|pronounced|pronuncia|prononcé|pronunciat|AFI|IPA)?[\s:;,]*\)/gi, '').replace(/\(\s*[;,:]\s*/g, '(').replace(/\s*[;,]\s*\)/g, ')').replace(/\(\s*\)/g, '').replace(/[ \t]+/g, ' ').replace(/ +([,.;:])/g, '$1').trim();
    var par = s.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean), o = '';
    for (var i = 0; i < par.length; i++) { if (o && o.length + par[i].length + 2 > n) break; o += (o ? '\n\n' : '') + par[i]; }
    if (o.length <= n) return o;
    var f = spezza(o, n)[0].trim(); return f.length < o.length ? f.replace(/\s+$/, '') + (/[.!?。]$/.test(f) ? '' : '…') : f;
  }
  /* lingua all'avvio (come modello/logica.js del Metodo): ?lingua=xx nel link, poi quella salvata, poi ?avvio=xx dell'app installata
     (app.ca.webmanifest), poi quella del dispositivo, poi l'italiano */
  var ORDINE = ['it', 'en', 'es', 'fr', 'ca'];
  function linguaIniziale(domanda, salvata, dispositivo) {
    var m = String(domanda || '').match(/[?&]lingua=([a-z]{2})(?:&|$)/);
    var a = String(domanda || '').match(/[?&]avvio=([a-z]{2})(?:&|$)/);
    return [m && m[1], salvata, a && a[1], String(dispositivo || '').slice(0, 2).toLowerCase(), 'it'].filter(function (l) { return ORDINE.indexOf(l) >= 0; })[0];
  }
  return { introGiusta: introGiusta, introBreve: introBreve, linguaIniziale: linguaIniziale, sicuro: sicuro, testoCommons: testoCommons, semplice: semplice, spoglio: spoglio, km: km, posto: posto, annoDa: annoDa, fine: fine, vivo: vivo, insieme: insieme, eta: eta, mescola: mescola, vicinoAnno: vicinoAnno, spezza: spezza, proteggiNomi: proteggiNomi, rimettiNomi: rimettiNomi };
})();
if (typeof module !== 'undefined') module.exports = Logica;
