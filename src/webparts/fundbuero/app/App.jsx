import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Icon, Kopf, Leer, Meldung, merkeAnfang, useAktion, useDaten, useSeite } from './bausteine'
import { logo } from './bilder'
import { GRUPPEN } from './einrichten'
import { ROLLEN } from './kern'
import { schriftLaden } from './schrift'
import { Detail, Eintragen, Fundstuecke, Verlust } from './seiten'
import { jetztEinrichten, starten } from './speicher'
import stil from './stil'
import { Verwaltung } from './verwaltung'

function Geschuetzt({ erlaubt, rolle, children }) {
  if (erlaubt.includes(rolle)) return children
  return <div className="inhalt"><Leer titel="Kein Zugriff"><p>Dieser Bereich ist nur für {erlaubt.map((r) => ROLLEN[r]).join(' und ')} gedacht</p></Leer></div>
}

function Einrichten({ darf, neuStarten }) {
  const { laeuft, fehler, los } = useAktion()
  const [schritt, setSchritt] = useState('')
  if (!darf) return <div className="inhalt"><Leer titel="Das Fundbüro ist noch nicht eingerichtet"><p>Eine Besitzerin oder ein Besitzer dieser Website muss diese Seite einmal öffnen und die Einrichtung starten</p></Leer></div>
  return (
    <>
      <Kopf titel="Fundbüro einrichten">Das legt auf dieser Website sechs Listen und zwei Gruppen an und setzt die Rechte. Es dauert ungefähr eine Minute.</Kopf>
      <div className="inhalt">
        <p>Trage danach in den Website-Berechtigungen die Personen ein: Lehrkräfte in „{GRUPPEN.lehrer}“, das Sekretariat in „{GRUPPEN.sekretariat}“. Alle anderen Besucher der Website können Fundstücke ansehen, Verluste melden und Abholungen beantragen.</p>
        {fehler && <Meldung art="fehler">{fehler} Du kannst die Einrichtung einfach noch einmal starten.</Meldung>}
        <div className="aktionen"><button className="knopf haupt gross" disabled={laeuft} onClick={() => los(() => jetztEinrichten(setSchritt, neuStarten))}>{laeuft ? `Läuft: ${schritt}` : 'Jetzt einrichten'}</button></div>
      </div>
    </>
  )
}

function App({ neuStarten }) {
  const { zustand, fehler, rolle, darfEinrichten } = useDaten()
  const seite = useSeite()
  const oben = useRef(null)
  useEffect(() => { merkeAnfang(oben.current) }, [])
  const links = [
    ['fundstuecke', 'Fundstücke', true], ['verlust', 'Verlust melden', true],
    ['eintragen', 'Fund eintragen', rolle !== 'schueler'], ['verwaltung', 'Verwaltung', rolle === 'sekretariat'],
  ].filter((l) => l[2])
  const hier = (id) => (seite === id || (id === 'verwaltung' && seite.startsWith('verwaltung')) || (id === 'fundstuecke' && seite.startsWith('fund-')) ? 'page' : undefined)

  let inhalt = <Fundstuecke />
  if (zustand === 'laedt') inhalt = <div className="inhalt"><p className="leise" role="status">Fundstücke werden geladen</p></div>
  else if (zustand === 'fehler') inhalt = <div className="inhalt"><Meldung art="fehler">{fehler}</Meldung><button className="knopf" onClick={neuStarten}>Noch einmal versuchen</button></div>
  else if (zustand === 'neu') inhalt = <Einrichten darf={darfEinrichten} neuStarten={neuStarten} />
  else if (seite.startsWith('fund-')) inhalt = <Detail key={seite} id={seite.slice(5)} />
  else if (seite === 'verlust') inhalt = <Verlust />
  else if (seite === 'eintragen') inhalt = <Geschuetzt rolle={rolle} erlaubt={['lehrer', 'sekretariat']}><Eintragen /></Geschuetzt>
  else if (seite.startsWith('verwaltung')) inhalt = <Geschuetzt rolle={rolle} erlaubt={['sekretariat']}><Verwaltung reiter={seite.slice(11)} /></Geschuetzt>

  return (
    <div className="app" ref={oben}>
      <header className="schulkopf streifen"><div>
        <a className="marke" href="#fundstuecke"><img src={logo} alt="" width="128" height="128" /><span><strong>AvH Lost &amp; Found</strong><small>Fundbüro am AvH Bornheim</small></span></a>
      </div></header>
      {zustand === 'bereit' && <nav className="menue" aria-label="Hauptmenü"><div>{links.map(([id, text]) => <a key={id} href={`#${id}`} aria-current={hier(id)}>{text}</a>)}</div></nav>}
      <div>{inhalt}</div>
      <footer className="fuss"><div><p><strong>AvH Lost &amp; Found</strong></p><p><Icon name="schloss" size={14} /> Abholanfragen und Verlustmeldungen sehen nur du, das Sekretariat und die Besitzer dieser Website. Beispielbilder: Wikimedia Commons, gemeinfrei</p></div></footer>
    </div>
  )
}

// Wird vom Webpart aufgerufen. Gibt eine Funktion zum Aufräumen zurück.
export function starteApp(element, optionen) {
  schriftLaden()
  // Im Shadow DOM stören sich das Aussehen von SharePoint und das der App nicht
  const schatten = element.shadowRoot ?? element.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = stil
  const ziel = document.createElement('div')
  schatten.replaceChildren(style, ziel)
  const root = createRoot(ziel)
  const neuStarten = () => starten(optionen)
  root.render(<App neuStarten={neuStarten} />)
  neuStarten()
  return () => root.unmount()
}
