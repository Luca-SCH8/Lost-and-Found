# AvH Lost & Found für SharePoint

Das digitale Fundbüro als Webpart für SharePoint Online (SharePoint Framework 1.24.2). Alle Daten liegen in Listen der Website.

## Installieren (Schul-IT)

1. `sharepoint/solution/avh-lost-found.sppkg` in den App-Katalog hochladen (SharePoint Admin Center, Weitere Features, Apps) und aktivieren.
2. Auf der gewünschten Website unter Websiteinhalte, Neu, App die App **AvH Lost & Found** hinzufügen. Am besten eine eigene Website nur für das Fundbüro nehmen.
3. Eine neue Seite anlegen, das Webpart **Fundbüro** einfügen (Abschnitt in voller Breite) und die Seite veröffentlichen.
4. Als Besitzer der Website die Seite öffnen und **Jetzt einrichten** anklicken. Das legt Listen, Gruppen und Rechte an.
5. Personen eintragen: Lehrkräfte in die Gruppe `Fundbuero Lehrkraefte`, das Sekretariat in `Fundbuero Sekretariat`. Schülerinnen und Schüler brauchen nur Leserechte auf der Website (Gruppe der Besucher).

Die App fordert keine API-Berechtigungen an und schickt keine Daten an andere Dienste.

## Wer darf was?

| Liste | Besucher und Mitglieder | Lehrkräfte | Sekretariat |
|---|---|---|---|
| Fundbuero-Fundstuecke | lesen | anlegen, eigene ändern | alles |
| Fundbuero-Intern (geheime Merkmale, Lagerort) | nichts | anlegen, eigene lesen | alles |
| Fundbuero-Anfragen | anlegen, eigene lesen | anlegen, eigene lesen | alles |
| Fundbuero-Verluste | anlegen, eigene lesen | anlegen, eigene lesen | alles |
| Fundbuero-Entscheidungen, Fundbuero-Protokoll | nichts | nichts | alles |

Besitzer der Website und Administratoren sehen immer alles. Die Rechte dieser Listen nicht von Hand ändern: Wer dort "Bearbeiten" bekommt, sieht alle Anfragen.

## Vor dem Start prüfen

- Mit einem echten Schülerkonto: Sind unter Websiteinhalte nur Fundstuecke, Anfragen und Verluste zu sehen, und in den letzten beiden nur eigene Einträge?
- Datenschutz mit der Schule klären: Gespeichert werden Name, Klasse, Kontakt und das angemeldete Konto. Festlegen, wann Einträge gelöscht werden. Gelöschtes liegt noch bis zu 93 Tage im Papierkorb.
- Fotos und Logo der Schule stammen von avh-gymnasium.de. Erlaubnis einholen.
- Die Abholzeiten stehen fest in `src/webparts/fundbuero/app/seiten.jsx`.

## Entwickeln

    npm install
    npm run build    baut sharepoint/solution/avh-lost-found.sppkg

Für ein Update die Versionsnummer in `package.json` und `config/package-solution.json` (zweimal) erhöhen und das neue Paket hochladen.

- `app/speicher.js`: liest und schreibt die Listen
- `app/einrichten.js`: legt Listen, Gruppen und Rechte an
- `app/sp.js`: Zugriff auf die REST-Schnittstelle von SharePoint
- `app/kern.js`: Auswahllisten und Trefferberechnung
- `app/seiten.jsx`, `app/verwaltung.jsx`, `app/bausteine.jsx`: Oberfläche
- `app/stil.js`: Aussehen

Beispielbilder: Wikimedia Commons, CC0 oder gemeinfrei, Nachweise im README der Demo-Version. Schrift: Open Sans, SIL Open Font License 1.1.
