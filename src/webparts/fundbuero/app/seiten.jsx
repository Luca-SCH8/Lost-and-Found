import { suche } from './suche'
import { useEffect, useMemo, useRef, useState } from 'react'
import { KATEGORIEN, FARBEN, ORTE, datum, heute, istAktiv, seit, sortiert, tageHer } from './kern'
import { finde, fundAnlegen, setzeStatus } from './speicher'
import { Auswahl, Fach, Feld, Icon, Kopf, Leer, Meldung, Status, Zettel, nachOben, useAktion, useDaten } from './bausteine'
import { buch, schule } from './bilder'
import { bezeichnung, erkennen, vorbereiten } from './ki/erkennen'

const OHNE_FILTER = { suche: '', kategorie: '', farbe: '', ort: '', tage: '' }
let letzterFilter = OHNE_FILTER // bleibt erhalten, wenn man aus der Detailansicht zurückkommt

export function Fundstuecke() {
  const db = useDaten()
  const [f, setF] = useState(letzterFilter)
  const setze = (neu) => { letzterFilter = neu; setF(neu) }
  const feld = (k) => ({ value: f[k], onChange: (e) => setze({ ...f, [k]: e.target.value }) })
  const alle = useMemo(() => sortiert(db.items.filter(istAktiv)), [db.items])
  const liste = useMemo(() => {
    const passend = alle.filter((i) => {
      if ((f.kategorie && i.category !== f.kategorie) || (f.farbe && i.color !== f.farbe) || (f.ort && i.foundLocation !== f.ort)) return false
      if (f.tage && tageHer(i.foundDate) > Number(f.tage)) return false
      return true
    })
    return suche(passend, f.suche)
  }, [alle, f])
  const [offen, setOffen] = useState(false)
  const [info, setInfo] = useState(false)
  const anzahl = [f.kategorie, f.farbe, f.ort, f.tage].filter(Boolean).length
  const gefiltert = Object.values(f).some(Boolean)

  return (
    <>
      <img className="buehne-bild" src={schule} alt="Schulhof und Gebäude des Alexander-von-Humboldt-Gymnasiums mit bunten Fassadenpaneelen" />
      <button className="mobil info" aria-expanded={info} aria-controls="links" onClick={() => setInfo(!info)}>Infos &amp; Abholzeiten</button>
      <div id="links" className="schnell">
        {alle[0] && <a className="streifen f-salbei" href={`#fund-${alle[0].id}`}><strong>Zuletzt gefunden</strong><span>{alle[0].title}, {seit(alle[0].foundDate)}</span></a>}
        <a className="streifen f-mint" href="https://avh-gymnasium.de/wp/kontakte/"><strong>Abholung im Sekretariat</strong><span>Mo bis Do 7.30 bis 10.00 und 11.00 bis 15.30 Uhr<br />Fr 7.30 bis 10.00 und 11.00 bis 13.30 Uhr</span></a>
      </div>

      <div className="inhalt start">
          <h1>Aktuelle Fundstücke</h1>
          <div className="suche">
            <Icon name="suche" />
            <input id="suche" type="search" placeholder="Flasche, Ort oder Fundnummer" aria-label="Fundstücke durchsuchen" {...feld('suche')} />
          </div>
          <button className="mobil" aria-expanded={offen} aria-controls="filter" onClick={() => setOffen(!offen)}>
            Filter{anzahl > 0 && ' (' + anzahl + ')'}
          </button>
          <div className="filter" id="filter">
            <Auswahl aria-label="Kategorie" leer="Alle Kategorien" werte={KATEGORIEN} {...feld('kategorie')} />
            <Auswahl aria-label="Farbe" leer="Alle Farben" werte={FARBEN} {...feld('farbe')} />
            <Auswahl aria-label="Fundort" leer="Alle Fundorte" werte={ORTE} {...feld('ort')} />
            <select aria-label="Zeitraum" {...feld('tage')}>
              <option value="">Jeder Zeitraum</option><option value="7">Letzte 7 Tage</option><option value="30">Letzte 30 Tage</option><option value="90">Letzte 90 Tage</option>
            </select>
          </div>
        {gefiltert && (
          <div className="ergebnis">
            <span role="status">{liste.length} von {alle.length} Fundstücken</span>
            <button className="textlink" onClick={() => setze(OHNE_FILTER)}>Zurücksetzen</button>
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
          <p>Schau in den nächsten Tagen wieder vorbei, neue Fundstücke kommen laufend dazu. Du kannst auch im Sekretariat nachfragen.</p>
        </div>
      </section>
    </>
  )
}

const Karte = ({ item }) => (
  <a className="karte" href={`#fund-${item.id}`}>
    <Fach item={item} beispiel />
    <div>
      <h3>{item.title}</h3>
      <p className="meta">{item.number} | {item.foundLocation && `${item.foundLocation}, `}{seit(item.foundDate)}</p>
      {item.description && <p>{item.description}</p>}
    </div>
  </a>
)

export function Detail({ id }) {
  const { team } = useDaten()
  const { laeuft, fehler, los } = useAktion()
  const [geprueft, bestaetigen] = useState(false)
  const item = finde(id)
  if (!item || (!team && !istAktiv(item))) return <div className="inhalt"><Leer titel="Dieses Fundstück ist nicht mehr da"><p>Es wurde abgeholt oder gelöscht</p><a className="knopf haupt" href="#fundstuecke">Zu den Fundstücken</a></Leer></div>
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
            {item.foundLocation && <div><dt>Fundort</dt><dd>{item.foundLocation}</dd></div>}
            <div><dt>Gefunden am</dt><dd>{datum(item.foundDate)}</dd></div>
            {item.color && <div><dt>Farbe</dt><dd>{item.color}</dd></div>}
            {item.category && <div><dt>Kategorie</dt><dd>{item.category}</dd></div>}
            {!istAktiv(item) && <div><dt>Status</dt><dd><Status status={item.status} /></dd></div>}
          </dl>
          {istAktiv(item) && <div className="abholen"><h2>Gehört das dir?</h2><p>Geh mit der Nummer <strong>{item.number}</strong> ins Sekretariat und beschreibe, woran man deine Sache erkennt.</p></div>}
          {team && istAktiv(item) && <section className="pruefung">
            <h2>Eigentumsprüfung</h2>
            <p>Erst beschreiben lassen, dann abgleichen. Das Merkmal bitte nicht verraten.</p>
            <details><summary>Vertrauliches Merkmal anzeigen</summary><p>{item.geheim || 'Kein Merkmal hinterlegt. Bitte einen anderen Nachweis prüfen.'}</p></details>
            <label><input type="checkbox" checked={geprueft} onChange={e => bestaetigen(e.target.checked)} />Eigentum anhand des Merkmals oder eines anderen Nachweises überprüft</label>
            <button className="knopf haupt" disabled={laeuft || !geprueft} onClick={() => los(() => setzeStatus(item.id, 'abgeholt', geprueft))}>Übergabe bestätigen</button>
          </section>}
          {fehler && <Meldung art="fehler">{fehler}</Meldung>}
        </div>
      </div>
    </div>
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
  if (wert) return <div className="foto"><img src={wert.url ?? wert} alt="Vorschau des Fotos" /><button type="button" className="knopf" onClick={() => onChange(null)}>Anderes Foto</button></div>
  return (
    <div className="foto">
      <label className="knopf haupt fotoknopf"><Icon name="kamera" size={32} /> Foto aufnehmen<input type="file" accept="image/*" capture="environment" className="unsichtbar" onChange={(e) => laden(e.target.files?.[0])} /></label>
      <label className="knopf">Bild vom Gerät auswählen<input type="file" accept="image/*" className="unsichtbar" onChange={(e) => laden(e.target.files?.[0])} /></label>
      {zustand && <span className="leise" role="status">{zustand}</span>}
    </div>
  )
}

// Füllt Bezeichnung, Kategorie und Farbe nach dem Foto aus. Was jemand selbst eingetragen hat, bleibt unangetastet.
function useErkennung(d, setD) {
  const [ki, setKi] = useState({ zustand: 'aus', liste: [], wahl: 0 })
  const selbst = useRef(new Set(['title', 'category', 'color'].filter((k) => d[k])))
  const lauf = useRef(0)
  const fuelle = (neu) => setD((alt) => ({ ...alt, ...Object.fromEntries(Object.entries(neu).filter(([k]) => !selbst.current.has(k))) }))
  useEffect(() => {
    vorbereiten().catch(() => { /* wird beim Foto noch einmal versucht */ })
    return () => { lauf.current = -1 }
  }, [])
  const foto = async (neu) => {
    const nr = ++lauf.current
    fuelle({ title: '', category: '', color: '' })
    if (!neu) { setKi({ zustand: 'aus', liste: [], wahl: 0 }); return }
    setKi({ zustand: 'laeuft', liste: [], wahl: 0 })
    try {
      const liste = await erkennen(neu.blob)
      if (nr !== lauf.current) return
      setKi({ zustand: 'fertig', liste, wahl: 0 })
      fuelle({ title: bezeichnung(liste[0].name, liste[0].color), category: liste[0].category, color: liste[0].color })
    } catch {
      if (nr === lauf.current) setKi({ zustand: 'fehler', liste: [], wahl: 0 })
    }
  }
  // Antippen eines anderen Vorschlags ist eine bewusste Wahl und ersetzt Bezeichnung und Kategorie
  const waehle = (i) => {
    const v = ki.liste[i], color = selbst.current.has('color') ? d.color : v.color
    selbst.current.delete('title'); selbst.current.delete('category')
    setKi({ ...ki, wahl: i })
    setD((alt) => ({ ...alt, title: bezeichnung(v.name, color), category: v.category, color }))
  }
  const getippt = (k, wert) => {
    selbst.current.add(k)
    // Wird die Farbe verbessert, passt sich die automatische Bezeichnung an
    if (k === 'color' && ki.zustand === 'fertig') fuelle({ title: bezeichnung(ki.liste[ki.wahl].name, wert) })
  }
  return { ki, foto, waehle, getippt }
}

// Nur die Bezeichnung ist Pflicht, damit das Eintragen am Handy schnell geht.
export function FundFormular({ start, knopf, onSpeichern, onAbbruch }) {
  const [d, setD] = useState({ title: '', category: '', color: '', foundLocation: '', foundDate: heute(), description: '', geheim: '', photo: null, ...start })
  const { laeuft, fehler, los } = useAktion()
  const { ki, foto, waehle, getippt } = useErkennung(d, setD)
  const feld = (k) => ({ value: d[k], onChange: (e) => { const wert = e.target.value; setD((alt) => ({ ...alt, [k]: wert })); getippt(k, wert) } })
  const senden = (e) => { e.preventDefault(); los(() => onSpeichern(d)) }
  return (
    <form className="schnellform" onSubmit={senden}>
      <div className="feld"><FotoFeld wert={d.photo} onChange={(photo) => { setD((alt) => ({ ...alt, photo })); foto(photo) }} /><span className="feld-hinweis">Bitte keine Namen, Ausweise oder Gravuren fotografieren. Alle in der Schule sehen das Bild.</span></div>
      {ki.zustand === 'laeuft' && <Meldung icon="suche">Das Foto wird erkannt. Beim ersten Mal kann das etwas dauern, du kannst auch schon selbst schreiben.</Meldung>}
      {ki.zustand === 'fehler' && <Meldung>Die automatische Erkennung klappt gerade nicht. Bitte selbst ausfüllen.</Meldung>}
      {ki.zustand === 'fertig' && <Meldung art="gut" icon="haken">
        <strong>Automatisch ausgefüllt, bitte kurz prüfen.</strong> Passt es nicht, tippe das Richtige an:
        <div className="vorschlaege">{ki.liste.map((v, i) => <button type="button" key={v.name} className="knopf" aria-pressed={ki.wahl === i} onClick={() => waehle(i)}>{v.name}</button>)}</div>
      </Meldung>}
      <Feld label="Was ist es?"><input id="f-titel" required maxLength={200} placeholder="Blaue Jacke" {...feld('title')} /></Feld>
      <Feld label="Wo gefunden? (freiwillig)"><Auswahl id="f-ort" leer="Keine Angabe" werte={ORTE} {...feld('foundLocation')} /></Feld>
      <details open={Boolean(start) || ki.zustand === 'fertig'}>
        <summary>Kategorie, Farbe und mehr (freiwillig)</summary>
        <div className="raster">
          <Feld label="Kategorie"><Auswahl id="f-kat" leer="Keine Angabe" werte={KATEGORIEN} {...feld('category')} /></Feld>
          <Feld label="Farbe"><Auswahl id="f-farbe" leer="Keine Angabe" werte={FARBEN} {...feld('color')} /></Feld>
          <Feld breit label="Funddatum"><input id="f-datum" type="date" required max={heute()} {...feld('foundDate')} /></Feld>
          <Feld breit label="Geheimes Erkennungsmerkmal" hinweis="Nur für Fundbüro-Team und Websitebesitzer. Wähle etwas, das weder im Foto noch in der Beschreibung sichtbar ist."><textarea required id="f-geheim" rows={2} {...feld('geheim')} /></Feld>
          <Feld breit label="Beschreibung" hinweis="Für alle sichtbar. Verrate hier keine Erkennungsmerkmale"><textarea id="f-text" rows={2} {...feld('description')} /></Feld>
        </div>
      </details>
      {fehler && <Meldung art="fehler">{fehler}</Meldung>}
      <div className="aktionen"><button className="knopf haupt gross" disabled={laeuft}>{laeuft ? 'Wird gespeichert' : knopf}</button>{onAbbruch && <button type="button" className="knopf gross" onClick={onAbbruch}>Abbrechen</button>}</div>
    </form>
  )
}

export function Eintragen() {
  const [neu, setNeu] = useState(null)
  if (neu) return (
    <>
      <Kopf titel={`Fundnummer ${neu.number}`}>Gespeichert. Schreib diese Nummer auf einen Zettel und befestige ihn am Gegenstand.</Kopf>
      <div className="inhalt nummer-da">
      <Fach item={neu} />
      <div className="aktionen"><button className="knopf haupt gross" onClick={() => setNeu(null)}>Nächster Fund</button><a className="knopf gross" href={`#fund-${neu.id}`}>Ansehen</a></div>
      </div>
    </>
  )
  return <><Kopf titel="Fund eintragen" /><div className="inhalt"><FundFormular knopf="Speichern" onSpeichern={async (d) => { setNeu(await fundAnlegen(d)); nachOben() }} /></div></>
}
