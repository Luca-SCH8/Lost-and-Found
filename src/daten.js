// Auswahllisten, Trefferberechnung und Speicher des Fundbüros.
// Demo: Alles liegt im localStorage des Browsers. Für den echten Einsatz müssen
// Rechteprüfung und Prüfmerkmale auf einen Server, sonst kann sie jeder auslesen.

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
export const STATUS = { verfuegbar: 'Verfügbar', angefragt: 'Angefragt', reserviert: 'Abholung genehmigt', zurueckgegeben: 'Zurückgegeben', archiviert: 'Archiviert' }
export const ANFRAGE_STATUS = { offen: 'Offen', genehmigt: 'Genehmigt', abgelehnt: 'Abgelehnt', abgeschlossen: 'Übergeben' }

const TAG = 864e5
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
export function abstand(a, b) {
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

/* ---------- Beispieldaten ---------- */

const BEISPIELE = [
  { title: 'Zwei Trinkflaschen', foto: 'trinkflasche', category: 'Trinkflasche / Brotdose', color: 'Blau', brand: 'Emil', foundLocation: 'Sporthalle', ago: 1, storageLocation: 'Sekretariat, Regal A', description: 'Eine blaue und eine silberne Edelstahlflasche, standen zusammen auf der Bank', status: 'verfuegbar', secret: 'Delle am Boden, Sticker „Ferien 2025“ auf der Hülle' },
  { title: 'Hoodie mit Kapuze', foto: 'hoodie', category: 'Kleidung', color: 'Schwarz', brand: '', foundLocation: 'Umkleide', ago: 2, storageLocation: 'Fundkiste Sporthalle', description: 'Schwarzer Kapuzenpullover mit Aufdruck auf der Brust', status: 'verfuegbar', secret: 'Größe M, Initialen „L.K.“ im Etikett' },
  { title: 'Kabellose Kopfhörer', foto: 'kopfhoerer', category: 'Elektronik', color: 'Weiß', brand: 'Apple', foundLocation: 'Bibliothek', ago: 3, storageLocation: 'Sekretariat, Schließfach', description: 'Weißes Ladecase, beide Kopfhörer sind drin', status: 'angefragt', secret: 'Gravur „Mia“ auf dem Case, linker Ohrhörer zerkratzt' },
  { title: 'Schlüsselbund', foto: 'schluessel', category: 'Schlüssel', color: 'Silber', brand: '', foundLocation: 'Fahrradständer', ago: 4, storageLocation: 'Sekretariat, Schließfach', description: 'Zwei Schlüssel an einem Ring, mit Anhänger', status: 'verfuegbar', secret: 'Anhänger: kleine rote Superheldenfigur' },
  { title: 'Federmäppchen', foto: 'maeppchen', category: 'Schulmaterial', color: 'Grün', brand: '', foundLocation: 'Klassenraum', ago: 6, storageLocation: 'Sekretariat, Regal B', description: 'Neongrünes Mäppchen mit Reißverschluss', status: 'verfuegbar', secret: 'Enthält Füller von Lamy mit Namensaufkleber' },
  { title: 'Brille im Etui', foto: 'brille', category: 'Brille', color: 'Schwarz', brand: 'Fielmann', foundLocation: 'Mensa', ago: 8, storageLocation: 'Sekretariat, Schließfach', description: 'Metallbrille in einem schwarzen Hartschalen-Etui', status: 'verfuegbar', secret: 'Linker Bügel leicht verbogen, Zettel vom Optiker unter dem Polster' },
  { title: 'Beutel mit Kordelzug', foto: 'sportbeutel', category: 'Sportzeug', color: 'Blau', brand: '', foundLocation: 'Sportplatz', ago: 12, storageLocation: 'Fundkiste Sporthalle', description: 'Kleiner blauer Beutel mit schwarzer Kordel', status: 'verfuegbar', secret: 'Darin eine Stoppuhr und ein Haargummi' },
  { title: 'Taschenrechner', foto: 'taschenrechner', category: 'Elektronik', color: 'Schwarz', brand: 'Casio', foundLocation: 'Physikraum', ago: 15, storageLocation: 'Sekretariat, Regal A', description: 'Schwarzer Taschenrechner, lag auf einem aufgeschlagenen Buch', status: 'verfuegbar', secret: 'Name auf der Rückseite mit Edding weggekratzt, Klasse „8b“ lesbar' },
  { title: 'Winterjacke', foto: 'jacke', category: 'Kleidung', color: 'Rot', brand: '', foundLocation: 'Schulhof', ago: 75, storageLocation: 'Kleiderständer Sekretariat', description: 'Rote Steppjacke mit Stehkragen', status: 'verfuegbar', secret: 'Größe 164, Taschentücher in der Innentasche' },
]
const beispielfoto = (name) => `./bilder/fundstuecke/${name}.jpg`
function anfang() {
  const jahr = String(new Date().getFullYear())
  return {
    items: BEISPIELE.map(({ secret, ago, foto, ...i }, n) => {
      const tag = new Date(Date.now() - ago * TAG)
      return { ...i, id: `seed-${n + 1}`, number: `FB-${jahr}-${String(n + 1).padStart(4, '0')}`, foundDate: lokal(tag), photo: beispielfoto(foto), createdAt: tag.toISOString(), createdBy: 'lehrer' }
    }),
    verification: BEISPIELE.map((b, n) => ({ itemId: `seed-${n + 1}`, details: b.secret })),
    lost: [],
    claims: [{ id: 'seed-claim-1', itemId: 'seed-3', name: 'Mia Schneider', className: '7a', contact: 'Postfach Klasse 7a', ownershipProof: 'Auf dem Case ist mein Name „Mia“ eingraviert, der linke Kopfhörer hat Kratzer.', status: 'offen', decisionNote: '', createdAt: jetzt(), decidedAt: null }],
    log: [],
    counter: { [jahr]: BEISPIELE.length },
    mitFotos: true,
  }
}

/* ---------- Speicher ---------- */

const SCHLUESSEL = 'avh-lost-found-v1' // gleicher Schlüssel wie in Version 1, damit gespeicherte Daten bleiben
// Ältere gespeicherte Stände haben Beispiele ohne Foto. Sie bekommen einmalig die neuen, sofern niemand sie bearbeitet hat.
const ALT = ['Trinkflasche Edelstahl|Blau', 'Hoodie mit Kapuze|Schwarz', 'Kabellose Kopfhörer|Weiß', 'Schlüsselbund|Silber', 'Federmäppchen|Rot', 'Brille im Etui|Braun', 'Sportbeutel|Grün', 'Taschenrechner|Schwarz', 'Winterjacke|Dunkelblau']
function fotosNachtragen(alt) {
  if (alt.mitFotos) return alt
  const bearbeitet = new Set(alt.log.filter((l) => / bearbeitet$/.test(l.action)).map((l) => l.itemId))
  const geheim = new Map()
  const items = alt.items.map((i) => {
    const n = ALT.findIndex((a, k) => i.id === `seed-${k + 1}` && a === `${i.title}|${i.color}`)
    if (n < 0 || i.photo || bearbeitet.has(i.id)) return i
    const { title, color, brand, description, secret, foto } = BEISPIELE[n]
    geheim.set(i.id, secret)
    return { ...i, title, color, brand, description, photo: beispielfoto(foto) }
  })
  return { ...alt, items, verification: alt.verification.map((v) => (geheim.has(v.itemId) ? { ...v, details: geheim.get(v.itemId) } : v)), mitFotos: true }
}
const hoerer = new Set()
let db = laden()
function laden() {
  try {
    const s = localStorage.getItem(SCHLUESSEL)
    if (s) return fotosNachtragen(JSON.parse(s))
  } catch { /* Speicher gesperrt: mit Beispieldaten starten */ }
  return anfang()
}
function sichern(neu) {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(neu))
  } catch (e) {
    if (e?.name === 'QuotaExceededError') throw Error('Der Speicher ist voll. Nimm ein kleineres Foto oder lösche alte Fundstücke.')
  }
  db = neu
  hoerer.forEach((f) => f())
}
export const abonnieren = (f) => { hoerer.add(f); return () => hoerer.delete(f) }
export const stand = () => db

function darf(rolle, ...erlaubt) {
  if (!erlaubt.includes(rolle)) throw Error('Für diese Aktion fehlt die Berechtigung.')
}
const neueId = () => crypto.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(36).slice(2)}`
const eintrag = (actor, action, itemId) => ({ id: neueId(), at: jetzt(), actor, action, itemId })
const mitStatus = (id, status) => db.items.map((i) => (i.id === id ? { ...i, status } : i))
export const finde = (id) => db.items.find((i) => i.id === id)
export const istAktiv = (i) => i.status !== 'archiviert' && i.status !== 'zurueckgegeben'
export const sortiert = (items) => [...items].sort((a, b) => b.foundDate.localeCompare(a.foundDate) || a.number.localeCompare(b.number))
export const merkmale = (id) => db.verification.find((v) => v.itemId === id)?.details ?? ''

export function fundAnlegen(rolle, daten, geheim) {
  if (!geheim.trim()) throw Error('Bitte ein geheimes Merkmal angeben.')
  darf(rolle, 'lehrer', 'sekretariat')
  const jahr = daten.foundDate.slice(0, 4) || String(new Date().getFullYear())
  const n = (db.counter[jahr] ?? 0) + 1
  const item = { ...daten, id: neueId(), number: `FB-${jahr}-${String(n).padStart(4, '0')}`, status: 'verfuegbar', createdAt: jetzt(), createdBy: rolle }
  sichern({ ...db, items: [item, ...db.items], verification: geheim.trim() ? [...db.verification, { itemId: item.id, details: geheim.trim() }] : db.verification, counter: { ...db.counter, [jahr]: n }, log: [eintrag(rolle, `Fundstück ${item.number} „${item.title}“ erfasst`, item.id), ...db.log] })
  return item
}
export function fundAendern(rolle, id, daten, geheim) {
  if (!geheim.trim()) throw Error('Bitte ein geheimes Merkmal angeben.')
  darf(rolle, 'sekretariat')
  const item = finde(id)
  if (!item) throw Error('Fundstück nicht gefunden.')
  const rest = db.verification.filter((v) => v.itemId !== id)
  sichern({ ...db, items: db.items.map((i) => (i.id === id ? { ...i, ...daten } : i)), verification: geheim.trim() ? [...rest, { itemId: id, details: geheim.trim() }] : rest, log: [eintrag(rolle, `Fundstück ${item.number} bearbeitet`, id), ...db.log] })
}
export function fundLoeschen(rolle, id) {
  darf(rolle, 'sekretariat')
  const item = finde(id)
  if (!item) return
  const ohne = (liste) => liste.filter((x) => x.itemId !== id)
  sichern({ ...db, items: db.items.filter((i) => i.id !== id), verification: ohne(db.verification), claims: ohne(db.claims), log: [eintrag(rolle, `Fundstück ${item.number} gelöscht`), ...db.log] })
}
export function zurueckgeben(rolle, id, geprueft) {
  if (!geprueft) throw Error('Bitte zuerst das Eigentum prüfen.')
  darf(rolle, 'sekretariat')
  const item = finde(id)
  if (!item) return
  const claims = db.claims.map((c) => {
    if (c.itemId !== id) return c
    if (c.status === 'genehmigt') return { ...c, status: 'abgeschlossen', decidedAt: c.decidedAt ?? jetzt() }
    if (c.status === 'offen') return { ...c, status: 'abgelehnt', decisionNote: 'Gegenstand wurde an eine andere Person übergeben.', decidedAt: jetzt() }
    return c
  })
  sichern({ ...db, items: mitStatus(id, 'zurueckgegeben'), claims, log: [eintrag(rolle, `Fundstück ${item.number} nach Eigentumsprüfung zurückgegeben`, id), ...db.log] })
}
export function archivieren(rolle, id) {
  darf(rolle, 'sekretariat')
  const item = finde(id)
  if (item) sichern({ ...db, items: mitStatus(id, 'archiviert'), log: [eintrag(rolle, `Fundstück ${item.number} archiviert`, id), ...db.log] })
}
export function alteArchivieren(rolle, tage) {
  darf(rolle, 'sekretariat')
  const ids = new Set(db.items.filter((i) => i.status === 'verfuegbar' && tageHer(i.foundDate) > tage).map((i) => i.id))
  if (ids.size) sichern({ ...db, items: db.items.map((i) => (ids.has(i.id) ? { ...i, status: 'archiviert' } : i)), log: [eintrag(rolle, `${ids.size} ${ids.size === 1 ? 'Fundstück' : 'Fundstücke'} älter als ${tage} Tage archiviert`), ...db.log] })
  return ids.size
}
export function verlustMelden(daten) {
  const meldung = { ...daten, id: neueId(), createdAt: jetzt() }
  sichern({ ...db, lost: [meldung, ...db.lost] })
  return treffer(meldung, db.items)
}
export function abholungBeantragen(daten) {
  const item = finde(daten.itemId)
  if (!item || (item.status !== 'verfuegbar' && item.status !== 'angefragt')) throw Error('Für dieses Fundstück kann gerade keine Abholung beantragt werden.')
  const claim = { ...daten, id: neueId(), status: 'offen', decisionNote: '', createdAt: jetzt(), decidedAt: null }
  sichern({ ...db, claims: [claim, ...db.claims], items: mitStatus(item.id, 'angefragt'), log: [eintrag('schueler', `Abholanfrage für ${item.number} eingegangen`, item.id), ...db.log] })
}
export function entscheiden(rolle, id, ja, notiz, geprueft) {
  if (ja && !geprueft) throw Error('Bitte zuerst das Eigentum prüfen.')
  darf(rolle, 'sekretariat')
  const claim = db.claims.find((c) => c.id === id)
  if (!claim) return
  const item = finde(claim.itemId)
  const claims = db.claims.map((c) => (c.id === id ? { ...c, status: ja ? 'genehmigt' : 'abgelehnt', decisionNote: notiz, decidedAt: jetzt() } : c))
  const gibt = (s) => claims.some((c) => c.itemId === claim.itemId && c.status === s)
  const items = item ? mitStatus(item.id, gibt('genehmigt') ? 'reserviert' : gibt('offen') ? 'angefragt' : 'verfuegbar') : db.items
  sichern({ ...db, claims, items, log: [eintrag(rolle, `Abholanfrage von ${claim.name} für ${item?.number ?? '?'} ${ja ? 'genehmigt' : 'abgelehnt'}`, claim.itemId), ...db.log] })
}
export const zuruecksetzen = () => sichern(anfang())
