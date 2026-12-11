import { useMemo, useState } from 'react'
import { KATEGORIEN, FARBEN, ORTE, LAGERORTE, GEWICHT, datum, heute, istAktiv, normal, seit, sortiert, tageHer } from './kern'
import { abholungBeantragen, finde, fundAnlegen, verlustMelden } from './speicher'
import { buch, schule } from './bilder'
import { Abschnitt, Auswahl, Fach, Feld, Icon, Kopf, Leer, Meldung, Status, Zettel, nachOben, useAktion, useDaten } from './bausteine'

const OHNE_FILTER = { suche: '', kategorie: '', farbe: '', ort: '', tage: '' }
let letzterFilter = OHNE_FILTER // bleibt erhalten, wenn man aus der Detailansicht zurückkommt

export function Fundstuecke() {
  const db = useDaten()
  const [f, setF] = useState(letzterFilter)
  const setze = (neu) => { letzterFilter = neu; setF(neu) }
  const feld = (k) => ({ value: f[k], onChange: (e) => setze({ ...f, [k]: e.target.value }) })
  const alle = useMemo(() => sortiert(db.items.filter(istAktiv)), [db.items])
  const liste = useMemo(() => {
    const worte = f.suche.split(/\s+/).map(normal).filter(Boolean)
    return alle.filter((i) => {
      if ((f.kategorie && i.category !== f.kategorie) || (f.farbe && i.color !== f.farbe) || (f.ort && i.foundLocation !== f.ort)) return false
      if (f.tage && tageHer(i.foundDate) > Number(f.tage)) return false
      const text = normal([i.title, i.category, i.color, i.brand, i.foundLocation, i.description, i.number].join(' '))
      return worte.every((w) => text.includes(w))
    })
  }, [alle, f])
  const gefiltert = Object.values(f).some(Boolean)

  return (
    <>
      <img className="buehne-bild" src={schule} alt="Schulhof und Gebäude des Alexander-von-Humboldt-Gymnasiums mit bunten Fassadenpaneelen" />
      <div className="schnell">
        <a className="streifen f-petrol" href="#verlust"><strong>Verlust melden</strong><span>Beschreiben und passende Fundstücke sehen</span></a>
        {alle[0] && <a className="streifen f-salbei" href={`#fund-${alle[0].id}`}><strong>Zuletzt gefunden</strong><span>{alle[0].title}, {seit(alle[0].foundDate)}</span></a>}
        <a className="streifen f-mint" href="https://avh-gymnasium.de/wp/kontakte/"><strong>Abholung im Sekretariat</strong><span>Mo bis Do 7.30 bis 10.00 und 11.00 bis 15.30 Uhr<br />Fr 7.30 bis 10.00 und 11.00 bis 13.30 Uhr</span></a>
      </div>

      <div className="inhalt start">
          <h1>Aktuelle Fundstücke</h1>
          <div className="suche">
            <Icon name="suche" />
            <input id="suche" type="search" placeholder="Blaue Trinkflasche, Mensa, Fundnummer" aria-label="Fundstücke durchsuchen" {...feld('suche')} />
          </div>
          <div className="filter">
            <Auswahl aria-label="Kategorie" leer="Alle Kategorien" werte={KATEGORIEN} {...feld('kategorie')} />
            <Auswahl aria-label="Farbe" leer="Alle Farben" werte={FARBEN} {...feld('farbe')} />
            <Auswahl aria-label="Fundort" leer="Alle Fundorte" werte={ORTE} {...feld('ort')} />
            <select aria-label="Zeitraum" {...feld('tage')}>
              <option value="">Jeder Zeitraum</option><option value="7">Letzte 7 Tage</option><option value="30">Letzte 30 Tage</option><option value="90">Letzte 90 Tage</option>
            </select>
          </div>
        {gefiltert && (
          <div className="ergebnis">
            <span>{liste.length} von {alle.length} Fundstücken</span>
            <button className="textlink" onClick={() => setze(OHNE_FILTER)}>Filter zurücksetzen</button>
          </div>
        )}
        {liste.length === 0
          ? <Leer titel="Nichts gefunden"><p>Nimm weniger Filter oder suche mit einem anderen Wort</p></Leer>
          : <div className="regal">{liste.map((i) => <Karte key={i.id} item={i} />)}</div>}
      </div>

      <section className="nicht-dabei">
        <img src={buch} alt="Altes Humboldt-Buch neben einer Zeichnung von Alexander von Humboldt" />
        <div className="streifen f-mint">
          <h2>Deine Sache ist nicht dabei?</h2>
          <p>Beschreibe, was dir fehlt. Du siehst sofort, welche Fundstücke dazu passen könnten, und das Sekretariat kann deine Meldung mit neuen Funden vergleichen.</p>
          <a className="knopf haupt" href="#verlust">Verlust melden</a>
        </div>
      </section>
    </>
  )
}

const Karte = ({ item }) => (
  <a className="karte" href={`#fund-${item.id}`}>
    <Fach item={item} />
    <div>
      <h3>{item.title}</h3>
      <p className="meta">{item.number} | {item.foundLocation}, {seit(item.foundDate)}</p>
      {item.description && <p>{item.description}</p>}
      {item.status !== 'verfuegbar' && <Status status={item.status} />}
    </div>
  </a>
)

export function Detail({ id }) {
  const { claims, ich } = useDaten()
  const item = finde(id)
  const [offen, setOffen] = useState(false)
  const { laeuft, fehler, los } = useAktion()
  const [d, setD] = useState({ name: ich.name, className: '', contact: '', ownershipProof: '' })
  const feld = (k) => ({ value: d[k], onChange: (e) => setD({ ...d, [k]: e.target.value }) })
  if (!item) return <div className="inhalt"><Leer titel="Dieses Fundstück gibt es nicht mehr"><a className="knopf haupt" href="#fundstuecke">Zu den Fundstücken</a></Leer></div>
  const gesendet = claims.some((c) => c.itemId === item.id && c.vonMir && c.status === 'offen')
  const frei = item.status === 'verfuegbar' || item.status === 'angefragt'
  const senden = (e) => {
    e.preventDefault()
    los(async () => { await abholungBeantragen(item.id, d); setOffen(false) })
  }
  return (
    <>
    <Kopf titel={item.title} />
    <div className="inhalt">
      <a className="zurueck" href="#fundstuecke"><Icon name="zurueck" /> Alle Fundstücke</a>
      <div className="detail">
        <Fach item={item}><Zettel nummer={item.number} gross /></Fach>
        <div className="detail-text">
          {item.description && <p className="beschreibung">{item.description}</p>}
          <dl className="fakten">
            <div><dt>Fundort</dt><dd>{item.foundLocation}</dd></div>
            <div><dt>Gefunden am</dt><dd>{datum(item.foundDate)}</dd></div>
            <div><dt>Farbe</dt><dd>{item.color}</dd></div>
            {item.brand && <div><dt>Marke</dt><dd>{item.brand}</dd></div>}
            <div><dt>Kategorie</dt><dd>{item.category}</dd></div>
            <div><dt>Abholung</dt><dd>Sekretariat</dd></div>
            {item.status !== 'verfuegbar' && <div><dt>Status</dt><dd><Status status={item.status} /></dd></div>}
          </dl>
          {gesendet && <Meldung art="gut" icon="haken"><strong>Deine Anfrage ist im Sekretariat.</strong> Es prüft deine Angaben und meldet sich bei dir. Bring zur Abholung deinen Schülerausweis mit.</Meldung>}
          {frei && !gesendet && !offen && <button className="knopf haupt gross" onClick={() => setOffen(true)}>Das gehört mir</button>}
          {!frei && !gesendet && <p className="leise">Für diesen Gegenstand kann gerade keine Abholung beantragt werden</p>}
          {offen && (
            <form className="abholung" onSubmit={senden}>
              <h2>Abholung beantragen</h2>
              <p className="leise">Nenne etwas, das man hier <strong>nicht</strong> sehen kann, zum Beispiel eine Gravur, einen Aufkleber, die Größe oder den Inhalt. Das Sekretariat vergleicht es mit den hinterlegten Merkmalen.</p>
              <div className="raster">
                <Feld label="Vor- und Nachname"><input id="a-name" required autoComplete="name" {...feld('name')} /></Feld>
                <Feld label="Klasse oder Kurs"><input id="a-klasse" required placeholder="7a oder Q1" {...feld('className')} /></Feld>
                <Feld breit label="Woran erkennst du deinen Gegenstand?"><textarea id="a-merkmal" required rows={4} minLength={10} {...feld('ownershipProof')} /></Feld>
                <Feld breit label="Wie erreichen wir dich? (freiwillig)" hinweis="Schul-E-Mail oder über die Klassenleitung"><input id="a-kontakt" {...feld('contact')} /></Feld>
              </div>
              {fehler && <Meldung art="fehler">{fehler}</Meldung>}
              <div className="aktionen"><button className="knopf haupt" disabled={laeuft}>{laeuft ? 'Wird gesendet' : 'Anfrage senden'}</button><button type="button" className="knopf" onClick={() => setOffen(false)}>Abbrechen</button></div>
            </form>
          )}
        </div>
      </div>
    </div>
    </>
  )
}

const MERKMALE = [['category', 'Kategorie'], ['color', 'Farbe'], ['location', 'Ort'], ['brand', 'Marke'], ['time', 'Zeitraum']]
const leereMeldung = () => ({ title: '', category: '', color: '', brand: '', location: '', lostDate: heute(), features: '', contact: '' })

export function Verlust() {
  const [d, setD] = useState(leereMeldung)
  const [ergebnis, setErgebnis] = useState(null)
  const { laeuft, fehler, los } = useAktion()
  const feld = (k) => ({ value: d[k], onChange: (e) => setD({ ...d, [k]: e.target.value }) })
  if (ergebnis) return (
    <>
      <Kopf titel={ergebnis.length === 0 ? 'Noch nichts Passendes dabei' : ergebnis.length === 1 ? 'Ein Fundstück könnte passen' : `${ergebnis.length} Fundstücke könnten passen`}>
        Deine Meldung „{d.title}“ ist gespeichert. {ergebnis.length ? 'Die Prozentzahl ist nur eine Hilfe. Ob der Gegenstand dir gehört, prüft das Sekretariat.' : 'Schau in den nächsten Tagen wieder vorbei, neue Fundstücke kommen laufend dazu.'}
      </Kopf>
      <div className="inhalt">
      <ul className="trefferliste">
        {ergebnis.map(({ item, score, breakdown }) => {
          const gleich = MERKMALE.filter(([k]) => breakdown[k] >= GEWICHT[k]).map(([, l]) => l)
          const aehnlich = MERKMALE.filter(([k]) => breakdown[k] > 0 && breakdown[k] < GEWICHT[k]).map(([, l]) => l)
          return (
            <li key={item.id}><a className="treffer" href={`#fund-${item.id}`}>
              <Fach item={item} klein />
              <div><h3>{item.title}</h3><p>{item.foundLocation}, {seit(item.foundDate)}</p><p className="leise">{gleich.length > 0 && `Gleich: ${gleich.join(', ')}`}{gleich.length > 0 && aehnlich.length > 0 && '. '}{aehnlich.length > 0 && `Ähnlich: ${aehnlich.join(', ')}`}</p></div>
              <strong className="prozent">{score} %</strong>
            </a></li>
          )
        })}
      </ul>
      <div className="aktionen"><a className="knopf" href="#fundstuecke">Alle Fundstücke ansehen</a><button className="knopf" onClick={() => { setErgebnis(null); setD(leereMeldung()) }}>Neue Meldung</button></div>
      </div>
    </>
  )
  const senden = (e) => {
    e.preventDefault()
    los(async () => { setErgebnis(await verlustMelden(d)); nachOben() })
  }
  return (
    <>
      <Kopf titel="Verlust melden">Je genauer du beschreibst, desto besser findet die Suche passende Fundstücke</Kopf>
      <form onSubmit={senden}>
        <Abschnitt titel="Was hast du verloren?" farbe="mint"><div className="raster">
          <Feld breit label="Gegenstand"><input id="v-titel" required placeholder="Trinkflasche, Hoodie, Schlüssel" {...feld('title')} /></Feld>
          <Feld label="Kategorie"><Auswahl id="v-kat" required werte={KATEGORIEN} {...feld('category')} /></Feld>
          <Feld label="Farbe"><Auswahl id="v-farbe" required werte={FARBEN} {...feld('color')} /></Feld>
          <Feld breit label="Marke (freiwillig)"><input id="v-marke" {...feld('brand')} /></Feld>
        </div></Abschnitt>
        <Abschnitt titel="Wo und wann?" farbe="gelb"><div className="raster">
          <Feld label="Wo ungefähr?"><Auswahl id="v-ort" required werte={ORTE} {...feld('location')} /></Feld>
          <Feld label="Wann?"><input id="v-datum" type="date" required max={heute()} {...feld('lostDate')} /></Feld>
        </div></Abschnitt>
        <Abschnitt titel="Merkmale und Kontakt" farbe="salbei"><div className="raster">
          <Feld breit label="Kontakt (freiwillig)"><input id="v-kontakt" placeholder="Schul-E-Mail oder Klasse" {...feld('contact')} /></Feld>
          <Feld breit label="Besondere Merkmale (freiwillig)" hinweis="Das sieht nur das Sekretariat"><textarea id="v-merkmale" rows={3} placeholder="Aufkleber, Name, Größe, Kratzer" {...feld('features')} /></Feld>
        </div>
        {fehler && <Meldung art="fehler">{fehler}</Meldung>}
        <div className="aktionen"><button className="knopf haupt gross" disabled={laeuft}>{laeuft ? 'Wird gespeichert' : 'Melden und suchen'}</button></div></Abschnitt>
      </form>
    </>
  )
}

// Fotos werden vor dem Speichern auf höchstens 1000 Pixel verkleinert. Dabei fallen auch Aufnahmeort und Gerätedaten weg.
async function verkleinern(datei, max = 1000) {
  const bild = await createImageBitmap(datei)
  const s = Math.min(1, max / Math.max(bild.width, bild.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bild.width * s); c.height = Math.round(bild.height * s)
  c.getContext('2d').drawImage(bild, 0, 0, c.width, c.height)
  const blob = await new Promise((ja, nein) => c.toBlob((b) => (b ? ja(b) : nein(Error('Bild nicht lesbar'))), 'image/jpeg', 0.8))
  return { blob, url: URL.createObjectURL(blob) }
}
function FotoFeld({ wert, onChange }) {
  const [zustand, setZustand] = useState('')
  const laden = async (datei) => {
    if (!datei) return
    setZustand('Bild wird verkleinert')
    try { onChange(await verkleinern(datei)); setZustand('') } catch { setZustand('Dieses Bild lässt sich nicht lesen. Nimm ein JPG oder PNG.') }
  }
  if (wert) return <div className="foto"><img src={wert.url ?? wert} alt="Vorschau des Fotos" /><button type="button" className="knopf" onClick={() => onChange(null)}>Foto entfernen</button></div>
  return (
    <div className="foto">
      <label className="knopf"><Icon name="kamera" /> Foto aufnehmen<input type="file" accept="image/*" capture="environment" className="unsichtbar" onChange={(e) => laden(e.target.files?.[0])} /></label>
      <label className="knopf">Bild auswählen<input type="file" accept="image/*" className="unsichtbar" onChange={(e) => laden(e.target.files?.[0])} /></label>
      <span className="leise">{zustand || 'Ohne Foto erscheint ein passendes Beispielbild'}</span>
    </div>
  )
}

export function FundFormular({ start, geheimStart = '', knopf, onSpeichern, onAbbruch }) {
  const [d, setD] = useState({ title: '', category: '', color: '', brand: '', foundLocation: '', foundDate: heute(), storageLocation: LAGERORTE[0], description: '', photo: null, ...start })
  const [geheim, setGeheim] = useState(geheimStart)
  const { laeuft, fehler, los } = useAktion()
  const feld = (k) => ({ value: d[k], onChange: (e) => setD({ ...d, [k]: e.target.value }) })
  const senden = (e) => {
    e.preventDefault()
    los(() => onSpeichern(d, geheim))
  }
  return (
    <form onSubmit={senden}>
      <Abschnitt titel="Gegenstand" farbe="mint"><div className="raster">
        <div className="feld breit"><span className="feld-label">Foto</span><FotoFeld wert={d.photo} onChange={(photo) => setD((alt) => ({ ...alt, photo }))} /></div>
        <Feld breit label="Bezeichnung"><input id="f-titel" required placeholder="Schwarzer Hoodie" {...feld('title')} /></Feld>
        <Feld label="Kategorie"><Auswahl id="f-kat" required werte={KATEGORIEN} {...feld('category')} /></Feld>
        <Feld label="Farbe"><Auswahl id="f-farbe" required werte={FARBEN} {...feld('color')} /></Feld>
        <Feld breit label="Marke (freiwillig)"><input id="f-marke" {...feld('brand')} /></Feld>
        <Feld breit label="Öffentliche Beschreibung" hinweis="Für alle sichtbar. Verrate hier keine Erkennungsmerkmale"><textarea id="f-text" rows={2} {...feld('description')} /></Feld>
      </div></Abschnitt>
      <Abschnitt titel="Fund und Lagerort" farbe="salbei"><div className="raster">
        <Feld label="Fundort"><Auswahl id="f-ort" required werte={ORTE} {...feld('foundLocation')} /></Feld>
        <Feld label="Funddatum"><input id="f-datum" type="date" required max={heute()} {...feld('foundDate')} /></Feld>
        <Feld breit label="Aufbewahrungsort"><input id="f-lager" required list="lagerorte" {...feld('storageLocation')} /></Feld>
        <datalist id="lagerorte">{LAGERORTE.map((l) => <option key={l} value={l} />)}</datalist>
      </div></Abschnitt>
      <Abschnitt titel="Nur für das Sekretariat" farbe="gelb">
          <Feld label={<><Icon name="schloss" /> Geheime Erkennungsmerkmale</>} hinweis="Gravur, Größe, Aufkleber, Schäden oder Inhalt"><textarea id="f-geheim" rows={3} value={geheim} onChange={(e) => setGeheim(e.target.value)} /></Feld>
      {fehler && <Meldung art="fehler">{fehler}</Meldung>}
      <div className="aktionen"><button className="knopf haupt gross" disabled={laeuft}>{laeuft ? 'Wird gespeichert' : knopf}</button>{onAbbruch && <button type="button" className="knopf gross" onClick={onAbbruch}>Abbrechen</button>}</div>
      </Abschnitt>
    </form>
  )
}

export function Eintragen() {
  const [neu, setNeu] = useState(null)
  if (neu) return (
    <>
      <Kopf titel="Schreib diese Nummer auf den Zettel">Befestige ihn am Gegenstand und bring alles hierhin: {neu.storageLocation}</Kopf>
      <div className="inhalt nummer-da">
      <Fach item={neu}><Zettel nummer={neu.number} gross /></Fach>
      <div className="aktionen"><button className="knopf haupt" onClick={() => setNeu(null)}>Nächstes Fundstück eintragen</button><a className="knopf" href={`#fund-${neu.id}`}>Ansehen</a></div>
      </div>
    </>
  )
  return (
    <>
      <Kopf titel="Fundstück eintragen">Nach dem Speichern bekommst du eine Fundnummer für den Zettel am Gegenstand</Kopf>
      <FundFormular knopf="Fundstück speichern" onSpeichern={async (d, g) => { setNeu(await fundAnlegen(d, g)); nachOben() }} />
    </>
  )
}
