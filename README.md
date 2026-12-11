# AvH Lost & Found für SharePoint

Fundbüro-Seite fürs Intranet (SharePoint Online, SharePoint Framework 1.24.2). Hausmeister und Sekretariat tragen Funde mit Foto ein, alle anderen können sie nur ansehen. Die Anmeldung läuft über das Schulkonto.

## Einrichten (Schul-IT, etwa 10 Minuten)

1. `avh-lost-found.sppkg` in den App-Katalog hochladen und aktivieren.
2. Auf der Fundbüro-Website unter Websiteinhalte, Neu, App **AvH Lost & Found** hinzufügen.
3. Eine neue Seite anlegen, das Webpart **Fundbüro** einfügen (Abschnitt in voller Breite), veröffentlichen.
4. Die Seite als Besitzer der Website öffnen, **Jetzt einrichten** anklicken und danach Hausmeister und Sekretariat in die Gruppe `Fundbuero Team` eintragen.
5. Allen Schulkonten Leserechte auf der Website geben, zum Beispiel "Jeder, außer externen Benutzern" in der Gruppe der Besucher.

Das Paket fordert keine API-Berechtigungen an und schickt keine Daten an andere Dienste. Die Einrichtung legt nur die Liste `Fundbuero-Fundstuecke` und die Gruppe `Fundbuero Team` an.

## Rechte

| Wer | Darf |
|---|---|
| Besucher und Mitglieder der Website | ansehen |
| `Fundbuero Team` | eintragen, ändern, löschen |
| Besitzer der Website | alles |

Die Rechte setzt SharePoint an der Liste durch, nicht nur die Oberfläche.

## Vor dem Start prüfen

- Schülerkonto: sieht die Fundstücke, aber kein Menü zum Eintragen, und kann auch in der Liste selbst nichts ändern.
- Hausmeisterkonto am Handy oder iPad: Foto aufnehmen und speichern.
- Zustimmung der Schulleitung, auch für Fotos und Logo von avh-gymnasium.de.

Schülerdaten werden nicht gespeichert. SharePoint merkt sich wie bei jeder Liste, welches Konto einen Fund eingetragen hat. Beim Verkleinern der Fotos fallen Aufnahmeort und Gerätedaten weg.

## Entwickeln

    npm install
    npm run build    baut sharepoint/solution/avh-lost-found.sppkg

Für ein Update die Versionsnummer in `package.json` und `config/package-solution.json` (zweimal) erhöhen. Die Abholzeiten stehen in `src/webparts/fundbuero/app/seiten.jsx`.

Beispielbilder: Wikimedia Commons, CC0 oder gemeinfrei, Nachweise im README der Demo-Version. Schrift: Open Sans, SIL Open Font License 1.1.
