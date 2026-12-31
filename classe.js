/* «Per l'insegnante» (27/12/2026): scheda di lavoro da stampare, soluzioni a parte, link per la classe, percorsi da stampare.
   Nessun dato degli studenti esce dal dispositivo: il link contiene solo i personaggi scelti e il titolo scritto dall'insegnante;
   le risposte degli studenti restano in questo dispositivo (localStorage ap-compiti, fra «I miei ricordi»). */
var Classe = (function () {
  'use strict';
  var A = Logica, t = Lingue.t, E = A.sicuro, MAX = 12, cmp = null;
  function g() { return document.getElementById('guida'); }
  function S() { return App.stato(); }
  function i() { return Lingue.i(); }
  function leggi() { try { return JSON.parse(localStorage.getItem('ap-compiti')) || {}; } catch (e) { return {}; } }
  function scrivi(x) { try { localStorage.setItem('ap-compiti', JSON.stringify(x)); } catch (e) {} }
  function scelti() { var s = S(); return Object.keys(s.pref || {}).filter(function (id) { return s.perId[id]; }); }
  function luogoDi(p) { return [App.luogo(p), Lingue.paese(p.cc)].filter(Boolean).join(', '); }
  /* tre contemporanei noti (almeno 15 anni di vita in comune), per le soluzioni */
  function coevi(p) {
    if (p.b === null) return [];
    return S().P.filter(function (q) { return q !== p && q.b !== null && !(q.fl & 1) && A.insieme(p, q) >= 15; }).slice(0, 3);
  }
  function link(ids, tit) { return location.href.split('#')[0] + '#compito=' + ids.map(encodeURIComponent).join(',') + (tit ? '&t=' + encodeURIComponent(tit.slice(0, 80)) : ''); }
  function daLink(h) {
    var m = String(h || '').match(/[#&]compito=([^&]+)(?:&t=([^&]*))?/); if (!m) return false;
    var ids, tit = '';
    try { ids = m[1].split(',').map(decodeURIComponent); tit = m[2] ? decodeURIComponent(m[2]).slice(0, 80) : ''; } catch (e) { return false; }
    ids = ids.filter(function (id, k) { return S().perId[id] && ids.indexOf(id) === k; }).slice(0, MAX);
    if (!ids.length) return false;
    cmp = { ids: ids, t: tit, k: ids.join(',') }; App.chiudiFoglio(); disegna(); return true;
  }
  /* ----- pannello dell'insegnante (nel foglio) ----- */
  function apri() {
    var s = S(), l = scelti(), h = '<h2>' + E(t('cl_t')) + '</h2><p class="intro">' + E(t('cl_i')) + '</p>';
    if (l.length < 3) h += '<p class="cl-avviso">' + E(t('cl_pochi')) + '</p>';
    else {
      h += '<fieldset class="cl-scelta"><legend>' + E(t('cl_scelti', { n: Math.min(l.length, MAX) })) + '</legend>' + l.slice(0, 40).map(function (id, k) { var p = s.perId[id]; return '<label><input type="checkbox" data-cl-id="' + E(id) + '"' + (k < MAX ? ' checked' : '') + '> ' + E(App.nome(p)) + ' <small>' + E(App.date(p)) + '</small></label>'; }).join('') + '</fieldset>';
      h += '<p><label class="cl-tit">' + E(t('cl_titolo')) + '<br><input type="text" id="cl-titolo" maxlength="80"></label></p>';
      h += '<div class="cl-bottoni"><button class="pieno" data-cl="stampa">' + E(t('cl_stampa')) + '</button><button class="vuoto" data-cl="sol">' + E(t('cl_sol')) + '</button><button class="vuoto" data-cl="link">' + E(t('cl_link')) + '</button></div><p class="piccolo" id="cl-stato" aria-live="polite"></p>';
    }
    h += '<h3>' + E(t('cl_perc')) + '</h3><div class="cl-bottoni">' + s.PERC.map(function (p, k) { return '<button class="vuoto" data-cl-per="' + k + '">' + E(p.n[i()]) + '</button>'; }).join('') + '</div>';
    h += '<p class="piccolo">' + E(t('cl_ia')) + '</p>';
    App.foglio(h);
  }
  function idsScelti() {
    var x = []; document.querySelectorAll('[data-cl-id]').forEach(function (c) { if (c.checked) x.push(c.dataset.clId); });
    return x.slice(0, MAX);
  }
  function titolo() { var c = document.getElementById('cl-titolo'); return c ? c.value.trim().slice(0, 80) : ''; }
  /* ----- stampa ----- */
  function piede() { return '<p class="cl-piede">' + E(t('titolo')) + ' · ' + E(location.href.split('#')[0]) + ' · ' + E(t('cl_ia')) + '</p>'; }
  function stampa(html) {
    var d = document.getElementById('cl-stampa'); if (!d) { d = document.createElement('div'); d.id = 'cl-stampa'; document.body.appendChild(d); }
    d.innerHTML = html; document.documentElement.classList.add('cl-stampa');
    var via = function () { document.documentElement.classList.remove('cl-stampa'); removeEventListener('afterprint', via); };
    addEventListener('afterprint', via);
    try { print(); } catch (e) {}
    setTimeout(function () { if (!matchMedia('print').matches) via(); }, 1500);
  }
  function foglioLavoro(ids, tit) {
    var s = S(), ord = A.mescola(ids.slice());
    var h = '<h1>' + E(tit || t('cl_comp')) + '</h1><p class="cl-nome">' + E(t('cl_nome')) + ' ______________________________</p>';
    h += ids.map(function (id, k) { var p = s.perId[id]; return '<section class="cl-pers"><h2>' + (k + 1) + '. ' + E(App.nome(p)) + '</h2>' + ['cl_q1', 'cl_q2', 'cl_q3'].map(function (q) { return '<p class="cl-q">' + E(t(q)) + '</p><div class="cl-righe"></div>'; }).join('') + '</section>'; }).join('');
    h += '<section class="cl-pers"><h2>' + E(t('cl_ord')) + '</h2><ul class="cl-ord">' + ord.map(function (id) { return '<li><span class="cl-casella"></span> ' + E(App.nome(s.perId[id])) + '</li>'; }).join('') + '</ul></section>';
    return h + piede();
  }
  function soluzioni(ids, tit) {
    var s = S(), ps = ids.map(function (id) { return s.perId[id]; });
    var h = '<h1>' + E(t('cl_sol_t')) + (tit ? ' · ' + E(tit) : '') + '</h1>';
    h += ps.map(function (p, k) { var co = coevi(p).map(App.nome).join(', '); return '<section class="cl-pers"><h2>' + (k + 1) + '. ' + E(App.nome(p)) + '</h2><p><b>' + E(App.date(p)) + '</b>' + (luogoDi(p) ? ' · ' + E(luogoDi(p)) : '') + '</p><p>' + E(App.mest(p)) + '</p>' + (co ? '<p>' + E(t('cl_coevi')) + ': ' + E(co) + '</p>' : '') + '</section>'; }).join('');
    h += '<section class="cl-pers"><h2>' + E(t('cl_ordine')) + '</h2><ol>' + ps.filter(function (p) { return p.b !== null; }).sort(function (a, b) { return a.b - b.b; }).map(function (p) { return '<li>' + E(App.nome(p)) + ' · ' + E(App.date(p)) + '</li>'; }).join('') + '</ol></section>';
    return h + piede();
  }
  function percorso(k) {
    var p = S().PERC[k], s = S();
    var h = '<h1>' + E(p.n[i()]) + '</h1><p class="cl-nome">' + E(t('cl_nome')) + ' ______________________________</p><ol class="cl-tappe">' + p.t.map(function (x, n) {
      var q = s.perId[x[0]], f = p.f && p.f[n];
      return '<li><h2>' + E(q ? App.nome(q) : x[0]) + (q ? ' <small>' + E(App.date(q)) + '</small>' : '') + '</h2><p>' + E(x[1 + i()]) + '</p>' + (f && /^https:\/\//.test(f[1]) ? '<p class="cl-fonte">' + E(t('fonte_t')) + ': ' + E(f[0]) + ' · ' + E(f[1]) + '</p>' : '') + '</li>';
    }).join('') + '</ol><section class="cl-pers"><h2>' + E(t('domanda')) + '</h2><p>' + E(p.d[i()]) + '</p><div class="cl-righe"></div></section>';
    return h + piede();
  }
  /* ----- il compito aperto da uno studente (nella guida, resta mentre si leggono le schede) ----- */
  function risposte() { var r = leggi(); return r[cmp.k] || {}; }
  function disegna() {
    if (!cmp) return; var s = S(), r = risposte();
    var h = '<strong>' + E(cmp.t || t('cl_comp')) + '</strong><p class="piccolo">' + E(t('cl_tue')) + '</p><div class="cl-compito">';
    h += cmp.ids.map(function (id, k) {
      var p = s.perId[id], a = r[id] || [];
      return '<details' + (k ? '' : ' open') + '><summary>' + (k + 1) + '. ' + E(App.nome(p)) + '</summary><p><button class="vuoto" data-cl-apri="' + E(id) + '">' + E(t('cl_apri')) + '</button></p>' +
        ['cl_q1', 'cl_q2', 'cl_q3'].map(function (q, n) { var u = 'cl-r-' + k + '-' + n; return '<label for="' + u + '">' + E(t(q)) + '</label><textarea id="' + u + '" rows="2" maxlength="600" data-cl-r="' + E(id) + '" data-cl-n="' + n + '">' + E(a[n] || '') + '</textarea>'; }).join('') + '</details>';
    }).join('');
    h += '</div><div class="piedi cl-piedi"><span>' + E(t('cl_scelti', { n: cmp.ids.length })) + '</span><button class="vuoto" data-cl="chiudi">' + E(t('chiudi')) + '</button><button class="pieno" data-cl="mie">' + E(t('cl_mie')) + '</button></div>';
    g().className = ''; g().innerHTML = h; g().hidden = false;
  }
  function mie() {
    var s = S(), r = risposte();
    return '<h1>' + E(cmp.t || t('cl_comp')) + '</h1><p class="cl-nome">' + E(t('cl_nome')) + ' ______________________________</p>' + cmp.ids.map(function (id, k) {
      var a = r[id] || []; return '<section class="cl-pers"><h2>' + (k + 1) + '. ' + E(App.nome(s.perId[id])) + '</h2>' + ['cl_q1', 'cl_q2', 'cl_q3'].map(function (q, n) { return '<p class="cl-q">' + E(t(q)) + '</p><p class="cl-risp">' + E(a[n] || '') + '</p>'; }).join('') + '</section>';
    }).join('') + piede();
  }
  var attesa = null;
  document.addEventListener('input', function (e) {
    var x = e.target; if (!cmp || !x.dataset || x.dataset.clR === undefined) return;
    var id = x.dataset.clR, n = +x.dataset.clN, v = String(x.value).slice(0, 600);
    clearTimeout(attesa); attesa = setTimeout(function () { var tutto = leggi(), c = tutto[cmp.k] = tutto[cmp.k] || {}, a = c[id] = c[id] || ['', '', '']; a[n] = v; scrivi(tutto); }, 300);
  });
  function avvisa(msg) { var x = document.getElementById('cl-stato'); if (x) x.textContent = msg; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.cl === 'stampa' || d.cl === 'sol' || d.cl === 'link') {
      var ids = idsScelti(); if (ids.length < 3) { avvisa(t('cl_pochi')); return; }
      if (d.cl === 'stampa') stampa(foglioLavoro(ids, titolo()));
      else if (d.cl === 'sol') stampa(soluzioni(ids, titolo()));
      else { var u = link(ids, titolo()); if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { avvisa(t('copiato') + ': ' + u); }, function () { avvisa(u); }); else avvisa(u); }
    } else if (d.clPer !== undefined) stampa(percorso(+d.clPer));
    else if (d.clApri) App.apri(d.clApri);
    else if (d.cl === 'mie' && cmp) stampa(mie());
    else if (d.cl === 'chiudi') { cmp = null; g().hidden = true; try { history.replaceState(null, '', location.pathname + location.search); } catch (x) {} }
    else if (d.cl === 'ins') App.foglioDi(apri);
  });
  return { apri: apri, daLink: daLink, aperto: function () { return !!cmp; }, lingua: function () { if (cmp && !g().hidden) disegna(); },
    _prova: { foglioLavoro: foglioLavoro, soluzioni: soluzioni, percorso: percorso, link: link, mie: mie } };
})();
