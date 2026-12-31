/* Atlante dei Personaggi Storici: mappa, linea del tempo, elenco, schede. Usa MapLibre (lib/), logica.js, lingue.js, scuola.js. */
var App = (function () {
  'use strict';
  var A = Logica, L = Lingue, t = L.t, E = A.sicuro, $ = function (i) { return document.getElementById(i); };
  var COL = ['#a63a2b', '#b07a1e', '#1f7a96', '#6a4fa8', '#1b8a72', '#4d7a2c', '#6e6a5e', '#b0487d'];
  var P = [], perId = Object.create(null), SCH = {}, VIC = {}, IMP = {}, NUM = {}, ANNI = [], FAM = {}, BRE = {}, MEST = [], NOMI = null, PERC = [], GUE = [], SCO = [], DG = {}, DS = {}, DES = { testi: {}, brevi: {} }, EV = null, LUO = { citta: {}, eventi: {}, guerre: {} }, VER = null, DIZ = null, LEG = null;
  var f = { q: '', o: null, cc: '', m: '', donne: false, curate: false, pref: false, guerre: false, scop: false, guerra: null }, anno = null, visti = [], quanti = 60;
  var mappa = null, pronta = false, aperta = null, confronto = [], pref = {}, letti = {}, note = {}, originali = false, confini = true, sat = false, tocco = null;
  var INDIRIZZO = 'https://stefanokohtao.github.io/atlante-personaggi/';   /* link fisso per «Cita questa scheda» e per il foglio delle famiglie, anche aprendo una copia */
  var calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function leggiMem(k, d) { try { return JSON.parse(localStorage.getItem('ap-' + k)) || d; } catch (e) { return d; } }
  function scriviMem(k, v) { try { localStorage.setItem('ap-' + k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- nomi e testi brevi ---------- */
  function titolo(p, l) { l = l || L.attuale(); return (l !== 'en' && p[l]) || p.en; }
  function nome(p) { return A.spoglio(titolo(p)); }
  function date(p) {
    var s = SCH[p.id] || {}, z = p.fl & 8; s = { bc: s.bc || z, dc: s.dc || z };
    if (p.b === null) return t('date_inc');
    return (s.bc ? t('circa') + ' ' : '') + L.anno(p.b) + ' – ' + (p.d === null ? '?' : p.fl & 64 ? t('dopo') + ' ' + L.anno(p.d) : (s.dc ? t('circa') + ' ' : '') + L.anno(p.d));
  }
  function mest(p) { return MEST[p.m][L.i()]; }
  function citta(n) { var c = LUO.citta[n]; return c ? c[[1, 0, 2, 3, 4][L.i()]] : n; }
  function luogo(p) { return p.k && SCH[p.id] ? SCH[p.id].l[0][4][L.i()] : citta(p.ci); }
  function evento(e) { var x = L.attuale() !== 'en' && LUO.eventi[e[0]]; return x ? x[[0, 0, 1, 2, 3][L.i()]] : e[7]; }
  function guerraEv(n) { if (L.attuale() === 'en') return n || ''; var x = LUO.guerre[n]; return x ? x[[0, 0, 1, 2, 3][L.i()]] : ''; }
  function frase(p) {
    var x = t('fr_nato', { n: nome(p), q: p.b === null ? '' : t('fr_nel', { a: L.anno(p.b) }), l: (p.ci ? t('fr_a', { c: citta(p.ci) }) : '') + (p.cc ? t(p.ci ? 'fr_oggi' : 'fr_solo', { p: L.paese(p.cc) }) : '') }).replace(/\s+/g, ' ').replace(' .', '.');
    if (p.b === null && !p.ci && !p.cc) x = '';
    if (p.fl & 64) x += ' ' + t('fr_vivo', { a: L.anno(p.d) }); else if (p.d !== null && A.eta(p) !== null) x += ' ' + t('fr_morto', { a: L.anno(p.d), e: A.eta(p) });
    return (x + ' ' + t('fr_per', { m: mest(p) }) + (p.L ? ' ' + t('fr_ling', { n: p.L }) : '')).trim();
  }
  /* Nome e descrizione nella lingua scelta, letti da Wikidata quando l'Atlante non li ha ancora. */
  var VIVO = {};
  function nomeVivo(p) {
    var l = L.attuale(); if (!/^Q/.test(p.id) || l === 'en' || (p[l] && (DES.brevi[p.id] || [])[1]) || VIVO[p.id + l] !== undefined) return;
    fetch('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=labels|descriptions&languages=' + l + '&ids=' + p.id).then(function (r) { return r.json(); }).then(function (r) {
      var e = r.entities[p.id]; VIVO[p.id + l] = (e.descriptions[l] || {}).value || ''; if (!p[l] && e.labels[l]) p[l] = e.labels[l].value;
      if (aperta === p && L.attuale() === l) { var h = document.querySelector('#scheda .testa h2'); if (h) h.textContent = nome(p); if ($('vita')) $('vita').textContent = vita(p); }
    }).catch(function () {});
  }
  var ARCHIVI = { P: ['Pantheon (MIT)'], A: ['Age Dataset · Wikidata'], B: ['BHHT · Wikipedia'], N: ['National Gallery of Art, Washington', 'https://www.nga.gov/artists/'], T: ['Tate', 'https://www.tate.org.uk/art/artists/'], H: ['Cooper Hewitt, Smithsonian', 'https://collection.cooperhewitt.org/people/'], M: ['Minneapolis Institute of Art'], W: ['Whitney Museum'], S: ['Office of the Historian, U.S. Department of State'], C: ['Biographical Directory of the U.S. Congress', 'https://bioguide.congress.gov/search/bio/'], L: ['VIAF · Perseus Catalog', 'https://viaf.org/viaf/'], F: ['Théâtre classique · DraCor'] };
  /* Il confronto delle date fra archivi diversi. */
  function confrontoDate(p) {
    var v = VER && VER[p.id]; if (!v) return ''; var id = v[2] || {}, no = v[1] || [];
    function chi(c) { var a = ARCHIVI[c], q = E(a[0]); return a[1] && id[c] ? '<a target="_blank" rel="noopener" href="' + a[1] + E(id[c]) + '">' + q + '</a>' : q; }
    var h = '<h3>' + E(t('ve_t')) + '</h3><div class="verifica ' + (no.length ? 'dubbio' : v[0].length > 1 ? 'sicuro' : 'uno') + '"><strong>' + E(t(no.length ? 've_no' : v[0].length > 1 ? 've_si' : 've_uno')) + '</strong>';
    if (v[0]) h += '<p>' + E(date(p)) + ': ' + v[0].split('').map(chi).join(', ') + '</p>';
    no.forEach(function (x) { h += '<p>' + (x[1] === null ? '?' : E(L.anno(x[1]))) + ' – ' + (x[2] === null ? '?' : E(L.anno(x[2]))) + ': ' + chi(x[0]) + '</p>'; });
    if (v[3]) h += '<p>' + E(t(v[3] === 1 ? 've_l1' : 've_l2')) + '</p>';
    var c = v[4], FE = { W: 'Wikidata', G: 'GND (Deutsche Nationalbibliothek)', L: 'Library of Congress' };
    if (c && (c.b || c.d)) {
      h += '<p class="esterne"><b>' + E(t('ve_c')) + '</b> (Wikidata, GND, Library of Congress)</p>';
      ['b', 'd'].forEach(function (k) { var x = c[k]; if (!x) return; h += '<p>' + E(t(k === 'b' ? 've_b' : 've_d')) + ': ' + E(t(x[0] === 2 && !x[1] ? 've_e2m' : ['ve_e1', 've_e2', 've_e3', 've_e4', 've_e5', 've_e6'][x[0] - 1])) + ((x[0] === 2 || (x[0] === 6 && x[2] !== '')) && x[2] !== null && x[2] !== undefined && x[2] !== p[k] ? ' (' + E(t('ve_prima')) + ': ' + (x[2] === '' ? '?' : E(L.anno(x[2]))) + ')' : '') + (x[3] ? ' · ' + E(t('ve_mano')) : '') + (x[1] ? ' · ' + x[1].split('').map(function (s) { return E(FE[s] || s); }).join(', ') : '') + '</p>'; });
    }
    return h + '</div>';
  }
  /* Testo scritto per l'Atlante, oppure descrizione breve tradotta più una frase costruita dai dati. */
  function vita(p) {
    var s = SCH[p.id], d = DES.brevi[p.id], i = L.i(); if (s) return s.t[i]; if (DES.testi[p.id]) return DES.testi[p.id][i];
    var x = d && (d[[1, 0, 2, 3, 4][i]] || VIVO[p.id + L.attuale()] || ''); return (x ? x.charAt(0).toUpperCase() + x.slice(1) + '. ' : '') + frase(p);
  }
  function inglese(p) { var d = DES.brevi[p.id]; return d && L.attuale() !== 'en' && !SCH[p.id] && !DES.testi[p.id] && (d.length < 2 || d[0].split(' ').length > d[L.i() || 1].split(' ').length + 2) ? d[0] : ''; }
  function periodo(g) { return g.a === g.z ? L.anno(g.a) : L.anno(g.a) + ' – ' + L.anno(g.z); }
  function gne(p) {
    var g = DG[p.id] || [], c = DS[p.id] || [], i = L.i(), h = '';
    if (g.length) h += '<h3>' + E(t('gu_t')) + '</h3><ul class="fatti">' + g.map(function (x) { return '<li><button class="legame" data-guerra="' + x[0].id + '">' + E(x[0].n[i]) + '</button> <span>' + E(periodo(x[0])) + ' · ' + E(t(x[1] ? 'gu_capo' : 'gu_parte')) + '</span></li>'; }).join('') + '</ul>';
    if (c.length) h += '<h3>' + E(t('sc_t')) + '</h3><ul class="fatti">' + c.map(function (x) { return '<li><b>' + E(L.anno(x[1])) + '</b> ' + E(x[3][i]) + ' <span>· ' + E(t(x[2] === 'i' ? 'sc_i' : 'sc_s')) + '</span></li>'; }).join('') + '</ul>';
    return h;
  }
  var CUPI = /Hitler|Himmler|Goebbels|Göring|Goering|Eva Braun|Stalin|Mussolini|Mengele|Eichmann|Pol Pot|Bormann|Heydrich|Ripper/;
  /* Coincidenze fra vite: solo per chi ha date sicure. */
  function coincidenze(p) {
    if (p.b === null || p.b < 500 || p.fl & 9 || (SCH[p.id] || {}).bc) return ''; var a = null, l = [], n = 0, b;
    P.some(function (q) { if (q !== p && q.b !== null && q.d !== null && !(q.fl & 9) && !(SCH[q.id] || {}).bc && !CUPI.test(q.en)) { if (!a && q.b === p.b) a = q; if (l.length < 12 && q.b < p.b - 4 && q.d > p.b && q.cc !== p.cc && q.o !== p.o) l.push(q); } return a && l.length > 11; });
    for (var i = 0; i < p.id.length; i++) n = (n * 31 + p.id.charCodeAt(i)) % 9973; b = l[n % (l.length || 1)];
    return (a ? t('co_1', { n: nome(a) }) : '') + (b ? ' ' + t('co_2', { n: nome(b), e: p.b - b.b }) : '');
  }
  function accadde(p) {
    var b = $('accadde'); if (!b || p.la === null || p.b === null) return;
    eventi_().then(function (l) {
      if (aperta !== p || !b.isConnected) return; var z = A.fine(p), v = [];
      l.forEach(function (e) { if ((!e[9] && L.attuale() !== 'en') || e[2] < p.b || e[2] > z || Math.abs(e[4] - p.la) > 1.4) return; var k = A.km(p.la, p.lo, e[4], e[5]); if (k <= 120) v.push([e, k]); }); v.sort(function (x, y) { return y[0][6] * (y[0][1] === 'T' ? 0.3 : 1) - x[0][6] * (x[0][1] === 'T' ? 0.3 : 1); });
      v = v.slice(0, 6).sort(function (x, y) { return x[0][2] - y[0][2]; }); if (!v.length) return;
      b.innerHTML = '<h3>' + E(t('ev_t')) + '</h3><ul class="fatti">' + v.map(function (x) { var e = x[0]; return '<li><b>' + E(L.anno(e[2])) + '</b> ' + E(t('ev_' + e[1])) + ': <a target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/Q' + e[0] + '">' + E(evento(e)) + '</a> <span>· ' + Math.round(x[1]) + ' km</span></li>'; }).join('') + '</ul><p class="piccolo">' + E(t('ev_n')) + '</p>';
    }).catch(function () {});
  }
  function eventi_() { return EV = EV || leggi('eventi').catch(function (e) { EV = null; throw e; }); }
  var BAND = {};
  function bandiera(c) { var s = BAND[c.toLowerCase()]; return s ? '<img alt="" src="data:image/svg+xml,' + encodeURIComponent(s) + '">' : ''; }
  function voce(p, extra) {
    return '<li><button class="voce" data-id="' + p.id + '" style="--c:' + COL[p.o] + '"><i class="punto"></i><span><strong>' + E(nome(p)) + '</strong><small>' + E(date(p) + ' · ' + mest(p)) + '</small></span><em>' + (extra || (p.fl & 2 ? '❦' : '')) + '</em></button></li>';
  }

  /* ---------- filtri ed elenco ---------- */
  function passa(p, senzaAnno) {
    if (f.o !== null && p.o !== f.o) return false;
    if (f.cc && p.cc !== f.cc) return false;
    if (f.m !== '' && p.m !== +f.m) return false;
    if (f.donne && !p.g) return false;
    if (f.curate && !(p.fl & 2)) return false;
    if (f.pref && !pref[p.id]) return false;
    if (f.letti && !letti[p.id]) return false; if (f.note && !note[p.id]) return false;
    if (f.guerre && !DG[p.id]) return false;
    if (f.scop && !DS[p.id]) return false;
    if (f.guerra && !(DG[p.id] || []).some(function (x) { return x[0].id === f.guerra; })) return false;
    if (!senzaAnno && anno !== null && !A.vivo(p, anno)) return false;
    return true;
  }
  function trova(q) {
    var s = A.semplice(q), r = [];
    P.forEach(function (p) {
      var i = p.s.indexOf(s), v = 0;
      if (i === 0 || (i > 0 && /[\s|]/.test(p.s[i - 1]))) v = 2; else if (i > 0) v = 1;
      else if (NOMI && NOMI.n[p.id] && NOMI.n[p.id].some(function (n) { return n && A.semplice(n).indexOf(s) >= 0; })) v = 1;
      if (v) r.push([v, p]);
    });
    r.sort(function (a, b) { return b[0] - a[0] || b[1].h - a[1].h; });
    return r.map(function (x) { return x[1]; });
  }
  function aggiorna() {
    visti = f.q ? trova(f.q) : (VIC_ORD || P).filter(function (p) { return passa(p); });
    $('conta').textContent = L.numero(visti.length);
    $('azzera').hidden = !(VIC_ORD || f.q || f.o !== null || f.cc || f.m !== '' || f.donne || f.curate || f.pref || f.letti || f.note || f.guerre || f.scop || f.guerra || anno !== null);
    var g = f.guerra && !f.q && GUE.filter(function (x) { return x.id === f.guerra; })[0]; $('attivo').hidden = !g; $('attivo').textContent = g ? g.n[L.i()] + ', ' + periodo(g) : '';
    elenco(); punti(); tempo();
  }
  function elenco() {
    var h = visti.slice(0, quanti).map(function (p) { return voce(p, VIC_KM && !f.q && VIC_KM[p.id] != null ? '<span class="distanza">' + E(Vicino.scriviKm(VIC_KM[p.id], L.attuale())) + '</span>' : ''); }).join('');
    if (!visti.length && !f.q) h = '<li class="nota" style="padding:14px 16px">' + E(t('nessuno')) + '</li>';
    if (visti.length > quanti) h += '<li style="padding:12px 16px"><button class="vuoto" id="altri">' + E(t('altri')) + '</button></li>';
    if (f.q.length > 2) h = h + '<li style="padding:12px 16px" id="arch"><button class="vuoto" id="b-arch">' + E(t('arch_cerca', { q: f.q, n: L.numero(NUM.archivio || 0) })) + '</button></li>';
    $('elenco').innerHTML = h;
  }
  /* L'archivio è diviso in file: si legge tutto solo quando chi cerca lo chiede. */
  async function cercaArchivio() {
    var q = A.semplice(f.q).split(' '), box = $('arch'), parti = [], ris = [], fatti = 0, chiesto = f.q;
    if (!DIZ) try { DIZ = await leggi('dizionario'); } catch (e) {}
    parti = NUM.parti.slice();
    async function lavora() {
      while (parti.length) {
        var n = parti.shift(), d;
        try { d = await (await fetch(dati('archivio/' + n))).json(); } catch (e) { d = []; }
        if (f.q !== chiesto) return;
        d.forEach(function (r) { var s = A.semplice(r[1]); if (q.every(function (w) { return s.indexOf(w) >= 0; })) ris.push(r); });
        fatti++; box.textContent = t('arch_giro', { p: Math.round(fatti / (fatti + parti.length) * 100) });
      }
    }
    await Promise.all([lavora(), lavora(), lavora(), lavora()]);
    if (f.q !== chiesto || !box.isConnected) return;
    ris.sort(function (a, b) { return a[1].length - b[1].length; });
    ARCH = {}; ris.slice(0, 200).forEach(function (r) { ARCH[r[0]] = r; });
    box.innerHTML = '<strong>' + E(t('arch_fine', { n: L.numero(ris.length) })) + '</strong>'; box.id = '';
    box.insertAdjacentHTML('afterend', ris.slice(0, 200).map(function (r) { return '<li><button class="voce" data-ar="' + r[0] + '" style="--c:#9a927f"><i class="punto"></i><span><strong>' + E(r[1]) + '</strong><small>' + E(L.anno(r[2]) + ' – ' + L.anno(r[3]) + (dizio(r) ? ' · ' + dizio(r) : '')) + '</small></span><em></em></button></li>'; }).join(''));
  }
  var ARCH = {};
  function maiu(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }
  function dizio(r) { return L.attuale() === 'en' ? r[4] : DIZ ? Traduci(DIZ, r[4], r[6] ? 1 : 0, [0, 0, 1, 2, 3][L.i()]) : ''; }
  function stato(s) { if (!s || L.attuale() === 'en') return s; var x = IMP[s]; return x ? x[[0, 0, 1, 2, 3][L.i()]] : ''; }
  function schedaArchivio(q) {
    var r = ARCH[q]; aperta = null; storia(''); stopVoce();
    var w = L.CODICI.map(function (l) { return '<a target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/Special:GoToLinkedPage/' + l + 'wiki/Q' + r[0] + '">Wikipedia · ' + L.NOMI[l] + '</a>'; }).join('');
    apri('<div class="barra"><button class="tondo" data-x>×</button></div><div class="testa" style="--c:#7d7564"><h2>' + E(r[1]) + '</h2><p>' + E(L.anno(r[2]) + ' – ' + L.anno(r[3]) + (stato(r[5]) ? ' · ' + stato(r[5]) : '')) + '</p></div><p class="vita" style="margin-top:16px">' + E(maiu(dizio(r)) || t('arch_senza')) + '</p>' + (L.attuale() !== 'en' ? '<details class="piccolo fonte"><summary>' + E(t('de_en')) + '</summary><span lang="en">«' + E(r[4]) + '»</span></details>' : '') + '<p class="piccolo">' + E(t('arch_nota')) + '</p><h3>' + E(t('dove_f')) + '</h3><div class="link">' + w + '<a target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/Q' + r[0] + '">Wikidata · Q' + r[0] + '</a></div>', '#7d7564');
  }

  /* ---------- mappa ---------- */
  function vuota(x) { return { type: 'FeatureCollection', features: x || [] }; }
  function reticolo() { var o = [], i, j, c; for (i = -180; i < 180; i += 30) { c = []; for (j = -80; j <= 80; j += 5) c.push([i, j]); o.push(c); } for (j = -60; j <= 60; j += 30) { c = []; for (i = -180; i <= 180; i += 5) c.push([i, j]); o.push(c); } return vuota([{ type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: o } }]); }
  var MARE = vuota([['mare-nave', -38, 34], ['mare-balena', -30, -22], ['mare-serpente', -46, 52], ['mare-nave', 74, -12], ['mare-balena', 88, -34], ['mare-serpente', -130, 22], ['mare-nave', -150, -14], ['mare-balena', 172, 38], ['mare-serpente', -112, -38], ['mare-nave', 162, 6]].map(function (x) { return { type: 'Feature', properties: { i: x[0] }, geometry: { type: 'Point', coordinates: [x[1], x[2]] } }; }));
  function decoriMare() { ['nave', 'balena', 'serpente'].forEach(function (n) { var i = new Image(200, 200); i.onload = function () { if (!mappa.hasImage('mare-' + n)) mappa.addImage('mare-' + n, i, { pixelRatio: 2 }); }; i.src = 'lib/decori/mare-' + n + '.svg'; }); }
  var CARATTERE = ['Georgia Regular'];
  /* Punto 8 (gruppi col numero): i NOTI_IN_VISTA personaggi più noti fra quelli scelti restano punti col nome (strati gente/nomi);
     gli altri vanno nella fonte gente2, che fino allo zoom GRUPPI_FINO_A li raccoglie in cerchi col numero (strati gruppi, gruppi-numero) */
  var NOTI_IN_VISTA = 500, GRUPPI_FINO_A = 4, STRATI_GENTE = ['gente', 'gente2'], STRATI_NOMI = ['nomi', 'nomi2'];
  /* ---------- Nomi e confini di oggi (OpenStreetMap, tessere vettoriali OpenFreeMap) su carta antica e satellite ----------
     Il nome nella lingua dell'app e, se diverso, quello originale più piccolo sotto (come in Ocean Atlas). Quando sulla
     carta ci sono i confini storici di un anno, stati, regioni e confini di oggi si nascondono: resterebbero «Italia» nel 1300. */
  var STRATI_MODERNI = ['ov-confini-regioni', 'ov-confini-stati', 'ov-nomi-mari', 'ov-nomi-isole', 'ov-nomi-paesi', 'ov-nomi-citta', 'ov-nomi-regioni', 'ov-nomi-stati'];
  var SOLO_OGGI = ['ov-confini-regioni', 'ov-confini-stati', 'ov-nomi-regioni', 'ov-nomi-stati'];
  /* nomi della mappa: pezzo comune nomi_mappa.js (Metodo Atlanti, COMPITO-LINGUE): lingua scelta, originale piccolo sotto, ripiego inglese tradotto */
  function nomeDoppio(chiaro) { return NomiMappa.doppio(L.attuale(), { colore: chiaro ? '#cfe6f5' : '#6b5330' }); }
  function stratiCarta() {
    function z(a) { return ['interpolate', ['linear'], ['zoom']].concat(a); }
    function classe(v) { return ['in', ['get', 'class'], ['literal', v]]; }
    function scritta(id, strato, min, filtro, layout, paint, max) {
      var l = { id: id, type: 'symbol', source: 'osm', 'source-layer': strato, minzoom: min, filter: filtro,
        layout: Object.assign({ 'text-field': nomeDoppio(false), 'text-font': CARATTERE, 'text-size': 12, 'text-max-width': 9, 'text-padding': 3, 'text-line-height': 1.15 }, layout),
        paint: Object.assign({ 'text-color': '#3d2a10', 'text-halo-color': 'rgba(240,226,192,.85)', 'text-halo-width': 1.3 }, paint) };
      if (max) l.maxzoom = max;
      return l;
    }
    var PUNTO = ['==', ['geometry-type'], 'Point'];
    return [
      /* confini delle regioni di oggi (punto 7 del Metodo, come nel modello): tratteggiati, solo da vicino */
      { id: 'ov-confini-regioni', type: 'line', source: 'osm', 'source-layer': 'boundary', minzoom: 4, filter: ['all', ['in', ['get', 'admin_level'], ['literal', [3, 4]]], ['!=', ['get', 'maritime'], 1]],
        layout: { 'line-join': 'round' }, paint: { 'line-color': '#8a5a3a', 'line-opacity': 0.45, 'line-width': z([4, 0.4, 10, 1.2]), 'line-dasharray': [4, 2] } },
      { id: 'ov-confini-stati', type: 'line', source: 'osm', 'source-layer': 'boundary', filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
        layout: { 'line-join': 'round' }, paint: { 'line-color': '#8a5a3a', 'line-opacity': 0.7, 'line-width': z([1, 0.5, 6, 1.4, 10, 2.2]) } },
      /* i mari stanno sull'azzurro scuro della carta antica: scritte chiare su entrambi gli sfondi */
      scritta('ov-nomi-mari', 'water_name', 1.2, ['all', PUNTO, classe(['ocean', 'sea'])],
        { 'text-size': z([1, 10, 4, 13, 8, 16]), 'text-letter-spacing': 0.12, 'text-max-width': 7 },
        { 'text-color': '#e8dcc0', 'text-halo-color': 'rgba(20, 40, 90, .7)' }),
      scritta('ov-nomi-isole', 'place', 6, classe(['island']), { 'text-size': 11.5 }, {}),
      scritta('ov-nomi-regioni', 'place', 5, classe(['state', 'province']),
        { 'text-size': z([5, 10, 8, 12]), 'text-transform': 'uppercase', 'text-letter-spacing': 0.1, 'symbol-sort-key': ['get', 'rank'] }, { 'text-color': '#7a5a2a' }, 9),
      scritta('ov-nomi-paesi', 'place', 8, classe(['town', 'village']), { 'text-size': z([8, 10.5, 13, 13]), 'symbol-sort-key': ['get', 'rank'] }, {}),
      scritta('ov-nomi-citta', 'place', 4, classe(['city']), { 'text-size': z([4, 10.5, 8, 13.5, 12, 16]), 'symbol-sort-key': ['get', 'rank'] }, {}),
      scritta('ov-nomi-stati', 'place', 1.8, ['all', classe(['country']), ['!', ['in', ['coalesce', ['get', 'iso_a2'], ''], ['literal', ['VA', 'SM', 'MC', 'LI', 'AD']]]]],
        { 'text-size': z([1.8, 10, 5, 15]), 'text-letter-spacing': 0.08, 'symbol-sort-key': ['get', 'rank'] }, { 'text-color': '#5a3d16' }, 8)
    ];
  }
  /* carta antica: testi bruni con alone pergamena; satellite: testi chiari con alone scuro. Lingua e sfondo cambiano il testo. */
  function coloriNomi(storici) {
    if (!pronta) return;
    STRATI_MODERNI.forEach(function (id) {
      var l = mappa.getLayer(id); if (!l) return;
      mappa.setLayoutProperty(id, 'visibility', storici && SOLO_OGGI.indexOf(id) >= 0 ? 'none' : 'visible');
      if (l.type === 'line') { mappa.setPaintProperty(id, 'line-color', sat ? '#ffffff' : '#8a5a3a'); return; }
      mappa.setLayoutProperty(id, 'text-field', nomeDoppio(sat));
      if (id === 'ov-nomi-mari') return;
      mappa.setPaintProperty(id, 'text-color', sat ? (id === 'ov-nomi-regioni' ? '#ffe9a8' : '#ffffff') : ({ 'ov-nomi-regioni': '#7a5a2a', 'ov-nomi-stati': '#5a3d16' }[id] || '#3d2a10'));
      mappa.setPaintProperty(id, 'text-halo-color', sat ? 'rgba(8, 14, 24, .85)' : 'rgba(240,226,192,.85)');
    });
  }
  /* Le scritte della mappa sono disegnate col carattere del computer (Georgia). Solo i gruppi di lettere già composti
     (blocchi indiani e area privata dell'Unicode, caratteri Noto) vengono da lib/glifi/; per ogni altro blocco l'indirizzo
     about:blank non si scarica e MapLibre torna a disegnare la lettera col carattere del computer, come prima. */
  var BLOCCHI_COMPOSTI = [63488, 63232, 62976, 62720, 62464, 62208, 61952, 61696, 61440, 61184, 60928, 60672, 60416, 60160, 59904,
    59648, 59392, 59136, 58880, 58624, 58368, 58112, 57856, 57600, 3072, 2816, 2560, 2304, 10240, 10752];
  function glifiComposti(url, tipo) {
    if (tipo !== 'Glyphs') return undefined;
    var m = /(\d+)-(\d+)\.pbf$/.exec(url);
    if (m && BLOCCHI_COMPOSTI.indexOf(+m[1]) >= 0) return { url: new URL('lib/glifi/' + m[1] + '-' + m[2] + '.pbf', location.href).href };
    return { url: 'about:blank' };
  }
  /* quel ritorno al carattere del computer è voluto: MapLibre lo segnalerebbe lettera per lettera, si tacciono solo quegli avvisi */
  var avvisoMappa = console.warn;
  console.warn = function (m) {
    if (typeof m === 'string' && m.indexOf('Unable to load glyph range') === 0 && m.indexOf('about:blank') > 0) return;
    return avvisoMappa.apply(console, arguments);
  };
  function creaMappa() {
    /* unisce le lettere dei nomi originali: arabo ed ebraico da destra, scritture indiane, birmano e khmer con i gruppi già composti
       (lib/scritture.js, composto da strumenti/scritture.py). Si carica subito: le lettere indiane non lo farebbero partire da sole. */
    try { if (window.maplibregl && maplibregl.getRTLTextPluginStatus() === 'unavailable') maplibregl.setRTLTextPlugin(new URL('lib/scritture.js', location.href).href, false); } catch (e) {}
    try {
      mappa = new maplibregl.Map({
        container: 'mappa', transformRequest: glifiComposti, center: [28, 30], zoom: innerWidth > 820 ? 1.75 : 0.8, minZoom: 0.4, maxZoom: 13, attributionControl: { compact: true },
        style: { version: 8, projection: { type: 'globe' }, glyphs: new URL('lib/glifi/', location.href).href + '{fontstack}/{range}.pbf', sources: {
          terre: { type: 'geojson', tolerance: 0.2, data: vuota(), attribution: 'Natural Earth · Pantheon · Age Dataset · historical-basemaps' }, coste: { type: 'geojson', data: vuota() }, reticolo: { type: 'geojson', data: reticolo() }, confini: { type: 'geojson', data: vuota() },
          osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> (OpenFreeMap)' },
          viaggio: { type: 'geojson', data: vuota() }, gente: { type: 'geojson', data: vuota() }, gente2: { type: 'geojson', data: vuota(), cluster: true, clusterMaxZoom: GRUPPI_FINO_A, clusterRadius: 40, clusterMinPoints: 3 }, scelto: { type: 'geojson', data: vuota() }, eventi: { type: 'geojson', data: vuota() }, mare: { type: 'geojson', data: MARE }
        }, layers: [
          { id: 'mare', type: 'background', paint: { 'background-color': '#22407f' } },
          { id: 'reticolo', type: 'line', source: 'reticolo', paint: { 'line-color': '#c9a75c', 'line-opacity': 0.28, 'line-width': 0.8 } },
          { id: 'terre', type: 'fill', source: 'terre', paint: { 'fill-color': '#ead9b4' } },
          { id: 'conf-pieno', type: 'fill', source: 'confini', paint: { 'fill-color': ['get', 'c'], 'fill-opacity': 0.42 } },
          { id: 'conf-linea', type: 'line', source: 'confini', paint: { 'line-color': '#7a5a2a', 'line-opacity': 0.65, 'line-width': 0.8, 'line-dasharray': [3, 2] } },
          { id: 'costa', type: 'line', source: 'coste', paint: { 'line-color': '#8a6a33', 'line-width': ['interpolate', ['linear'], ['zoom'], 0, 0.6, 5, 1.6] } },
          { id: 'conf-nomi', type: 'symbol', source: 'confini', minzoom: 1.6, layout: { 'text-field': ['get', 't'], 'text-font': CARATTERE, 'text-size': ['interpolate', ['linear'], ['zoom'], 2, 10, 6, 17], 'text-letter-spacing': 0.12, 'text-transform': 'uppercase', 'text-max-width': 7 }, paint: { 'text-color': '#6b4d1f', 'text-opacity': 0.8, 'text-halo-color': 'rgba(240,226,192,.8)', 'text-halo-width': 1 } },
        ].concat(stratiCarta()).concat([
          { id: 'viaggio', type: 'line', source: 'viaggio', layout: { 'line-cap': 'round', 'line-join': 'round' }, filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': '#e23d28', 'line-width': 2.6, 'line-dasharray': [1.5, 1.6] } },
          { id: 'gente', type: 'circle', source: 'gente', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, ['interpolate', ['linear'], ['get', 'h'], 18, 1.6, 32, 5], 6, ['interpolate', ['linear'], ['get', 'h'], 18, 4, 32, 11]], 'circle-color': ['get', 'c'], 'circle-stroke-color': ['case', ['get', 'k'], '#ffd98a', '#fffaf0'], 'circle-stroke-width': ['case', ['get', 'k'], 2, 0.8] } },
          { id: 'nomi', type: 'symbol', source: 'gente', layout: { 'text-field': ['get', 'n'], 'text-font': CARATTERE, 'text-size': ['interpolate', ['linear'], ['zoom'], 0, ['interpolate', ['linear'], ['get', 'h'], 20, 9, 32, 13.5], 6, ['interpolate', ['linear'], ['get', 'h'], 20, 12, 32, 19]], 'text-variable-anchor': ['top', 'bottom', 'left', 'right'], 'text-radial-offset': 0.55, 'symbol-sort-key': ['-', 0, ['get', 'h']], 'text-max-width': 9, 'text-padding': 4 }, paint: { 'text-color': '#101a38', 'text-halo-color': 'rgba(255,248,230,.95)', 'text-halo-width': 1.7 } },
          { id: 'mostri', type: 'symbol', source: 'mare', maxzoom: 5, layout: { 'icon-image': ['get', 'i'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 0, 0.2, 3, 0.5, 5, 0.9], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-pitch-alignment': 'map', 'icon-rotation-alignment': 'map' }, paint: { 'icon-opacity': 0.85 } },
          { id: 'eventi', type: 'symbol', source: 'eventi', layout: { 'icon-image': 'spade', 'icon-size': ['interpolate', ['linear'], ['get', 's'], 2, 0.42, 60, 0.8], 'icon-allow-overlap': true, 'symbol-sort-key': ['-', 0, ['get', 's']], 'text-field': ['step', ['zoom'], '', 3.4, ['get', 'n']], 'text-font': CARATTERE, 'text-size': 12, 'text-anchor': 'top', 'text-offset': [0, 1], 'text-optional': true }, paint: { 'text-color': '#7c1208', 'text-halo-color': '#fff8e6', 'text-halo-width': 1.6 } },
          { id: 'tappe', type: 'circle', source: 'viaggio', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 6, 'circle-color': '#e23d28', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } },
          { id: 'tappe-t', type: 'symbol', source: 'viaggio', filter: ['==', ['geometry-type'], 'Point'], layout: { 'text-field': ['get', 't'], 'text-font': CARATTERE, 'text-size': 13, 'text-variable-anchor': ['top', 'bottom', 'left', 'right'], 'text-radial-offset': 0.8 }, paint: { 'text-color': '#8f1f10', 'text-halo-color': '#fff8e6', 'text-halo-width': 2 } },
          { id: 'scelto', type: 'circle', source: 'scelto', paint: { 'circle-radius': 15, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': '#ffd23f', 'circle-stroke-width': 3 } }
        ]), sky: { 'sky-color': '#0b1a43', 'horizon-color': '#9cc4ff', 'fog-color': '#cfe3ff', 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 5, 0.6, 7, 0] } }
      });
    } catch (e) { mappa = null; $('mappa-no').hidden = false; return; }
    /* il mappamondo resta dritto da lontano, «Raddrizza la mappa» quando è girato (pezzo comune globo.js, 26/12/2026) */
    if (typeof Globo !== 'undefined') GLOBO = Globo.collega({ mappa: mappa, tr: trG });
    mappa.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    if (typeof Testo !== 'undefined') Testo.comandiMappa($('mappa'), trG);   // i comandi di MapLibre nascono in inglese: nome per la voce nella lingua scelta
    /* 'style.load', non 'load': 'load' aspetta tutte le tessere, e con poca linea la mappa resterebbe ferma (regola comune del Metodo) */
    mappa.on('style.load', function () {   // senza setStyle parte una volta sola
      if (typeof Testo !== 'undefined') Testo.comandiMappa($('mappa'), trG);
      var st = mappa.getStyle().layers, lg = st.filter(function (x) { return x.id === 'gente'; })[0], ln = st.filter(function (x) { return x.id === 'nomi'; })[0], soli = ['!', ['has', 'point_count']];
      mappa.addLayer({ id: 'gruppi', type: 'circle', source: 'gente2', filter: ['has', 'point_count'], paint: { 'circle-color': 'rgba(16, 26, 56, .78)', 'circle-stroke-color': '#ffd98a', 'circle-stroke-width': 1.4, 'circle-radius': ['step', ['get', 'point_count'], 11, 50, 14, 500, 18, 3000, 23] } }, 'gente');
      mappa.addLayer({ id: 'gente2', type: 'circle', source: 'gente2', filter: soli, paint: lg.paint }, 'gente');
      mappa.addLayer({ id: 'gruppi-numero', type: 'symbol', source: 'gente2', filter: ['has', 'point_count'], layout: { 'text-field': ['to-string', ['get', 'point_count']], 'text-font': CARATTERE, 'text-size': 11, 'text-allow-overlap': true, 'text-ignore-placement': true }, paint: { 'text-color': '#fff8e6' } }, 'gente');
      mappa.addLayer({ id: 'nomi2', type: 'symbol', source: 'gente2', filter: soli, layout: ln.layout, paint: ln.paint }, 'nomi');
      /* i nomi dei luoghi sopra i punti, così non restano coperti; sotto i nomi e i segni propri dell'atlante */
      mappa.getStyle().layers.map(function (x) { return x.id; }).filter(function (id) { return STRATI_MODERNI.indexOf(id) >= 0; }).forEach(function (id) { var l = mappa.getLayer(id); if (l && l.type === 'symbol' && mappa.getLayer('nomi')) mappa.moveLayer(id, 'nomi'); });
      pronta = true; mappa.addImage('spade', spade(), { pixelRatio: 2 }); decoriMare(); battaglie(); ['terre', 'coste'].forEach(function (n) { leggi(n).then(function (d) { mappa.getSource(n).setData(d); }).catch(function () {}); }); punti(); mettiConfini(); if (aperta) apriPersona(aperta.id); });
    mappa.on('click', function (e) {
      if (GIO && GIO.inCaccia()) return;   // nella caccia sul globo il tocco è del gioco: non si aprono schede
      if (tocco) { tocco(e.lngLat); return; }
      var r = 9, v = mappa.queryRenderedFeatures([[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]], { layers: STRATI_GENTE.concat(STRATI_NOMI) });
      if (!v.length) { var gr = mappa.queryRenderedFeatures(e.point, { layers: ['gruppi'] }); if (gr.length) { apriGruppo(gr[0]); return; } }
      if (!v.length) { v = mappa.queryRenderedFeatures([[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]], { layers: ['eventi'] }); if (v.length) { var q0 = v[0].properties; new maplibregl.Popup({ offset: 10, maxWidth: '260px' }).setLngLat(v[0].geometry.coordinates).setHTML('<strong>' + E(t('ev_' + q0.t) + ': ' + q0.n) + '</strong>' + E(L.anno(q0.a)) + (q0.g && q0.g !== 'undefined' ? '<br>' + E(q0.g) : '') + '<br><a target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/Q' + (+q0.q) + '">Wikidata</a>').addTo(mappa); } return; }
      var p = perId[v[0].properties.id]; v.forEach(function (x) { var q = perId[x.properties.id]; if (q.h > p.h) p = q; });
      var qui = visti.filter(function (q) { return q.la !== null && Math.abs(q.la - p.la) < 0.06 && Math.abs(q.lo - p.lo) < 0.06; });
      if (qui.length > 1 && STRATI_NOMI.indexOf(v[0].layer.id) < 0) luogoAffollato(qui, p); else apriPersona(p.id);
    });
    var pop = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 12 });
    STRATI_GENTE.forEach(function (id) {
      mappa.on('mousemove', id, function (e) { if (tocco) return; var p = perId[e.features[0].properties.id]; mappa.getCanvas().style.cursor = 'pointer'; pop.setLngLat([p.lo, p.la]).setHTML('<strong>' + E(nome(p)) + '</strong>' + E(date(p)) + '<br>' + E(mest(p))).addTo(mappa); });
      mappa.on('mouseleave', id, function () { mappa.getCanvas().style.cursor = ''; pop.remove(); });
    });
    mappa.on('mousemove', 'gruppi', function (e) { if (tocco || (GIO && GIO.inCaccia())) return; if (mappa.queryRenderedFeatures(e.point, { layers: STRATI_GENTE }).length) return; mappa.getCanvas().style.cursor = 'pointer'; pop.setLngLat(e.features[0].geometry.coordinates.slice()).setHTML(E(t('gruppo_n', { n: L.numero(e.features[0].properties.point_count) }))).addTo(mappa); });
    mappa.on('mouseleave', 'gruppi', function () { mappa.getCanvas().style.cursor = ''; pop.remove(); });
    /* toccando un gruppo la mappa si avvicina fin dove il gruppo si apre */
    function apriGruppo(g) {
      pop.remove(); var centro = g.geometry.coordinates.slice();
      Promise.resolve(mappa.getSource('gente2').getClusterExpansionZoom(g.properties.cluster_id)).then(function (z) { mappa.easeTo({ center: centro, zoom: Math.max(z + 0.2, mappa.getZoom() + 1), duration: calmo ? 0 : 700 }); })
        .catch(function () { mappa.easeTo({ center: centro, zoom: mappa.getZoom() + 2, duration: calmo ? 0 : 700 }); });
    }
    mappa.on('error', function (e) { if (sat && e && e.sourceId === 'sat') { avviso(t('satno')); satellite(false); } });
  }
  function spade() {
    var c = document.createElement('canvas'), x; c.width = c.height = 64; x = c.getContext('2d'); x.lineCap = 'round';
    [['#fff8e6', 13], ['#b3261a', 6.5]].forEach(function (k) { x.strokeStyle = k[0]; x.lineWidth = k[1]; x.beginPath(); [[14, 12, 50, 52], [50, 12, 14, 52], [11, 42, 23, 54], [53, 42, 41, 54]].forEach(function (l) { x.moveTo(l[0], l[1]); x.lineTo(l[2], l[3]); }); x.stroke(); });
    return x.getImageData(0, 0, 64, 64);
  }
  var batt = false, chiB = 0;
  /* Con un anno scelto: battaglie, assedi e trattati dei cinque anni prima e dopo. */
  function battaglie() {
    if (!pronta) return; var io = ++chiB, a = anno; if (!batt || a === null) { mappa.getSource('eventi').setData(vuota()); return; }
    eventi_().then(function (l) { if (io !== chiB) return; mappa.getSource('eventi').setData(vuota(l.filter(function (e) { return e[2] <= a + 5 && e[3] >= a - 5 && (e[9] || L.attuale() === 'en'); }).map(function (e) { return { type: 'Feature', geometry: { type: 'Point', coordinates: [e[5], e[4]] }, properties: { q: e[0], t: e[1], a: e[2], s: e[6], n: evento(e), g: guerraEv(e[8]) } }; }))); }).catch(function () { avviso(t('dati_no')); });
  }
  /* Il motore della mappa non sa unire le lettere arabe, ebraiche e indiane: lì resta il nome in lettere latine. */
  function difficile(s) { return /[\u0590-\u08ff\u0900-\u0dff\u1800-\u18af]/.test(s) || /[\ud800-\udbff]/.test(s); }
  function punti() {
    if (!pronta) return;
    var tutti = visti.filter(function (p) { return p.la !== null; }), noti = tutti, altri = [];
    if (tutti.length > NOTI_IN_VISTA * 1.2) { var ord = tutti.slice().sort(function (a, b) { return b.h - a.h; }); noti = ord.slice(0, NOTI_IN_VISTA); altri = ord.slice(NOTI_IN_VISTA); }
    mappa.getSource('gente2').setData(vuota(altri.map(punto)));
    mappa.getSource('gente').setData(vuota(noti.map(punto)));
  }
  function punto(p) {
    return { type: 'Feature', geometry: { type: 'Point', coordinates: [p.lo, p.la] }, properties: { id: p.id, h: p.h + (p.fl & 2 ? 1.5 : 0), k: !!(p.fl & 2), c: COL[p.o], n: originali && p.or_ && !difficile(p.or_.split(' · ')[0]) ? A.spoglio(p.or_.split(' · ')[0]) : nome(p) } };
  }
  var memConf = {}, confAnno = null;
  function mettiConfini() {
    if (!pronta) return;
    var a = confini && anno !== null && !sat ? A.vicinoAnno(ANNI.map(function (x) { return x[0]; }), anno) : null;
    $('conf-nota').hidden = a === null; if (a !== null) $('conf-nota').textContent = t('conf_nota', { a: L.anno(a) });
    coloriNomi(a !== null);
    var chiave = a === null ? null : a + L.attuale(); if (chiave === confAnno) return; confAnno = chiave;
    if (a === null) { mappa.getSource('confini').setData(vuota()); return; }
    var g = ANNI.filter(function (x) { return x[0] === a; })[0][1];
    (memConf[g] = memConf[g] || leggi('confini/' + g)).then(function (d) {
      d = d[a]; if (confAnno !== chiave) return;
      var tinte = ['#c9764f', '#7f9a5a', '#6f8fb3', '#b18a4a', '#9a6f9c', '#5f9c92', '#c2a24c', '#a35d5d'];
      d.features.forEach(function (x) { var n = x.properties.n, s = 0, i; for (i = 0; i < n.length; i++) s = (s * 31 + n.charCodeAt(i)) % 997; x.properties.c = tinte[s % 8]; var v = IMP[n]; x.properties.t = L.attuale() === 'en' ? n : !v ? generico(n) : v[{ it: 0, es: 1, fr: 2, ca: 3 }[L.attuale()]]; });
      mappa.getSource('confini').setData(d);
    }).catch(function () { memConf[g] = null; });
  }
  function generico(n) {
    var i = L.i(); if (/hunter|gather|forag|fichers|hunting/i.test(n)) return ['Cacciatori-raccoglitori', '', 'Cazadores-recolectores', 'Chasseurs-cueilleurs', 'Caçadors-recol·lectors'][i];
    if (/nomad|pastoral/i.test(n)) return ['Popoli nomadi', '', 'Pueblos nómadas', 'Peuples nomades', 'Pobles nòmades'][i]; if (/farmer/i.test(n)) return ['Popoli agricoltori', '', 'Pueblos agricultores', 'Peuples agriculteurs', 'Pobles agricultors'][i];
    return n;
  }
  function satellite(si) {
    sat = si; $('v-sat').setAttribute('aria-pressed', si); $('v-carta').setAttribute('aria-pressed', !si); if (!pronta) return;
    if (si && !mappa.getSource('sat')) {
      mappa.addSource('sat', { type: 'raster', tileSize: 256, maxzoom: 14, tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'], attribution: '<a href="https://s2maps.eu">Sentinel-2 cloudless</a> EOX (Copernicus 2016–2017, CC BY 4.0)' });
      mappa.addLayer({ id: 'sat', type: 'raster', source: 'sat' }, 'conf-pieno');
    }
    if (mappa.getLayer('sat')) mappa.setLayoutProperty('sat', 'visibility', si ? 'visible' : 'none');
    mettiConfini();
  }
  function margini() { var g = innerWidth > 820, q = $('guida'); if (!q.hidden && q.classList.contains('gio') && $('scheda').hidden) return { top: 20, left: 20, right: 20, bottom: Math.max(20, Math.min(q.offsetHeight + 20, $('mappa').clientHeight * 0.75) - (g ? 0 : 150)) }; return { top: 20, bottom: g ? 20 : Math.round(innerHeight * 0.4), left: 20, right: g && !$('scheda').hidden ? 450 : 20 }; }
  function inquadra(p, vola) {
    if (!pronta) return;
    mappa.getSource('scelto').setData(p.la === null ? vuota() : vuota([{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [p.lo, p.la] } }]));
    if (vola && p.la !== null) mappa.flyTo({ center: [p.lo, p.la], zoom: Math.max(mappa.getZoom(), 3.6), padding: margini(), duration: calmo ? 0 : 1800 });
  }
  var giroVita = 0;
  function mostraViaggio(s, fino) {
    if (!pronta) return; var l = s ? s.l.slice(0, fino === undefined ? s.l.length : fino + 1) : [], x = [];
    for (var i = 1; i < l.length; i++) x.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: arco(l[i - 1], l[i]) } });
    l.forEach(function (q) { x.push({ type: 'Feature', properties: { t: q[4][L.i()] + '\n' + L.anno(q[2]) }, geometry: { type: 'Point', coordinates: [q[1], q[0]] } }); });
    mappa.getSource('viaggio').setData(vuota(x));
    var via = l.length > 1 || fino !== undefined;
    STRATI_NOMI.concat(['gruppi', 'gruppi-numero']).forEach(function (id) { if (mappa.getLayer(id)) mappa.setLayoutProperty(id, 'visibility', via ? 'none' : 'visible'); });
    STRATI_GENTE.forEach(function (id) { if (!mappa.getLayer(id)) return; mappa.setPaintProperty(id, 'circle-opacity', via ? 0.16 : 1); mappa.setPaintProperty(id, 'circle-stroke-opacity', via ? 0.1 : 1); });
  }
  /* Sul globo l'inquadratura si calcola dal punto medio della vita e dalla tappa più lontana. */
  function tuttaVita(s) {
    if (!pronta) return; var r = Math.PI / 180, x = 0, y = 0, z = 0, m = 0;
    s.l.forEach(function (q) { x += Math.cos(q[0] * r) * Math.cos(q[1] * r); y += Math.cos(q[0] * r) * Math.sin(q[1] * r); z += Math.sin(q[0] * r); });
    var la = Math.atan2(z, Math.hypot(x, y)) / r, lo = Math.atan2(y, x) / r; s.l.forEach(function (q) { m = Math.max(m, A.km(la, lo, q[0], q[1]) / 6371); });
    var g = innerWidth > 820, px = g ? Math.min(250, (innerWidth - 830) / 2) : innerWidth * 0.34;
    mappa.flyTo({ center: [lo, la], zoom: Math.max(0.6, Math.min(5.2, Math.log2(Math.max(90, px) * 0.0123 * Math.cos(la * r) / Math.sin(Math.min(1.3, m + 0.02))))), padding: margini(), duration: calmo ? 0 : 1600 });
  }
  function arco(a, b) { var o = [], d = b[1] - a[1]; if (d > 180) d -= 360; if (d < -180) d += 360; for (var i = 0; i <= 24; i++) { var k = i / 24; o.push([a[1] + d * k, a[0] + (b[0] - a[0]) * k + Math.sin(k * Math.PI) * Math.min(9, Math.abs(d) * 0.12)]); } return o; }
  async function segui(p) {
    var s = tappeDi(p), io = ++giroVita; if (!pronta || !s) return;
    for (var i = 0; i < s.l.length; i++) {
      if (io !== giroVita) return; mostraViaggio(s, i);
      mappa.flyTo({ center: [s.l[i][1], s.l[i][0]], zoom: 4, padding: margini(), duration: calmo ? 0 : 1500 });
      await new Promise(function (r) { setTimeout(r, calmo ? 1200 : 2300); });
    }
    if (io === giroVita) { mostraViaggio(s); tuttaVita(s); }
  }
  /* Luoghi della vita e legami per chi non ha la scheda curata (dati/vite.json, scritto da strumenti/vite.py da Wikidata,
     con il confronto con la GND). Stessa forma delle tappe curate: [lat, lon, anno, tipo, nomi nelle 5 lingue, esito GND]. */
  var VITE = null;
  function tappeDi(p) {
    if (SCH[p.id]) return SCH[p.id];
    var v = VITE && VITE.p && VITE.p[p.id]; if (!v) return null;
    /* file compatto (strumenti/vite.py, compatta()): luoghi in VITE.L = [lat, lon, nomi], nomi = un testo se uguale nelle 5 lingue */
    function n5(k) { var n = VITE.L[k][2]; return typeof n === 'string' ? [n, n, n, n, n] : n; }
    var nl = luogo(p) || L.paese(p.cc), l = (v.n ? [[p.la, p.lo, p.b, 'n', [nl, nl, nl, nl, nl], '']] : []).concat((v.l || []).map(function (q) { return [VITE.L[q[0]][0], VITE.L[q[0]][1], q[1], q[2], n5(q[0]), q[3]]; }));
    return { l: l, a: (v.a || []).map(function (q) { return [VITE.L[q[0]][0], VITE.L[q[0]][1], q[1], n5(q[0]), q[2]]; }), dm: v.dm ? v.dm.map(n5) : null, r: v.r || null, wd: 1 };
  }
  function vitaBlocco(p) {
    var v = tappeDi(p), i = L.i(), h = ''; if (!v || SCH[p.id]) return '';
    function esito(q) { return q[5] === 'c' ? ' · ✓ ' + E(t('vi_si')) : q[5] === 'd' ? ' · ' + E(t('vi_no')) : ''; }
    if (v.l.length > 1 || v.a.length || v.dm) {
      h += '<h3>' + E(t('vita')) + '</h3>';
      if (v.l.length) h += '<ul class="tappe">' + v.l.map(function (q, n) { return '<li><button data-tappa="' + n + '"><b>' + E(L.anno(q[2])) + '</b><span>' + E(q[4][i]) + ' <small>· ' + E(t('t' + q[3])) + esito(q) + '</small></span></button></li>'; }).join('') + '</ul>';
      if (v.l.length > 1) h += '<p style="margin-top:10px"><button class="pieno" id="a-segui">▶ ' + E(t('segui')) + '</button></p>';
      if (v.a.length) h += '<p class="piccolo" style="margin-top:10px"><b>' + E(t('vi_altri')) + '</b></p><ul class="vi-altri">' + v.a.map(function (q) { return '<li>' + E(q[3][i]) + ' <small>· ' + E(t('t' + q[2])) + (q[4] === 'c' ? ' · ✓ ' + E(t('vi_si')) : '') + '</small></li>'; }).join('') + '</ul>';
      if (v.dm) h += '<p class="discute">' + E(t('vi_dm', { l: v.dm.map(function (n) { return n[i]; }).join(' · ') })) + '</p>';
      h += '<p class="piccolo">' + E(t('vi_fonte')) + '</p>';
    }
    if (v.r) h += legamiBlocco(v.r, true);
    return h;
  }
  function legamiBlocco(r, wd) {
    var l = r.filter(function (x) { return perId[x[1]]; }); if (!l.length) return '';
    return '<h3>' + E(t('legami')) + '</h3>' + l.map(function (x) { return '<div>' + E(t(x[0] + x[2])) + ' <button class="legame" data-id="' + x[1] + '">' + E(nome(perId[x[1]])) + '</button></div>'; }).join('') +
      (l.some(function (x) { return perId[x[1]].la !== null; }) && aperta && aperta.la !== null ? '<p style="margin-top:8px"><button class="vuoto" id="a-legami">' + E(t('vi_mappa')) + '</button></p>' : '') + (wd ? '<p class="piccolo">' + E(t('vi_legami_f')) + '</p>' : '');
  }
  /* «Chi ha conosciuto chi»: archi dal luogo di nascita della persona a quelli dei suoi legami */
  function mostraLegami(p) {
    var v = tappeDi(p); if (!pronta || !v || !v.r || p.la === null) return; giroVita++;
    var x = [], pt = [[p.la, p.lo]];
    v.r.forEach(function (r) { var q = perId[r[1]]; if (!q || q.la === null) return; pt.push([q.la, q.lo]);
      x.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: arco([p.la, p.lo], [q.la, q.lo]) } });
      x.push({ type: 'Feature', properties: { t: nome(q) + '\n' + t(r[0] + r[2]) }, geometry: { type: 'Point', coordinates: [q.lo, q.la] } }); });
    x.push({ type: 'Feature', properties: { t: nome(p) }, geometry: { type: 'Point', coordinates: [p.lo, p.la] } });
    mappa.getSource('viaggio').setData(vuota(x));
    STRATI_NOMI.concat(['gruppi', 'gruppi-numero']).forEach(function (id) { if (mappa.getLayer(id)) mappa.setLayoutProperty(id, 'visibility', 'none'); });
    STRATI_GENTE.forEach(function (id) { if (!mappa.getLayer(id)) return; mappa.setPaintProperty(id, 'circle-opacity', 0.16); mappa.setPaintProperty(id, 'circle-stroke-opacity', 0.1); });
    if (pt.length > 1) tuttaVita({ l: pt });
  }
  function luogoAffollato(l, p) {
    aperta = null; storia('');
    apri('<div class="barra"><button class="tondo" data-x>×</button></div><div class="testa" style="--c:' + COL[p.o] + '"><h2>' + E(luogo(p) || L.paese(p.cc)) + '</h2><p>' + E(t('qui', { n: l.length })) + '</p></div><ul style="margin:0 -20px">' + l.map(function (q) { return voce(q); }).join('') + '</ul>', COL[p.o]);
  }

  /* ---------- linea del tempo ---------- */
  function tempo() {
    var c = $('t-tela'), w = c.clientWidth, h = c.clientHeight, d = devicePixelRatio || 1, x = c.getContext('2d'); if (!w) return;
    c.width = w * d; c.height = h * d; x.scale(d, d); var n = Math.floor(w / 5), b = new Array(n).fill(0).map(function () { return []; }), m = 1;
    P.forEach(function (p) { if (p.b !== null && passa(p, true)) { var i = Math.min(n - 1, Math.floor(A.posto(p.b) * n)); b[i][p.o] = (b[i][p.o] || 0) + 1; } });
    b.forEach(function (q) { m = Math.max(m, q.reduce(function (a, v) { return a + (v || 0); }, 0)); });
    b.forEach(function (q, i) { var y = h - 16; q.forEach(function (v, o) { if (!v) return; var tot = q.reduce(function (a, z) { return a + (z || 0); }, 0), k = Math.max(0.6, v / tot * Math.sqrt(tot / m) * (h - 52)); x.fillStyle = COL[o]; y -= k; x.fillRect(i * w / n, y, w / n - 1, k); }); });
    x.fillStyle = '#cdd7f5'; x.font = '12px -apple-system,Arial,sans-serif'; x.textBaseline = 'alphabetic'; var ult = -99;
    [-3000, -1000, -500, 1, 500, 1000, 1300, 1500, 1600, 1700, 1800, 1900, 2000].forEach(function (a) { var s = L.anno(a), z = x.measureText(s).width, q = Math.min(w - z, Math.max(0, A.posto(a) * w - z / 2)); if (q < ult + 14) return; ult = q + z; x.fillText(s, q, h - 2); });
    if (!$('monumenti').innerHTML) $('monumenti').innerHTML = [['piramidi', -2550], ['tempio', -440], ['anfiteatro', 80], ['pagoda', 700], ['cattedrale', 1220], ['cupola', 1450], ['treno', 1825], ['torre', 1889], ['razzo', 1965]].map(function (m) { return '<i class="dis" style="left:' + (A.posto(m[1]) * 100).toFixed(2) + '%;--d:url(lib/decori/epoca-' + m[0] + '.svg)"></i>'; }).join('');
    var g = $('t-ago'); g.hidden = anno === null; if (anno !== null) g.style.left = A.posto(anno) * 100 + '%';
    $('t-stato').textContent = anno === null ? t('tempo_aiuto') : t('vivi', { a: L.anno(anno) }) + ': ' + L.numero(f.q ? P.filter(function (p) { return passa(p); }).length : visti.length);
    $('t-tutta').hidden = anno === null; $('t-play').innerHTML = (scorre ? '❚❚' : '▶') + ' <span>' + E(t(scorre ? 'ferma' : 'scorri')) + '</span>';
    $('t-vite').innerHTML = (f.q ? P.filter(function (p) { return passa(p); }) : visti).slice(0, 18).map(function (p) { return '<button data-id="' + p.id + '" style="--c:' + COL[p.o] + '">' + E(nome(p)) + '</button>'; }).join('');
    $('t-anno').setAttribute('aria-valuetext', anno === null ? t('tutta') : L.anno(anno));
  }
  var scorre = null;
  function impostaAnno(a) { anno = a; quanti = 60; $('t-anno').value = a === null ? 1000 : Math.round(A.posto(a) * 1000); if (f.q) { f.q = ''; $('cerca').value = ''; } aggiorna(); mettiConfini(); battaglie(); }
  function play() {
    if (scorre) { clearInterval(scorre); scorre = null; tempo(); return; }
    var x = anno === null || anno > 1950 ? 0 : A.posto(anno);
    scorre = setInterval(function () { x += 0.006; if (x >= 0.985) { clearInterval(scorre); scorre = null; tempo(); return; } impostaAnno(A.annoDa(x)); }, 550); impostaAnno(A.annoDa(x));
  }

  /* ---------- scheda ---------- */
  function storia(id) { try { history.replaceState(null, '', id ? '#' + id : location.pathname + location.search); } catch (e) {} }
  function apri(h) { giroVita++; var s = $('scheda'); s.innerHTML = h; s.hidden = false; s.scrollTop = 0; document.body.classList.remove('pan'); }
  function chiudi() { giroVita++; aperta = null; if (typeof Omonimi !== 'undefined' && pronta) Omonimi.togli(mappa); stopVoce(); $('scheda').hidden = true; storia(''); if (pronta) { mostraViaggio(null); mappa.getSource('scelto').setData(vuota()); mappa.easeTo({ padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 400 }); } }
  function linee(l, io) {
    var a = Math.min.apply(0, l.map(function (p) { return p.b; })), z = Math.max.apply(0, l.map(A.fine)), k = Math.max(1, z - a);
    return '<div class="linee">' + l.map(function (p) { return '<button class="linea' + (p === io ? ' io' : '') + '" data-id="' + p.id + '" title="' + E(date(p)) + '"><span>' + E(nome(p)) + '</span><span class="pista" style="--c:' + COL[p.o] + '"><i style="left:' + (p.b - a) / k * 100 + '%;width:' + (A.fine(p) - p.b) / k * 100 + '%"></i></span></button>'; }).join('') + '<div class="linea piccolo"><span></span><span style="display:flex;justify-content:space-between"><span>' + L.anno(a) + '</span><span>' + L.anno(z) + '</span></span></div></div>';
  }
  function coetanei(p) {
    if (p.b === null) return [];
    var l = P.filter(function (q) { return q !== p && q.b !== null && !(q.fl & 1) && A.insieme(p, q) >= 15; }), paesi = {}, r = [];
    l.forEach(function (q) { var c = q.cc || '-'; if ((paesi[c] || 0) < 2 && r.length < 9) { paesi[c] = (paesi[c] || 0) + 1; r.push(q); } });
    return r.concat(p).sort(function (a, b) { return a.b - b.b; });
  }
  function wiki(l, tit) { return 'https://' + l + '.wikipedia.org/wiki/' + encodeURIComponent(tit.replace(/ /g, '_')); }
  function lingueArticolo(p) {
    var o = {}; L.CODICI.forEach(function (l) { o[l] = p[l] || (l === 'en' ? p.en : ''); if (!o[l] && p.L > 30) o[l] = p.en; });
    var loc = p.ol === 'grc' ? 'el' : p.ol, n = NOMI && NOMI.n[p.id];
    if (loc && L.CODICI.indexOf(loc) < 0 && n && n[NOMI.lingue.indexOf(loc)]) o[loc] = n[NOMI.lingue.indexOf(loc)];
    return o;
  }
  function fontiPer(p) {
    var n = encodeURIComponent(nome(p)), en = encodeURIComponent(A.spoglio(p.en)), o = lingueArticolo(p), r = [];
    ((SCH[p.id] || {}).f || []).forEach(function (u) { r.push([t('f_doc') + ' · ' + u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0], u]); });
    Object.keys(o).forEach(function (l) { if (o[l]) r.push(['Wikipedia · ' + (L.NOMI[l] || L.lingua(l)), l === 'en' && p.cid ? 'https://en.wikipedia.org/?curid=' + p.cid : wiki(l, o[l])]); });
    if (/^Q/.test(p.id)) L.CODICI.forEach(function (l) { if (!o[l] && l !== 'en') r.push(['Wikipedia · ' + L.NOMI[l] + ' (' + t('se_c') + ')', 'https://www.wikidata.org/wiki/Special:GoToLinkedPage/' + l + 'wiki/' + p.id]); });
    if (/^Q/.test(p.id)) r.push(['Wikidata · ' + p.id, 'https://www.wikidata.org/wiki/' + p.id]);
    var loc = { zh: ['Chinese Text Project · 中文', 'https://ctext.org/searchbooks.pl?if=en&searchu=' + encodeURIComponent((p.or_ || '').split(' ')[0])], de: ['Deutsche Biographie · Deutsch', 'https://www.deutsche-biographie.de/search?name=' + en], ja: ['NDL · 日本語', 'https://ndlsearch.ndl.go.jp/search?cs=bib&keyword=' + encodeURIComponent((p.or_ || '').split(' ')[0])], fr: ['Gallica, BnF · Français', 'https://gallica.bnf.fr/services/engine/search/sru?operation=searchRetrieve&query=' + en], grc: ['Perseus · Ἑλληνικά', 'https://scaife.perseus.org/search/?q=' + en], el: ['Perseus · Ἑλληνικά', 'https://scaife.perseus.org/search/?q=' + en], la: ['Perseus · Latina', 'https://scaife.perseus.org/search/?q=' + en] }[p.ol];
    if (loc) r.push(loc);
    r.push(['Treccani · Italiano', 'https://www.treccani.it/enciclopedia/ricerca/' + n + '/'], ['Britannica · English', 'https://www.britannica.com/search?query=' + en], ['VIAF', 'https://viaf.org/viaf/search?query=local.names%20all%20%22' + en + '%22'], ['Library of Congress', 'https://id.loc.gov/search/?q=' + en + '&q=cs:http://id.loc.gov/authorities/names'], ['Bibliothèque nationale de France', 'https://catalogue.bnf.fr/rechercher.do?motRecherche=' + en], ['Deutsche Nationalbibliothek', 'https://portal.dnb.de/opac.htm?method=simpleSearch&query=' + en], ['Real Academia de la Historia', 'https://historia-hispanica.rah.es/search?q=' + en], ['Europeana', 'https://www.europeana.eu/search?query=' + en], ['Internet Archive', 'https://archive.org/search?query=' + en]);
    return r;
  }
  function leggenda(p) {
    var x = LEG && LEG[p.id]; if (!x) return '';
    var u = x[5], l = u.split('.')[0].replace('https://', '');
    return '<aside class="leggenda" aria-label="' + E(t('leg_t')) + '"><p class="leg-t"><b>✦ ' + E(t('leg_t')) + '</b> · ' + E(t('leg_n')) + '</p><p>' + E(x[L.i()]) + '</p><p class="piccolo"><a href="' + E(u) + '" target="_blank" rel="noopener">' + E(t('leg_f', { l: L.NOMI[l] || L.lingua(l) })) + '</a> · ' + E(t('leg_ia')) + '</p></aside>';
  }
  /* «Affidabilità visibile» (affidabilita.js, pezzo comune): contano date certe, luogo di nascita preciso, descrizione,
     scheda curata e voce di Wikipedia; fonti = archivi che danno le date (Wikidata, GND, Library of Congress) più l'archivio di partenza.
     Niente «riletta a mano»: testi e controlli sono dell'intelligenza artificiale (regola 5). */
  function affidabile(p) {
    if (typeof Affidabilita === 'undefined') return '';
    var v = VER && VER[p.id], arch = {};
    if (v) { String(v[0] || '').split('').forEach(function (c) { arch[c] = 1; }); (v[1] || []).forEach(function (x) { arch[x[0]] = 1; }); }
    var voce = { date: p.b !== null && !(p.fl & 8) && !(p.fl & 64), luogo: p.la !== null && !(p.fl & 32), descrizione: vita(p), scheda: !!SCH[p.id], wikipedia: Object.keys(lingueArticolo(p)).length > 0 };
    return Affidabilita.blocco(voce, { campi: [['date', 2], ['luogo', 2], 'descrizione', ['scheda', 2], 'wikipedia'], fonti: 1 + Object.keys(arch).length }, trG, L.attuale());
  }
  /* «Tutto su questo posto» (posto.js) sul luogo di nascita: guida, meteo, sito, musei, strada.
     Attenzione: Open-Meteo è gratuito solo per uso non commerciale: prima di vendere togliere 'meteo' o prendere il piano a pagamento */
  var RIC = null, ZONE = {}, TESTO = null, GLOBO = null;   // «I miei ricordi»; luoghi fragili: id → raggio in km (strumenti/luoghi_fragili.py, oggi nessuno)
  var PARTI_POSTO = ['guida', 'meteo', 'sito', 'musei', 'strada'];
  function datiPosto(p) { return { lat: p.la, lon: p.lo, nome: (luogo(p) || '').replace(/\s*\(.*\)$/, '') || L.paese(p.cc) }; }   // solo la città: «Vinci (Anchiano), Italia» su Europeana non trova niente
  function ponteScheda(p, conLuogo) {
    if (!conLuogo) return;
    if (typeof Posto !== 'undefined') Posto.collega($('scheda'), datiPosto(p), { tr: trG, lingua: L.attuale(), parti: PARTI_POSTO });
    if (typeof Ponte !== 'undefined' && $('ponte')) Ponte.collega({ contenitore: $('ponte'), tr: trG, lingua: L.attuale(), atlante: 'personaggi', raggio: 30, lat: p.la, lon: p.lo })
      .then(function (html) { if (html && html.indexOf('atlante-archeologico/') >= 0 && aperta === p && $('vic-arch')) $('vic-arch').remove(); });
  }
  /* «Anelli sugli omonimi» (omonimi.js, pezzo comune): le altre persone con lo stesso nome hanno un anello dorato sul luogo di nascita */
  var OMO = null;
  function anelliOmonimi(p) {
    if (typeof Omonimi === 'undefined' || !pronta) return;
    if (!OMO) OMO = P.filter(function (q) { return q.la !== null && !(q.fl & 32); }).map(function (q) { return { id: q.id, lat: q.la, lon: q.lo, n: [q.it, q.en, q.es, q.fr, q.ca] }; });
    var io = { id: p.id, lat: p.la, lon: p.lo, n: [p.it, p.en, p.es, p.fr, p.ca] };
    Omonimi.mostra(mappa, Omonimi.trova(OMO, io, function (v) { return v.n; }));
  }
  /* «Già letto» con la data e «Le mie note» (punto 20): solo su questo dispositivo (localStorage ap-letti, ap-note), mai mandati fuori */
  function dataLetto(iso) { try { return new Date(iso + 'T12:00:00').toLocaleDateString(L.LOCALI[L.attuale()], { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return iso; } }
  function mieiBlocco(p) {
    var l = letti[p.id], n = note[p.id] || '';
    return '<div class="miei"><p><button id="a-letto" aria-pressed="' + !!l + '">✓ ' + E(t('mi_letto')) + '</button> <span class="piccolo" id="a-letto-il">' + (l ? E(t('mi_letto_il', { d: dataLetto(l) })) : '') + '</span></p>' +
      '<details' + (n ? ' open' : '') + '><summary>' + E(t('mi_note')) + '</summary><textarea id="a-note" maxlength="2000" rows="3" dir="auto">' + E(n) + '</textarea><p class="piccolo">' + E(t('mi_note_n')) + '</p></details></div>';
  }
  function oggiISO() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  var notaAttesa = null;
  function scriviNota(id, testo) { testo = String(testo || '').slice(0, 2000); if (testo.trim()) note[id] = testo; else delete note[id]; scriviMem('note', note); }
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'a-note' || !aperta) return; var id = aperta.id, v = e.target.value;
    clearTimeout(notaAttesa); notaAttesa = setTimeout(function () { scriviNota(id, v); if (f.note) aggiorna(); }, 400);
  });
  function apriPersona(id, senzaVolo) {
    var p = perId[id]; if (!p) return; aperta = p; storia(id); stopVoce(); $('foglio').hidden = true;
    var s = SCH[id], i = L.i(), h = '', c = COL[p.o];
    h += '<div class="barra"><button class="tondo" data-x aria-label="' + E(t('chiudi')) + '">×</button></div><div class="testa epoca' + (p.b === null || p.b < 500 ? 0 : p.b < 1400 ? 1 : p.b < 1750 ? 2 : 3) + '" style="--c:' + c + '"><i class="dis ombra d' + p.o + '"></i>';
    if (p.or_ && A.semplice(p.or_) !== A.semplice(nome(p))) h += '<p class="orig" dir="auto">' + E(A.spoglio(p.or_)) + ' <small dir="ltr">' + E(L.lingua(p.ol)) + '</small></p>';
    h += '<h2>' + E(nome(p)) + '</h2><p>' + E(date(p)) + (A.eta(p) ? ' (' + A.eta(p) + ')' : '') + (p.b !== null && p.d === null ? ' · ' + E(t('morte_ignota')) : '') + '</p><p>' + (p.cc ? bandiera(p.cc) : '') + E([luogo(p), L.paese(p.cc)].filter(Boolean).join(', ')) + '</p><p>' + E(t('o' + p.o) + (A.semplice(t('o' + p.o)) === A.semplice(mest(p)) ? '' : ' · ' + mest(p))) + (s ? ' · ❦ ' + E(t('curata')) : '') + '</p></div><div id="affidabile">' + affidabile(p) + '</div><div class="foto" id="foto"></div>';
    collegaVoce(); h += (voceScheda ? voceScheda.bottone() : '') + '<div class="azioni"><button id="a-pref" aria-pressed="' + !!pref[id] + '">★ ' + E(t('preferito')) + '</button><button id="a-conf" aria-pressed="' + (confronto.indexOf(id) >= 0) + '">' + E(t('confronta')) + '</button><button id="a-cond">↗ ' + E(trG('Condividi')) + '</button><button id="a-link">' + E(t('copia')) + '</button>' + (typeof PerScuola !== 'undefined' ? PerScuola.bottoneCita(trG) : '') + '<button id="a-stampa">' + E(t('cl_stampa_s')) + '</button><a id="a-segnala" href="' + E(segnalazione(p)) + '">✉ ' + E(t('segnala')) + '</a></div>' + mieiBlocco(p) + (typeof Collegamenti !== 'undefined' ? Collegamenti.correggi({ qid: p.id }, trG) : '');
    h += '<p class="vita" id="vita">' + E(vita(p)) + '</p>';
    if (inglese(p)) h += '<details class="piccolo fonte"><summary>' + E(t('de_en')) + '</summary><span lang="en" dir="auto">«' + E(inglese(p)) + '»</span></details>';
    if (!s && !DES.testi[id]) h += '<div id="wiki-intro" class="wiki-intro" hidden></div>';   /* inizio della voce di Wikipedia (introWiki) */
    if (s && s.cu) h += '<div class="losapevi"><b>' + E(t('curios')) + '</b> ' + E(s.cu[i]) + '</div>';
    h += '<div id="leggenda">' + leggenda(p) + '</div>';
    var co2 = coincidenze(p).trim(); if (co2) h += '<p class="coinc"><b>' + E(t('co_t')) + '</b> ' + E(co2) + '</p>';
    if (p.fl & 32) h += '<p class="piccolo">' + E(t('de_zona')) + '</p>';
    if (p.fl & 8) h += '<p class="piccolo">' + E(t('de_date')) + '</p>'; if (p.fl & 4) h += '<p class="piccolo">' + E(t('de_bh')) + '</p>';
    if (p.fl & 1) h += '<p class="discute">' + E(t('tradiz')) + '</p>';
    if (p.la === null) h += '<p class="piccolo">' + E(t('senza_punto')) + '</p>';
    h += gne(p);
    if (!s) h += '<div id="vite-blocco">' + vitaBlocco(p) + '</div>';
    var dopo = '<h3>' + E(t('alb')) + '</h3><div id="famiglia"></div><h3>' + E(t('breve')) + '</h3><dl class="breve" id="breve">' + inBreve(p) + '</dl>';
    if (s) {
      h += '<h3>' + E(t('vita')) + '</h3><ul class="tappe">' + s.l.map(function (q, n) { return '<li><button data-tappa="' + n + '"><b>' + E(L.anno(q[2])) + '</b><span>' + E(q[4][i]) + ' <small>· ' + E(t('t' + q[3])) + '</small></span></button></li>'; }).join('') + '</ul>' + (s.l.length > 1 ? '<p style="margin-top:10px"><button class="pieno" id="a-segui">▶ ' + E(t('segui')) + '</button></p>' : '');
      h += dopo; dopo = '';
      if (s.q) h += '<h3>' + E(t('frase')) + '</h3><blockquote><p dir="auto">' + E(s.q[0]) + '</p>' + (s.q[0] !== s.q[2 + i] ? '<div>' + E(s.q[2 + i]) + '</div>' : '') + '<small>' + E(s.q[1]) + '</small></blockquote>';
      if (s.dib) h += '<h3>' + E(t('discuss')) + '</h3><p class="discute">' + E(s.dib[i]) + '</p>';
      if (s.r) h += legamiBlocco(s.r, false);
    }
    h += dopo + '<div id="verifica">' + confrontoDate(p) + '</div><div id="accadde"></div>'; var co = coetanei(p); if (co.length > 2) h += '<h3>' + E(t('contemp')) + '</h3>' + linee(co, p);
    h += '<h3>' + E(t('art')) + '</h3><div class="pillole" id="art-l"></div><div id="articolo" hidden></div>';
    h += '<div id="scritture"></div>';
    /* «Portami lì» (portami.js, pezzo comune del Metodo Atlanti): il luogo di nascita. Le coordinate sono quelle della città,
       mai della casa: quindi sempre «approssimato». Se si conosce solo la regione o il paese (bit 32) il pezzo comune
       non mette il bottone (soloZona): porterebbe in mezzo a un paese, e allora qui non si mette neanche il titolo. */
    var vai = p.la !== null && typeof Portami !== 'undefined' ? Portami.blocco({ lat: p.la, lon: p.lo, nome: [luogo(p), L.paese(p.cc)].filter(Boolean).join(', '), approssimato: true, soloZona: !!(p.fl & 32) }, function (x) { return PO_TESTI[x] ? t(PO_TESTI[x]) : trG(x); }) : '';
    if (vai) h += '<h3>' + E(t('po_dove')) + '</h3><p class="piccolo">' + E([luogo(p), L.paese(p.cc)].filter(Boolean).join(', ')) + ' · ' + E(t('po_citta')) + '</p>' + vai + (typeof Avvertenze !== 'undefined' ? Avvertenze.blocco(['luogo'], trG) : '');
    if (typeof Avvertenze !== 'undefined' && ZONE[p.id]) h += Avvertenze.zona({ zonaKm: ZONE[p.id] }, trG);   // luogo protetto: solo la zona, niente «Portami lì» (bit 32)
    /* pezzi comuni del Metodo Atlanti sul luogo di nascita (solo se si sa la città, non solo regione o paese):
       «Tutto su questo posto» (posto.js, si riempie solo quando si apre), «Il mio viaggio» (viaggio.js), «Nei dintorni, dagli altri atlanti» (ponte.js) */
    if (vai) h += (typeof Posto !== 'undefined' ? Posto.blocco(datiPosto(p), { tr: trG, lingua: L.attuale(), parti: PARTI_POSTO }) : '') +
      (typeof Viaggio !== 'undefined' ? Viaggio.bottone({ id: p.id, nome: nome(p), lat: p.la, lon: p.lo }, { tr: trG, prefisso: 'ap' }) : '') + '<div id="ponte" class="ponte"></div>';
    /* siti archeologici vicini dalla copia fissa (fonti/archeologico_mondo_indice.json): restano finché l'Atlante Archeologico
       non pubblica il suo dati/ponte.json; quando il ponte comune mostra l'Archeologico, questo riquadro si toglie (vedi ponteScheda) */
    if (VIC[id]) h += '<div id="vic-arch"><h3>' + E(t('vicini')) + '</h3><div class="link">' + VIC[id].map(function (v) { return '<a target="_blank" rel="noopener" href="https://stefanokohtao.github.io/atlante-archeologico/#' + v[0] + '">' + E(v[1]) + ' · ' + v[2] + ' km</a>'; }).join('') + '</div><p class="piccolo" style="margin-top:6px">' + E(t('vicini_n')) + '</p></div>';
    h += '<h3>' + E(t('classe')) + '</h3><ol><li>' + E(t('q1')) + '</li><li>' + E(t('q2', { n: nome(p) })) + '</li><li>' + E(t('q3')) + '</li></ol>';
    h += '<h3>' + E(t('dove_f')) + '</h3><div class="link" id="fonti-l">' + fontiPer(p).map(function (x) { return '<a target="_blank" rel="noopener" href="' + E(x[1]) + '">' + E(x[0]) + '</a>'; }).join('') + '</div>';
    apri(h); if (typeof PerScuola !== 'undefined') PerScuola.cita($('scheda'), { nome: nome(p), atlante: t('titolo'), indirizzo: INDIRIZZO + '#' + encodeURIComponent(p.id), lingua: L.attuale() }, trG);   /* «Cita questa scheda»: pezzo comune (per_scuola.js), link fisso del sito vero */
    ponteScheda(p, !!vai); s = tappeDi(p); if (s && !s.l.length) s = null; if (pronta) mostraViaggio(s || null); var lunga = s && s.l.some(function (q) { return A.km(s.l[0][0], s.l[0][1], q[0], q[1]) > 60; }); inquadra(p, !senzaVolo && !lunga); if (lunga && !senzaVolo) tuttaVita(s); scritture(p); albero(p); dallaRete(p); introWiki(p); vivo(p); accadde(p); nomeVivo(p);
  }
  function statoDi(n) { var v = IMP[n]; return L.attuale() === 'en' || !v ? n : v[{ it: 0, es: 1, fr: 2, ca: 3 }[L.attuale()]]; }
  function inBreve(p) {
    var b = BRE[p.id], r = [], e = A.eta(p); if (e) r.push([t('b_eta'), t('b_anni', { n: e })]);
    var st = (b[1] || []).filter(function (n) { return L.attuale() === 'en' || IMP[n]; }).map(statoDi); st = st.filter(function (x, i) { return st.indexOf(x) === i; }); if (st.length) r.push([t('b_stato'), st.join(', ')]);
    if (b[0]) r.push([t('b_pos'), [t('b_pos1', { a: L.numero(b[0][0]), n: L.numero(NUM.pantheon) }), t('b_pos2', { a: L.numero(b[0][1]), m: mest(p) }), p.cc ? t('b_pos3', { a: L.numero(b[0][2]), p: L.paese(p.cc) }) : ''].filter(Boolean).join(' · ')]); if (p.L) r.push([t('b_ling'), String(p.L)]);
    if (p.b !== null) r.push([t('b_cont'), L.numero(P.filter(function (q) { return q !== p && q.b !== null && A.insieme(p, q) > 0; }).length)]);
    return r.map(function (x) { return '<dt>' + E(x[0]) + '</dt><dd>' + E(x[1]) + '</dd>'; }).join('');
  }
  function albero(p) {
    var b = $('famiglia'), d = FAM[p.id]; if (!b) return;
    if (d) b.innerHTML = Famiglia.disegna(d, Famiglia.chi(p), b.clientWidth) + '<p class="piccolo">' + E(t('alb_tocca') + ' ' + t('alb_s' + d.s)) + '</p><button class="vuoto" id="a-albero">' + E(t('alb_apri')) + '</button>';
    else b.innerHTML = '<button class="vuoto" id="a-albero">' + E(t('alb_vivo')) + '</button>';
  }
  /* Se la rete c'è, Wikidata completa «In breve» e, quando ne sa di più, l'albero. */
  function vivo(p) {
    Famiglia.leggi(Famiglia.chiave(p)).then(function (d) {
      if (aperta !== p) return; $('breve').insertAdjacentHTML('beforeend', Famiglia.fatti(d));
      if (Famiglia.quanti(d) > (FAM[p.id] ? Famiglia.quanti(FAM[p.id]) : 0) && !(FAM[p.id] && FAM[p.id].s === 0)) { FAM[p.id] = d; albero(p); }
    }).catch(function () {});
  }
  function pagAlbero(d, chi, nota) {
    foglio('<h2>' + E(t('alb')) + '</h2><p class="intro">' + E(chi.nome) + '</p><div id="grande"></div><p class="piccolo">' + E(nota) + '</p><p id="alb-st" class="piccolo" role="status"></p>');
    if (d) $('grande').innerHTML = Famiglia.quanti(d) ? Famiglia.disegna(d, chi, Math.min(980, $('grande').clientWidth)) : '<p>' + E(t('alb_vuoto')) + '</p>';
  }
  /* L'albero grande: prima quello che c'è già, poi quello di Wikidata, in cui ogni parente può diventare il nuovo centro. */
  function apriAlbero(p, qid) {
    var d = p && FAM[p.id], c = p ? Famiglia.chi(p) : { nome: '…', b: null, d: null }; Foglio = function () { apriAlbero(p, qid); };
    pagAlbero(d, c, d ? t('alb_tocca') + ' ' + t('alb_s' + d.s) : ''); $('alb-st').textContent = t('alb_car'); var seg = $('grande');
    Famiglia.leggi(qid ? 'ids=' + qid : Famiglia.chiave(p)).then(function (w) {
      if (!seg.isConnected) return; if (d && d.s === 0 && Famiglia.quanti(w) <= Famiglia.quanti(d)) { $('alb-st').textContent = ''; return; }
      pagAlbero(w, { nome: p ? nome(p) : w.io.nomi[L.i()], b: w.io.b, d: w.io.d }, t('alb_nav') + ' ' + t('alb_tocca') + ' ' + t('alb_s2'));
    }).catch(function () { if (seg.isConnected) $('alb-st').textContent = t('alb_no'); });
  }
  function scritture(p) {
    if (!NOMI) return; var n = NOMI.n[p.id], o = lingueArticolo(p), b = $('art-l'); if (!b) return;
    b.innerHTML = Object.keys(o).filter(function (l) { return o[l]; }).map(function (l) { return '<button data-art="' + l + '" aria-pressed="false">' + E(L.NOMI[l] || L.lingua(l)) + '</button>'; }).join('');
    if (!n) return; var h = ['zh', 'ar', 'ru', 'el', 'he', 'hi', 'ja', 'ko', 'fa', 'tr'].map(function (l) { var v = n[NOMI.lingue.indexOf(l)]; return v ? '<div dir="auto" lang="' + l + '">' + E(A.spoglio(v)) + '<small dir="ltr">' + E(L.lingua(l)) + '</small></div>' : ''; }).join('');
    if (h) $('scritture').innerHTML = '<h3>' + E(t('altre')) + '</h3><div class="scritture">' + h + '</div>';
  }
  /* Foto e articolo arrivano da Wikipedia; se la rete manca la scheda resta completa di ciò che è scritto qui. */
  function chiediWiki(l, tit) {
    return fetch('https://' + l + '.wikipedia.org/w/api.php?origin=*&action=query&format=json&redirects=1&prop=extracts%7Cpageimages&exintro=1&explaintext=1&piprop=thumbnail%7Cname&pithumbsize=640&titles=' + encodeURIComponent(tit), { signal: AbortSignal.timeout ? AbortSignal.timeout(9000) : undefined }).then(function (r) { return r.json(); }).then(function (d) { var k = Object.keys(d.query.pages)[0], x = d.query.pages[k]; if (k < 0 || !x.extract) throw 0; return x; });
  }
  /* Foto della voce di Wikipedia, solo se il file sta su Wikimedia Commons: sotto, autore e licenza presi da Commons (extmetadata), ripuliti e passati da E(). */
  function dallaRete(p) {
    chiediWiki('en', p.en).then(function (x) {
      var u = x.thumbnail && x.thumbnail.source;
      if (aperta !== p || !x.pageimage || !u || !/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(u)) return;
      return fetch('https://commons.wikimedia.org/w/api.php?origin=*&action=query&format=json&prop=imageinfo&iiprop=extmetadata%7Curl&iiextmetadatafilter=Artist%7CLicenseShortName&titles=' + encodeURIComponent('File:' + x.pageimage), { signal: AbortSignal.timeout ? AbortSignal.timeout(9000) : undefined }).then(function (r) { return r.json(); }).then(function (d) {
        var k = Object.keys(d.query.pages)[0], f = d.query.pages[k], i = f && f.imageinfo && f.imageinfo[0]; if (k < 0 || !i || aperta !== p) return;
        var m = i.extmetadata || {}, chi = A.testoCommons(m.Artist && m.Artist.value), lic = A.testoCommons(m.LicenseShortName && m.LicenseShortName.value), pag = /^https:\/\/commons\.wikimedia\.org\//.test(i.descriptionurl || '') ? i.descriptionurl : '';
        if (!lic) return;
        var g = new Image(); g.alt = nome(p); g.src = u; g.onload = function () {
          if (aperta !== p) return; var c = document.createElement('p'); c.className = 'credito';
          c.innerHTML = E(t('foto_di')) + ' ' + E(chi || t('foto_ignoto')) + ' · ' + E(lic) + ' · ' + (pag ? '<a href="' + E(pag) + '" target="_blank" rel="noopener">Wikimedia Commons</a>' : 'Wikimedia Commons');
          $('foto').replaceChildren(g, c);
        };
      });
    }).catch(function () {});
  }
  /* Inizio della voce di Wikipedia nelle schede senza testo curato (29/12/2026): nella lingua scelta se la voce esiste,
     se no in inglese con «Traduci». Si mostra solo se è la persona giusta (A.introGiusta: stesso codice Wikidata, o l'anno
     di nascita o di morte nel testo); testo dei volontari di Wikipedia, licenza CC BY-SA, con il link alla voce. */
  function introWiki(p) {
    var b = $('wiki-intro'), l = L.attuale(); if (!b) return;
    function pag(lin, tit, ll) {
      return fetch('https://' + lin + '.wikipedia.org/w/api.php?origin=*&action=query&format=json&redirects=1&prop=extracts%7Cpageprops' + (ll ? '%7Clanglinks&lllang=' + ll : '') + '&exintro=1&explaintext=1&ppprop=wikibase_item%7Cdisambiguation&titles=' + encodeURIComponent(tit), { signal: AbortSignal.timeout ? AbortSignal.timeout(9000) : undefined })
        .then(function (r) { return r.json(); }).then(function (d) { var k = Object.keys(d.query.pages)[0]; return k < 0 ? null : d.query.pages[k]; });
    }
    function mostra(lin, x) {
      var testo = A.introBreve(x.extract, 900); if (aperta !== p || !b.isConnected || !testo) return;
      var url = 'https://' + lin + '.wikipedia.org/wiki/' + encodeURIComponent(x.title.replace(/ /g, '_'));
      b.innerHTML = '<h3>' + E(t('wi_t')) + '</h3><div class="wi-testo" dir="auto" lang="' + lin + '"></div><p class="piccolo wi-nota"></p><p class="piccolo"><a target="_blank" rel="noopener" href="' + E(url) + '">' + E(t('wi_leggi')) + ' ↗</a></p>';
      var tx = b.querySelector('.wi-testo'), nt = b.querySelector('.wi-nota'), n = t('wi_n', { l: L.NOMI[lin] || L.lingua(lin) });
      tx.textContent = testo; nt.textContent = n;
      if (lin !== l) { var k = document.createElement('button'); k.className = 'vuoto'; k.textContent = t('traduci'); k.onclick = function () { traduci(testo, lin, k, { testo: tx, nota: nt, dopo: n }); }; b.appendChild(k); }
      b.hidden = false;
    }
    function daTitoloInglese() {
      return pag('en', p.en, l !== 'en' ? l : '').then(function (en) {
        if (aperta !== p || !A.introGiusta(en, p)) return;
        var tit = l !== 'en' && en.langlinks && en.langlinks[0] && en.langlinks[0]['*'], q = (en.pageprops || {}).wikibase_item;
        if (!tit) return mostra('en', en);
        return pag(l, tit).then(function (x) { var pp = (x && x.pageprops) || {}, ok = x && x.extract && x.extract.length >= 60 && !('disambiguation' in pp) && (!q || !pp.wikibase_item || pp.wikibase_item === q); mostra(ok ? l : 'en', ok ? x : en); }, function () { mostra('en', en); });
      });
    }
    /* con il codice Wikidata il titolo esatto della voce, nella lingua scelta o in inglese, viene da Wikidata (i nomi inglesi dell'atlante non sempre sono il titolo) */
    if (!/^Q\d+$/.test(p.id)) { daTitoloInglese().catch(function () {}); return; }
    fetch('https://www.wikidata.org/w/api.php?origin=*&format=json&action=wbgetentities&props=sitelinks&ids=' + p.id + '&sitefilter=' + (l === 'en' ? 'enwiki' : l + 'wiki%7Cenwiki'), { signal: AbortSignal.timeout ? AbortSignal.timeout(9000) : undefined })
      .then(function (r) { return r.json(); }).then(function (d) {
        var sl = (d.entities && d.entities[p.id] && d.entities[p.id].sitelinks) || {}, lin = sl[l + 'wiki'] ? l : sl.enwiki ? 'en' : '';
        if (!lin || aperta !== p) return;
        return pag(lin, sl[lin + 'wiki'].title).then(function (x) { if (aperta === p && A.introGiusta(x, p)) mostra(lin, x); });
      }).catch(function () { daTitoloInglese().catch(function () {}); });
  }
  function articolo(l) {
    var p = aperta, b = $('articolo'), o = lingueArticolo(p); b.hidden = false; b.textContent = t('art_car');
    document.querySelectorAll('[data-art]').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.art === l); });
    chiediWiki(l, o[l]).then(function (x) {
      if (aperta !== p) return; b.innerHTML = '<div dir="auto" id="art-testo" lang="' + l + '"></div><p class="piccolo" id="art-nota" style="margin-top:10px"></p>'; $('art-testo').textContent = x.extract; $('art-nota').textContent = t('art_n');
      if (l !== L.attuale()) { var k = document.createElement('button'); k.className = 'vuoto'; k.textContent = t('traduci'); k.onclick = function () { traduci(x.extract, l, k); }; b.append(k); }
    }).catch(function () { if (aperta === p) b.textContent = t('art_no'); });
  }
  /* Il nome della persona nella lingua della voce (titolo, nome inglese, cognome) torna dopo la traduzione come nome nella lingua scelta. */
  function nomiDaProteggere(p, da) {
    var tit = A.spoglio((lingueArticolo(p) || {})[da] || ''), giusto = nome(p), v = [[tit, giusto], [A.spoglio(p.en), giusto]];
    [tit, A.spoglio(p.en)].forEach(function (x) { var w = x.split(/\s+/); if (w.length > 1 && /^[A-ZÀ-Ý]/.test(w[w.length - 1]) && w[w.length - 1].length >= 4) v.push([w[w.length - 1], w[w.length - 1]]); });
    return v;
  }
  async function traduci(testo, da, k, dove) {
    var a = L.attuale(), o = [], tx = (dove && dove.testo) || $('art-testo'), nt = (dove && dove.nota) || $('art-nota'), dopo = (dove && dove.dopo) || t('art_n'); k.disabled = true;
    try {
      var nomi = nomiDaProteggere(aperta, da); for (var z of A.spezza(testo, 1400)) { var pr = A.proteggiNomi(z, nomi); var r = await fetch('https://translate.wmcloud.org/api/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ source_language: { no: 'nb' }[da] || da, target_language: a, format: 'text', content: pr.testo }) }); var d = await r.json(); if (!d.translation) throw 0; o.push(A.rimettiNomi(d.translation, pr.segni)); if (!k.isConnected) return; tx.textContent = o.join(' '); tx.lang = a; }
      nt.textContent = t('trad_ok') + ' ' + dopo; k.remove();
    } catch (e) { if (k.isConnected) { nt.textContent = t('trad_no'); k.disabled = false; } }
  }
  /* «Ascolta la scheda»: pezzo comune voce.js (28/12/2026), solo con le voci del dispositivo (prima il browser poteva scegliere una voce di Google,
     che manda il testo a un server). Legge il nome e la vita; si ferma quando la scheda cambia o si chiude. */
  var voceScheda = null;
  function localeVoce() { return L.LOCALI[L.attuale()]; }
  function collegaVoce() {
    if (voceScheda || typeof Voce === 'undefined') return;
    voceScheda = Voce.collega({ radice: $('scheda'), tr: trG, locale: localeVoce,
      testi: function () { return aperta ? [nome(aperta), $('vita') ? $('vita').textContent : ''] : []; } });
  }
  function stopVoce() { if (voceScheda) voceScheda.ferma(); }
  /* «Segnala un errore»: mail già compilata (atlante, scheda, link, lingua) all'indirizzo comune degli atlanti (Metodo Atlanti, punto 19). */
  function indirizzoSegnalazioni() { return ['earthandbeyond.problems', 'gmail.com'].join('@'); }
  function segnalazione(p) {
    var link = location.href.split('#')[0] + '#' + p.id;
    var corpo = t('seg_testo') + '\n\n\n---\nAtlante dei Personaggi Storici\n' + nome(p) + ' (' + p.id + ')\n' + link + '\n' + L.NOMI[L.attuale()];
    return 'mailto:' + indirizzoSegnalazioni() + '?subject=' + encodeURIComponent('[Atlante Personaggi] ' + t('seg_ogg') + ': ' + nome(p)) + '&body=' + encodeURIComponent(corpo);
  }
  /* «Condividi» (punto 17, come nel modello): la finestra di condivisione del telefono; dove non c'è, copia il link */
  function condividi(p, b) {
    var url = location.href.split('#')[0] + '#' + p.id;
    if (navigator.share) navigator.share({ title: nome(p) + ' · ' + t('titolo'), url: url }).catch(function () {});
    else copia(url, b);
  }
  function copia(testo, b) { var v = b.textContent; function ok() { b.textContent = t('copiato'); setTimeout(function () { b.textContent = v; }, 1500); } if (navigator.clipboard) navigator.clipboard.writeText(testo).then(ok, function () {}); }
  function avviso(x) { var n = $('conf-nota'); n.hidden = false; n.textContent = x; setTimeout(mettiConfini, 5000); }

  /* ---------- fogli: numeri, confronto, fonti ---------- */
  var FRONTE = { guerre: 'd-guerre', scoperte: 'd-scoperte', numeri: 'd-numeri', fonti: 'd-fonti', scuola: 'd-scuola', giochi: 'gi-niente', Foglio: 'd-albero', apri: 'd-scuola' };
  function foglio(h) { stopVoce(); $('foglio').innerHTML = '<div class="barra"><button class="tondo" data-xf aria-label="' + E(t('chiudi')) + '">×</button></div><i class="dis fronte ' + (FRONTE[Foglio && Foglio.name] || 'd-fonti') + '"></i>' + h; $('foglio').hidden = false; $('foglio').scrollTop = 0; document.body.classList.remove('pan'); }
  function barre(l, tot) { var m = Math.max.apply(0, l.map(function (x) { return x[1]; })); return l.map(function (x) { return '<div class="barrav"' + (x[2] ? ' style="--c:' + x[2] + '"' : '') + '><span>' + (x[3] ? '<button data-id="' + x[3] + '">' + E(x[0]) + '</button>' : E(x[0])) + '</span><i style="width:' + x[1] / m * 100 + '%"></i><b>' + (tot ? Math.round(x[1] / tot * 100) + '%' : L.numero(x[1])) + '</b></div>'; }).join(''); }
  var OVEST = ' AL AD AT BY BE BA BG HR CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB VA XK FO IM US CA ';
  function numeri() {
    var o = [0, 0, 0, 0, 0, 0, 0, 0], cc = {}, d = 0, ds = 0, w = 0, con = 0; P.forEach(function (p) { o[p.o]++; d += p.g; ds += p.fl & 16 ? 0 : 1; if (p.cc) { con++; cc[p.cc] = (cc[p.cc] || 0) + 1; if (OVEST.indexOf(' ' + p.cc + ' ') >= 0) w++; } });
    var pa = Object.keys(cc).map(function (k) { return [L.paese(k), cc[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 12), S = NUM.secoli, k = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19].filter(function (x) { return S[x]; }), v = k.map(function (x) { return S[x][1] / S[x][0] * 100; }), m = Math.max.apply(0, v);
    foglio('<h2>' + E(t('nu_t')) + '</h2><p class="intro">' + E(t('nu_i')) + '</p><div class="cifre">' + [[L.numero(P.length), 'nu1'], [L.numero(NUM.archivio), 'nu2'], [Math.round(d / ds * 100) + '%', 'nu3'], [Math.round(w / con * 100) + '%', 'nu4']].map(function (x) { return '<div><strong>' + x[0] + '</strong><span>' + E(t(x[1])) + '</span></div>'; }).join('') + '</div>' +
      '<h3>' + E(t('nu_d')) + '</h3><div class="istogramma" style="margin-top:24px">' + v.map(function (x) { return '<div style="height:' + x / m * 88 + '%"><span>' + Math.round(x) + '%</span></div>'; }).join('') + '</div><div class="ist-x">' + k.map(function (x) { return '<span>' + x * 100 + '</span>'; }).join('') + '</div><p class="piccolo">' + E(t('nu_dn', { n: L.numero(NUM.dataset) })) + '</p>' +
      '<div class="colonne"><div><h3>' + E(t('nu_c')) + '</h3>' + barre(o.map(function (x, i) { return [t('o' + i), x, COL[i]]; }).sort(function (a, b) { return b[1] - a[1]; }), P.length) + '</div><div><h3>' + E(t('nu_p')) + '</h3>' + barre(pa) + '</div><div><h3>' + E(t('nu_f')) + '</h3>' + barre(P.slice().sort(function (a, b) { return b.L - a.L; }).slice(0, 12).map(function (p) { return [nome(p), p.L, COL[p.o], p.id]; })) + '<p class="piccolo">' + E(t('nu_fn')) + '</p></div></div>' + testoConfronto());
  }
  function giochi() { if (GIO) GIO.apri(); }
  function guerre() {
    var i = L.i(); foglio('<h2>' + E(t('gu_f')) + '</h2><p class="intro">' + E(t('gu_i')) + '</p><div class="guerre">' + GUE.map(function (g) {
      return '<section><h3>' + E(g.n[i]) + '</h3><p>' + E(periodo(g)) + '</p><div class="gente">' + g.p.map(function (x) { return '<button data-id="' + x[0] + '" style="--c:' + COL[perId[x[0]].o] + '"' + (x[1] ? ' class="capo"' : '') + '>' + E(nome(perId[x[0]])) + '</button>'; }).join('') + '</div><button class="legame" data-guerra="' + g.id + '">' + E(t('gu_mappa')) + '</button></section>'; }).join('') + '</div><p class="piccolo">' + E(t('gu_n')) + '</p>');
  }
  var tipoS = '';
  function scoperte() {
    var i = L.i(), sec = null, h = '<h2>' + E(t('sc_f')) + '</h2><p class="intro">' + E(t('sc_i2')) + '</p><div class="pillole">' + [['', 'sc_tutte'], ['i', 'sc_inv'], ['s', 'sc_sco']].map(function (x) { return '<button data-ts="' + x[0] + '" aria-pressed="' + (tipoS === x[0]) + '">' + E(t(x[1])) + '</button>'; }).join('') + '</div><div class="scop">';
    SCO.forEach(function (x) { if (tipoS && x[2] !== tipoS) return; var p = perId[x[0]]; h += '<div><b>' + E(L.anno(x[1])) + '</b><span><button class="legame" data-id="' + p.id + '">' + E(nome(p)) + '</button> ' + E(x[3][i]) + '</span></div>'; });
    foglio(h + '</div><p class="piccolo">' + E(t('sc_n')) + '</p>');
  }
  function mostraGuerra(id) {
    if (scorre) play(); f = { q: '', o: null, cc: '', m: '', donne: false, curate: false, pref: false, guerre: false, scop: false, guerra: id }; $('cerca').value = ''; ['s-donne', 's-curate', 's-pref', 's-letti', 's-note', 's-guerre', 's-scop'].forEach(function (i) { $(i).checked = false; });
    $('foglio').hidden = true; Foglio = null; if (!$('scheda').hidden) chiudi(); scritte(); impostaAnno(null);
    var l = visti.filter(function (p) { return p.la !== null; }); if (l.length > 1 && pronta) { var b = new maplibregl.LngLatBounds(); l.forEach(function (p) { b.extend([p.lo, p.la]); }); mappa.fitBounds(b, { padding: 80, maxZoom: 5, duration: calmo ? 0 : 1400 }); }
  }
  function testoConfronto() {
    var l = confronto.map(function (i) { return perId[i]; }), h = '<h3 id="cf">' + E(t('cf_t')) + '</h3>'; if (l.length < 2) return h + '<p>' + E(t('cf_v')) + '</p>' + l.map(riga).join('');
    function riga(p) { return '<p>' + E(nome(p)) + ' <button class="legame" data-togli="' + p.id + '">' + E(t('togli')) + '</button></p>'; }
    var d = l.filter(function (p) { return p.b !== null; }); if (d.length > 1) h += linee(d);
    h += '<div class="colonne" style="margin-top:16px">' + l.map(function (p) { return '<div><strong><button class="legame" data-id="' + p.id + '">' + E(nome(p)) + '</button></strong><div>' + E(date(p)) + '</div><div>' + E([luogo(p), L.paese(p.cc)].filter(Boolean).join(', ')) + '</div><div>' + E(mest(p)) + '</div><button class="legame" data-togli="' + p.id + '">' + E(t('togli')) + '</button></div>'; }).join('') + '</div><ul style="margin-top:12px">';
    for (var i = 0; i < d.length; i++) for (var j = i + 1; j < d.length; j++) { var n = A.insieme(d[i], d[j]), a = d[i], b = d[j]; h += '<li style="padding:5px 0">' + E(n > 0 && a.la !== null && b.la !== null ? t('cf_si', { a: nome(a), b: nome(b), n: n, k: L.numero(Math.round(A.km(a.la, a.lo, b.la, b.lo))) }) : n > 0 ? '' : t('cf_no', { a: nome(a), b: nome(b), n: -n })) + '</li>'; }
    return h + '</ul>';
  }
  function fonti() {
    var x = [['Pantheon 1.0', 'https://doi.org/10.1038/sdata.2015.75', 'CC0', 'fo_p'], ['Age Dataset', 'https://github.com/Moradnejad/AgeDataset', 'CC BY 4.0', 'fo_a'], ['National Gallery of Art, Washington', 'https://github.com/NationalGalleryOfArt/opendata', 'CC0', 'fo_v'], ['Tate', 'https://github.com/tategallery/collection', 'CC0', 'fo_v'], ['Cooper Hewitt, Smithsonian', 'https://github.com/cooperhewitt/collection', 'CC0', 'fo_v'], ['Minneapolis Institute of Art', 'https://github.com/artsmia/collection', 'CC0', 'fo_v'], ['Whitney Museum', 'https://github.com/whitneymuseum/open-access', 'CC0', 'fo_v'], ['Office of the Historian, U.S. Department of State', 'https://github.com/HistoryAtState/people', 'CC0', 'fo_v'], ['U.S. Congress legislators', 'https://github.com/unitedstates/congress-legislators', 'CC0', 'fo_v'], ['Perseus Catalog', 'https://github.com/PerseusDL/catalog_data', 'CC BY-SA', 'fo_v'], ['DraCor', 'https://dracor.org/', 'CC0', 'fo_v'], ['BHHT: A cross-verified database of notable people', 'https://doi.org/10.1038/s41597-022-01369-4', 'CC BY-SA 4.0 / CC BY-NC-SA 4.0', 'fo_h', 'condizioni'], ['Wikidata', 'https://www.wikidata.org/', 'CC0', 'fo_e'], ['GeoNames', 'https://www.geonames.org/', 'CC BY 4.0', 'fo_g'], ['historical-basemaps', 'https://github.com/aourednik/historical-basemaps', 'GPL-3.0', 'fo_b'], ['Natural Earth', 'https://www.naturalearthdata.com/', 'PD', 'fo_n'], ['Wikipedia', 'https://www.wikipedia.org/', 'CC BY-SA 4.0', 'fo_w'], ['Wikivoyage', 'https://www.wikivoyage.org/', 'CC BY-SA 4.0', 'fo_vy'], ['OpenStreetMap (OpenFreeMap, Nominatim)', 'https://www.openstreetmap.org/copyright', 'ODbL', 'fo_osm'], ['Open-Meteo', 'https://open-meteo.com/', 'CC BY 4.0', 'fo_om', 'condizioni'], ['IM Fell English, Igino Marini', 'https://github.com/google/fonts/tree/main/ofl/imfellenglish', 'SIL OFL 1.1', 'fo_ca']], g = 'https://stefanokohtao.github.io/';
    foglio('<h2>' + E(t('fo_t')) + '</h2><p><a href="#famiglie" id="apri-famiglie">' + E(trG('Foglio per la scuola e le famiglie')) + '</a></p><div class="colonne"><div><h3>' + E(t('fo1')) + '</h3><div class="link">' + x.map(function (q) { return '<div style="padding:8px 0;border-bottom:1px solid var(--riga)"><a style="display:inline;border:0;padding:0" target="_blank" rel="noopener" href="' + q[1] + '">' + q[0] + '</a> (' + q[2] + '): ' + E(t(q[3])) + (typeof PerScuola !== 'undefined' ? PerScuola.riuso(q[4] || 'libero', trG) : '') + '</div>'; }).join('') + '</div></div><div><h3>' + E(t('fo2')) + '</h3><ol>' + t('fo_l').map(function (q) { return '<li>' + E(q) + '</li>'; }).join('') + '</ol><h3>' + E(t('fo3')) + '</h3><div class="link"><a target="_blank" rel="noopener" href="' + g + 'atlante-archeologico/">' + E(t('at1')) + '</a><a target="_blank" rel="noopener" href="' + g + 'atlante-fauna/">' + E(t('at2')) + '</a><a target="_blank" rel="noopener" href="' + g + 'atlante-del-vino/">' + E(t('at3')) + '</a></div></div></div>');
  }

  /* «Foglio per la scuola e le famiglie» (per_scuola.js, pezzo comune; link #famiglie). In «dice» solo ciò che è vero qui: la posizione resta
     sul dispositivo (vicino.js), la ricerca nel mondo va a Nominatim solo con Invio (ricerca.js), le schede si traducono con MinT (traduci), molti testi sono scritti con l'IA; «nomi» = i bottoni come si chiamano qui */
  function famiglie() {
    if (typeof PerScuola === 'undefined') return;
    foglio(PerScuola.foglio({ atlante: t('titolo'), indirizzo: INDIRIZZO, dice: ['posizione', 'ricerca', 'traduttore', 'ia'], nomi: { fonti: t('fonti'), vicino: t('vi_btn') } }, trG));
    var b = $('foglio').querySelector('.foglio-stampa'); if (b) b.onclick = function () { var h = document.documentElement; h.classList.add('stampa-foglio'); addEventListener('afterprint', function via() { h.classList.remove('stampa-foglio'); removeEventListener('afterprint', via); }); try { print(); } catch (e) {} };
  }
  /* ---------- pagina ---------- */
  function scritte() {
    document.documentElement.lang = L.attuale(); document.title = t('titolo');
    /* chi installa l'atlante mentre legge in catalano ha nome e avvio in catalano (stesso id: è la stessa app) */
    var mf = document.querySelector('link[rel="manifest"]'); if (mf) mf.setAttribute('href', L.attuale() === 'ca' ? 'app.ca.webmanifest' : 'app.webmanifest');
    var ti = document.querySelector('meta[name="apple-mobile-web-app-title"]'); if (ti) ti.setAttribute('content', L.attuale() === 'ca' ? 'Personatges' : 'Personaggi');
    document.querySelectorAll('[data-t]').forEach(function (e) { e.textContent = t(e.dataset.t); });
    $('cerca').placeholder = t('cerca'); $('cerca').setAttribute('aria-label', t('cerca')); $('t-anno').setAttribute('aria-label', t('anno_scegli')); $('chiudi-pannello').setAttribute('aria-label', t('chiudi')); $('mappa-no').textContent = t('mappa_no');
    $('lingue').innerHTML = L.CODICI.map(function (c) { return '<button data-l="' + c + '" aria-pressed="' + (c === L.attuale()) + '">' + L.NOMI[c] + '</button>'; }).join('');
    var n = [0, 0, 0, 0, 0, 0, 0, 0], cc = {}, mm = {}; P.forEach(function (p) { n[p.o]++; if (p.cc) cc[p.cc] = (cc[p.cc] || 0) + 1; mm[p.m] = (mm[p.m] || 0) + 1; });
    $('campi').innerHTML = n.map(function (x, i) { return '<button class="chip" data-o="' + i + '" style="--c:' + COL[i] + '" aria-pressed="' + (f.o === null || f.o === i) + '"><i class="dis d' + i + '"></i>' + E(t('o' + i)) + ' <b>' + L.numero(x) + '</b></button>'; }).join('');
    function op(l, v, tutti) { return '<option value="">' + E(tutti) + '</option>' + l.sort(function (a, b) { return a[1].localeCompare(b[1], L.attuale()); }).map(function (x) { return '<option value="' + x[0] + '"' + (String(v) === String(x[0]) ? ' selected' : '') + '>' + E(x[1]) + ' (' + x[2] + ')</option>'; }).join(''); }
    $('paese').innerHTML = op(Object.keys(cc).map(function (k) { return [k, L.paese(k), cc[k]]; }), f.cc, t('tutti_paesi'));
    $('mestiere').innerHTML = op(Object.keys(mm).map(function (k) { return [k, MEST[k][L.i()], mm[k]]; }), f.m, t('tutti_mest'));
  }
  function cambiaLingua(c) { L.imposta(c); scriviMem('lingua', c); confAnno = null; if (RIC) RIC.disegna(); if (TESTO) TESTO.disegna(); if (GLOBO) GLOBO.disegna(); if (ADESSO) ADESSO.aggiorna(); if (typeof Testo !== 'undefined') Testo.comandiMappa($('mappa'), trG); var id = aperta && aperta.id, fo = !$('foglio').hidden && Foglio; scritte(); aggiorna(); mettiConfini(); Scuola.lingua(); if (typeof Classe !== 'undefined') Classe.lingua(); if (VIAGGIO) VIAGGIO.aggiorna(); if (NOV) { var nv = !$('novita').hidden; NOV.carica().then(function () { if (nv) NOV.apri(); }); } if (id) apriPersona(id, true); else if (!$('scheda').hidden) $('scheda').hidden = true; if (fo) Foglio(); }
  var Foglio = null;
  /* Ricerca con bandierina (ricerca.js, pezzo comune del Metodo Atlanti): tendina con i personaggi in tutte le lingue e scritture
     e con le città del mondo; il filtro dell'elenco sotto resta com'era. */
  var RI_TESTI = { 'Nel mondo': 'ri_mondo', 'Cerca «{nome}» fra città e paesi del mondo': 'ri_cerca', 'risultati': 'ri_ris', 'Cerco il luogo…': 'ri_cerco',
    'Non trovo questo luogo. Prova a scriverlo in un altro modo.': 'ri_non', 'Il servizio che cerca i luoghi non risponde. Riprova fra poco.': 'ri_giu', 'Nessun risultato': 'ri_nessuno' };
  var puntina = null;
  /* «Vicino a me» (vicino.js, pezzo comune del Metodo Atlanti): i personaggi nati vicino a dove sei.
     Contano solo i luoghi di nascita con la città (non quelli di cui si sa solo regione o paese, bit 32).
     VIC_ORD è l'elenco ordinato per distanza (i filtri e l'anno scelto valgono ancora), VIC_KM la distanza per id. */
  var VIC_ORD = null, VIC_KM = null, VICINO = null;
  /* Giochi e carte: giochi.js è il motore comune del Metodo Atlanti (identico al modello, non modificarlo qui);
     i giochi propri del Personaggi, la rarità e il travaso del vecchio album stanno in giochi-personaggi.js. */
  var POSTO = null, GIO = null, GD = { D: { p: {}, v: [], i: [] } };
  function trG(x) { return L.V['g:' + x] ? t('g:' + x) : /^gi_/.test(x) && L.V[x] ? t(x) : x; }
  /* posizione nella notorietà (0 = il più noto) */
  function posto(p) { if (!POSTO) { POSTO = {}; P.slice().sort(function (a, b) { return b.h - a.h; }).forEach(function (q, k) { POSTO[q.id] = k; }); } return POSTO[p.id]; }
  /* Suoni, coriandoli e gradi dei vecchi giochi, collegati ai ganci del motore comune (evento, menuExtra):
     giochi.js resta identico al modello. */
  /* i suoni dei giochi li fa il motore comune (suoni.js, timbro «campane»); qui solo il vecchio «spento» (ap-suoni = 'false') portato nel formato nuovo ('0') */
  try { var vs = localStorage.getItem('ap-suoni'); if (vs === 'false' || vs === 'true') localStorage.setItem('ap-suoni', vs === 'false' ? '0' : '1'); } catch (e) {}
  function festa(n) {
    if (calmo || !n) return;
    var b = document.createElement('div'), c = ['#ffd98a', '#e9bf6c', '#6f93cf', '#d9694f', '#69b89e']; b.className = 'gi-festa'; b.setAttribute('aria-hidden', 'true');
    for (var k = 0; k < n; k++) b.innerHTML += '<i style="--x:' + (Math.random() * 100).toFixed(1) + '%;--r:' + (Math.random() * 1.2).toFixed(2) + 's;--c:' + c[k % c.length] + '">★</i>';
    document.body.appendChild(b); setTimeout(function () { b.remove(); }, 3200);
  }
  function carteVinte() { try { return Object.keys(JSON.parse(localStorage.getItem('ap-album')) || {}).filter(function (id) { return perId[id]; }).length; } catch (e) { return 0; } }
  function gradoHTML() {
    var n = carteVinte(), g = GiochiAtlante.grado(n);
    return '<div class="gi-grado"><p><b>' + E(t('gi_r' + g.k)) + '</b><i style="--p:' + Math.round(g.parte * 100) + '%"></i></p><p class="giochi-nota">' +
      E(g.prossimo === null ? t('gi_massimo') : t('gi_prossimo', { n: L.numero(g.mancano), g: t('gi_r' + g.prossimo) })) + '</p></div>';
  }
  /* ganci del motore comune (o.evento, o.menuExtra): un errore qui non ferma mai il gioco */
  function eventoGioco(tipo, d) {
    if (tipo === 'caccia-inizio' || tipo === 'caccia-fine') { cacciaOra = tipo === 'caccia-inizio'; stratiCaccia(); return; }
    if (tipo === 'giusta') festa((d.stelle || 1) * 8);   // i suoni li fa il motore (suoni.js)
    else if (tipo === 'fine') festa(30);
  }
  /* «Novità del mese»: pezzo comune del Metodo Atlanti (novita.js); dati/novita_mese.json lo scrive il giro mensile (strumenti/novita_mese.py) */
  var NOV = null;
  /* «Qui e adesso» (adesso.js, pezzo comune, punto 48): chi è nato o morto nel mese scelto. Giorno e mese da Wikidata, solo dove sono certi
     (strumenti/giorni.py: precisione al giorno, stesso anno dell'atlante, calendario giuliano riportato come nella fonte). Meno di 20 voci: bottone nascosto. */
  var ADESSO = null, GIORNI = null;
  function giornoMese(m, g, anno, giul) {
    var s, d = new Date(Date.UTC(2000, m - 1, g));   // i numeri della fonte così come sono: nessuna conversione di calendario
    try {
      if (anno > 0) { d.setUTCFullYear(anno); s = new Intl.DateTimeFormat(L.LOCALI[L.attuale()], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d); }   // «25 de desembre de 1642»
      else s = new Intl.DateTimeFormat(L.LOCALI[L.attuale()], { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(d) + ' ' + L.anno(anno);
    } catch (e) { s = g + '/' + m + ' ' + L.anno(anno); }
    return s + (giul ? ' ' + t('aq_giul') : '');
  }
  function collegaAdesso() {
    if (typeof Adesso === 'undefined') return;
    ADESSO = Adesso.collega({
      bottone: $('apri-adesso'), tr: trG, lingua: function () { return L.attuale(); }, frase: 'Chi è nato o morto in questo mese. Giorno e mese da Wikidata, solo dove sono certi.',   // trG la traduce a ogni disegno
      voci: function () { return GIORNI ? Object.keys(GIORNI).filter(function (id) { return perId[id]; }).map(function (id) { return perId[id]; }) : []; },
      come: { id: function (p) { return p.id; }, nome: function (p) { return nome(p); }, lat: function (p) { return p.fl & 32 ? null : p.la; }, lon: function (p) { return p.fl & 32 ? null : p.lo; } },
      quando: function (p, m) {
        var x = GIORNI[p.id], r = [];
        if (x[0] === m) r.push(t('aq_nato', { d: giornoMese(x[0], x[1], p.b, x[2]) }));
        if (x[3] === m) r.push(t('aq_morto', { d: giornoMese(x[3], x[4], p.d, x[5]) }));
        return r.length ? { motivo: r.join(' · '), forza: p.h || 0, fonte: { nome: 'Wikidata', url: 'https://www.wikidata.org/wiki/' + p.id } } : null;   // la pagina da cui vengono giorno e mese
      },
      ci: function () { return !!GIORNI && Object.keys(GIORNI).length >= 20; },
      apri: function (id) { if (perId[id]) apriPersona(id); }
    });
    leggi('giorni').then(function (d) { GIORNI = d && d.voci || null; ADESSO.aggiorna(); }).catch(function () {});
  }
  function collegaNovita() {
    if (typeof Novita === 'undefined') return;
    NOV = Novita.collega({
      bottone: $('apri-novita'), tr: trG, lingua: function () { return L.attuale(); }, prefisso: 'ap', file: dati('novita_mese'),
      voci: function () { return P; }, come: { id: function (p) { return p.id; }, nome: function (p) { return nome(p); } },
      apri: function (id) { if (perId[id]) apriPersona(id); }, giochi: giochi,
      testi: { 'Nuovi: {n}': 'Personaggi nuovi: {n}', 'Corretti: {n}': 'Personaggi corretti: {n}', 'Tolti: {n}': 'Personaggi tolti: {n}' }
    });
    NOV.carica();
  }
  /* Durante la «Caccia sul globo» punti e nomi dei personaggi si nascondono: il nome sul luogo di nascita svelerebbe la risposta.
     Il motore manda 'caccia-inizio' e 'caccia-fine' (una volta sola, anche fra due cacce di fila); se la mappa non è ancora
     caricata, si nasconde al suo caricamento. */
  var CACCIA_STRATI = ['gente', 'nomi', 'gente2', 'nomi2', 'gruppi', 'gruppi-numero', 'scelto', 'tappe', 'tappe-t'], cacciaPrima = null, cacciaOra = false;
  function stratiCaccia() {
    if (!mappa || !pronta) return;
    if (cacciaOra && !cacciaPrima) {
      cacciaPrima = {};
      CACCIA_STRATI.forEach(function (id) { if (mappa.getLayer(id)) { cacciaPrima[id] = mappa.getLayoutProperty(id, 'visibility') || 'visible'; mappa.setLayoutProperty(id, 'visibility', 'none'); } });
    } else if (!cacciaOra && cacciaPrima) {
      Object.keys(cacciaPrima).forEach(function (id) { if (mappa.getLayer(id)) mappa.setLayoutProperty(id, 'visibility', cacciaPrima[id]); });
      cacciaPrima = null;
    }
  }
  function guardaCaccia() { if (mappa) { if (pronta) stratiCaccia(); else mappa.once('style.load', stratiCaccia); } }
  function collegaGiochi() {
    if (typeof Giochi === 'undefined' || typeof GiochiAtlante === 'undefined') return;
    try { GiochiAtlante.travasa(localStorage, Date.now(), (function (d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); })(new Date()), Giochi.numeroDelGiorno()); } catch (e) {}
    var rar = GiochiAtlante.rarita(P);
    GD.P = P; GD.perId = perId; GD.nome = nome; GD.date = date; GD.anno = L.anno; GD.i = L.i; GD.t = t;
    GIO = Giochi.collega({
      bottone: null, tr: trG, lingua: function () { return L.attuale(); }, prefisso: 'ap', voci: function () { return P; },
      come: {
        nome: nome, sigla: function (p) { return p.cc; },
        lat: function (p) { return p.la === null || p.fl & 32 ? null : p.la; }, lon: function (p) { return p.la === null || p.fl & 32 ? null : p.lo; },
        anno: function (p) { return p.b === null || p.fl & (1 | 8) ? null : p.b; },
        indizi: function (p) { var x = GD.D.p[p.id]; return x ? x.c.map(function (c) { return c[L.i()]; }) : null; },
        /* nel mistero del giorno le risposte sbagliate sono dello stesso campo (politica, arte, scienza…): il primo indizio non basta */
        gruppo: function (p) { return p.o; },
        /* il posto della caccia, detto dopo 3 sbagli («Peccato! Era qui: Stagira.»); niente se si sa solo il paese */
        luogo: function (p) { return p.fl & 32 ? null : luogo(p) || null; },
        /* l'emblema disegnato dei 36 personaggi dei vecchi giochi (tracciato SVG da dati/giochi.json, scritto da noi) */
        disegno: function (p) { var x = GD.D.p[p.id]; return x && /^[MmLlHhVvCcSsQqTtAaZz0-9 .,\-]+$/.test(x.s) ? '<svg viewBox="0 0 64 64"><path d="' + x.s + '"/></svg>' : ''; }
      },
      /* per le persone i giochi pronti parlano del luogo e dell'anno di nascita */
      testi: { 'In che paese si trova {nome}?': 'gi_t_paese', 'Quale di questi è più a nord?': 'gi_t_nord', 'Quale di questi è il più antico?': 'gi_t_tempo', 'Trova sulla mappa: {nome}': 'gi_t_caccia' },
      rarita: function (p) { return rar[p.id]; },
      /* ai piccoli i 300 più noti, ai ragazzi i 1.200 più noti (come nei giochi propri), sempre con i 36 personaggi dei giochi */
      perPiccoli: function (p) { return !!GD.D.p[p.id] || posto(p) < 300; },
      perRagazzi: function (p) { return !!GD.D.p[p.id] || posto(p) < 1200; },
      /* la mappa anche prima che finisca di caricarsi: se la caccia si apre presto, il gioco deve comunque ascoltare i tocchi
         (con «pronta ? mappa : null» i tocchi non arrivavano mai; visto il 23/12/2026 sul telefono) */
      mappa: function () { return mappa; },
      apri: function (id) { if (perId[id]) apriPersona(id); },
      evento: eventoGioco, menuExtra: gradoHTML,
      suoni: 'campane',   /* timbro dei suoni dei giochi (suoni.js, pezzo comune): campane per i Personaggi */
      extra: GiochiAtlante.extra(GD), titoli: Object.assign({ paese: 'gi_tt_paese', tempo: 'gi_tt_tempo' }, GiochiAtlante.TITOLI)
    });
  }
  var VI_TESTI = { 'Sei qui': 'vi_qui', 'Cerco la tua posizione…': 'vi_cerco', 'Elenco ordinato dal più vicino a te.': 'vi_ord', 'Niente qui intorno: ecco i più vicini, anche se lontani.': 'vi_lontani',
    'Nessun luogo con la posizione nell\'atlante.': 'vi_nessuno', 'Questo apparecchio non sa dire dove si trova.': 'vi_manca', 'La posizione si può chiedere solo dal sito vero (https), non da questa copia.': 'vi_sicura',
    'Non ho il permesso di leggere la posizione: puoi darlo nelle impostazioni del browser.': 'vi_negato', 'La posizione non arriva. Riprova all\'aperto o fra poco.': 'vi_tempo', 'Non riesco a sapere dove sei. Riprova fra poco.': 'vi_altro' };
  function fileSenzaRete() {
    var f = []; for (var i = 0; i < 5; i++) f.push(dati('confini/c' + i));
    return f.concat(BLOCCHI_COMPOSTI.map(function (b) { return 'lib/glifi/' + b + '-' + (b + 255) + '.pbf'; }));
  }
  /* «Il mio viaggio» (viaggio.js, pezzo comune): le tappe sono i luoghi di nascita (centro della città); prefisso 'ap' */
  var VIAGGIO = null;
  function collegaViaggio() {
    if (typeof Viaggio === 'undefined') return;
    VIAGGIO = Viaggio.collega({
      bottone: $('apri-viaggio'), tr: trG, lingua: function () { return L.attuale(); }, prefisso: 'ap',
      voci: function () { return P; }, come: { id: function (p) { return p.id; }, nome: function (p) { return nome(p); }, lat: function (p) { return p.la; }, lon: function (p) { return p.lo; } },
      apri: function (id) { if (perId[id]) apriPersona(id); }
    });
  }
  function collegaVicino() {
    if (typeof Vicino === 'undefined') return;
    VICINO = Vicino.collega({
      bottone: $('vicino-a-me'), stato: $('vicino-stato'), tr: function (x) { return VI_TESTI[x] ? t(VI_TESTI[x]) : x; }, lingua: function () { return L.attuale(); },
      mappa: function () { return pronta ? mappa : null; },
      voci: function () { return P.filter(function (p) { return p.la !== null && !(p.fl & 32); }); },
      lat: function (p) { return p.la; }, lon: function (p) { return p.lo; },
      mostra: function (lista) {
        VIC_KM = {}; VIC_ORD = lista.map(function (x) { VIC_KM[x.voce.id] = x.km; return x.voce; });
        f.q = ''; $('cerca').value = ''; quanti = 60; aggiorna();
        if (innerWidth <= 820) $('elenco').scrollIntoView({ block: 'start', behavior: calmo ? 'auto' : 'smooth' });
      },
      quanti: 5, maxZoom: 9   // i luoghi di nascita sono il centro della città: più vicino non serve
    });
  }
  var PO_TESTI = { 'Portami lì': 'po_va', 'Apre le indicazioni stradali in {app}': 'po_app', 'Apri questo posto in': 'po_altre', 'Il punto sulla mappa è approssimativo: controlla prima di partire.': 'po_appr', 'Mappe Apple': 'po_apple' };
  function nomiDi(p) {
    /* già semplificati e senza doppioni (spesso 20 nomi, quasi tutti uguali): la tendina scorre 15.000 persone a ogni lettera */
    if (!p._nomi || p._nomiN !== !!NOMI) {
      var visti = {}; p._nomi = []; p._nomiN = !!NOMI;
      [p.it, p.en, p.es, p.fr, p.ca, p.or_].concat(NOMI && NOMI.n[p.id] || []).forEach(function (x) { var s = x && Ricerca.semplifica(x); if (s && !visti[s]) { visti[s] = 1; p._nomi.push(s); } });
    }
    return p._nomi;
  }
  function collegaRicerca() {
    if (typeof Ricerca === 'undefined') return;
    Ricerca.collega({
      casella: $('cerca'), tr: function (x) { return RI_TESTI[x] ? t(RI_TESTI[x]) : x; }, lingua: function () { return L.attuale(); },
      voci: function () { return P; }, nomi: nomiDi,
      altro: function (p) { return [L.paese(p.cc), mest(p), luogo(p)]; }, fama: function (p) { return p.h; },
      nome: nome, altroNome: function (p) { return p.or_ && A.semplice(p.or_) !== A.semplice(nome(p)) ? A.spoglio(p.or_) : ''; },
      sigla: function (p) { return p.cc || ''; },
      sotto: function (p) { return [L.paese(p.cc), date(p)].filter(Boolean).join(' · '); },
      scegli: function (p) { apriPersona(p.id); anelliOmonimi(p); },
      vola: function (m) {
        if (!pronta) return;
        if (m.limiti) mappa.fitBounds(m.limiti, { padding: margini(), maxZoom: 9, duration: calmo ? 0 : 1600 });
        else mappa.flyTo({ center: [m.lon, m.lat], zoom: 8, padding: margini(), duration: calmo ? 0 : 1600 });
        if (puntina) puntina.remove();
        var el = document.createElement('div'); el.className = 'puntina'; el.title = m.nome;
        puntina = new maplibregl.Marker({ element: el }).setLngLat([m.lon, m.lat]).addTo(mappa);
      },
      nelMondo: true
    });
  }
  function eventi() {
    $('lingue').onclick = function (e) { if (e.target.dataset.l) cambiaLingua(e.target.dataset.l); };
    var tm; $('cerca').oninput = function () { clearTimeout(tm); tm = setTimeout(function () { f.q = $('cerca').value.trim(); quanti = 60; aggiorna(); }, 180); };
    collegaRicerca();
    collegaVicino();
    collegaGiochi(); guardaCaccia(); collegaNovita(); collegaAdesso(); collegaViaggio();
    /* «Salva per l'uso senza rete» (salva.js, pezzo comune): i file che NON sono già in BASE di sw.js: confini dell'epoca e
       gruppi di lettere composti della mappa. L'archivio completo (dati/archivio, 29 MB, solo per «Cerca nell'archivio») resta fuori. */
    /* «I miei ricordi» (ricordi.js, pezzo comune): TUTTE le chiavi con ciò che la persona ha fatto (elenco deciso in strumenti/ricordi.json) */
    /* «Aa»: pezzo comune (testo.js); dopo un tocco la mappa si rimisura */
    (function () { var tt = $('tasti-tel'), ap = $('app'); function misura() { var h = tt.offsetHeight; if (h) ap.style.setProperty('--tasti-top', (12 + h + 8) + 'px'); else ap.style.removeProperty('--tasti-top'); } if (tt && ap && window.ResizeObserver) new ResizeObserver(misura).observe(tt); }());
    /* la linea del tempo è alta quanto serve (testo grande, scritte su due righe): la mappa finisce dove comincia lei */
    (function () { var tp = $('tempo'), ap = $('app'); function misura() { var h = tp.hidden ? 0 : tp.offsetHeight; ap.style.setProperty('--tempo-h', h + 'px'); if (mappa) mappa.resize(); } if (tp && ap && window.ResizeObserver) new ResizeObserver(misura).observe(tp); }());
    // crediti della mappa mai dietro la scheda aperta (computer): la larghezza della scheda va in --destra, come spazioPannello del modello (28/12/2026)
    // sul telefono la scheda copre la parte bassa della mappa: --sotto alza i crediti sopra la scheda (come spazioPannello del modello)
    (function () { var sc = $('scheda'), ap = $('app'), mp = $('mappa'), largo = matchMedia('(min-width: 821px)'); function misura() { var w = !sc.hidden && largo.matches ? sc.getBoundingClientRect().width : 0; /* anche gli altri pannelli a destra (giochi, viaggio, novità, «qui e adesso») coprivano zoom e crediti sul computer: misurato il 29/12/2026 */ if (!w && largo.matches) document.querySelectorAll('#giochi, #viaggio, #novita, section.adesso').forEach(function (x) { var r = x.hidden ? null : x.getBoundingClientRect(); if (r && r.width > 0 && r.height > 0 && r.right >= innerWidth - 40 && r.left > innerWidth / 3) w = Math.max(w, innerWidth - r.left - 12); }); ap.classList.toggle('pannello-destra', !!w); ap.style.setProperty('--destra', w ? Math.round(w) + 12 + 'px' : '0px');
      var s = !sc.hidden && !largo.matches && mp ? Math.max(0, mp.getBoundingClientRect().bottom - sc.getBoundingClientRect().top) : 0; ap.style.setProperty('--sotto', Math.round(s) + 'px');
      // e i crediti si chiudono nel tondino «i» di MapLibre (distesi coprirebbero la poca mappa rimasta); chi lo tocca li legge interi; a scheda chiusa tornano come prima
      var cr = mp && mp.querySelector('.maplibregl-ctrl-attrib.maplibregl-compact');
      if (cr && s && !cr.dataset.giro) { cr.dataset.giro = '1'; if (cr.classList.contains('maplibregl-compact-show')) { cr.classList.remove('maplibregl-compact-show'); cr.removeAttribute('open'); cr.dataset.chiusi = '1'; } }   /* una volta per scheda aperta: poi decide chi tocca la «i» */
      else if (cr && !s && cr.dataset.giro) { delete cr.dataset.giro; if (cr.dataset.chiusi) { delete cr.dataset.chiusi; cr.classList.add('maplibregl-compact-show'); cr.setAttribute('open', ''); } }
      // zoom e bussola, spostati accanto alla scheda, scendono sotto i bottoni della mappa (#comandi) per non coprirli
      var co = $('comandi'), h = w && co && co.offsetHeight && mp ? co.getBoundingClientRect().bottom - mp.getBoundingClientRect().top + 8 : 0; ap.style.setProperty('--sopra', Math.round(Math.max(0, h)) + 'px'); } if (sc && ap && window.ResizeObserver) { var ro = new ResizeObserver(misura); ro.observe(sc); ['click', 'keyup'].forEach(function (ev) { document.addEventListener(ev, function () { setTimeout(misura, 60); setTimeout(misura, 450); }, true); });   /* i pannelli si aprono e chiudono con un tocco o un tasto */ if ($('comandi')) ro.observe($('comandi')); if (mp && window.MutationObserver) new MutationObserver(function (m) { if (m.some(function (x) { return x.target.classList && x.target.classList.contains('maplibregl-ctrl-attrib'); })) misura(); }).observe(mp, { subtree: true, attributes: true, attributeFilter: ['class'] }); /* MapLibre mette «compact-show» dopo la prima misura */ window.addEventListener('resize', misura); misura(); } }());
    if (typeof Testo !== 'undefined') TESTO = Testo.collega({ bottone: $('aa'), spazi: $('spazi'), tr: trG, cambiato: function () { if (mappa) mappa.resize(); } });
    if (typeof Ricordi !== 'undefined') RIC = Ricordi.collega({ contenitore: $('ricordi'), prefisso: 'ap', nome: 'Atlante dei Personaggi Storici', tr: trG, lingua: function () { return L.attuale(); },
      chiavi: ['ap-album', 'ap-mistero', 'ap-viaggio', 'ap-pref', 'ap-letti', 'ap-note', 'ap-compiti'] });
    if (typeof Salva !== 'undefined') { var salvaRete = Salva.collega({ bottone: $('salva-rete'), stato: $('salva-stato'), prefisso: 'ap', tr: trG, file: fileSenzaRete }); if (salvaRete) setTimeout(salvaRete.rinfresca, 8000); }
    $('cerca').addEventListener('focus', function () { if (innerWidth <= 820 && !$('barra-telefono').contains($('cerca'))) setTimeout(function () { $('cerca').parentNode.scrollIntoView({ block: 'start', behavior: calmo ? 'auto' : 'smooth' }); }, 60); });
    $('campi').onclick = function (e) { var b = e.target.closest('[data-o]'); if (!b) return; var i = +b.dataset.o; f.o = f.o === i ? null : i; scritte(); aggiorna(); };
    $('paese').onchange = function () { f.cc = this.value; aggiorna(); var l = visti.filter(function (p) { return p.la !== null; }); if (f.cc && l.length && pronta) { var b = new maplibregl.LngLatBounds(); l.forEach(function (p) { b.extend([p.lo, p.la]); }); mappa.fitBounds(b, { padding: 70, maxZoom: 6 }); } };
    $('mestiere').onchange = function () { f.m = this.value; aggiorna(); };
    [['s-donne', 'donne'], ['s-curate', 'curate'], ['s-pref', 'pref'], ['s-letti', 'letti'], ['s-note', 'note'], ['s-guerre', 'guerre'], ['s-scop', 'scop']].forEach(function (x) { $(x[0]).onchange = function () { f[x[1]] = this.checked; aggiorna(); }; });
    $('s-facile').onchange = function () { document.body.classList.toggle('facile', this.checked); scriviMem('facile', this.checked); };
    $('azzera').onclick = function () { VIC_ORD = VIC_KM = null; if (VICINO) VICINO.togli(); f = { q: '', o: null, cc: '', m: '', donne: false, curate: false, pref: false, guerre: false, scop: false, guerra: null }; $('cerca').value = ''; ['s-donne', 's-curate', 's-pref', 's-letti', 's-note', 's-guerre', 's-scop'].forEach(function (i) { $(i).checked = false; }); scritte(); impostaAnno(null); };
    $('b-caso').onclick = function () { var l = visti.length ? visti : P; apriPersona(l[Math.floor(Math.random() * Math.min(l.length, 1500))].id); };
    $('b-gioca').onclick = $('b-gioca-tel').onclick = function () { giochi(); }; $('b-numeri').onclick = function () { (Foglio = numeri)(); }; $('b-fonti').onclick = function () { (Foglio = fonti)(); }; $('b-guerre').onclick = function () { (Foglio = guerre)(); }; $('b-scoperte').onclick = function () { (Foglio = scoperte)(); }; $('b-scuola').onclick = function () { (Foglio = Scuola.apri)(); };
    $('t-play').onclick = play; $('t-tutta').onclick = function () { if (scorre) play(); impostaAnno(null); };
    $('t-anno').oninput = function () { if (scorre) play(); impostaAnno(A.annoDa(this.value / 1000)); };
    function premi(id, si) { $(id).setAttribute('aria-pressed', si); }
    $('v-globo').onclick = $('v-piana').onclick = function () { var g = this.id === 'v-globo'; premi('v-globo', g); premi('v-piana', !g); if (pronta) mappa.setProjection({ type: g ? 'globe' : 'mercator' }); };
    $('v-carta').onclick = function () { satellite(false); }; $('v-sat').onclick = function () { satellite(true); };
    $('v-confini').onclick = function () { confini = !confini; premi('v-confini', confini); if (confini && anno === null) impostaAnno(1300); mettiConfini(); };
    $('v-batt').onclick = function () { batt = !batt; premi('v-batt', batt); if (batt && anno === null) impostaAnno(1805); else battaglie(); };
    $('v-nomi').onclick = function () { originali = !originali; premi('v-nomi', originali); punti(); };
    $('v-musica').onclick = function () { var su = this.getAttribute('aria-pressed') !== 'true'; premi('v-musica', su); if (window.Musica) { if (su) Musica.accendi(); else Musica.spegni(); } };
    /* Telefono (punto 21): la ricerca sta sempre in vista in alto, sotto Filtri/Gioca/Mappa; a pannello aperto torna nel pannello */
    var stretto = matchMedia('(max-width: 820px)');
    function postoRicerca() {
      var c = document.querySelector('.cerca'), dove = stretto.matches && !document.body.classList.contains('pan') ? $('barra-telefono') : $('casa-cerca');
      if (!c || !dove) return; if (dove === $('casa-cerca')) { if (c.previousElementSibling !== dove) dove.after(c); } else if (c.parentNode !== dove) dove.append(c);
    }
    if (stretto.addEventListener) stretto.addEventListener('change', postoRicerca); else stretto.addListener(postoRicerca);
    new MutationObserver(postoRicerca).observe(document.body, { attributes: true, attributeFilter: ['class'] }); postoRicerca();
    $('apri-pannello').onclick = function () { document.body.classList.add('pan'); }; $('chiudi-pannello').onclick = function () { document.body.classList.remove('pan'); }; $('apri-comandi').onclick = function () { document.body.classList.toggle('com'); };
    document.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var d = b.dataset;
      if ('sala' in d) { $('foglio').hidden = true; Foglio = null; giochi(); } else if (d.id) { if (!Scuola.persona(d.id)) apriPersona(d.id); } else if (d.ar) schedaArchivio(d.ar); else if ('x' in d) chiudi(); else if ('xf' in d) { $('foglio').hidden = true; Foglio = null; }
      else if (d.guerra) mostraGuerra(d.guerra); else if ('ts' in d) { tipoS = d.ts; scoperte(); } else if (d.art) articolo(d.art); else if (d.tappa) { var q = tappeDi(aperta).l[+d.tappa]; giroVita++; mostraViaggio(tappeDi(aperta)); if (pronta) mappa.flyTo({ center: [q[1], q[0]], zoom: 6, padding: margini(), duration: calmo ? 0 : 1300 }); }
      else if (d.togli) { confronto = confronto.filter(function (x) { return x !== d.togli; }); numeri(); $('cf').scrollIntoView(); }
      else if (b.id === 'altri') { quanti += 200; elenco(); } else if (b.id === 'b-arch') cercaArchivio(); else if (b.id === 'a-segui') segui(aperta); else if (b.id === 'a-legami') mostraLegami(aperta); else if (b.id === 'a-albero') apriAlbero(aperta); else if (d.wd) apriAlbero(null, d.wd);
      else if (b.id === 'a-letto') { if (letti[aperta.id]) delete letti[aperta.id]; else letti[aperta.id] = oggiISO(); scriviMem('letti', letti); b.setAttribute('aria-pressed', !!letti[aperta.id]); $('a-letto-il').textContent = letti[aperta.id] ? t('mi_letto_il', { d: dataLetto(letti[aperta.id]) }) : ''; if (f.letti) aggiorna(); }
      else if (b.id === 'a-pref') { if (pref[aperta.id]) delete pref[aperta.id]; else pref[aperta.id] = 1; scriviMem('pref', pref); b.setAttribute('aria-pressed', !!pref[aperta.id]); if (f.pref) aggiorna(); }
      else if (b.id === 'a-conf') { var k = confronto.indexOf(aperta.id); if (k >= 0) confronto.splice(k, 1); else { confronto.push(aperta.id); if (confronto.length > 4) confronto.shift(); } b.setAttribute('aria-pressed', k < 0); if (k < 0 && confronto.length > 1) { (Foglio = numeri)(); $('cf').scrollIntoView(); } }
      else if (b.id === 'a-stampa') { document.querySelectorAll('#scheda details').forEach(function (x) { x.open = true; }); try { print(); } catch (x) {} } else if (b.id === 'a-link') copia(location.href.split('#')[0] + '#' + aperta.id, b); else if (b.id === 'a-cond') condividi(aperta, b);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (!$('foglio').hidden) $('foglio').hidden = true; else if (!$('scheda').hidden) chiudi(); else document.body.classList.remove('pan'); } });
    addEventListener('hashchange', function () { var i = location.hash.slice(1); if (i === 'famiglie') { (Foglio = famiglie)(); return; } if (perId[i] && (!aperta || aperta.id !== i)) apriPersona(i); else if (!(typeof Classe !== 'undefined' && Classe.daLink(location.hash)) && Scuola.daLink) Scuola.daLink(location.hash); });
    var ro = new ResizeObserver(function () { tempo(); }); ro.observe($('t-asse'));
  }
  /* dati/ con l'impronta comune (strumenti/impronta_dati.py): un file nuovo non incontra mai uno vecchio della memoria di GitHub Pages */
  function dati(n) { return 'dati/' + n + '.json' + (typeof IMPRONTA_DATI === 'string' && IMPRONTA_DATI ? '?v=' + IMPRONTA_DATI : ''); }
  function leggi(n) { return fetch(dati(n)).then(function (r) { if (!r.ok) throw new Error(n); return r.json(); }); }
  async function avvia() {
    /* ?lingua=ca nel link vince e si ricorda (chi apre un link in catalano lo ritrova anche dall'icona); l'app installata in catalano parte con ?avvio=ca */
    var nelLink = /[?&]lingua=/.test(location.search); L.imposta(A.linguaIniziale(location.search, leggiMem('lingua', null), navigator.language)); if (nelLink) scriviMem('lingua', L.attuale()); pref = leggiMem('pref', {}); letti = leggiMem('letti', {}); note = leggiMem('note', {});
    if (leggiMem('facile', false)) { document.body.classList.add('facile'); $('s-facile').checked = true; }
    creaMappa();
    try {
      var r = await Promise.all(['persone', 'schede', 'numeri', 'confini_anni', 'imperi', 'percorsi', 'famiglie', 'breve', 'altri', 'fatti'].map(leggi));
      MEST = r[0].mestieri; ZONE = r[0].zone || {}; var c = r[0].campi; P = r[0].righe.concat(r[8].righe).map(function (x) { var p = {}; c.forEach(function (k, i) { p[k] = x[i]; }); p.s = [p.it, p.en, p.es, p.fr, p.ca, p.or_].map(A.semplice).join('|'); perId[p.id] = p; return p; });
      SCH = r[1]; NUM = r[2]; ANNI = r[3]; IMP = r[4]; PERC = r[5]; FAM = r[6]; BRE = r[7]; P.sort(function (a, b) { return b.h - a.h; }); GUE = r[9].guerre; SCO = r[9].scoperte;
      GUE.forEach(function (g) { g.p.forEach(function (x) { (DG[x[0]] = DG[x[0]] || []).push([g, x[1]]); }); }); SCO.forEach(function (x) { (DS[x[0]] = DS[x[0]] || []).push(x); });
    } catch (e) { $('conta').textContent = t('dati_no'); return; }
    eventi(); scritte(); aggiorna(); var h = location.hash.slice(1); if (h === 'famiglie') (Foglio = famiglie)(); else if (perId[h]) apriPersona(h); else if (!(typeof Classe !== 'undefined' && Classe.daLink(location.hash)) && Scuola.daLink) Scuola.daLink(location.hash); if (VIAGGIO) VIAGGIO.controllaLink();
    leggi('giochi').then(function (g) { GD.D = g; if (GIO) GIO.sfidaPronta(); }).catch(function () {});
    leggi('luoghi').then(function (d) { LUO = d; if (aperta) apriPersona(aperta.id, true); }).catch(function () {});
    leggi('leggende').then(function (d) { LEG = d; if (aperta && $('leggenda')) $('leggenda').innerHTML = leggenda(aperta); }).catch(function () {});
    leggi('verifiche').then(function (d) { VER = d; if (aperta && $('verifica')) $('verifica').innerHTML = confrontoDate(aperta); if (aperta && $('affidabile')) $('affidabile').innerHTML = affidabile(aperta); }).catch(function () {});
    leggi('vite').then(function (d) { VITE = d; if (aperta && !SCH[aperta.id] && $('vite-blocco')) { $('vite-blocco').innerHTML = vitaBlocco(aperta); var s = tappeDi(aperta); if (pronta && s && s.l.length > 1) mostraViaggio(s); } }).catch(function () {});
    leggi('descrizioni').then(function (d) { DES = d; if (aperta) { $('vita').textContent = vita(aperta); } }).catch(function () {});
    leggi('nomi').then(function (d) { NOMI = d; if (aperta) scritture(aperta); if (f.q) aggiorna(); }).catch(function () {});
    leggi('bandiere').then(function (d) { BAND = d; }).catch(function () {});
    leggi('siti_vicini').then(function (d) { VIC = d; }).catch(function () {});
    if ('serviceWorker' in navigator && /github\.io$/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(function () {});
    /* una scheda lasciata aperta per giorni si ricarica da sola se c'è una versione nuova (pezzo comune versione.js); mai mentre parla la voce,
       suona la musica, scorrono i secoli o è aperto un percorso guidato (si perderebbe la tappa) */
    if (typeof Versione !== 'undefined') Versione.collega({ occupato: function () { var g = $('guida'); return !!(voceScheda && voceScheda.parla()) || !!scorre || !!(window.Musica && Musica.accesa()) || !!(g && !g.hidden); } });
  }
  avvia();
  return { apri: apriPersona, mappa: function () { return mappa; }, vola: function (id) { apriPersona(id); },   /* mappa e vola per il collaudo del Metodo: qui apri(id, true) vuol dire «senza volo», al contrario del modello */
    citta: citta, giochi: giochi, chiudi: chiudi, foglio: foglio, foglioDi: function (fn) { (Foglio = fn)(); }, nome: nome, date: date, mest: mest, luogo: luogo, stato: function () { return { P: P, perId: perId, SCH: SCH, PERC: PERC, mappa: mappa, pronta: pronta, COL: COL, pref: pref }; }, tocco: function (g) { tocco = g; if (pronta) { mappa.getCanvas().style.cursor = g ? 'crosshair' : ''; ['gente', 'nomi'].forEach(function (n) { mappa.setLayoutProperty(n, 'visibility', g ? 'none' : 'visible'); }); } }, inquadra: inquadra, anno: impostaAnno, chiudiFoglio: function () { $('foglio').hidden = true; Foglio = null; } };
})();
