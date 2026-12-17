// Das gesamte Aussehen. Steht als Text hier, weil es im Shadow DOM des Webparts eingefügt wird.
export default String.raw`
/* Gestaltung nach der Schulwebsite avh-gymnasium.de:
   Petrol, Salbei, Mint, Gelb, Koralle und Lachs, Open Sans, eckige Blöcke,
   Titel in Großbuchstaben und das Streifenband über jeder Farbfläche.
   Kleine Schrift steht anders als im Vorbild dunkel statt weiß auf den Flächen, damit man sie gut lesen kann. */

:host {
  display: block; container-type: inline-size;
  color-scheme: light;
  --petrol: #598c8c; --salbei: #a7b4ab; --mint: #b4d3c3; --gelb: #eeba0f;
  --tief: #3a6666; /* dunkleres Petrol für Links, Knöpfe und kleine Schrift */
  --tinte: #202733; --dunkel: #10151d; --text: #3d434c; --leise: #5f6670; --linie: #d5dcd8; --flaeche: #f1f4f2;
  --gut: #1c7045; --warn: #8a5200; --fehler: #b3261e;
  font: 400 16px/1.6 'Open Sans Variable', 'Open Sans', Arial, sans-serif;
  color: var(--text); background: #fff;
}
* { box-sizing: border-box; min-width: 0; border-radius: 0; }
.app { --rand: max(32px, (100cqw - 1240px) / 2); background: #fff; overflow-x: clip; overflow-wrap: break-word; }
button:disabled { opacity: .55; cursor: default; }
h1, h2, h3, h4, p, dl, dd, ul { margin: 0; padding: 0; }
ul { list-style: none; }
h1, h2, h3, h4 { color: var(--tinte); font-weight: 700; line-height: 1.3; text-wrap: balance; }
h1 { font-size: 30px; text-transform: uppercase; }
h2 { font-size: 20px; }
h3, h4 { font-size: 16px; }
strong { font-weight: 700; }
a { color: var(--tief); }
img { display: block; max-width: 100%; }
.icon { flex: none; vertical-align: -4px; }
.leise { color: var(--leise); font-size: 14px; }
.unsichtbar { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
:focus-visible { outline: 3px solid var(--tinte); outline-offset: 2px; }

/* Das Streifenband der Schulwebsite */
.streifen { position: relative; }
.streifen::before { content: ''; position: absolute; inset: 0 0 auto; height: 20px; background: repeating-linear-gradient(90deg, rgb(255 255 255 / .5) 0 2px, transparent 2px 4px); }
.f-petrol { background: var(--petrol); }
.f-salbei { background: var(--salbei); }
.f-mint { background: var(--mint); }
.f-gelb { background: var(--gelb); }

/* Bedienelemente */
input, select, textarea { font: inherit; color: var(--tinte); width: 100%; min-height: 44px; padding: 8px 12px; background: #fff; border: 1px solid var(--petrol); }
input:hover, select:hover, textarea:hover { border-color: var(--tinte); }
input::placeholder, textarea::placeholder { color: #69717b; opacity: 1; }
textarea { resize: vertical; display: block; }
select { appearance: none; padding-right: 36px; background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%23202733' stroke-width='2'%3E%3Cpath d='m1 1 5 5 5-5'/%3E%3C/svg%3E") no-repeat right 12px center; text-overflow: ellipsis; }
.knopf { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 8px 20px; font: inherit; font-weight: 700; color: var(--tief); background: #fff; border: 1px solid var(--petrol); text-decoration: none; cursor: pointer; transition: background-color 150ms, color 150ms; }
.knopf:hover { color: var(--tinte); background: var(--mint); }
.knopf:focus-within { outline: 3px solid var(--tinte); outline-offset: 2px; }
.haupt { color: #fff; background: var(--tief); border-color: var(--tief); }
.haupt:hover { color: #fff; background: var(--tinte); border-color: var(--tinte); }
.gross { min-height: 48px; padding: 12px 28px; }
.klein { min-height: 32px; padding: 4px 12px; font-size: 14px; }
.gefahr { color: var(--fehler); border-color: currentColor; }
.textlink { font: inherit; color: var(--tief); background: none; border: 0; padding: 4px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.iconknopf { display: inline-grid; place-items: center; width: 36px; height: 36px; padding: 0; color: var(--leise); background: none; border: 0; cursor: pointer; }
.iconknopf:hover { color: var(--tinte); background: var(--mint); }
.aktionen { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 24px; }

/* Kopf und Menü */
.schulkopf { background: var(--petrol); }
.schulkopf::before { background: repeating-linear-gradient(90deg, #fff 0 2px, transparent 2px 4px); }
.schulkopf > div { display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 36px var(--rand) 0; }
.marke { display: flex; align-items: center; gap: 32px; color: var(--dunkel); text-decoration: none; }
.marke img { width: 128px; height: 128px; margin-left: -16px; object-fit: contain; object-position: bottom; }
.marke strong { display: block; font-size: 30px; line-height: 1.3; }
.marke small { display: block; font-size: 20px; line-height: 1.4; }
.menue { position: sticky; top: 0; z-index: 10; background: var(--salbei); }
.menue div { display: flex; justify-content: flex-end; padding: 0 calc(var(--rand) - 16px); }
.menue a { flex: none; padding: 8px 16px; color: #000; font-size: 14px; font-weight: 700; line-height: 24px; text-transform: uppercase; text-decoration: none; white-space: nowrap; }
.menue a:hover { background: var(--mint); }
.menue a[aria-current] { background: #fff; }
.menue a:focus-visible { outline-offset: -3px; }

/* Titelband und Abschnitte der Unterseiten */
.band { padding: 48px 32px 32px; text-align: center; background: var(--petrol); }
.band h1 { color: #fff; }
.einleitung { max-width: 760px; margin: auto; padding: 40px 32px 0; color: var(--tinte); font-size: 18px; text-align: center; text-wrap: balance; }
.einleitung + form { margin-top: 40px; }
.abschnitt { display: grid; grid-template-columns: minmax(240px, 25%) 1fr; }
.abschnitt > h2 { padding: 52px 24px 32px 32px; color: var(--dunkel); text-transform: uppercase; hyphens: auto; }
.abschnitt > div { max-width: 960px; padding: 40px 32px 48px; }
.inhalt { margin: 0 var(--rand); padding: 40px 0 80px; }

/* Startseite */
.buehne-bild { width: 100%; height: clamp(200px, 25cqw, 360px); object-fit: cover; object-position: 50% 34%; }
.schnell { display: grid; grid-template-columns: repeat(2, 1fr); }
.schnell a { padding: 44px 32px 24px; color: var(--dunkel); font-size: 14px; text-decoration: none; }
.schnell strong { display: block; margin-bottom: 4px; font-size: 18px; }
.schnell a:hover strong { text-decoration: underline; text-underline-offset: 4px; }
.schnell a:focus-visible { outline-offset: -4px; }
.start h1 { margin-bottom: 24px; color: var(--petrol); font-weight: 800; text-align: center; }
.suche { position: relative; }
.suche .icon { position: absolute; left: 16px; top: 19px; color: var(--tief); }
.suche input { min-height: 56px; padding-left: 48px; font-size: 18px; border-width: 2px; }
.filter { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 12px 0 32px; }
.ergebnis { display: flex; justify-content: space-between; align-items: center; margin: -16px 0 16px; }
.regal { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 40px; }

/* Fach mit Gegenstand */
.fach { position: relative; display: grid; place-items: center; aspect-ratio: 1; overflow: hidden; background: var(--flaeche); }
.fach img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; }
.karte .fach { aspect-ratio: 8 / 5; }
.detail .fach, .nummer-da .fach { aspect-ratio: auto; min-height: 120px; }
.detail .fach img { height: auto; max-height: 640px; }
.fach-klein { width: 56px; flex: none; }
.beispiel { position: absolute; left: 0; bottom: 0; display: flex; align-items: center; gap: 8px; padding: 4px 12px; color: var(--tinte); font-size: 13px; background: #fff; }
@container (max-width: 640px) {
  .karte .beispiel { width: 100%; padding: 3px; font-size: 11px; display: block; overflow-wrap: anywhere; text-align: center; }
  .karte .beispiel i { display: none; }
}
.pruefung { background: var(--flaeche); padding: 16px; margin: 16px 0; overflow-wrap: anywhere; }
.pruefung label { display: flex; align-items: center; gap: 10px; min-height: 48px; }
.pruefung input[type=checkbox] { width: 22px; height: 22px; flex: none; }
.beispiel i { width: 14px; height: 14px; border: 1px solid var(--leise); }

/* Der Zettel mit der Fundnummer */
.zettel { position: absolute; z-index: 2; top: 12px; left: 12px; padding: 4px 12px 4px 28px; color: var(--tinte); font-size: 14px; font-weight: 700; font-variant-numeric: tabular-nums; line-height: 20px; white-space: nowrap; background: radial-gradient(circle at 15px 50%, var(--tinte) 0 3px, transparent 4px), #fff; clip-path: polygon(10px 0, 100% 0, 100% 100%, 10px 100%, 0 70%, 0 30%); }
.zettel-gross { top: 20px; left: 20px; padding: 12px 20px 12px 44px; font-size: 24px; line-height: 32px; background: radial-gradient(circle at 23px 50%, var(--tinte) 0 5px, transparent 6px), #fff; clip-path: polygon(16px 0, 100% 0, 100% 100%, 16px 100%, 0 70%, 0 30%); }

.karte { display: flex; flex-direction: column; text-decoration: none; }
.karte > div:last-child { flex: 1; padding: 20px; border: 1px solid var(--petrol); border-top: 0; transition: background-color 150ms; }
.karte:hover > div:last-child { background: var(--flaeche); }
.karte h3 { color: var(--tief); font-size: 18px; }
.karte:hover h3 { text-decoration: underline; text-underline-offset: 3px; }
.karte p { color: var(--text); font-size: 15px; }
.karte .meta { margin: 4px 0 8px; color: var(--leise); font-size: 13px; font-variant-numeric: tabular-nums; }
.karte .status { margin-top: 8px; }
.status { display: inline-flex; align-items: center; gap: 8px; color: var(--leise); font-size: 14px; font-weight: 600; white-space: nowrap; }
.status::before { content: ''; width: 8px; height: 8px; background: currentColor; }
.s-angefragt, .s-offen { color: var(--warn); }
.s-reserviert, .s-genehmigt { color: var(--gut); }
.s-abgelehnt { color: var(--fehler); }

.nicht-dabei { display: grid; grid-template-columns: 1fr 1fr; color: var(--dunkel); }
.nicht-dabei img { width: 100%; height: 100%; max-height: 360px; object-fit: cover; }
.nicht-dabei > div { display: grid; align-content: center; justify-items: start; padding: 52px max(32px, var(--rand)) 32px 48px; }
.nicht-dabei h2 { font-size: 26px; }
.nicht-dabei p { margin: 12px 0 24px; }

/* Detail */
.zurueck { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; margin: -20px 0 12px; font-weight: 600; text-decoration: none; }
.zurueck:hover { text-decoration: underline; }
.detail { display: grid; grid-template-columns: 1fr 1fr; gap: 48px; align-items: start; }
.beschreibung { margin-bottom: 20px; color: var(--tinte); font-size: 18px; }
.fakten { margin-bottom: 24px; border-top: 1px solid var(--petrol); }
.fakten div { display: grid; grid-template-columns: 140px 1fr; padding: 12px 0; border-bottom: 1px solid var(--linie); }
.fakten dt { color: var(--leise); }
.fakten dd { color: var(--tinte); font-weight: 600; }
.abholung > p { margin: 8px 0 24px; font-size: 16px; }

.abholen { padding: 20px; color: var(--tinte); background: var(--mint); }
.abholen p { margin-top: 4px; }

/* Formulare */
.schnellform { display: grid; gap: 24px; max-width: 640px; margin: auto; }
.fotoknopf { width: 100%; min-height: 120px; font-size: 20px; }
.schnellform .foto img { width: 100%; max-height: 420px; object-fit: contain; background: var(--flaeche); }
.vorschlaege { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.vorschlaege [aria-pressed=true] { color: #fff; background: var(--tief); }
.schnellform .meldung { margin: 0; }
.schnellform summary { min-height: 44px; padding: 8px 0; color: var(--tief); font-weight: 600; cursor: pointer; }
.schnellform details .raster { margin-top: 12px; }
.raster { display: grid; grid-template-columns: 1fr 1fr; gap: 20px 16px; }
.breit { grid-column: 1 / -1; }
.feld { display: flex; flex-direction: column; gap: 4px; }
.feld-label { color: var(--tinte); font-weight: 600; }
.feld-hinweis { color: var(--leise); font-size: 14px; }
.foto { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.foto img { width: 200px; }
.foto .knopf { position: relative; }
.geheim { background: #fcf1cf; }
.meldung { display: flex; gap: 12px; margin: 16px 0; padding: 16px; color: var(--tinte); background: var(--flaeche); border: 1px solid var(--petrol); }
.m-gut { background: #e2efe8; }
.m-fehler { color: var(--fehler); background: #fdecea; border-color: currentColor; }
.leer { display: grid; justify-items: start; gap: 12px; padding: 40px 0; color: var(--leise); }
.leer h3 { font-size: 20px; }
.nummer-da { display: grid; justify-items: center; }
.nummer-da .fach { width: min(420px, 100%); }
.bearbeiten h2 { margin-bottom: 24px; }
.bearbeiten .abschnitt > h2 { margin: 0; }

.trefferliste { border-top: 1px solid var(--petrol); }
.treffer { display: grid; grid-template-columns: 96px 1fr auto; gap: 20px; align-items: center; padding: 16px 0; color: var(--text); text-decoration: none; border-bottom: 1px solid var(--linie); }
.treffer .fach { width: 96px; }
.treffer h3 { color: var(--tief); font-size: 18px; }
.treffer:hover h3 { text-decoration: underline; }
.prozent { color: var(--tief); font-size: 30px; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }

/* Verwaltung */
.reiter { background: var(--flaeche); border-bottom: 1px solid var(--linie); }
.reiter div { display: flex; padding: 0 calc(var(--rand) - 24px); overflow-x: auto; }
.reiter a { flex: none; padding: 12px 24px; color: var(--leise); font-weight: 700; text-decoration: none; border-right: 1px solid var(--linie); }
.reiter a:hover { color: var(--tinte); background: var(--mint); }
.reiter a[aria-current] { color: var(--tief); background: #fff; }
.reiter a:focus-visible { outline-offset: -3px; }
.anzahl { display: inline-grid; place-items: center; min-width: 24px; height: 24px; margin-left: 8px; padding: 0 4px; color: var(--dunkel); font-size: 14px; background: var(--gelb); }
.umschalter { display: inline-flex; margin-bottom: 20px; border: 1px solid var(--petrol); }
.umschalter button { min-height: 40px; padding: 4px 20px; font: inherit; color: var(--tief); background: none; border: 0; cursor: pointer; }
.umschalter button:hover { background: var(--mint); }
.umschalter [aria-pressed=true], .umschalter [aria-pressed=true]:hover { color: #fff; font-weight: 700; background: var(--tief); }
.stapel { display: grid; gap: 20px; }
.block { padding: 24px; border: 1px solid var(--petrol); }
.anfrage-kopf { display: grid; grid-template-columns: auto 1fr auto; gap: 16px; align-items: center; }
.vergleich { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 20px 0 12px; }
.vergleich > div { padding: 16px; }
.vergleich > div:first-child { background: var(--flaeche); }
.vergleich h4 { margin-bottom: 8px; }
.entscheidung { display: grid; grid-template-columns: 1fr auto auto; gap: 12px; margin-top: 16px; }
.werkzeuge { display: grid; grid-template-columns: 1fr 180px auto auto; gap: 12px; margin-bottom: 20px; }
.tabelle-rahmen { overflow-x: auto; }
.tabelle { width: 100%; border-collapse: collapse; }
.tabelle th { padding: 8px 16px 8px 0; color: var(--leise); font-size: 14px; font-weight: 600; text-align: left; }
.tabelle td { padding: 12px 16px 12px 0; border-top: 1px solid var(--linie); }
.tabelle tbody tr:first-child td { border-color: var(--petrol); }
.tabelle tbody tr:hover { background: var(--flaeche); }
.gegenstand { display: flex; align-items: center; gap: 12px; }
.gegenstand a { display: block; font-weight: 700; text-decoration: none; }
.gegenstand a:hover { text-decoration: underline; }
.gegenstand .leise, .zahl { white-space: nowrap; font-variant-numeric: tabular-nums; }
.tabelle .zeilenaktionen { padding-right: 0; text-align: right; white-space: nowrap; }
.sicher { display: inline-flex; align-items: center; gap: 8px; color: var(--fehler); }
.verlust { display: grid; grid-template-columns: 1fr 320px; gap: 32px; }
.verlust p { margin-top: 4px; }
.passend a { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; text-decoration: none; border-bottom: 1px solid var(--linie); }
.passend a:hover span { text-decoration: underline; }
.zahlen { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; }
.zahlen dt { color: var(--leise); }
.zahlen dd { color: var(--tief); font-size: 40px; font-weight: 700; line-height: 1.2; font-variant-numeric: tabular-nums; }
.balken { display: grid; grid-template-columns: 224px 1fr 24px; gap: 12px; align-items: center; padding: 8px 0; color: var(--tinte); }
.balken small { display: block; color: var(--leise); font-size: 14px; line-height: 20px; }
.balken i { height: 20px; background: var(--flaeche); }
.balken b { display: block; height: 100%; background: var(--salbei); }
.balken.vorn b { background: var(--petrol); }
.balken strong, .rangliste strong { color: var(--tinte); text-align: right; font-variant-numeric: tabular-nums; }
.rangliste li, .protokoll li { display: flex; justify-content: space-between; gap: 16px; padding: 8px 0; border-bottom: 1px solid var(--linie); }

.fuss { color: var(--dunkel); background: var(--petrol); font-size: 14px; }
.fuss div { padding: 40px var(--rand); }
.fuss a { color: inherit; }

@container (max-width: 1000px) {
  .marke { gap: 20px; }
  .marke img { width: 96px; height: 96px; }
  .marke small { font-size: 16px; }
  .werkzeuge { grid-template-columns: 1fr 1fr; }
  .detail { gap: 32px; }
  .balken { grid-template-columns: 1fr 24px; gap: 4px 12px; }
  .balken > span { grid-column: 1 / -1; }
  .zahlen { grid-template-columns: 1fr 1fr; }
}
@container (max-width: 820px) {
  .app { --rand: 24px; }
  .menue div { justify-content: flex-start; padding: 0; overflow-x: auto; }
  .filter { grid-template-columns: 1fr 1fr; }
  .tabelle thead { display: none; }
  .tabelle, .tabelle tbody, .tabelle tr, .tabelle td { display: block; }
  .tabelle tr { padding: 16px 0; border-top: 1px solid var(--petrol); }
  .tabelle td { padding: 4px 0; border: 0; }
  .tabelle td[data-l] { display: grid; grid-template-columns: 112px 1fr; }
  .tabelle td[data-l]::before { content: attr(data-l); color: var(--leise); }
  .tabelle .zeilenaktionen { text-align: left; }
  .iconknopf { width: 44px; height: 44px; }
}
@container (max-width: 640px) {
  .app { --rand: 16px; }
  .streifen::before { height: 16px; }
  h1 { font-size: 24px; }
  .schulkopf > div { padding-top: 24px; gap: 12px; }
  .marke { gap: 8px; }
  .marke img { width: 56px; height: 56px; margin-left: -8px; }
  .marke strong { font-size: 16px; white-space: nowrap; }
  .marke small { font-size: 13px; }
  .schnell, .nicht-dabei, .detail, .verlust, .vergleich, .abschnitt, .raster, .entscheidung, .werkzeuge { grid-template-columns: minmax(0, 1fr); }
  .schnell a { padding: 28px 16px 12px; }
  .schnell strong { margin-bottom: 0; font-size: 16px; }
  .band { padding: 36px 16px 20px; }
  .einleitung { padding: 24px 16px 0; font-size: 16px; }
  .einleitung + form { margin-top: 24px; }
  .abschnitt > h2 { padding: 32px 16px 16px; font-size: 18px; }
  .abschnitt > div { padding: 20px 16px 32px; }
  .inhalt { padding: 28px 0 56px; }
  .suche input { font-size: 16px; }
  .filter { gap: 8px; margin: 8px 0 24px; }
  .regal { grid-template-columns: 1fr; gap: 24px; }
  .karte > div:last-child { padding: 16px; }
  .nicht-dabei img { height: 200px; }
  .nicht-dabei > div { padding: 40px 16px 32px; }
  .fakten div { grid-template-columns: 112px 1fr; }
  .treffer { grid-template-columns: 64px 1fr auto; gap: 12px; }
  .treffer .fach { width: 64px; }
  .prozent { font-size: 22px; }
  .block { padding: 16px; }
  .reiter a { padding: 12px 16px; }
  .protokoll li { flex-direction: column; gap: 0; }
}
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
.mobil { display: none; }
@container (max-width: 640px) {
  .buehne-bild { display: none; }
  .schulkopf > div { padding-top: 12px; flex-wrap: wrap; }
  .marke small { display: none; }
  .ansicht select { min-height: 44px; font-size: 16px; }
  .mobil {
    display: flex; justify-content: space-between; align-items: center;
    width: 100%; min-height: 46px; padding: 8px 14px; margin: 8px 0 20px;
    background: var(--flaeche); color: var(--tief); font-weight: 600;
  }
  .mobil.info { background: var(--tief); color: white; margin: 0; }
  .mobil::after { content: '+'; font-size: 22px; }
  .mobil[aria-expanded=true]::after { content: '−'; }
  .mobil[aria-expanded=false] + div { display: none; }
  .start { padding-top: 18px; }
  .start h1 { margin-bottom: 14px; text-align: left; }
  .filter { grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); }
  .filter select { min-width: 0; font-size: 16px; min-height: 46px; }
  .ergebnis { flex-wrap: wrap; font-size: 14px; margin-bottom: 8px; }
  .ergebnis button { min-height: 44px; }
  .regal { gap: 12px; }
  .karte { display: grid; grid-template-columns: 31% minmax(0, 1fr); border: 1px solid var(--petrol); }
  .karte .fach { aspect-ratio: auto; min-height: 108px; }
  .karte .fach img { position: absolute; object-position: center; }
  .karte > div:last-child { padding: 12px; border: 0; overflow-wrap: anywhere; }
  .karte h3 { font-size: 16px; }
  .karte p:not(.meta) { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 14px; }
  .menue-unten { padding-bottom: env(safe-area-inset-bottom); }

}
`
