import { useState } from 'react'
import { STATUS, datum, istAktiv, sortiert } from './kern'
import { fundAendern, fundLoeschen, setzeStatus } from './speicher'
import { Fach, Icon, Kopf, Leer, Meldung, Status, nachOben, useAktion, useDaten } from './bausteine'
import { FundFormular } from './seiten'

const IconKnopf = ({ name, text, ...rest }) => <button className="iconknopf" title={text} aria-label={text} {...rest}><Icon name={name} /></button>

export function Verwaltung() {
  const { items } = useDaten()
  const { laeuft, fehler, los } = useAktion()
  const [filter, setFilter] = useState('verfuegbar')
  const [suche, setSuche] = useState('')
  const [bearbeiten, setBearbeiten] = useState(null)
  const [loeschen, setLoeschen] = useState(null)
  if (bearbeiten) return (
    <>
      <Kopf titel={`${bearbeiten.number} bearbeiten`} />
      <div className="inhalt"><FundFormular start={bearbeiten} knopf="Änderungen speichern" onAbbruch={() => setBearbeiten(null)} onSpeichern={async (d) => { await fundAendern(bearbeiten.id, d); setBearbeiten(null); nachOben() }} /></div>
    </>
  )
  const liste = sortiert(items).filter((i) => (!filter || i.status === filter) && `${i.title} ${i.number}`.toLowerCase().includes(suche.toLowerCase()))
  return (
    <>
      <Kopf titel="Verwaltung" />
      <div className="inhalt">
        <div className="werkzeuge">
          <input type="search" aria-label="Bestand durchsuchen" placeholder="Bezeichnung oder Fundnummer" value={suche} onChange={(e) => setSuche(e.target.value)} />
          <select aria-label="Status" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">Alle</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <a className="knopf haupt" href="#eintragen">Fund eintragen</a>
        </div>
        {fehler && <Meldung art="fehler">{fehler}</Meldung>}
        {liste.length === 0 ? <Leer titel="Keine Fundstücke" /> : (
          <div className="tabelle-rahmen"><table className="tabelle">
            <thead><tr><th>Gegenstand</th><th>Fundort</th><th>Gefunden</th><th>Status</th><th><span className="unsichtbar">Aktionen</span></th></tr></thead>
            <tbody>{liste.map((i) => (
              <tr key={i.id}>
                <td><div className="gegenstand"><Fach item={i} klein /><div><a href={`#fund-${i.id}`}>{i.title}</a><span className="leise">{i.number}</span></div></div></td>
                <td data-l="Fundort">{i.foundLocation || '–'}</td><td data-l="Gefunden" className="zahl">{datum(i.foundDate)}</td><td data-l="Status"><Status status={i.status} /></td>
                <td className="zeilenaktionen">{loeschen === i.id
                  ? <span className="sicher">Löschen? <button className="knopf klein gefahr" disabled={laeuft} onClick={() => los(async () => { await fundLoeschen(i.id); setLoeschen(null) })}>Ja</button><button className="knopf klein" onClick={() => setLoeschen(null)}>Nein</button></span>
                  : <>
                    {istAktiv(i) && <button className="knopf klein" disabled={laeuft} onClick={() => los(() => setzeStatus(i.id, 'abgeholt'))}>Abgeholt</button>}
                    {i.status === 'abgeholt' && <button className="knopf klein" disabled={laeuft} onClick={() => los(() => setzeStatus(i.id, 'verfuegbar'))}>Wieder anzeigen</button>}
                    <IconKnopf name="stift" text="Bearbeiten" onClick={() => { setBearbeiten(i); nachOben() }} />
                    <IconKnopf name="muell" text="Löschen" onClick={() => setLoeschen(i.id)} />
                  </>}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </>
  )
}
