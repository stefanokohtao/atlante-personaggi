/* I giochi propri dell'Atlante dei Personaggi, dentro il motore comune del Metodo Atlanti (giochi.js, da non modificare qui).
   Qui ci sono solo funzioni pure, provate da strumenti/prova.js:
   - extra(): «In fila nel tempo» (domanda da riordinare), «Chi sono?», «Vero o falso?», «Chi l'ha fatto?», «Potevano incontrarsi?», «Contemporanei inattesi»,
     nel formato delle domande del motore ({ tipo, testo, dati, scelte, soggetto, spiega });
   - rarita(): quanto è rara la carta di una persona, dai dati veri (notorietà, genere, continente);
   - grado(): il grado del giocatore dal numero di carte (Apprendista … Maestro dell'Atlante) (i suoni li fa il pezzo comune suoni.js);
   - travasa(): porta l'album dei vecchi giochi (chiavi ap-gi-*) nell'album del motore (ap-album), senza perdere carte.
   I testi dei giochi sono scritti dall'intelligenza artificiale e aspettano la rilettura di un insegnante. */
var GiochiAtlante = (function () {
  'use strict';
  var QUANTE = { piccoli: 3, ragazzi: 4, grandi: 4 };
  function pesca(l, rng) { return l[Math.floor(rng() * l.length)]; }
  function mescola(l, rng) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; } return l; }
  /* date sicure: nascita e morte note, non leggendarie (bit 1), non stimate (bit 8), morte nota (bit 64) */
  function certe(p) { return p.b !== null && p.d !== null && !(p.fl & (1 | 8 | 64)); }
  function fine(p) { return p.d; }
  function anni(p, q) { return Math.min(fine(p), fine(q)) - Math.max(p.b, q.b); }   // > 0: vissero insieme per tanti anni

  /* d = { D: dati/giochi.json, P: tutte le persone, perId, nome(p), date(p), i(): indice della lingua, t(chiave, valori) } */
  function extra(d) {
    var nota = null;
    /* i più noti per piccoli e ragazzi, quasi tutti per i grandi: nomi che si possono riconoscere */
    function noti(fascia) {
      nota = nota || d.P.filter(certe).sort(function (a, b) { return b.h - a.h; });
      return nota.slice(0, fascia === 'piccoli' ? 300 : fascia === 'ragazzi' ? 1200 : 6000);
    }
    function chi(id) { return d.perId[id]; }
    return {
      chi: function (voci, fascia, rng) {
        var ks = Object.keys(d.D.p).filter(chi); if (ks.length < QUANTE[fascia]) return null;
        var id = pesca(ks, rng), altri = mescola(ks.filter(function (x) { return x !== id; }), rng).slice(0, QUANTE[fascia] - 1);
        return { tipo: 'chi', testo: 'gi_chi_d', dati: {}, soggetto: id, spiega: d.t('gi_ia'), indizi: d.D.p[id].c.map(function (c) { return c[d.i()]; }),
          scelte: mescola([id].concat(altri), rng).map(function (x) { return { testo: d.nome(chi(x)), giusta: x === id }; }) };
      },
      vf: function (voci, fascia, rng) {
        var l = d.D.v.filter(function (v) { return chi(v[0]); }); if (!l.length) return null;
        var v = pesca(l, rng);
        return { tipo: 'vf', testo: 'gi_vf_d', dati: { a: v[2][d.i()] }, soggetto: v[0], spiega: v[3][d.i()] + ' (' + d.t('gi_ia') + ')',
          scelte: [{ testo: d.t('gi_vero'), giusta: v[1] === 1 }, { testo: d.t('gi_falso'), giusta: v[1] !== 1 }] };
      },
      coppie: function (voci, fascia, rng) {
        var l = d.D.i.filter(function (v) { return chi(v[0]); }); if (l.length < QUANTE[fascia]) return null;
        var v = pesca(l, rng), altri = mescola(l.filter(function (w) { return w[0] !== v[0]; }), rng).slice(0, QUANTE[fascia] - 1);
        return { tipo: 'coppie', testo: 'gi_coppie_d', dati: { x: v[1][d.i()] }, soggetto: v[0], spiega: d.t('gi_ia'),
          scelte: mescola([v].concat(altri), rng).map(function (w) { return { testo: d.nome(chi(w[0])), giusta: w === v }; }) };
      },
      /* metà delle volte sì, metà no: chi risponde sempre uguale non vince */
      insieme: function (voci, fascia, rng) {
        var l = noti(fascia), si = rng() < 0.5;
        for (var z = 0; z < 4000; z++) {
          var a = pesca(l, rng), b = pesca(l, rng); if (a === b) continue;
          var n = anni(a, b);
          if (si ? n >= 12 : n < -30 && n > (fascia === 'grandi' ? -3000 : -400))
            return { tipo: 'insieme', testo: 'gi_ins_d', dati: { a: d.nome(a), b: d.nome(b) }, soggetto: a.id,
              spiega: d.t(n > 0 ? 'gi_ins_si' : 'gi_ins_no', { n: Math.abs(n) }) + ' ' + d.nome(a) + ': ' + d.date(a) + ' · ' + d.nome(b) + ': ' + d.date(b),
              scelte: [{ testo: d.t('gi_si'), giusta: n > 0 }, { testo: d.t('gi_nop'), giusta: n <= 0 }] };
        }
        return null;
      },
      /* chi era in vita quando nacque X? Una sola risposta giusta, le altre morte prima o nate dopo */
      /* «In fila nel tempo» (domanda da riordinare del motore, d.ordina): 3 persone per i piccoli, con almeno 150 anni fra le nascite,
         4 per gli altri, con almeno 40 anni (come nei vecchi giochi). Dopo la risposta accanto a ognuno compare l'anno di nascita. */
      fila: function (voci, fascia, rng) {
        var l = noti(fascia), k = fascia === 'piccoli' ? 3 : 4, stacco = fascia === 'piccoli' ? 150 : 40, o = [];
        mescola(l, rng).some(function (p) {
          if (o.every(function (q) { return Math.abs(p.b - q.b) > stacco; })) o.push(p);
          return o.length === k;
        });
        if (o.length < k) return null;
        var giusto = o.slice().sort(function (a, b) { return a.b - b.b; });
        return { tipo: 'fila', testo: 'gi_fila_d', dati: {}, ordina: true, soggetto: o[0].id,
          scelte: o.map(function (p) { return { testo: d.nome(p), posto: giusto.indexOf(p), dopo: d.anno(p.b) }; }) };
      },
      contemporanei: function (voci, fascia, rng) {
        var l = noti(fascia === 'piccoli' ? 'ragazzi' : fascia), k = QUANTE[fascia];
        for (var z = 0; z < 200; z++) {
          var x = pesca(l, rng), vivi = [], no = [];
          l.forEach(function (p) {
            if (p === x) return;
            if (p.b < x.b - 5 && fine(p) > x.b + 5) vivi.push(p);
            else if (fine(p) < x.b - 20 || p.b > x.b + 20) no.push(p);
          });
          if (!vivi.length || no.length < k - 1) continue;
          /* per i grandi gli sbagliati sono vicini nel tempo (più difficile) */
          if (fascia === 'grandi') no = no.filter(function (p) { return Math.abs((p.b > x.b ? p.b : fine(p)) - x.b) < 150; });
          if (no.length < k - 1) continue;
          var g = pesca(vivi, rng), altri = mescola(no, rng).slice(0, k - 1);
          return { tipo: 'contemporanei', testo: 'gi_cont_d', dati: { x: d.nome(x), a: d.anno(x.b) }, soggetto: g.id,
            spiega: [g].concat(altri).map(function (p) { return d.nome(p) + ': ' + d.date(p); }).join(' · '),
            scelte: mescola([g].concat(altri), rng).map(function (p) { return { testo: d.nome(p), giusta: p === g }; }) };
        }
        return null;
      }
    };
  }
  /* punto 35: «Chi sono?», «Vero o falso?» e «Chi l'ha fatto?» hanno testi scritti dall'IA (strumenti/testi/giochi.txt): dopo ogni risposta lo si dice (gi_ia);
     gli altri giochi si calcolano dalle date delle schede e non ne hanno bisogno */
  var TITOLI = { fila: 'gi_fila', chi: 'gi_chi', vf: 'gi_vf', coppie: 'gi_coppie', insieme: 'gi_insieme', contemporanei: 'gi_cont' };

  /* ---------- rarità dai dati veri ----------
     posizione nella notorietà (Pantheon e BHHT, campo h): 0 il più noto, 1 il meno noto;
     + 0,15 per le donne (campo g = 1), + 0,15 per chi è nato fuori dall'Europa (dal paese di nascita, campo cc).
     Il motore trasforma poi i numeri in 60% comuni, 25% non comuni, 12% rare, 3% leggendarie. */
  var EUROPA = ' AD AL AT BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SK SM UA VA XK ';
  function rarita(P) {
    var ord = P.slice().sort(function (a, b) { return b.h - a.h; }), n = Math.max(1, ord.length - 1), q = {};
    ord.forEach(function (p, k) { q[p.id] = k / n + (p.g === 1 ? 0.15 : 0) + (p.cc && EUROPA.indexOf(' ' + p.cc + ' ') < 0 ? 0.15 : 0); });
    return q;
  }

  /* ---------- travaso dell'album dei vecchi giochi ----------
     vecchie chiavi: ap-gi-album {id: 1}, ap-gi-oggi 'aaaa-m-g' (mistero risolto), ap-gi-eta, ap-gi-sq, ap-gi-suoni.
     nuove: ap-album {id: istante}, ap-mistero (numero del giorno), ap-fascia (dall'età scelta: 0 piccoli, 1 ragazzi). Le vecchie si tolgono solo se la scrittura è riuscita. */
  function travasa(dep, adesso, oggi, giorno) {
    var vecchio, nuovo;
    try { vecchio = dep.getItem('ap-gi-album'); } catch (e) { return 0; }
    if (vecchio === null && dep.getItem('ap-gi-oggi') === null) return 0;
    try { vecchio = JSON.parse(vecchio) || {}; } catch (e) { vecchio = {}; }
    try { nuovo = JSON.parse(dep.getItem('ap-album')) || {}; } catch (e) { nuovo = {}; }
    var n = 0;
    Object.keys(vecchio).forEach(function (id) { if (!nuovo[id]) { nuovo[id] = adesso; n++; } });
    try {
      dep.setItem('ap-album', JSON.stringify(nuovo));
      if (JSON.parse(dep.getItem('ap-album'))[Object.keys(vecchio)[0]] === undefined && Object.keys(vecchio).length) return -1;
      var risolto = null; try { risolto = JSON.parse(dep.getItem('ap-gi-oggi')); } catch (e) {}
      if (risolto === oggi) dep.setItem('ap-mistero', String(giorno));
      var eta = dep.getItem('ap-gi-eta'); if ((eta === '0' || eta === '1') && dep.getItem('ap-fascia') === null) dep.setItem('ap-fascia', eta === '0' ? 'piccoli' : 'ragazzi');
      ['album', 'oggi', 'eta', 'sq', 'suoni'].forEach(function (k) { dep.removeItem('ap-gi-' + k); });
    } catch (e) { return -1; }
    return n;
  }
  /* ---------- gradi, come nei vecchi giochi (Apprendista … Maestro dell'Atlante), dal numero di carte dell'album ---------- */
  var GRADI = [0, 10, 30, 75, 150];
  function grado(n) {
    var k = 0; GRADI.forEach(function (s, i) { if (n >= s) k = i; });
    var su = GRADI[k + 1];
    return { k: k, prossimo: su === undefined ? null : k + 1, mancano: su === undefined ? 0 : su - n,
      parte: su === undefined ? 1 : (n - GRADI[k]) / (su - GRADI[k]) };
  }
  return { extra: extra, TITOLI: TITOLI, rarita: rarita, travasa: travasa, EUROPA: EUROPA, GRADI: GRADI, grado: grado };
})();
if (typeof module !== 'undefined') module.exports = GiochiAtlante;
