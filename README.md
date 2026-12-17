# AvH Lost & Found für SharePoint

Fundbüro-Seite fürs Intranet (SharePoint Online, SharePoint Framework 1.24.2). Hausmeister und Sekretariat tragen Funde mit Foto ein, alle anderen können sie nur ansehen. Die Anmeldung läuft über das Schulkonto.

## Installation für die Schul-IT

[Installationspaket 4.0.0.0 herunterladen](https://github.com/Luca-SCH8/Lost-and-Found/raw/refs/heads/sharepoint/IT/avh-lost-found.sppkg) · [SHA-256 prüfen](IT/SHA256SUMS)

Dieser Branch enthält das SharePoint-Webpart mit mobiler Ansicht und fehlertoleranter Suche. Die [öffentliche Demo](https://luca-sch8.github.io/Lost-and-Found/) läuft unabhängig davon mit lokalen Testdaten. Für die Installation ist kein eigener Build erforderlich.

## Einrichten (Schul-IT, etwa 10 Minuten)

1. `avh-lost-found.sppkg` in den App-Katalog hochladen und aktivieren.
2. Auf der Fundbüro-Website unter Websiteinhalte, Neu, App **AvH Lost & Found** hinzufügen.
3. Eine neue Seite anlegen, das Webpart **Fundbüro** einfügen (Abschnitt in voller Breite), veröffentlichen.
4. Die Seite als Besitzer der Website öffnen, **Jetzt einrichten** anklicken und danach Hausmeister und Sekretariat in die Gruppe `Fundbuero Team` eintragen.
5. Allen Schulkonten Leserechte auf der Website geben, zum Beispiel "Jeder, außer externen Benutzern" in der Gruppe der Besucher.

Das Paket fordert keine API-Berechtigungen an und schickt keine Daten an andere Dienste. Die Einrichtung legt die Fundliste `Fundbuero-Fundstuecke`, die geschützte Liste `Fundbuero-Pruefmerkmale` und die Gruppe `Fundbuero Team` an.

## Update auf 4.0 und Eigentumsprüfung

Das Paket im App-Katalog ersetzen, die App auf der Website aktualisieren und als Besitzer einmal **Jetzt einrichten** ausführen. Bestehende Funde bleiben erhalten. Anschließend mit einem echten Besucherkonto prüfen, dass auch der direkte Zugriff auf die Prüfliste verweigert wird. Nur das Fundbüro-Team und die Besitzergruppe sollen Zugriff haben. Gruppenmitgliedschaften kontrollieren.

Übersichten zeigen Beispielbilder. Originalfotos sind in der Detailansicht und als Anhang der Fundliste sichtbar. Für neue Funde ein Merkmal wählen, das weder im Bild noch im öffentlichen Text vorkommt. Keine Namen oder Zugangsdaten eintragen. Das Team lässt den Gegenstand beschreiben, vergleicht die Angaben und bestätigt die Übergabe. Für Altfunde ohne Merkmal einen anderen Nachweis prüfen. Die Bestätigung ist eine Bedienhilfe im Webpart. Personen mit direkten Schreibrechten können den Status in SharePoint selbst ändern.

## Automatische Bilderkennung

Nach dem Fotografieren füllt die Seite Bezeichnung, Kategorie und Farbe selbst aus. Das sind Vorschläge, die man vor dem Speichern prüft. Sie kennt 93 typische Fundsachen. In einem Test mit 1.310 Fotos, die beim Lernen nicht dabei waren, war der Gegenstand in 91 % der Fälle richtig und in 98 % unter den drei Vorschlägen. Auch kleine Gegenstände auf einem Tisch oder gedrehte Fotos klappen meist. Eine genannte Farbe stimmte in gut 9 von 10 Fällen. Auf dunklen oder vollen Fotos ist die Trefferquote niedriger.

- Die Erkennung läuft im Browser auf dem Gerät. Das Foto geht an keinen KI-Dienst, es gibt keine Kosten und keinen API-Schlüssel.
- Das Modell (rund 60 MB) liegt im Paket und wird beim ersten Öffnen von "Fund eintragen" geladen, am besten im WLAN. Danach liegt es im Zwischenspeicher des Browsers. Besucher, die nur schauen, laden es nicht.
- Ein kleiner WebAssembly-Teil macht das Rechnen schneller. Sperrt die Content Security Policy von SharePoint ihn, rechnet die Seite in reinem JavaScript weiter: gleiches Ergebnis, spürbar langsamer (am PC etwa 10 statt gut 1 Sekunde pro Foto). In der Browserkonsole kann dann eine CSP-Meldung stehen. Freizugeben ist nichts.
- Klappt das Laden nicht, füllt man das Formular von Hand aus.

Modell: SigLIP 2 base patch16-256, Copyright Google, Apache-Lizenz 2.0 (siehe LIZENZ-SigLIP2.txt), verkleinert und um zwei selbst gelernte Schichten ergänzt. Gelernt wurde mit den offenen Fotosammlungen Open Images, Visual Genome, LVIS/COCO und Openverse. Die Fotos selbst sind nicht enthalten.

## Rechte

| Wer | Darf |
|---|---|
| Besucher und Mitglieder der Website | ansehen |
| `Fundbuero Team` | eintragen, ändern, löschen |
| Besitzer der Website | alles |

Die Rechte setzt SharePoint an der Liste durch, nicht nur die Oberfläche.

## Vor dem Start prüfen

- Schülerkonto: sieht die Fundstücke, aber kein Menü zum Eintragen, und kann auch in der Liste selbst nichts ändern.
- Hausmeisterkonto am Handy oder iPad: Foto aufnehmen, warten bis die Felder ausgefüllt sind, speichern.
- Zustimmung der Schulleitung, auch für Fotos und Logo von avh-gymnasium.de.

Schülerdaten werden nicht gespeichert. SharePoint merkt sich wie bei jeder Liste, welches Konto einen Fund eingetragen hat. Beim Verkleinern der Fotos fallen Aufnahmeort und Gerätedaten weg.

## Entwickeln

    npm install
    npm run build    baut sharepoint/solution/avh-lost-found.sppkg

Die Dinge, die erkannt werden, stehen in `ki-bauen/woerter.mjs`, das Gelernte dazu in `ki-bauen/gelernt.json`. `ki-bauen/bauen.mjs` packt daraus die Dateien für die Seite.

Für ein Update die Versionsnummer in `package.json` und `config/package-solution.json` (zweimal) erhöhen. Nach dem Build das geprüfte Paket in `IT/` ersetzen und dort mit `sha256sum avh-lost-found.sppkg > SHA256SUMS` die Prüfsumme aktualisieren. Die Abholzeiten stehen in `src/webparts/fundbuero/app/seiten.jsx`.

Beispielbilder: Wikimedia Commons, CC0 oder gemeinfrei, Nachweise im README der Demo-Version. Schrift: Open Sans, SIL Open Font License 1.1.
