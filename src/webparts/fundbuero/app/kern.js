// Auswahllisten und Datumshilfen. Hier wird nichts gespeichert, das macht speicher.js.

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
export const STATUS = { entwurf: 'Unvollständig', verfuegbar: 'Verfügbar', abgeholt: 'Abgeholt' }

export const TAG = 864e5
const zwei = (n) => String(n).padStart(2, '0')
const lokal = (d) => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`
export const heute = () => lokal(new Date())
const jetzt = () => new Date().toISOString()
const alsDatum = (s) => new Date(s.length === 10 ? s + 'T12:00:00' : s)
export const datum = (s) => (s ? alsDatum(s).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '–')
export const tageHer = (s) => Math.round((alsDatum(heute()) - alsDatum(s)) / TAG)
export function seit(s) {
  const n = tageHer(s)
  if (n <= 0) return 'heute'
  if (n === 1) return 'gestern'
  return n < 31 ? `vor ${n} Tagen` : datum(s)
}

export const normal = (s) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]/g, '')
export const istAktiv = (i) => i.status === 'verfuegbar'
export const sortiert = (items) => [...items].sort((a, b) => b.foundDate.localeCompare(a.foundDate) || b.id - a.id)
