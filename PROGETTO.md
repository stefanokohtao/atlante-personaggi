# Atlante dei Personaggi Storici: il progetto
Stato (23/12/2026): approvato e pubblicato su https://stefanokohtao.github.io/atlante-personaggi/ (repository `stefanokohtao/atlante-personaggi`).
Le modifiche del 23/12/2026 per i «punti di qualità» del Metodo Atlanti sono pubblicate (versione personaggi-23).

## Che cosa c'è già
- 15.539 personaggi e un archivio cercabile di 373.793 persone nate prima del 1850.
- Lingue: 111 descrizioni scritte per i più noti senza scheda e circa 11.400 descrizioni brevi tradotte con un vocabolario fisso; circa 1.870 restano solo nell'inglese della fonte, chiuse in un riquadro «testo della fonte», e la scheda mostra al loro posto una frase nella lingua scelta. Circa 2.900 nomi di sovrani, papi, santi e antichi portati nella forma italiana, castigliana e francese; città, guerre e battaglie tradotte; 3.111 battaglie con il solo nome inglese compaiono solo in inglese. Con la rete, nome e descrizione ufficiali di Wikidata sostituiscono quelli tradotti.
- Verifica delle date: sezione «Le date, a confronto» in ogni scheda. Confronto fra Pantheon, Age Dataset (Wikidata), BHHT e nove archivi di musei e istituzioni pubbliche (circa 38.700 voci lette). Concordano almeno tre archivi per circa 4.300 persone, due per 7.000; per circa 4.270 l'archivio è uno solo e per 828 c'è disaccordo: la scheda lo dichiara. 1.041 persone trovate anche negli archivi di musei e istituzioni. 34 date corrette a maggioranza. Il 22/12/2026 gli 828 casi in disaccordo sono stati confrontati con Wikidata, GND e Library of Congress (`strumenti/controlla_date.py`): 171 date corrette, 276 confermate, 5 differenze di calendario giuliano/gregoriano. Le 336 incerte sono poi state esaminate a mano da Claude: altre 59 corrette, 12 confermate, 2 differenze di calendario, 263 restano approssimative. Le 186 senza fonti esterne, esaminate a mano: 26 corrette, 23 confermate, 2 differenze di calendario, 135 restano come negli archivi. Poi tutto è stato riconfrontato con le voci di Wikipedia: poi anche le approssimative una per una; poi le senza data certa; poi il ricontrollo delle correzioni (22 annullate); poi il secondo esame delle approssimative; poi il secondo esame delle senza data certa; poi l'esito 6 «ancora vivo nel…» per chi ha una morte ignota; stato finale 474 confermate, 360 corrette, 10 calendario, 87 approssimative, 35 senza data certa, 68 ancora vivo nel (57 trovati cercando su Wikidata fra tutte le persone); poi 42 correzioni di date molto sbagliate, 57 doppioni uniti (`doppioni_id.txt`) e 11 voci tolte (`esclusi.txt`) (il motivo è nella nota di `strumenti/testi/date_controllate.txt`). L'esito compare nella scheda, con «controllata a mano» dove serve; il disaccordo fra archivi resta visibile. I tre database generali attingono in parte a Wikipedia, quindi non sono del tutto indipendenti.
- Interfaccia: 33 disegni originali (strumenti/disegni.py): emblemi per ogni campo e pagina, fregi per epoca, monumenti sulla linea del tempo, cielo e carta antica, navi e mostri marini sulla mappa.
- 57 guerre con chi le guidò e chi vi prese parte (pagina, filtro, mappa) e 126 invenzioni, scoperte ed esplorazioni in ordine di tempo.
- 14.437 battaglie, assedi e trattati: sulla mappa nell'anno scelto e nella scheda di chi nacque lì vicino.
- Coincidenze fra vite, solo per chi ha date sicure.
- 69 schede scritte per l'Atlante in italiano, inglese, castellano, francese e catalano: vita, tappe sulla mappa, frase in lingua originale, dubbi degli storici, legami.
- Tutte le altre schede: testo di base nelle 5 lingue, contemporanei, nomi in altre scritture, fonti, articolo di Wikipedia dal vivo anche nella lingua d'origine con traduzione.
- Albero di famiglia: 67 famiglie scritte a mano, circa 500 ricavate dall'Age Dataset, tutte le altre lette dal vivo da Wikidata (albero navigabile; i parenti forse viventi non compaiono).
- «In breve» per tutti (età, stato dell'epoca, posizione, contemporanei) e una curiosità per ogni scheda curata.
- Linea del tempo con i vivi in ogni anno e i confini dell'epoca (47 mappe, dal 4000 a.C. al 2000).
- **Giochi e carte** (dal 23/12/2026 con `giochi.js`, il motore comune del Metodo Atlanti, identico al modello): un solo bottone «Gioca con la storia» e un solo album. Tre fasce (piccoli 6–8, ragazzi 9–12, grandi), da soli o fino a 4 squadre, sfida a un amico con un link che contiene solo la sfida, mistero del giorno con i tre indizi dei 36 personaggi. Giochi del motore: In che paese?, Più a nord, Il più antico, Caccia sul globo (luogo di nascita). Giochi propri in `giochi-personaggi.js`: Chi sono?, Vero o falso? (20 leggende), Chi l'ha fatto? (16 invenzioni), Potevano incontrarsi?, e per i grandi Contemporanei inattesi (chi era in vita quando nacque X?). Carte di tutte le 15.539 persone, con rarità dai dati veri: posizione nella notorietà Pantheon/BHHT (0 il più noto, 1 il meno noto) + 0,15 alle donne + 0,15 a chi è nato fuori dall'Europa; poi 60% comuni, 25% non comuni, 12% rare, 3% leggendarie (oggi 9.323 / 3.885 / 1.865 / 466). L'album dei vecchi giochi (chiavi `ap-gi-*`) passa da solo in quello nuovo (`ap-album`) alla prima apertura, senza perdere figurine. Punti e album restano nel browser. Testi dei giochi scritti dall'IA, da far rileggere a un insegnante (`strumenti/testi/giochi.txt`, poi `python3 strumenti/giochi.py`).
- Leggende: 135 storie tramandate e mai confermate (la mela di Newton, «Eppur si muove», Barbarossa nel Kyffhäuser…) in un riquadro «✦ Leggenda» ben distinto dai fatti, con la voce di Wikipedia che ne parla. Testi in `strumenti/testi/leggende.txt`, controllo con `strumenti/controlla_leggende.py`.
- Ricerca con bandierina (23/12/2026, `ricerca.js`, pezzo comune del Metodo Atlanti, da non modificare qui): mentre scrivi, una tendina con bandierina, paese e anni; trova il nome in tutte le lingue e scritture (Σωκράτης, 孔子, Сократ), due parole («newton reino unido») e le città del mondo (OpenStreetMap), con frecce, Invio ed Esc. Il filtro dell'elenco e l'archivio restano come prima.
- «Novità del mese» (23/12/2026, `novita.js`, pezzo comune del Metodo Atlanti): bottone con un pallino finché non si è visto l'ultimo mese; dentro, i personaggi nuovi e corretti dal giro mensile (si toccano e si apre la scheda), quanti tolti, le carte nuove da vincere e le novità scritte a mano (dicembre: giochi, In fila nel tempo, Nati vicino a me, Portami lì, anteprima del link).
- «Nati vicino a me» (23/12/2026, `vicino.js`, pezzo comune del Metodo Atlanti): il bottone sotto la ricerca chiede la posizione (solo quando lo tocchi; non lascia il telefono), mette il pallino «Sei qui» e ordina l'elenco dal personaggio nato più vicino, con la distanza. Contano solo i luoghi di nascita con la città (13.162 persone). I filtri e l'anno scelto valgono ancora; «Togli i filtri» torna all'elenco normale.
- «Portami lì» (23/12/2026, `portami.js`, pezzo comune del Metodo Atlanti): nella scheda, il luogo di nascita con il bottone che apre le indicazioni (Mappe Apple su iPhone e Mac, Google Maps altrove) e i link a Google Maps, Mappe Apple, Waze, OpenStreetMap. Sempre segnato come approssimativo (è la città, non la casa natale); niente bottone se si conosce solo la regione o il paese.
- «Segnala un errore» in ogni scheda: mail già compilata (atlante, scheda, link, lingua) all'indirizzo comune degli atlanti.
- Traduzione degli articoli di Wikipedia con i nomi propri protetti (il nome della persona torna nella lingua scelta).
- Scuola: 6 percorsi, quiz a 3 livelli anche sulla mappa, attività per 3 fasce d'età, lettura facilitata, voce, citazione pronta. Nessun dato degli studenti.

## Qualità e manutenzione (Metodo Atlanti, 23/12/2026)
| Punto | Che cosa c'è | Dove |
|---|---|---|
| 2 lingua giusta | ogni testo (interfaccia, schede, descrizioni, leggende, giochi, guerre, percorsi) è davvero nella sua lingua; la prova si mette alla prova scambiando le lingue | `prove/prova_lingue_giuste.py` |
| 3 nomi protetti | il traduttore automatico non traduce il nome della persona | `logica.js` proteggiNomi, `strumenti/prova.js` |
| 15 fonti e disaccordo | «Le date, a confronto», «controllata a mano», fonti nella scheda (c'era già) | `dati/verifiche.json` |
| 19 segnala un errore | mail già compilata | `app.js` segnalazione, `prove/prova_segnalazioni.py` |
| 27 revisori | date (c'erano); luoghi, nomi ed eventi con prova degli errori nascosti | `strumenti/revisore_campi.py`, `CONTROLLO-CAMPI.md`, `prove/prova_revisori.py` |
| 28 decisioni a mano | righe «a mano» mai riscritte, `esclusi.txt`, `doppioni_id.txt` (c'era già) | `strumenti/testi/` |
| 30 giro mensile | il 3 di ogni mese alle 4 (launchd, attivo dal 23/12/2026); freno, novità in attesa di lettura; pubblica da solo se tutto passa e manda una mail con i cambi; esito in `AGGIORNAMENTI.md` | `strumenti/giro_mensile.*`, `strumenti/AGGIORNAMENTO_MENSILE.md`, `prove/prova_giro_mensile.py` |
| 31 link rotti | dentro il giro mensile; morto solo dopo due giri | `strumenti/controlla_link.py`, `strumenti/LINK-ROTTI.md` |
| 32 prove e revisore | tutte le prove in `prove/`, revisore esterno | `prove/prova_*.py` |
| 10 ricerca con bandierina | tendina con personaggi e città del mondo | `ricerca.js` (identico al modello), `collegaRicerca()` in app.js, `prove/prova_ricerca.py` |
| 35 giochi e carte | un bottone, un album, rarità dai dati, giochi propri | `giochi.js` (identico al modello), `giochi-personaggi.js`, `collegaGiochi()` in app.js, `prove/prova_giochi.py`, controlli in `strumenti/prova.js` |
| 13 vicino a me | personaggi nati vicino a te | `vicino.js` (identico al modello), `collegaVicino()` in app.js, `prove/prova_vicino.py` |
| 18 portami lì | luogo di nascita, indicazioni stradali | `portami.js` (identico al modello), `prove/prova_portami.py` |
| 34 licenze | colonna «Uso commerciale» | `LICENZE.md`, `prove/prova_licenze.py` |

## Che cosa ho preso dagli altri
| Sito | Il meglio | Che cosa manca lì, e qui c'è |
|---|---|---|
| Notable People (Topi Tjukanov) | nomi sul globo, i più noti da lontano | schede, tempo, scuola |
| Pantheon | classifiche, attività, notorietà misurata | una mappa da esplorare, spiegazione dei limiti |
| TimeMap / OldMapsOnline | anno scelto con confini e persone del tempo | percorsi e schede pensate per la classe in italiano |
| Running Reality | lezioni guidate a tappe | uso immediato, 4 lingue |
| Map of Contemporaries | linee di vita a confronto | mappa e testi |
| Atlante Archeologico | globo, stile, traduttore, link a un luogo | (collegato: 4.000 schede portano ai siti vicini) |
| Atlante della Fauna | quiz, viaggi animati, lettura con filtri | |
| Atlante del Vino | revisione dei dubbi, fonti in vista | |

## Regole
1. Mai dichiarare morto un vivente. Dopo il 1930 entrano i nomi controllati a mano (`recenti.txt`, `morti_recenti.txt`, `amano.txt`) e chi risulta morto nello stesso anno in due archivi diversi; fra il 1900 e il 1930 serve la data di morte nell'Age Dataset. Le parentele «presunte» non si mostrano.
2. Ogni dubbio si scrive («Che cosa discutono gli storici», «figura della tradizione»).
3. La notorietà non è un giudizio: la pagina «Numeri e confronti» mostra chi manca.

**Pubblicazione** (dal 23/12/2026, decisione di Stefano per tutti gli atlanti): correzioni e novità si pubblicano da sole, senza chiedere, solo se tutte le prove passano e il revisore dice SUPERATA; poi si controlla online e si dice a Stefano che cosa è uscito.

## Da fare
1. Rilettura delle 69 schede, delle 111 descrizioni, delle guerre, delle scoperte, delle famiglie, delle curiosità e dei testi dei giochi da parte di un insegnante o di uno storico (sono scritte con l'intelligenza artificiale).
2. Fatto il 22/12/2026: repository `atlante-personaggi` e GitHub Pages.
3. Prova dal vivo di Wikidata, Wikipedia, foto, traduttore e satellite: nell'ambiente di lavoro la rete era chiusa.
4. Far controllare i casi in disaccordo e i nomi tradotti con le regole; completare il confronto con Treccani, BnF, DNB, VIAF e Real Academia de la Historia, per ora presenti come collegamenti.
5. Decidere l'icona definitiva e una musica propria (ora usa quella dell'Atlante Archeologico).
6. Chiarire la licenza del database BHHT (in `LICENZE.md` è segnata «no» per l'uso commerciale): la rivista dice CC BY-SA, il progetto da cui l'ho preso segnala CC BY-NC-SA. Per un uso scolastico gratuito non cambia nulla; prima di vendere qualcosa va chiesto agli autori. I dati sono separati in `dati/altri.json`, quindi si possono togliere.
7. Giro mensile attivo dal 23/12/2026 (il 3 alle 4, launchd). **Decisione presa il 23/12/2026** da Stefano («Sì, per tutti»): il giro pubblica da solo se tutte le prove e il revisore passano e manda UNA mail con i cambi all'indirizzo di «Segnala un errore»; se si ferma non pubblica e la mail dice il motivo. Dalla sera del 23/12/2026 anche le pubblicazioni a mano non aspettano più il suo sì (stesse condizioni). `strumenti/installa_giro.sh` riporta qui i dati pubblicati dal giro prima di ricopiare.
8. Leggere i dubbi di `CONTROLLO-CAMPI.md` (luoghi isolati, nomi tradotti molto diversi dall'inglese): sono quasi tutti giusti, ma nessuno li ha letti uno per uno.
9. Crescita: date di morte mancanti, luoghi per l'archivio, altre schede, soprattutto donne, Africa, Asia, Americhe e Oceania.
10. Giochi, da fare quando il motore comune lo permette: le coppie da unire, che il motore non sa fare (ora è una domanda a scelta singola). Tornato il 23/12/2026 «In fila nel tempo» (domanda da riordinare del motore, `fila` in giochi-personaggi.js: 3 persone per i piccoli con 150 anni fra le nascite, 4 per gli altri con 40). Già tornati il 23/12/2026: suoni (con il bottone «Suoni» per spegnerli), coriandoli e gradi (Apprendista 0, Esploratore 10, Cartografo 30, Custode del tempo 75, Maestro dell'Atlante 150 carte), collegati ai ganci del motore comune (`evento`, `menuExtra`) in app.js. Già tornati il 23/12/2026 con la nuova versione del motore: spiegazione dopo la risposta, frasi proprie per i giochi pronti (paese e anno di nascita), emblemi delle 36 figurine, fascia ricordata (anche dall'età scelta nei vecchi giochi). Altre idee: date difficili, «chi ha incontrato chi».

## Ricostruire i dati
`python3 strumenti/costruisci.py CARTELLA_FONTI CARTELLA_ATLANTE_ARCHEOLOGICO`, poi `node strumenti/prova.js`.
Per vederlo sul computer: `python3 -m http.server` nella cartella, poi http://localhost:8000
