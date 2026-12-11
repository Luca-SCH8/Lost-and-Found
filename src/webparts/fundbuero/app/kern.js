// Auswahllisten, Datumshilfen und Trefferberechnung. Hier wird nichts gespeichert, das macht speicher.js.

export const KATEGORIEN = ['Kleidung', 'Elektronik', 'Schulmaterial', 'Trinkflasche / Brotdose', 'Schlüssel', 'Geldbörse / Ausweis', 'Schmuck / Accessoires', 'Sportzeug', 'Brille', 'Sonstiges']
export const FARBEN = ['Schwarz', 'Weiß', 'Grau', 'Blau', 'Dunkelblau', 'Hellblau', 'Rot', 'Pink', 'Lila', 'Grün', 'Gelb', 'Orange', 'Braun', 'Beige', 'Silber', 'Gold', 'Bunt']
const BEREICHE = {
  Hauptgebäude: ['Eingangshalle', 'Flur EG', 'Flur 1. OG', 'Flur 2. OG', 'Klassenraum', 'Aula', 'Bibliothek'],
  Naturwissenschaften: ['Biologieraum', 'Chemieraum', 'Physikraum', 'Informatikraum'],
  Sport: ['Sporthalle', 'Umkleide', 'Sportplatz'],
  Außenbereich: ['Schulhof', 'Fahrradständer', 'Bushaltestelle'],
  Versorgung: ['Mensa', 'Cafeteria', 'Kiosk'],
  Sonstiges: ['Unbekannt'],
}
export const ORTE = Object.values(BEREICHE).flat()
export const LAGERORTE = ['Sekretariat, Regal A', 'Sekretariat, Regal B', 'Sekretariat, Schließfach', 'Kleiderständer Sekretariat', 'Fundkiste Sporthalle', 'Hausmeister']
export const ROLLEN = { schueler: 'Schüler/in', lehrer: 'Lehrkraft', sekretariat: 'Sekretariat' }
export const STATUS = { entwurf: 'Unvollständig', verfuegbar: 'Verfügbar', angefragt: 'Angefragt', reserviert: 'Abholung genehmigt', zurueckgegeben: 'Zurückgegeben', archiviert: 'Archiviert' }
export const ANFRAGE_STATUS = { offen: 'Offen', genehmigt: 'Genehmigt', abgelehnt: 'Abgelehnt', abgeschlossen: 'Übergeben' }

export const TAG = 864e5
const zwei = (n) => String(n).padStart(2, '0')
const lokal = (d) => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`
export const heute = () => lokal(new Date())
const jetzt = () => new Date().toISOString()
const alsDatum = (s) => new Date(s.length === 10 ? s + 'T12:00:00' : s)
export const datum = (s) => (s ? alsDatum(s).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '–')
export const zeitpunkt = (s) => new Date(s).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
export const tageHer = (s) => Math.round((alsDatum(heute()) - alsDatum(s)) / TAG)
export function seit(s) {
  const n = tageHer(s)
  if (n <= 0) return 'heute'
  if (n === 1) return 'gestern'
  return n < 31 ? `vor ${n} Tagen` : datum(s)
}

/* ---------- Trefferberechnung (zusammen 100 Punkte) ---------- */

export const GEWICHT = { category: 30, color: 25, location: 20, brand: 15, time: 10 }
const FARBGRUPPEN = [['Blau', 'Dunkelblau', 'Hellblau'], ['Rot', 'Pink', 'Lila', 'Orange'], ['Schwarz', 'Grau', 'Dunkelblau'], ['Weiß', 'Beige', 'Grau', 'Silber'], ['Braun', 'Beige', 'Orange'], ['Gelb', 'Gold', 'Orange'], ['Silber', 'Grau']]

function farbe(a, b) {
  if (a === b) return 1
  if (a === 'Bunt' || b === 'Bunt') return 0.3
  return FARBGRUPPEN.some((g) => g.includes(a) && g.includes(b)) ? 0.5 : 0
}
export const bereich = (ort) => Object.entries(BEREICHE).find(([, orte]) => orte.includes(ort))?.[0]
function ort(verloren, gefunden) {
  if (verloren === 'Unbekannt') return 0.3
  if (verloren === gefunden) return 1
  const b = bereich(verloren)
  return b !== undefined && b === bereich(gefunden) ? 0.5 : 0
}
export const normal = (s) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]/g, '')

// Levenshtein-Abstand: Wie viele Buchstaben muss man ändern? Fängt Tippfehler ab.
function abstand(a, b) {
  const z = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let vorher = z[0]
    z[0] = i
    for (let j = 1; j <= b.length; j++) {
      const alt = z[j]
      z[j] = Math.min(z[j] + 1, z[j - 1] + 1, vorher + (a[i - 1] === b[j - 1] ? 0 : 1))
      vorher = alt
    }
  }
  return z[b.length]
}
function marke(a, b) {
  const x = normal(a), y = normal(b)
  if (!x || !y) return 0
  if (x === y) return 1
  if (x.includes(y) || y.includes(x)) return 0.8
  return abstand(x, y) <= Math.max(1, Math.floor(Math.min(x.length, y.length) / 4)) ? 0.7 : 0
}
function zeit(verloren, gefunden) {
  const t = (Date.parse(gefunden) - Date.parse(verloren)) / TAG
  if (Number.isNaN(t) || t < -1) return 0
  if (t <= 3) return 1
  return t >= 30 ? 0 : 1 - (t - 3) / 27
}
function vergleiche(m, item) {
  const breakdown = {
    category: m.category === item.category ? GEWICHT.category : 0,
    color: farbe(m.color, item.color) * GEWICHT.color,
    location: ort(m.location, item.foundLocation) * GEWICHT.location,
    brand: marke(m.brand, item.brand) * GEWICHT.brand,
    time: zeit(m.lostDate, item.foundDate) * GEWICHT.time,
  }
  return { item, breakdown, score: Math.round(Object.values(breakdown).reduce((a, b) => a + b, 0)) }
}
export const treffer = (meldung, items, mindestens = 40) =>
  items.filter((i) => i.status === 'verfuegbar' || i.status === 'angefragt').map((i) => vergleiche(meldung, i)).filter((t) => t.score >= mindestens).sort((a, b) => b.score - a.score)

export const istAktiv = (i) => i.status === 'verfuegbar' || i.status === 'angefragt' || i.status === 'reserviert'
export const sortiert = (items) => [...items].sort((a, b) => b.foundDate.localeCompare(a.foundDate) || b.id - a.id)
