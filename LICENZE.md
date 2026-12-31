# Fonti e licenze
Ogni fonte nuova si aggiunge qui. «Uso commerciale»: `sì`, `no` o `da chiedere` (vedi `~/Documents/Metodo Atlanti/FASE-FINALE.md`);
`prove/prova_licenze.py` blocca se manca. Colonna aggiunta il 23/12/2026: oggi l'atlante è gratuito e senza pubblicità,
le fonti «no» e «da chiedere» vanno risolte solo prima di un uso commerciale. Non è un parere legale.

| Che cosa | Fonte | Licenza | Uso commerciale |
|---|---|---|---|
| Persone, luoghi di nascita, attività, notorietà, nomi nelle lingue | Pantheon 1.0 (Yu et al., 2016, doi 10.1038/sdata.2015.75), dal pacchetto npm `celebs` 0.1.18 | CC0 | sì |
| Date di nascita e morte, descrizioni, codici Wikidata, archivio | Age Dataset (Annamoradnejad e Annamoradnejad, 2022, doi 10.36190/2022.82) | CC BY 4.0 | sì |
| 9.046 persone in più (`dati/altri.json`), date di morte mancanti | BHHT, Laouenan e altri, «A cross-verified database of notable people, 3500BC-2018AD», 2022, doi 10.1038/s41597-022-01369-4, dal progetto biruni | CC BY-SA 4.0 secondo la rivista, CC BY-NC-SA 4.0 secondo il file di licenza citato da biruni: vale la più severa finché non si chiarisce; finché non si chiarisce, **niente uso commerciale**: togliere queste persone o chiedere il permesso prima di vendere | no |
| Battaglie, assedi, trattati (`dati/eventi.json`) | Wikidata, dal progetto biruni | CC0 | sì |
| Coordinate di città mancanti | GeoNames, dal pacchetto npm `all-the-cities` | CC BY 4.0 | sì |
| Confini storici (`dati/confini`), semplificati | historical-basemaps, A. Ourednik | GPL-3.0: tenere attribuzione e stessa licenza per questi file; vendibile, ma questi file restano GPL-3.0 e vanno dati con il sorgente | sì |
| Terre e coste | Natural Earth, dal pacchetto `world-atlas` | pubblico dominio | sì |
| Mappa | MapLibre GL JS | BSD 3 | sì |
| Lettere indiane, birmane e khmer sulla mappa | maplibre-gl-complex-text 0.0.4 (© Oliver Wipfli) | MIT, `lib/LICENZA-complex-text.txt` | sì |
| Gruppi di lettere composti (`lib/glifi/*.pbf`) | Noto Sans, da wipfli/pgf-glyph-ranges NotoSansMultiscript-Regular-v1 | SIL OFL 1.1, `lib/glifi/LICENZA-Noto.txt` | sì |
| Bandiere | flag-icons | MIT | sì |
| Carattere di titoli e menu (`lib/caratteri/IMFellEnglish.ttf`) | IM Fell English, © 2010 Igino Marini, dai caratteri Fell (Oxford, Seicento) | SIL OFL 1.1, `lib/caratteri/LICENZA-IMFellEnglish.txt`; file copiato così com'è | sì |
| Articoli e foto letti dal vivo (anche l'inizio della voce in ogni scheda senza testo curato, dal 29/12/2026, con il link alla voce e la licenza scritta sotto) | Wikipedia, Wikimedia Commons | CC BY-SA 4.0 e licenze delle singole foto; testi vendibili (restano liberi), foto: licenza di ogni foto da leggere | da chiedere |
| Verifica delle date (`dati/verifiche.json`) | National Gallery of Art, Washington; Tate; Whitney Museum; Minneapolis Institute of Art; Cooper Hewitt, Smithsonian: dati aperti su GitHub | CC0 | sì |
| Verifica delle date | Congresso degli Stati Uniti (congress-legislators); Office of the Historian, Dipartimento di Stato USA; DraCor, teatro francese | CC0 o pubblico dominio | sì |
| Verifica delle date degli antichi | Perseus Catalog, Tufts University | CC BY-SA 3.0 US | sì |
| Disegni in `lib/decori` | Originali, fatti per l'Atlante | del progetto | sì |
| Lettere arabe ed ebraiche (dentro `lib/scritture.js`) | mapbox-gl-rtl-text 0.3.0 | BSD-2-Clause | sì |
| Nomi, alberi di famiglia e descrizioni letti dal vivo; descrizioni brevi di chi non ne aveva (`strumenti/descrizioni_wd.py`, 29/12/2026) | Wikidata (wikidata.org) | CC0 | sì |
| Verifica delle date | GND, Deutsche Nationalbibliothek, tramite lobid.org | CC0 | sì |
| Luoghi della vita e legami fra persone (`dati/vite.json`, 28/12/2026); persone in più (le più note che mancavano, con date uguali nell'Age Dataset) | Wikidata (servizio SPARQL query.wikidata.org e QLever) | CC0 | sì |
| Conferma dei luoghi della vita (luogo di morte e di attività) | GND, Deutsche Nationalbibliothek, tramite lobid.org | CC0 | sì |
| Verifica delle date | Library of Congress, id.loc.gov | pubblico dominio (opere del governo USA) | sì |
| Cartina, nomi e confini di oggi (servizio dal vivo) | OpenStreetMap tramite OpenFreeMap | ODbL; citare OpenStreetMap; il servizio va ricontrollato per molto traffico | sì |
| Ricerca di città e paesi del mondo nella casella (servizio dal vivo, dal 31/12/2026 solo con Invio o toccando la riga, mai mentre si scrive) | Nominatim di OpenStreetMap, [regole d'uso](https://operations.osmfoundation.org/policies/nominatim/) | ODbL; citare OpenStreetMap; al massimo 1 richiesta al secondo per tutto il sito; niente dati personali; può essere tolto o bloccato senza preavviso | da chiedere |
| Satellite (servizio dal vivo) | Sentinel-2 cloudless di EOX (tiles.maps.eox.at) | CC BY 4.0 per l'annata 2016, le altre annate non commerciali: da ricontrollare quale annata si usa | da chiedere |
| Traduzione degli articoli di Wikipedia (al momento, su richiesta) | MinT di Wikimedia (translate.wmcloud.org), modelli NLLB-200 e Softcatalà | servizio gratuito di Wikimedia; i modelli NLLB-200 hanno licenza CC BY-NC 4.0 | da chiedere |
| Leggende, schede, curiosità, giochi, traduzioni dei testi | scritti con l'intelligenza artificiale per l'Atlante, con la fonte accanto (voci di Wikipedia, siti degli esperti) | del progetto; i collegamenti alle fonti sono solo collegamenti | sì |
| Collegamenti nelle schede | Stanford Encyclopedia of Philosophy, MacTutor, nobelprize.org, cataloghi delle biblioteche (VIAF, BnF, DNB, NDL…) | solo collegamenti, nessun contenuto copiato | sì |
| Musica | tema originale, scritto nota per nota per l'Atlante (`musica.js`) | del progetto | sì |
| Guida di viaggio del luogo di nascita (riassunto letto al momento, `posto.js`) | Wikivoyage | CC BY-SA 4.0; link alla pagina della guida (c'è sempre) | sì |
| Meteo del luogo di nascita (previsioni lette al momento, `posto.js`) | Open-Meteo | dati CC BY 4.0, citato sotto le previsioni; servizio gratuito solo per uso non commerciale: prima di vendere togliere `meteo` da `PARTI_POSTO` in app.js o prendere il piano a pagamento | no |
| Solo link: Mapillary, Panoramax, Europeana (`posto.js`); Google Maps, Mappe Apple, Waze, mezzi pubblici (`portami.js`, `viaggio.js`); Wikidata per «Correggi alla fonte» (`collegamenti.js`) | nessun contenuto ripreso | — | sì |
| Voci degli altri atlanti nei dintorni (`ponte.js`, file `dati/ponte.json` pubblicati dagli atlanti della serie) | Atlanti della serie | del progetto | sì |
