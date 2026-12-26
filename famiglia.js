/* Albero di famiglia. Tre fonti: scritto per l'Atlante (s=0), ricavato dall'Age Dataset (s=1), letto dal vivo da Wikidata (s=2).
   Forma: { s, n:[4 nonni], p:[padre], m:[madre], f:[fratelli], c:[coniugi], g:[figli] }; ogni parente è [nomi nelle 5 lingue, segno, id, nascita, morte]. */
var Famiglia = (function () {
  'use strict';
  var A = Logica, L = Lingue, t = L.t, E = A.sicuro, SEGNI = { '~': 'tag_u', '+': 'tag_a', '?': 'tag_i', '½': 'tag_m' }, memoria = {};
  var API = 'https://www.wikidata.org/w/api.php?origin=*&format=json&action=wbgetentities&languages=it%7Cen%7Ces%7Cfr%7Cca%7Cmul&';

  /* ---------- disegno: riquadri HTML sopra linee SVG ---------- */
  function disegna(d, chiE, larg) {
    var io = [[chiE.nome, chiE.nome, chiE.nome, chiE.nome, chiE.nome], '', '', chiE.b, chiE.d], bw = larg < 520 ? Math.floor((larg - 26) / 3) - 7 : 148, bh = 62, dx = 8, giu = 34, x0 = 18, W = larg, y = 0, box = [], lin = [], i = L.i();
    var per = Math.max(2, Math.floor((W - x0 + dx) / (bw + dx)));
    function linea(p) { lin.push(p); }
    function metti(r, x, yy, cls) {
      var qui = App.stato().perId[r[2]], date = r[3] !== undefined && r[3] !== null ? L.anno(r[3]) + ' – ' + (r[4] === null || r[4] === undefined ? '?' : L.anno(r[4])) : qui ? App.date(qui) : '', n = qui ? App.nome(qui) : r[0][i], att = qui ? ' data-id="' + r[2] + '"' : /^Q\d+$/.test(r[2] || '') ? ' data-wd="' + r[2] + '"' : '';
      box.push('<' + (att && cls !== 'io' ? 'button' + att : 'div') + ' class="par ' + (cls || '') + (qui ? ' qui' : '') + '" style="left:' + x + 'px;top:' + yy + 'px;width:' + bw + 'px;height:' + bh + 'px"><b>' + E(n) + '</b>' + (SEGNI[r[1]] ? '<small>' + E(t(SEGNI[r[1]])) + '</small>' : date ? '<small>' + E(date) + '</small>' : '') + '</' + (att && cls !== 'io' ? 'button' : 'div') + '>');
      return x + bw / 2;
    }
    function titolo(k) { box.push('<span class="gen" style="top:' + y + 'px">' + E(t(k)) + '</span>'); y += 24; }
    /* un gruppo di righe appeso a un tronco laterale: «da» è il punto da cui scende la linea */
    function gruppo(k, l, da, cls) {
      titolo(k); var alto = y - 12;
      if (da) linea('M' + da[0] + ' ' + da[1] + 'V' + (alto - 14) + 'H7V' + alto);
      var ultimo = null;
      for (var a = 0; a < l.length; a += per) { var pezzo = l.slice(a, a + per), my = y + bh / 2; linea('M7 ' + alto + 'V' + my + 'H' + (x0 + (pezzo.length - 1) * (bw + dx) + 1)); pezzo.forEach(function (r, z) { var c = metti(r, x0 + z * (bw + dx), y, r === io ? 'io' : cls); if (r === io) ultimo = [c, y + bh]; }); y += bh + 9; }
      return ultimo;
    }
    var pp = (d.p || [])[0], mm = (d.m || [])[0], hw = Math.min(bw + 40, (W - x0) / 2), cp = W / 2 - hw / 2 - 6, cm = W / 2 + hw / 2 + 6, unione = null;
    if (d.n && d.n.some(Boolean)) {
      titolo('g_n'); var g = (W - 4) / 4, largo = Math.min(bw, g - 4), vecchio = bw; bw = Math.floor(largo); var py = y, ty = y + bh + 10;
      d.n.forEach(function (r, z) { if (!r) return; var x = 2 + z * g + (g - bw) / 2, c = metti(r, x, py, ''), verso = z < 2 ? cp : cm; linea('M' + c + ' ' + (py + bh) + 'V' + ty + 'H' + verso + 'V' + (ty + 38)); }); bw = vecchio; y += bh + 14;
    }
    if (pp || mm) {
      titolo('g_p'); if (pp) metti(pp, cp - bw / 2, y, ''); if (mm) metti(mm, cm - bw / 2, y, '');
      if (pp && mm) linea('M' + cp + ' ' + (y + bh / 2) + 'H' + cm); unione = pp && mm ? [W / 2, y + bh / 2] : [pp ? cp : cm, y + bh]; y += bh + giu;
    }
    var fr = d.f || [], mezzo;
    if (fr.length) { mezzo = gruppo('g_f', [io].concat(fr), unione); y += 12; }
    else { if (unione) linea('M' + unione[0] + ' ' + unione[1] + 'V' + (y + 2)); var c0 = metti(io, W / 2 - bw / 2, y, 'io'); if (unione && Math.abs(unione[0] - W / 2) > 1) linea('M' + unione[0] + ' ' + (y - 14) + 'H' + W / 2 + 'V' + y); mezzo = [c0, y + bh]; y += bh + 22; }
    if ((d.c || []).length) { gruppo('g_c', d.c, mezzo, 'coniuge'); y += 12; mezzo = null; }
    if ((d.g || []).length) { if (!mezzo) { lin.push('M7 ' + (y - 12 - bh / 2 - 9) + 'V' + (y + 12)); } gruppo('g_g', d.g, mezzo); }
    return '<div class="albero" style="height:' + y + 'px;width:' + W + 'px"><svg width="' + W + '" height="' + y + '" aria-hidden="true"><path d="' + lin.join('') + '"/></svg>' + box.join('') + '</div>';
  }
  function chi(p) { return { nome: App.nome(p), b: p.b, d: p.fl & 64 ? null : p.d }; }
  function quanti(d) { return ['n', 'p', 'm', 'f', 'c', 'g'].reduce(function (a, k) { return a + (d[k] || []).filter(Boolean).length; }, 0); }

  /* ---------- Wikidata dal vivo ---------- */
  function prendi(q) { return fetch(API + q, { signal: AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined }).then(function (r) { return r.json(); }).then(function (d) { if (!d.entities) throw 0; return d.entities; }); }
  async function prendiTanti(ids, props) { var o = {}; for (var i = 0; i < ids.length; i += 50) Object.assign(o, await prendi('props=' + props + '&ids=' + ids.slice(i, i + 50).join('%7C'))); return o; }
  function val(e, p) { return ((e.claims || {})[p] || []).filter(function (c) { return c.rank !== 'deprecated' && c.mainsnak.datavalue; }).map(function (c) { return c.mainsnak.datavalue.value; }); }
  function ids(e, p) { return val(e, p).map(function (v) { return v.id; }).filter(Boolean); }
  function annoW(e, p) { var v = val(e, p)[0]; if (!v || v.precision < 7) return null; return +v.time.slice(0, 5) || null; }
  function giorno(e, p) {
    var v = val(e, p)[0]; if (!v || v.precision < 7) return ''; var a = +v.time.slice(0, 5), m = v.time.slice(6, 8), g = v.time.slice(9, 11);
    if (v.precision < 11 || a < 1) return L.anno(a); return new Date(Date.UTC(2000, +m - 1, +g)).toLocaleDateString(L.LOCALI[L.attuale()], { day: 'numeric', month: 'long', timeZone: 'UTC' }) + ({ es: ' de ', ca: ' de ' }[L.attuale()] || ' ') + a;
  }
  /* Wikidata senza il nome nella lingua scelta: prima di ripiegare sull'inglese si traducono i nomi semplici «Nome [numero] of Luogo»
     con le tabelle delle regole dei nomi (dati/nomi_regole.json, da strumenti/nomi_regole.py). */
  var REG = null, REG_L = { it: 0, es: 1, fr: 2, ca: 3 };
  function caricaRegole() { if (REG) return Promise.resolve(REG); return fetch('dati/nomi_regole.json' + (typeof IMPRONTA_DATI === 'string' && IMPRONTA_DATI ? '?v=' + IMPRONTA_DATI : '')).then(function (r) { return r.json(); }).then(function (j) { return (REG = j); }, function () { return (REG = { nomi: {}, di: {} }); }); }
  function regola(n, l) {
    var i = REG_L[l], m = REG && i !== undefined && /^([A-Z][a-z]+(?: [A-Z][a-z]+)?)(?: ([IVX]+))? of ((?:the )?[A-Z][\w' -]+)$/.exec(n || ''); if (!m) return '';
    var w = m[1].split(' '), d = REG.di[m[3].toLowerCase()], y = m[3];
    if (!d && /^[A-Z][a-z]+$/.test(y)) d = ['di ' + y, 'de ' + y, (/^[AEIOU]/.test(y) ? "d'" : 'de ') + y, (/^[AEIOU]/.test(y) ? "d'" : 'de ') + y];   /* hac aspirada dei nomi stranieri: «de Hatfield» */   // luogo di una sola parola che le tabelle non hanno: come nomi4.di(resto=True) if (!d || w.some(function (x) { return !REG.nomi[x]; })) return '';
    var num = m[2] ? ' ' + (l === 'fr' && m[2] === 'I' ? 'Ier' : m[2]) : '';
    return w.map(function (x) { return REG.nomi[x][i]; }).join(' ') + num + ' ' + d[i];
  }
  function etich(e, l) { var x = e && e.labels; if (!x) return ''; if (!x[l] && !x.mul && x.en) { var r = regola(x.en.value, l); if (r) return r; } var v = x[l] || x.mul || x.en || x[Object.keys(x)[0]]; return v ? v.value : ''; }
  function nomi4(e) { return L.CODICI.map(function (l) { return etich(e, l); }); }
  /* Chi non ha una data di morte e può essere ancora in vita non si mostra. */
  function passato(e) { if (val(e, 'P570').length || (e.claims || {}).P570) return true; var b = annoW(e, 'P569'); return b !== null && b < 1905; }
  async function leggi(chiave) {
    if (memoria[chiave]) return memoria[chiave];
    await caricaRegole();
    var r = await prendi('props=claims%7Clabels%7Cdescriptions&' + chiave), e = r[Object.keys(r)[0]]; if (!e || !e.claims) throw 0;
    var P = { p: 'P22', m: 'P25', f: 'P3373', c: 'P26', u: 'P451', g: 'P40' }, l = []; Object.keys(P).forEach(function (k) { l = l.concat(ids(e, P[k])); });
    var par = l.length ? await prendiTanti(l.filter(function (x, i) { return l.indexOf(x) === i; }).slice(0, 100), 'claims%7Clabels') : {}, d = { s: 2 };
    function uno(q, segno) { var x = par[q]; if (!x || !passato(x) || !nomi4(x)[0]) return null; return [nomi4(x), segno || '', q, annoW(x, 'P569'), annoW(x, 'P570')]; }
    Object.keys(P).forEach(function (k) { var v = ids(e, P[k]).map(function (q) { return uno(q, k === 'u' ? '~' : ''); }).filter(Boolean); if (k === 'p' || k === 'm') v = v.slice(0, 1); if (k === 'g' || k === 'f') v.sort(function (a, b) { return (a[3] || 0) - (b[3] || 0); }); if (k === 'u') d.c = (d.c || []).concat(v); else if (v.length) d[k] = v; });
    var gg = []; ['P22', 'P25'].forEach(function (g) { var x = par[ids(e, g)[0]]; gg.push(x ? ids(x, 'P22')[0] : null, x ? ids(x, 'P25')[0] : null); });
    var alt = {}, fatti = {}, F = { w_scuola: 'P69', w_lingue: 'P1412', w_opere: 'P800', w_guerre: 'P607', w_premi: 'P166', w_maestri: 'P1066', w_allievi: 'P802', w_corr: 'P135', w_tomba: 'P119', ln: 'P19', lm: 'P20' }, alti = gg.filter(Boolean);
    Object.keys(F).forEach(function (k) { fatti[k] = ids(e, F[k]).slice(0, 6); alti = alti.concat(fatti[k]); });
    if (alti.length) alt = await prendiTanti(alti.filter(function (x, i) { return alti.indexOf(x) === i; }), 'claims%7Clabels'); Object.assign(par, alt);
    if (gg.some(Boolean)) { d.n = gg.map(function (q) { return q ? uno(q) : null; }); if (!d.n.some(Boolean)) delete d.n; }
    d.io = { nomi: nomi4(e), id: e.id, b: annoW(e, 'P569'), d: annoW(e, 'P570'), e: e }; d.fatti = {}; Object.keys(fatti).forEach(function (k) { d.fatti[k] = fatti[k].map(function (q) { return par[q]; }).filter(Boolean); });
    return (memoria[chiave] = d);
  }
  function chiave(p) { return /^Q\d/.test(p.id) ? 'ids=' + p.id : 'sites=enwiki&titles=' + encodeURIComponent(p.en); }
  function fatti(d) {
    var l = L.attuale(), r = []; function n(k) { return (d.fatti[k] || []).map(function (x) { return etich(x, l); }).filter(Boolean).join(', '); }
    r.push(['w_nato', [giorno(d.io.e, 'P569'), n('ln')].filter(Boolean).join(', ')], ['w_morto', [giorno(d.io.e, 'P570'), n('lm')].filter(Boolean).join(', ')]);
    ['w_tomba', 'w_scuola', 'w_lingue', 'w_maestri', 'w_allievi', 'w_corr', 'w_guerre', 'w_opere', 'w_premi'].forEach(function (k) { r.push([k, n(k)]); });
    return r.filter(function (x) { return x[1]; }).map(function (x) { return '<dt>' + E(t(x[0])) + '</dt><dd>' + E(x[1]) + '</dd>'; }).join('');
  }
  return { disegna: disegna, chi: chi, quanti: quanti, leggi: leggi, chiave: chiave, fatti: fatti, regola: regola, usaRegole: function (j) { REG = j; } };
})();
