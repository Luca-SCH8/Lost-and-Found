# AvH Lost & Found

[Demo öffnen](https://luca-sch8.github.io/Lost-and-Found/) · [SharePoint-Version für die Schul-IT](https://github.com/Luca-SCH8/Lost-and-Found/tree/sharepoint)

Auf `main` testen wir neue Funktionen. GitHub Actions baut und veröffentlicht die Demo bei jedem Push auf diesen Branch. Der Rollenwechsel dient zum Ausprobieren. Die Daten bleiben im jeweiligen Browser. Bitte nur Testdaten verwenden.

Die Schul-IT installiert das Paket aus `sharepoint`. Änderungen an der Demo werden separat ins SharePoint-Webpart übernommen und geprüft.

## Lokal testen

    npm install      einmalig
    npm run dev      zum Entwickeln, Adresse steht im Terminal
    npm run build    fertige Seite im Ordner dist

Zum Ansehen reicht ein Doppelklick auf `index.html`. Nach Änderungen am Code vorher `npm run build` ausführen.

## Aufbau

- `src/daten.js`: Listen, Beispieldaten, Trefferberechnung, Speicher
- `src/Beispielbild.jsx`: wählt ein Beispielbild, wenn ein Fundstück kein Foto hat
- `src/bausteine.jsx`: kleine Teile wie Zettel, Fach, Formularfeld
- `src/seiten.jsx`: Übersicht, Detail, Verlust melden, Fund eintragen
- `src/verwaltung.jsx`: Bereich des Sekretariats
- `src/stil.css`: gesamtes Aussehen, nach der Gestaltung von avh-gymnasium.de

## Automatische Bilderkennung

Wer ein Fundstück einträgt und ein Foto macht, bekommt Bezeichnung, Kategorie und Farbe vorgeschlagen. Die Erkennung läuft im Browser auf dem Gerät, das Foto wird nicht verschickt. Beim ersten Mal werden rund 60 MB geladen. In einem Test mit 1.310 unbekannten Fotos war der Gegenstand in 91 % der Fälle richtig, bei kleinen Gegenständen im Bild in 88 %.

- `src/ki`: Erkennung in JavaScript, mit einem kleinen WebAssembly-Teil für mehr Tempo
- `public/ki`: das Modell SigLIP 2 base patch16-256, Copyright Google, Apache-Lizenz 2.0, verkleinert und um zwei selbst gelernte Schichten ergänzt

## Vor einem echten Einsatz

- Die Daten liegen nur im Browser (localStorage), auch die geheimen Merkmale. Dafür braucht es einen Server mit Anmeldung und Rechteprüfung.
- Fotos und Logo in `public/bilder` stammen von avh-gymnasium.de. Vor einer Veröffentlichung die Schule um Erlaubnis fragen.

## Beispielfotos der Fundstücke

Alle von Wikimedia Commons, dort als CC0 oder gemeinfrei gekennzeichnet.

- `trinkflasche.jpg`: Amraepowell, CC0, https://commons.wikimedia.org/wiki/File:Metal_Water_Bottles.jpeg
- `hoodie.jpg`: YoussefTahoun, CC0, https://commons.wikimedia.org/wiki/File:Hoodie_m7agar.jpg
- `kopfhoerer.jpg`: Yovt, CC0, https://commons.wikimedia.org/wiki/File:AirPods_3.jpg
- `schluessel.jpg`: Swathi sri srinivasa raghavan, CC0, https://commons.wikimedia.org/wiki/File:Key_and_keychain.jpg
- `maeppchen.jpg`: Tvdm, Public domain, https://commons.wikimedia.org/wiki/File:Etui.jpg
- `brille.jpg`: Julo, Public domain, https://commons.wikimedia.org/wiki/File:Futeral.okulary.JPG
- `sportbeutel.jpg`: Fructibus, CC0, https://commons.wikimedia.org/wiki/File:Small_blue_drawstring_plastic_bag_-_9_x_17_cm_-_A.jpg
- `taschenrechner.jpg`: www.Pixel.la Free Stock Photos, CC0, https://commons.wikimedia.org/wiki/File:Calculator-scientific_(24218253912).jpg
- `jacke.jpg`: sand, Public domain, https://commons.wikimedia.org/wiki/File:Anorak01.jpg

## Beispielbilder ohne Foto

In `public/bilder/beispiel`, petrol eingefärbt und zugeschnitten. Neun Motive stammen aus den Fotos oben, die übrigen ebenfalls von Wikimedia Commons, dort als CC0 oder frei von Rechten gekennzeichnet:

- `brotdose.jpg`: Bukk, CC0, https://commons.wikimedia.org/wiki/File:Brotdose_blau.jpg
- `shirt.jpg`: EdaBojci, CC0, https://commons.wikimedia.org/wiki/File:T-shirt_mocup.jpg
- `muetze.jpg`: John Harvey, Public domain, https://commons.wikimedia.org/wiki/File:Blue_knit_fleece_hat.jpg
- `handy.jpg`: Syced, CC0, https://commons.wikimedia.org/wiki/File:Early_Android_phone_by_EMOBILE.jpg
- `heft.jpg`: utroja0, CC0, https://commons.wikimedia.org/wiki/File:Notebooks-rainbow.jpg
- `schuh.jpg`: Briantist, Public domain, https://commons.wikimedia.org/wiki/File:Ali_Boulala_Osiris_Shoes_Brothel_Creepers_trainers.JPG
- `boerse.jpg`: ohne Angabe, No restrictions, https://commons.wikimedia.org/wiki/File:Leather_Wallet_with_a_Strap_Closure_-_DPLA_-_01e1cfae03bc0ce9106a5a7d5e4a9981_(page_3).jpg
- `schmuck.jpg`: ohne Angabe, CC0, https://commons.wikimedia.org/wiki/File:Bracelet_MET_1980.97.jpg
- `rucksack.jpg`: Sir Tragedy, CC0, https://commons.wikimedia.org/wiki/File:Wenger_backpack.jpg
- `karton.jpg`: Husky, Public domain, https://commons.wikimedia.org/wiki/File:Open_cardboard_box_husky.png
- `kopfhoerer.jpg`: Alphacolor 13 duck58cth, CC0, https://commons.wikimedia.org/wiki/File:Alphacolor_13_2016-12-29_(Unsplash).jpg
