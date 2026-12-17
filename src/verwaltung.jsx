import { useState } from 'react'
import { ROLLEN, STATUS, alteArchivieren, archivieren, bereich, datum, entscheiden, finde, fundAendern, fundLoeschen, istAktiv, merkmale, sortiert, treffer, zeitpunkt, zurueckgeben, zuruecksetzen } from './daten.js'
import { Abschnitt, AnfrageStatus, Fach, Icon, Kopf, Leer, Meldung, Status, useDaten, useRolle } from './bausteine.jsx'
import { FundFormular } from './seiten.jsx'

const REITER = [['anfragen', 'Abholanfragen'], ['fundstuecke', 'Fundstücke'], ['verlust', 'Verlustmeldungen'], ['statistik', 'Statistik']]

export function Verwaltung({ reiter }) {
  const db = useDaten()
  const offen = db.claims.filter((c) => c.status === 'offen').length
  const aktiv = REITER.some(([id]) => id === reiter) ? reiter : 'anfragen'
  return (
    <>
      <Kopf titel="Verwaltung" />
      <nav className="reiter" aria-label="Bereiche der Verwaltung"><div>
        {REITER.map(([id, label]) => <a key={id} href={`#verwaltung-${id}`} aria-current={aktiv === id ? 'page' : undefined}>{label}{id === 'anfragen' && offen > 0 && <span className="anzahl">{offen}</span>}</a>)}
      </div></nav>
      {aktiv === 'statistik' ? <Statistik db={db} /> : <div className="inhalt">
      {aktiv === 'anfragen' && <Anfragen claims={db.claims} />}
      {aktiv === 'fundstuecke' && <Bestand items={db.items} />}
      {aktiv === 'verlust' && <Verlustmeldungen lost={db.lost} items={db.items} />}
      </div>}
    </>
  )
}

function Anfragen({ claims }) {
  const [alle, setAlle] = useState(false)
  const liste = claims.filter((c) => finde(c.itemId) && (alle || c.status === 'offen' || c.status === 'genehmigt'))
  return (
    <>
      <div className="umschalter"><button aria-pressed={!alle} onClick={() => setAlle(false)}>Zu bearbeiten</button><button aria-pressed={alle} onClick={() => setAlle(true)}>Alle</button></div>
      {liste.length === 0 ? <Leer titel="Keine Abholanfragen" /> : <div className="stapel">{liste.map((c) => <Anfrage key={c.id} claim={c} item={finde(c.itemId)} />)}</div>}
    </>
  )
}
function Anfrage({ claim: c, item }) {
  const { rolle } = useRolle()
  const [notiz, setNotiz] = useState('')
  const geheim = merkmale(item.id)
  const [geprueft, bestaetigen] = useState(false)
  return (
    <article className="block">
      <div className="anfrage-kopf">
        <Fach item={item} klein />
        <div><h3><a href={`#fund-${item.id}`}>{item.title}</a></h3><p className="leise">{item.number}, {item.storageLocation}</p></div>
        <AnfrageStatus status={c.status} />
      </div>
      <div className="vergleich">
        <div><h4>{c.name}, {c.className} schreibt</h4><p>{c.ownershipProof}</p></div>
        <div className="geheim"><h4><Icon name="schloss" /> Hinterlegte Merkmale</h4><p>{geheim || 'Keine Merkmale hinterlegt'}</p></div>
      </div>
      <p className="leise">Kontakt: {c.contact || 'nicht angegeben'}. Eingegangen am {zeitpunkt(c.createdAt)}{c.decisionNote && `. Notiz: ${c.decisionNote}`}</p>
      {c.status === 'offen' && <div className="pruefung"><label><input type="checkbox" checked={geprueft} onChange={e => bestaetigen(e.target.checked)} />Ich habe die Angaben mit einem geheimen Merkmal oder einem anderen Nachweis abgeglichen.</label></div>}
      {c.status === 'offen' && (
        <div className="entscheidung">
          <input aria-label="Notiz zur Entscheidung" placeholder="Notiz, zum Beispiel ein Ablehnungsgrund" value={notiz} onChange={(e) => setNotiz(e.target.value)} />
          <button className="knopf haupt" disabled={!geprueft} onClick={() => entscheiden(rolle, c.id, true, notiz, geprueft)}>Genehmigen</button>
          <button className="knopf" onClick={() => entscheiden(rolle, c.id, false, notiz)}>Ablehnen</button>
        </div>
      )}
      {c.status === 'genehmigt' && item.status !== 'zurueckgegeben' && <div className="aktionen"><button className="knopf haupt" onClick={() => uebergabe(rolle, item)}>Als übergeben markieren</button></div>}
    </article>
  )
}

function Bestand({ items }) {
  const { rolle } = useRolle()
  const [filter, setFilter] = useState('aktiv')
  const [suche, setSuche] = useState('')
  const [bearbeiten, setBearbeiten] = useState(null)
  const [hinweis, setHinweis] = useState('')
  const [loeschen, setLoeschen] = useState(null)
  if (bearbeiten) return (
    <div className="bearbeiten">
      <h2>{bearbeiten.number} bearbeiten</h2>
      <FundFormular start={bearbeiten} geheimStart={merkmale(bearbeiten.id)} knopf="Änderungen speichern" onAbbruch={() => setBearbeiten(null)} onSpeichern={(d, g) => { const { status, ...felder } = d; fundAendern(rolle, bearbeiten.id, felder, g); setBearbeiten(null) }} />
    </div>
  )
  const liste = sortiert(items).filter((i) => (filter === '' || (filter === 'aktiv' ? istAktiv(i) : i.status === filter)) && `${i.title} ${i.number}`.toLowerCase().includes(suche.toLowerCase()))
  const alte = () => {
    const n = alteArchivieren(rolle, 60)
    setHinweis(n ? `${n} ${n === 1 ? 'Fundstück' : 'Fundstücke'} älter als 60 Tage archiviert` : 'Kein Fundstück ist älter als 60 Tage')
  }
  return (
    <>
      <div className="werkzeuge">
        <input type="search" aria-label="Bestand durchsuchen" placeholder="Titel oder Fundnummer" value={suche} onChange={(e) => setSuche(e.target.value)} />
        <select aria-label="Status" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="aktiv">Aktive</option><option value="">Alle</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <button className="knopf" onClick={alte}>Älter als 60 Tage archivieren</button>
        <a className="knopf haupt" href="#eintragen">Fund eintragen</a>
      </div>
      {hinweis && <Meldung>{hinweis}</Meldung>}
      {liste.length === 0 ? <Leer titel="Keine Fundstücke" /> : (
        <div className="tabelle-rahmen"><table className="tabelle">
          <thead><tr><th>Gegenstand</th><th>Fundort</th><th>Gefunden</th><th>Liegt hier</th><th>Status</th><th><span className="unsichtbar">Aktionen</span></th></tr></thead>
          <tbody>{liste.map((i) => (
            <tr key={i.id}>
              <td><div className="gegenstand"><Fach item={i} klein beispiel /><div><a href={`#fund-${i.id}`}>{i.title}</a><span className="leise">{i.number}</span></div></div></td>
              <td data-l="Fundort">{i.foundLocation}</td><td data-l="Gefunden" className="zahl">{datum(i.foundDate)}</td><td data-l="Liegt hier">{i.storageLocation}</td><td data-l="Status"><Status status={i.status} /></td>
              <td className="zeilenaktionen">{loeschen === i.id
                ? <span className="sicher">Löschen? <button className="knopf klein gefahr" onClick={() => { fundLoeschen(rolle, i.id); setLoeschen(null) }}>Ja</button><button className="knopf klein" onClick={() => setLoeschen(null)}>Nein</button></span>
                : <>
                  <IconKnopf name="stift" text="Bearbeiten" onClick={() => setBearbeiten(i)} />
                  {istAktiv(i) && <><IconKnopf name="haken" text="Als zurückgegeben markieren" onClick={() => uebergabe(rolle, i)} /><IconKnopf name="archiv" text="Archivieren" onClick={() => archivieren(rolle, i.id)} /></>}
                  <IconKnopf name="muell" text="Löschen" onClick={() => setLoeschen(i.id)} />
                </>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </>
  )
}
const IconKnopf = ({ name, text, onClick }) => <button className="iconknopf" title={text} aria-label={text} onClick={onClick}><Icon name={name} /></button>

function Verlustmeldungen({ lost, items }) {
  if (!lost.length) return <Leer titel="Keine Verlustmeldungen"><p>Sobald jemand einen Verlust meldet, erscheint er hier mit passenden Fundstücken</p></Leer>
  return <div className="stapel">{lost.map((m) => {
    const t = treffer(m, items).slice(0, 3)
    return (
      <article className="block verlust" key={m.id}>
        <div><h3>{m.title}</h3><p>{[m.category, m.color, m.brand, m.location].filter(Boolean).join(', ')}</p>{m.features && <p><Icon name="schloss" /> {m.features}</p>}<p className="leise">Verloren am {datum(m.lostDate)}. Kontakt: {m.contact || 'nicht angegeben'}</p></div>
        <div className="passend"><h4>{t.length ? 'Könnte passen' : 'Noch kein passendes Fundstück'}</h4>{t.map(({ item, score }) => <a key={item.id} href={`#fund-${item.id}`}><span>{item.title}</span><strong>{score} %</strong></a>)}</div>
      </article>
    )
  })}</div>
}

function zaehle(items, wert) {
  const m = new Map()
  items.forEach((i) => m.set(wert(i), (m.get(wert(i)) ?? 0) + 1))
  return [...m].sort((a, b) => b[1] - a[1])
}
function Statistik({ db }) {
  const [sicher, setSicher] = useState(false)
  const { items, log } = db
  const zurueck = items.filter((i) => i.status === 'zurueckgegeben').length
  // Nach Bereich zusammengefasst, sonst hat jeder Raum nur einen kurzen Balken
  const bereiche = zaehle(items, (i) => bereich(i.foundLocation) ?? 'Sonstiges')
  const orteIn = (b) => zaehle(items.filter((i) => (bereich(i.foundLocation) ?? 'Sonstiges') === b), (i) => i.foundLocation).map(([ort, n]) => (n > 1 ? `${ort} (${n})` : ort)).join(', ')
  const kategorien = zaehle(items, (i) => i.category)
  const max = Math.max(1, ...bereiche.map(([, n]) => n))
  return (
    <>
      <Abschnitt titel="Überblick" farbe="petrol"><dl className="zahlen">
        <div><dt>Aktuell im Fundbüro</dt><dd>{items.filter(istAktiv).length}</dd></div>
        <div><dt>Zurückgegeben</dt><dd>{zurueck}</dd></div>
        <div><dt>Rückgabequote</dt><dd>{items.length ? Math.round((zurueck / items.length) * 100) : 0} %</dd></div>
        <div><dt>Insgesamt erfasst</dt><dd>{items.length}</dd></div>
      </dl></Abschnitt>
      <Abschnitt titel="Wo am meisten gefunden wird" farbe="mint">{bereiche.length === 0 && <p className="leise">Noch keine Daten</p>}{bereiche.map(([name, n]) => <div className={`balken ${n === max && max > 1 ? 'vorn' : ''}`} key={name}><span>{name}<small>{orteIn(name)}</small></span><i><b style={{ width: `${(n / max) * 100}%` }} /></i><strong>{n}</strong></div>)}</Abschnitt>
      <Abschnitt titel="Was gefunden wird" farbe="gelb"><ul className="rangliste">{kategorien.map(([name, n]) => <li key={name}><span>{name}</span><strong>{n}</strong></li>)}</ul></Abschnitt>
      <Abschnitt titel="Protokoll" farbe="salbei">{log.length ? <ul className="protokoll">{log.slice(0, 30).map((l) => <li key={l.id}><span>{l.action}</span><span className="leise">{ROLLEN[l.actor]}, {zeitpunkt(l.at)}</span></li>)}</ul> : <p className="leise">Hier steht später, wer wann was geändert hat</p>}
      <p className="leise demo">{sicher ? <>Alle Einträge löschen und Beispieldaten laden? <button className="textlink" onClick={() => { zuruecksetzen(); setSicher(false) }}>Ja</button> <button className="textlink" onClick={() => setSicher(false)}>Nein</button></> : <button className="textlink" onClick={() => setSicher(true)}>Beispieldaten zurücksetzen</button>}</p></Abschnitt>
    </>
  )
}

function uebergabe(rolle, item) {
  const merkmal = merkmale(item.id) || 'Kein Merkmal hinterlegt. Bitte einen anderen Nachweis verlangen.'
  if (window.confirm(`Eigentumsprüfung für ${item.number}\n\n${merkmal}\n\nIst das Eigentum nachgewiesen und wurde der Gegenstand übergeben?`)) {
    zurueckgeben(rolle, item.id, true)
  }
}
