/* Traduce le descrizioni brevi dell'archivio (dall'inglese) quando riconosce ogni parola; altrimenti restituisce ''. */
var Traduci = (function () {
  'use strict';
  function tutto(D, y, d, i) {
    var lu = null, sec = 0, naz = [], due = false, m, ok = true;
    y = y.replace(/\s*\([^)]*\)/g, '').trim().toLowerCase();
    if ((m = /^(\d+)(?:st|nd|rd|th)[- ]century (.*)$/.exec(y))) { sec = +m[1]; y = m[2]; }
    if (!D.r[y] && (m = /^(.*?) (?:of|from|during|in) (.*)$/.exec(y))) { lu = D.l[m[2]] || D.l['the ' + m[2]]; if (!lu) return ''; lu = lu[i]; y = m[1]; }
    while (ok) { ok = false; var p = y.split(' '); for (var k = Math.min(3, p.length - 1); k > 0; k--) { var w = p.slice(0, k).join(' '); if (D.n[w] && !D.r[y]) { naz.push(w); y = p.slice(k).join(' '); if (/^and /.test(y) && naz.length === 1) { due = true; y = y.slice(4); } ok = true; break; } } }
    var parti = y.split(/, and |, | and | & |\//).map(function (x) { return x.trim(); });
    if (!parti.length || naz.length > 2 || parti.some(function (x) { return !D.r[x]; })) return '';
    var g = function (v) { return typeof v[i] === 'string' ? v[i] : v[i][d]; }, q = parti.map(function (x) { return g(D.r[x]); }), e = [' e ', ' y ', ' et ', ' i '][i], u = q.pop();
    if (i === 1 && /^h?i(?!e)/.test(u)) e = ' e ';
    var o = (q.length ? q.join(', ') + e : '') + u; if (naz.length) o += ' ' + naz.map(function (x) { return g(D.n[x]); }).join(due ? [' e ', ' y ', ' et ', ' i '][i] : '-');
    if (lu) o += ' ' + lu; if (sec) { var n = sec, r = ''; [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].forEach(function (z) { while (n >= z[0]) { r += z[1]; n -= z[0]; } }); o += [' del ' + r + ' secolo', ' del siglo ' + r, ' du ' + r + (sec === 1 ? 'er' : 'e') + ' siècle', ' del segle ' + r][i]; }
    return o;
  }
  return function (D, t, d, i) {
    var x = tutto(D, t, d, i), p, k; if (x || !t) return x; p = t.split(/(,| and )/);
    for (k = p.length - 2; k > 0; k -= 2) if ((x = tutto(D, p.slice(0, k).join(''), d, i))) return x;
    return '';
  };
})();
