import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Kopf, Leer, Meldung, merkeAnfang, useAktion, useDaten, useSeite } from './bausteine'
import { logo } from './bilder'
import { TEAM } from './einrichten'
import { schriftLaden } from './schrift'
import { Detail, Eintragen, Fundstuecke } from './seiten'
import { jetztEinrichten, starten } from './speicher'
import stil from './stil'
import { Verwaltung } from './verwaltung'

function Einrichten({ darf, basis, neuStarten }) {
  const { laeuft, fehler, los } = useAktion()
  const [gruppe, setGruppe] = useState(null)
  if (!darf) return <div className="inhalt"><Leer titel="Das Fundbüro ist noch nicht eingerichtet"><p>Das macht die IT: Ein Besitzer dieser Website muss die Seite einmal öffnen und die Einrichtung starten</p></Leer></div>
  if (gruppe) return (
    <>
      <Kopf titel="Fertig eingerichtet">Jetzt fehlen nur noch die Personen</Kopf>
      <div className="inhalt">
        <p>Trage Hausmeister und Sekretariat in die Gruppe „{TEAM}“ ein. Alle anderen, die diese Website lesen dürfen, können die Fundstücke nur ansehen.</p>
        <div className="aktionen"><a className="knopf haupt gross" href={`${basis}/_layouts/15/people.aspx?MembershipGroupId=${gruppe}`} target="_blank" rel="noreferrer" data-interception="off">Personen eintragen</a><button className="knopf gross" onClick={neuStarten}>Zum Fundbüro</button></div>
      </div>
    </>
  )
  return (
    <>
      <Kopf titel="Fundbüro einrichten">Das legt auf dieser Website eine Fundliste, eine geschützte Prüfliste und die Gruppe „{TEAM}“ an und setzt die Rechte</Kopf>
      <div className="inhalt">
        {fehler && <Meldung art="fehler">{fehler} Du kannst die Einrichtung einfach noch einmal starten.</Meldung>}
        <div className="aktionen"><button className="knopf haupt gross" disabled={laeuft} onClick={() => los(async () => setGruppe(await jetztEinrichten()))}>{laeuft ? 'Wird eingerichtet' : 'Jetzt einrichten'}</button></div>
      </div>
    </>
  )
}

function App({ basis, neuStarten }) {
  const { zustand, fehler, team, darfEinrichten } = useDaten()
  const seite = useSeite()
  const oben = useRef(null)
  useEffect(() => { merkeAnfang(oben.current) }, [])
  const hier = (id) => (seite === id || (id === 'fundstuecke' && seite.startsWith('fund-')) ? 'page' : undefined)

  let inhalt = <Fundstuecke />
  if (zustand === 'laedt') inhalt = <div className="inhalt"><p className="leise" role="status">Fundstücke werden geladen</p></div>
  else if (zustand === 'fehler') inhalt = <div className="inhalt"><Meldung art="fehler">{fehler}</Meldung><button className="knopf" onClick={neuStarten}>Noch einmal versuchen</button></div>
  else if (zustand === 'neu') inhalt = <Einrichten darf={darfEinrichten} basis={basis} neuStarten={neuStarten} />
  else if (seite.startsWith('fund-')) inhalt = <Detail key={seite} id={seite.slice(5)} />
  else if (team && seite === 'eintragen') inhalt = <Eintragen />
  else if (team && seite === 'verwaltung') inhalt = <Verwaltung />

  return (
    <div className="app" ref={oben}>
      <header className="schulkopf streifen"><div>
        <a className="marke" href="#fundstuecke"><img src={logo} alt="" width="128" height="128" /><span><strong>AvH Lost &amp; Found</strong><small>Fundbüro am AvH Bornheim</small></span></a>
      </div></header>
      {zustand === 'bereit' && team && <nav className="menue" aria-label="Hauptmenü"><div>{[['fundstuecke', 'Fundstücke'], ['eintragen', 'Fund eintragen'], ['verwaltung', 'Verwaltung']].map(([id, text]) => <a key={id} href={`#${id}`} aria-current={hier(id)}>{text}</a>)}</div></nav>}
      <div>{inhalt}</div>
      <footer className="fuss"><div><p><strong>AvH Lost &amp; Found</strong></p><p>Beispielbilder: Wikimedia Commons, gemeinfrei</p></div></footer>
    </div>
  )
}

// Wird vom Webpart aufgerufen. Gibt eine Funktion zum Aufräumen zurück.
export function starteApp(element, optionen) {
  schriftLaden()
  // Im Shadow DOM stören sich das Aussehen von SharePoint und das der Seite nicht
  const schatten = element.shadowRoot ?? element.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = stil
  const ziel = document.createElement('div')
  schatten.replaceChildren(style, ziel)
  const root = createRoot(ziel)
  const neuStarten = () => starten(optionen)
  root.render(<App basis={optionen.basis} neuStarten={neuStarten} />)
  neuStarten()
  return () => root.unmount()
}
