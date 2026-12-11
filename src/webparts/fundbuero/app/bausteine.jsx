import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { STATUS, ANFRAGE_STATUS } from './kern'
import { abonnieren, auffrischen, stand } from './speicher'
import Beispielbild from './Beispielbild'

export const useDaten = () => useSyncExternalStore(abonnieren, stand)

// Führt eine Aktion in SharePoint aus, sperrt solange die Knöpfe und fängt Fehler ab.
export function useAktion() {
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState('')
  const aktiv = useRef(false) // verhindert einen zweiten Klick, bevor React neu gezeichnet hat
  const los = async (aktion) => {
    if (aktiv.current) return
    aktiv.current = true
    setLaeuft(true); setFehler('')
    try { await aktion() } catch (e) { setFehler(e.message || 'Das hat nicht geklappt. Versuche es noch einmal.') } finally { aktiv.current = false; setLaeuft(false) }
  }
  return { laeuft, fehler, los }
}

// Seiten stehen als einfacher Anker in der Adresse: #verlust, #fund-3, #verwaltung-statistik
const lies = () => window.location.hash.slice(1) || 'fundstuecke'
// In SharePoint scrollt nicht das Fenster, sondern ein Bereich der Seite
let anfang = null
export const merkeAnfang = (el) => { anfang = el }
export const nachOben = () => anfang?.scrollIntoView({ block: 'start' })
export function useSeite() {
  const [seite, setSeite] = useState(lies)
  useEffect(() => {
    const f = () => { setSeite(lies()); nachOben(); auffrischen() }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return seite
}

const PFADE = {
  suche: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  frage: <><circle cx="12" cy="12" r="9" /><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.300-1 .8-1 1.700M12 16.500v.2" /></>,
  regal: <><path d="M3 12V4h8l10 10-8 8z" /><circle cx="7.5" cy="8.5" r="1.5" /></>,
  eingang: <><path d="M3 13h5l1.500 3h5l1.500-3h5" /><path d="M5 5h14l2 8v6H3v-6z" /></>,
  kamera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.500" /></>,
  schloss: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  haken: <path d="m5 12 5 5 9-10" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  archiv: <><rect x="3" y="4" width="18" height="5" rx="1" /><path d="M5 9v11h14V9M10 13h4" /></>,
  stift: <path d="M4 20h4L19 9l-4-4L4 16z" />,
  muell: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  zurueck: <path d="M19 12H5M11 6l-6 6 6 6" />,
}
export const Icon = ({ name, size = 18 }) => (
  <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PFADE[name]}</svg>
)

// Das Erkennungszeichen: Die Fundnummer hängt als Zettel am Gegenstand.
export const Zettel = ({ nummer, gross }) => <span className={`zettel ${gross ? 'zettel-gross' : ''}`}>{nummer}</span>

export const Fach = ({ item, klein, children }) => (
  <div className={`fach ${klein ? 'fach-klein' : ''}`}>
    {item.photo ? <img src={item.photo} alt={item.title} loading="lazy" /> : <Beispielbild item={item} klein={klein} />}
    {children}
  </div>
)
export const Status = ({ status }) => <span className={`status s-${status}`}>{STATUS[status]}</span>
export const AnfrageStatus = ({ status }) => <span className={`status s-${status}`}>{ANFRAGE_STATUS[status]}</span>

export const Feld = ({ label, hinweis, breit, children }) => (
  <label className={`feld ${breit ? 'breit' : ''}`}>
    <span className="feld-label">{label}</span>
    {children}
    {hinweis && <span className="feld-hinweis">{hinweis}</span>}
  </label>
)
export const Auswahl = ({ werte, leer = 'Bitte wählen', ...rest }) => (
  <select {...rest}>
    <option value="" disabled={rest.required}>{leer}</option>
    {werte.map((w) => <option key={w}>{w}</option>)}
  </select>
)
export const Meldung = ({ art = 'info', icon, children }) => (
  <div className={`meldung m-${art}`} role={art === 'fehler' ? 'alert' : 'status'}>{icon && <Icon name={icon} />}<div>{children}</div></div>
)
export const Leer = ({ titel, children }) => <div className="leer"><h3>{titel}</h3>{children}</div>
// Petrolfarbenes Titelband mit Streifen, wie auf den Unterseiten der Schulwebsite
export const Kopf = ({ titel, children }) => (
  <>
    <header className="band streifen"><h1>{titel}</h1></header>
    {children && <p className="einleitung">{children}</p>}
  </>
)
// Abschnitt mit farbiger Spalte links. Farben: petrol, salbei, mint, gelb
export const Abschnitt = ({ titel, farbe, children }) => (
  <section className="abschnitt"><h2 className={`streifen f-${farbe}`}>{titel}</h2><div>{children}</div></section>
)
