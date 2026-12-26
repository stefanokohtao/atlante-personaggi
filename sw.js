/* Senza rete e con poca linea: la copia salvata. Le regole stanno nel pezzo comune rete_o_copia.js (Metodo Atlanti, COMPITO-RETE-LENTA):
   rete con un limite di 3 s, poi la copia; i file con «?v=» citati in index.html si leggono dalla pagina stessa, in BASE restano gli altri (globo.js, il pezzo che tiene dritto il mappamondo, è fra i primi: globo.js?v= in index.html).
   Se cambia un file: alzare il numero in NOME (e ?v= in index.html). Se si aggiunge un file non citato in index.html: metterlo in BASE.
   Niente skipWaiting: una versione nuova non toglie i file a una pagina aperta. */
importScripts('rete_o_copia.js');
var NOME = 'personaggi-98', BASE = ['./', 'index.html', 'dati/giochi.json?v=cb2788885d', 'dati/ponte.json?v=cb2788885d', 'dati/novita_mese.json?v=cb2788885d', 'app.ca.webmanifest', 'icone/icona-192.png', 'icone/icona-512.png', 'icone/icona-piena-512.png', 'lib/scritture.js', 'lib/caratteri/IMFellEnglish.ttf', 'lib/decori/rosa-venti.svg', 'dati/persone.json?v=cb2788885d', 'dati/altri.json?v=cb2788885d', 'dati/luoghi.json?v=cb2788885d', 'dati/verifiche.json?v=cb2788885d', 'dati/leggende.json?v=cb2788885d', 'dati/dizionario.json?v=cb2788885d', 'lib/decori/tempo.svg', 'lib/decori/campo0.svg', 'lib/decori/campo1.svg', 'lib/decori/campo2.svg', 'lib/decori/campo3.svg', 'lib/decori/campo4.svg', 'lib/decori/campo5.svg', 'lib/decori/campo6.svg', 'lib/decori/campo7.svg', 'lib/decori/guerre.svg', 'lib/decori/scoperte.svg', 'lib/decori/scuola.svg', 'lib/decori/numeri.svg', 'lib/decori/fonti.svg', 'lib/decori/caso.svg', 'lib/decori/albero.svg', 'lib/decori/fregio0.svg', 'lib/decori/fregio1.svg', 'lib/decori/fregio2.svg', 'lib/decori/fregio3.svg', 'lib/decori/cielo-oro.svg', 'lib/decori/cielo-chiaro.svg', 'lib/decori/mare-nave.svg', 'lib/decori/mare-balena.svg', 'lib/decori/mare-serpente.svg', 'lib/decori/epoca-piramidi.svg', 'lib/decori/epoca-tempio.svg', 'lib/decori/epoca-anfiteatro.svg', 'lib/decori/epoca-pagoda.svg', 'lib/decori/epoca-cattedrale.svg', 'lib/decori/epoca-cupola.svg', 'lib/decori/epoca-treno.svg', 'lib/decori/epoca-torre.svg', 'lib/decori/epoca-razzo.svg', 'dati/descrizioni.json?v=cb2788885d', 'dati/fatti.json?v=cb2788885d', 'dati/eventi.json?v=cb2788885d', 'dati/schede.json?v=cb2788885d', 'dati/famiglie.json?v=cb2788885d', 'dati/nomi_regole.json?v=cb2788885d', 'dati/breve.json?v=cb2788885d', 'dati/numeri.json?v=cb2788885d', 'dati/confini_anni.json?v=cb2788885d', 'dati/imperi.json?v=cb2788885d', 'dati/percorsi.json?v=cb2788885d', 'dati/giorni.json?v=cb2788885d', 'dati/nomi.json?v=cb2788885d', 'dati/siti_vicini.json?v=cb2788885d', 'dati/bandiere.json?v=cb2788885d', 'dati/terre.json?v=cb2788885d', 'dati/coste.json?v=cb2788885d'];
var AMBIENTE = { caches: caches, fetch: function (r) { return fetch(r); }, Request: Request, nome: NOME, attesa: function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }, errore: function () { return Response.error(); } };
self.addEventListener('install', function (e) { e.waitUntil(ReteOCopia.installa(AMBIENTE, NOME, BASE)); });
/* Sullo stesso indirizzo vivono anche gli altri atlanti: si cancellano solo le copie vecchie di questo.
   Prima si passano alla copia nuova i file messi da parte con «Salva per l'uso senza rete» (lettere composte e confini): non si perdono. */
var SALVATI = /\/(lib\/glifi|dati\/confini)\//;
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) {
    var vecchie = k.filter(function (n) { return n.indexOf('personaggi-') === 0 && n !== NOME; });
    return caches.open(NOME).then(function (nuova) {
      return Promise.all(vecchie.map(function (n) {
        return caches.open(n).then(function (c) { return c.keys().then(function (rr) {
          return Promise.all(rr.filter(function (r) { return SALVATI.test(new URL(r.url).pathname); }).map(function (r) {
            return nuova.match(r).then(function (gia) { return gia || c.match(r).then(function (x) { return x && nuova.put(r, x); }); });
          }));
        }); });
      }));
    }).catch(function () {}).then(function () { return Promise.all(vecchie.map(function (n) { return caches.delete(n); })); });
  }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(ReteOCopia.rispondi(r, Object.assign({}, AMBIENTE, { waitUntil: function (p) { e.waitUntil(p); } })));
});
