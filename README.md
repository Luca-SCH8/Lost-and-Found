# AvH Lost & Found für SharePoint

Fundbüro-Seite fürs Intranet (SharePoint Online, SharePoint Framework 1.24.2). Hausmeister und Sekretariat tragen Funde mit Foto ein, alle anderen können sie nur ansehen. Die Anmeldung läuft über das Schulkonto.

## Einrichten (Schul-IT, etwa 10 Minuten)

1. `avh-lost-found.sppkg` in den App-Katalog hochladen und aktivieren.
2. Auf der Fundbüro-Website unter Websiteinhalte, Neu, App **AvH Lost & Found** hinzufügen.
3. Eine neue Seite anlegen, das Webpart **Fundbüro** einfügen (Abschnitt in voller Breite), veröffentlichen.
4. Die Seite als Besitzer der Website öffnen, **Jetzt einrichten** anklicken und danach Hausmeister und Sekretariat in die Gruppe `Fundbuero Team` eintragen.
5. Allen Schulkonten Leserechte auf der Website geben, zum Beispiel "Jeder, außer externen Benutzern" in der Gruppe der Besucher.

Das Paket fordert keine API-Berechtigungen an und schickt keine Daten an andere Dienste. Die Einrichtung legt nur die Liste `Fundbuero-Fundstuecke` und die Gruppe `Fundbuero Team` an.

## Automatische Bilderkennung

Nach dem Fotografieren füllt die Seite Bezeichnung, Kategorie und Farbe selbst aus. Das sind Vorschläge, die man vor dem Speichern prüft. In einem Test mit 75 Fotos war der Gegenstand 69-mal richtig, eine genannte Farbe in etwa 8 von 10 Fällen.

- Die Erkennung läuft im Browser auf dem Gerät. Das Foto geht an keinen KI-Dienst, es gibt keine Kosten und keinen API-Schlüssel.
- Das Modell (rund 23 MB) liegt im Paket und wird beim ersten Öffnen von "Fund eintragen" geladen, am besten im WLAN. Besucher, die nur schauen, laden es nicht.
- Gerechnet wird in reinem JavaScript, ohne WebAssembly und ohne eval. Für die Content Security Policy von SharePoint sollte nichts freizugeben sein.
- Klappt das Laden nicht, füllt man das Formular von Hand aus.

Modell: TinyCLIP-ViT-40M-32-Text-19M-LAION400M, Copyright (c) Microsoft Corporation, MIT-Lizenz (siehe LIZENZ-TinyCLIP.txt).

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

Die Dinge, die erkannt werden, stehen in `ki-bauen/woerter.mjs`. Wie man sie ändert, steht oben in `ki-bauen/bauen.mjs`.

Für ein Update die Versionsnummer in `package.json` und `config/package-solution.json` (zweimal) erhöhen. Die Abholzeiten stehen in `src/webparts/fundbuero/app/seiten.jsx`.

Beispielbilder: Wikimedia Commons, CC0 oder gemeinfrei, Nachweise im README der Demo-Version. Schrift: Open Sans, SIL Open Font License 1.1.
