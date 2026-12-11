import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/open-sans'
import './stil.css'
import { ROLLEN } from './daten.js'
import { Icon, Leer, Rolle, useSeite } from './bausteine.jsx'
import { Detail, Eintragen, Fundstuecke, Verlust } from './seiten.jsx'
import { Verwaltung } from './verwaltung.jsx'

const gemerkteRolle = () => {
  try { const r = localStorage.getItem('avh-role'); return r in ROLLEN ? r : 'schueler' } catch { return 'schueler' }
}

function Geschuetzt({ erlaubt, rolle, children }) {
  if (erlaubt.includes(rolle)) return children
  return <div className="inhalt"><Leer titel="Kein Zugriff"><p>Dieser Bereich ist nur für {erlaubt.map((r) => ROLLEN[r]).join(' und ')} gedacht. In der Demo kannst du die Ansicht oben rechts wechseln.</p></Leer></div>
}

function App() {
  const [rolle, merke] = useState(gemerkteRolle)
  const setRolle = (r) => { try { localStorage.setItem('avh-role', r) } catch { /* ohne Speicher gilt die Wahl nur bis zum Neuladen */ } merke(r) }
  const seite = useSeite()
  const links = [
    ['fundstuecke', 'Fundstücke', 'regal', true], ['verlust', 'Verlust melden', 'frage', true],
    ['eintragen', 'Fund eintragen', 'plus', rolle !== 'schueler'], ['verwaltung', 'Verwaltung', 'eingang', rolle === 'sekretariat'],
  ].filter((l) => l[3])
  const hier = (id) => (seite === id || (id === 'verwaltung' && seite.startsWith('verwaltung')) || (id === 'fundstuecke' && seite.startsWith('fund-')) ? 'page' : undefined)

  let inhalt = <Fundstuecke />
  if (seite.startsWith('fund-')) inhalt = <Detail key={seite} id={seite.slice(5)} />
  else if (seite === 'verlust') inhalt = <Verlust />
  else if (seite === 'eintragen') inhalt = <Geschuetzt rolle={rolle} erlaubt={['lehrer', 'sekretariat']}><Eintragen /></Geschuetzt>
  else if (seite.startsWith('verwaltung')) inhalt = <Geschuetzt rolle={rolle} erlaubt={['sekretariat']}><Verwaltung reiter={seite.slice(11)} /></Geschuetzt>

  return (
    <Rolle.Provider value={{ rolle, setRolle }}>
      <header className="schulkopf streifen"><div>
        <a className="marke" href="#fundstuecke"><img src="./bilder/avh-logo.png" alt="" width="128" height="128" /><span><strong>AvH Lost &amp; Found</strong><small>Schulprojekt am AvH Bornheim</small></span></a>
        <label className="ansicht"><span>Demo-Ansicht</span><select aria-label="Ansicht wechseln (Demo)" value={rolle} onChange={(e) => setRolle(e.target.value)}>{Object.entries(ROLLEN).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      </div></header>
      <nav className="menue" aria-label="Hauptmenü"><div>{links.map(([id, text]) => <a key={id} href={`#${id}`} aria-current={hier(id)}>{text}</a>)}</div></nav>
      <main>{inhalt}</main>
      <footer className="fuss"><div><p><strong>AvH Lost &amp; Found</strong></p><p>Schulprojekt in der Demo-Version, keine offizielle Seite der Schule. Einträge bleiben nur in diesem Browser.</p><p>Gestaltung, Fotos und Logo nach <a href="https://avh-gymnasium.de/wp/">avh-gymnasium.de</a>. Beispielfotos der Fundstücke: Wikimedia Commons, gemeinfrei</p></div></footer>
      <nav className="menue-unten" aria-label="Menü">{links.map(([id, text, icon]) => <a key={id} href={`#${id}`} aria-current={hier(id)}><Icon name={icon} size={22} />{text}</a>)}</nav>
    </Rolle.Provider>
  )
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)
