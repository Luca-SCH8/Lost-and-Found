// Daten des Fundbüros aus den SharePoint-Listen.
// Die Rechte prüft SharePoint. Die Rolle hier entscheidet nur, was angezeigt wird.
import { treffer, heute } from './kern'
import { FERTIG, LISTEN, einrichten } from './einrichten'
import { verbinde } from './sp'

const LEER = { zustand: 'laedt', fehler: '', rolle: 'schueler', ich: { id: 0, name: '' }, darfEinrichten: false, items: [], claims: [], lost: [], log: [] }
const hoerer = new Set()
let db = LEER
let sp = null
let geladenUm = 0

export const abonnieren = (f) => { hoerer.add(f); return () => hoerer.delete(f) }
export const stand = () => db
const setze = (neu) => { db = { ...db, ...neu }; hoerer.forEach((f) => f()) }
export const finde = (id) => db.items.find((i) => i.id === Number(id))

const HINZUFUEGEN = 2 // AddListItems
const darfAnlegen = async (name) => {
  try {
    const r = await sp.lesen(`${sp.liste(name)}/effectivebasepermissions`)
    return (Number((r.EffectiveBasePermissions ?? r).Low) & HINZUFUEGEN) !== 0
  } catch (e) {
    if (e.status === 403 || e.status === 401 || e.status === 404) return false // ohne Leserecht ist die Liste unsichtbar
    throw e
  }
}

export async function starten({ holen, name, darfEinrichten }) {
  sp = verbinde(holen)
  setze({ ...LEER, darfEinrichten })
  try {
    const liste = await sp.vielleicht(`${sp.liste(LISTEN.fund)}?$select=Description`)
    if (liste?.Description !== FERTIG) { setze({ zustand: 'neu' }); return }
    const [ich, sekretariat, lehrer] = await Promise.all([sp.lesen('currentuser?$select=Id'), darfAnlegen(LISTEN.entscheidungen), darfAnlegen(LISTEN.intern)])
    setze({ ich: { id: ich.Id, name }, rolle: sekretariat ? 'sekretariat' : lehrer ? 'lehrer' : 'schueler' })
    await laden()
  } catch (e) { setze({ zustand: 'fehler', fehler: e.message }) }
}
export async function jetztEinrichten(melde, neuStarten) {
  await einrichten(sp, melde)
  await neuStarten()
}

const nummer = (z) => `FB-${(z.Funddatum || z.Created).slice(0, 4)}-${String(z.Id).padStart(4, '0')}`

export async function laden() {
  const sek = db.rolle === 'sekretariat'
  const person = '$select=*,Author/Title&$expand=Author'
  const nur = (bedingung, name, abfrage) => (bedingung ? sp.alle(name, abfrage) : Promise.resolve([]))
  const [fund, anfragen, verluste, intern, entscheidungen, protokoll] = await Promise.all([
    sp.alle(LISTEN.fund, '$select=*,Author/Title,AttachmentFiles&$expand=Author,AttachmentFiles'),
    sp.alle(LISTEN.anfragen, person),
    nur(sek, LISTEN.verluste, person),
    nur(sek, LISTEN.intern, '$select=*'),
    nur(sek, LISTEN.entscheidungen, '$select=*'),
    nur(sek, LISTEN.protokoll, person),
  ])
  // Jede Entscheidung ist ein eigener Eintrag, der neueste gilt
  const ergebnis = new Map([...entscheidungen].sort((a, b) => a.Id - b.Id).map((e) => [e.AnfrageId, e]))
  const claims = anfragen.map((a) => ({
    id: a.Id, itemId: a.FundId, name: a.Title, className: a.Klasse ?? '', contact: a.Kontakt ?? '', ownershipProof: a.Nachweis ?? '', createdAt: a.Created,
    konto: a.Author?.Title ?? '', vonMir: a.AuthorId === db.ich.id,
    status: ergebnis.get(a.Id)?.Ergebnis ?? 'offen', decisionNote: ergebnis.get(a.Id)?.Notiz ?? '',
  })).sort((a, b) => b.id - a.id)
  const geheim = new Map([...intern].sort((a, b) => a.Id - b.Id).map((z) => [z.FundId, z]))
  const offen = new Set(sek ? claims.filter((c) => c.status === 'offen').map((c) => c.itemId) : [])
  const items = fund.map((z) => {
    const anhang = [...(z.AttachmentFiles ?? [])].sort((a, b) => a.FileName.localeCompare(b.FileName)).pop()
    const status = z.Fundstatus || 'entwurf'
    return {
      id: z.Id, number: nummer(z), title: z.Title, category: z.Kategorie ?? '', color: z.Farbe ?? '', brand: z.Marke ?? '', foundLocation: z.Fundort ?? '', foundDate: z.Funddatum || z.Created.slice(0, 10),
      description: z.Beschreibung ?? '', createdAt: z.Created, konto: z.Author?.Title ?? '', photo: anhang?.ServerRelativeUrl ?? null,
      status: status === 'verfuegbar' && offen.has(z.Id) ? 'angefragt' : status,
      internId: geheim.get(z.Id)?.Id, secret: geheim.get(z.Id)?.Merkmale ?? '', storageLocation: geheim.get(z.Id)?.Lagerort ?? '',
    }
  })
  const lost = verluste.map((v) => ({ id: v.Id, title: v.Title, category: v.Kategorie ?? '', color: v.Farbe ?? '', brand: v.Marke ?? '', location: v.Ort ?? '', lostDate: v.Verlustdatum ?? '', features: v.Merkmale ?? '', contact: v.Kontakt ?? '', konto: v.Author?.Title ?? '', createdAt: v.Created })).sort((a, b) => b.id - a.id)
  const log = [
    ...protokoll.map((p) => ({ id: `p${p.Id}`, at: p.Created, action: p.Title, konto: p.Author?.Title ?? '' })),
    ...(sek ? items.map((i) => ({ id: `f${i.id}`, at: i.createdAt, action: `Fundstück ${i.number} „${i.title}“ erfasst`, konto: i.konto })) : []),
  ].sort((a, b) => b.at.localeCompare(a.at))
  geladenUm = Date.now()
  setze({ zustand: 'bereit', fehler: '', items, claims, lost, log })
}
// Beim Blättern nachladen, aber nicht bei jedem Klick
export async function auffrischen() {
  if (db.zustand !== 'bereit' || Date.now() - geladenUm < 20000) return
  geladenUm = Date.now()
  try { await laden() } catch { /* alter Stand bleibt sichtbar */ }
}

const protokolliere = (text) => sp.neu(LISTEN.protokoll, { Title: text.slice(0, 250) })
const felder = (d) => ({ Title: d.title.trim(), Kategorie: d.category, Farbe: d.color, Marke: d.brand.trim(), Fundort: d.foundLocation, Funddatum: d.foundDate, Beschreibung: d.description.trim() })
const holeFund = async (id) => {
  await laden()
  const item = finde(id)
  if (!item) throw Error('Dieses Fundstück gibt es nicht mehr.')
  return item
}
async function fotoSpeichern(id, foto) {
  const alte = (await sp.lesen(`${sp.liste(LISTEN.fund)}/items(${id})/AttachmentFiles?$select=FileName`)).value
  if (foto) await sp.anhaengen(LISTEN.fund, id, `foto-${Date.now()}.jpg`, foto.blob)
  for (const a of alte) await sp.anhangLoeschen(LISTEN.fund, id, a.FileName)
}

// photo: null = keins, { blob, url } = neu aufgenommen, Text = schon gespeichert
export async function fundAnlegen(daten, geheim) {
  // Erst als "entwurf" anlegen. Sichtbar wird der Fund, wenn Merkmale und Foto sicher gespeichert sind.
  const z = await sp.neu(LISTEN.fund, { ...felder(daten), Fundstatus: 'entwurf' })
  await sp.neu(LISTEN.intern, { Title: `Fund ${z.Id}`, FundId: z.Id, Merkmale: geheim.trim(), Lagerort: daten.storageLocation.trim() })
  if (daten.photo) await fotoSpeichern(z.Id, daten.photo)
  await sp.setze(LISTEN.fund, z.Id, { Fundstatus: 'verfuegbar' })
  await laden()
  return { ...finde(z.Id), storageLocation: daten.storageLocation }
}
export async function fundAendern(id, daten, geheim) {
  const item = await holeFund(id)
  const intern = { Merkmale: geheim.trim(), Lagerort: daten.storageLocation.trim() }
  if (item.internId) await sp.setze(LISTEN.intern, item.internId, intern)
  else await sp.neu(LISTEN.intern, { Title: `Fund ${id}`, FundId: id, ...intern })
  if (daten.photo === null ? item.photo : daten.photo.blob) await fotoSpeichern(id, daten.photo)
  await sp.setze(LISTEN.fund, id, { ...felder(daten), ...(item.status === 'entwurf' ? { Fundstatus: 'verfuegbar' } : {}) })
  await protokolliere(`Fundstück ${item.number} bearbeitet`)
  await laden()
}
export async function fundLoeschen(id) {
  const item = await holeFund(id)
  // Zuerst die persönlichen Daten, zuletzt das Fundstück. Bricht es ab, kann man es einfach wiederholen.
  const anfragen = db.claims.filter((c) => c.itemId === id).map((c) => c.id)
  const entscheidungen = (await sp.alle(LISTEN.entscheidungen, '$select=Id,AnfrageId')).filter((e) => anfragen.includes(e.AnfrageId))
  for (const e of entscheidungen) await sp.papierkorb(LISTEN.entscheidungen, e.Id)
  for (const a of anfragen) await sp.papierkorb(LISTEN.anfragen, a)
  for (const z of (await sp.alle(LISTEN.intern, '$select=Id,FundId')).filter((x) => x.FundId === id)) await sp.papierkorb(LISTEN.intern, z.Id)
  await sp.papierkorb(LISTEN.fund, id)
  await protokolliere(`Fundstück ${item.number} gelöscht`)
  await laden()
}
const entscheidung = (anfrage, ergebnis, notiz = '') => sp.neu(LISTEN.entscheidungen, { Title: `Anfrage ${anfrage}`, AnfrageId: anfrage, Ergebnis: ergebnis, Notiz: notiz })

export async function zurueckgeben(id) {
  const item = await holeFund(id)
  for (const c of db.claims.filter((x) => x.itemId === id)) {
    if (c.status === 'genehmigt') await entscheidung(c.id, 'abgeschlossen', c.decisionNote)
    if (c.status === 'offen') await entscheidung(c.id, 'abgelehnt', 'Gegenstand wurde an eine andere Person übergeben.')
  }
  await sp.setze(LISTEN.fund, id, { Fundstatus: 'zurueckgegeben' })
  await protokolliere(`Fundstück ${item.number} als zurückgegeben markiert`)
  await laden()
}
export async function archivieren(id) {
  const item = await holeFund(id)
  await sp.setze(LISTEN.fund, id, { Fundstatus: 'archiviert' })
  await protokolliere(`Fundstück ${item.number} archiviert`)
  await laden()
}
export async function alteArchivieren(tage) {
  await laden()
  const grenze = (Date.parse(heute()) - tage * 864e5)
  const alte = db.items.filter((i) => i.status === 'verfuegbar' && Date.parse(i.foundDate) < grenze)
  for (const i of alte) await sp.setze(LISTEN.fund, i.id, { Fundstatus: 'archiviert' })
  if (alte.length) { await protokolliere(`${alte.length} ${alte.length === 1 ? 'Fundstück' : 'Fundstücke'} älter als ${tage} Tage archiviert`); await laden() }
  return alte.length
}
export async function verlustMelden(d) {
  await sp.neu(LISTEN.verluste, { Title: d.title.trim(), Kategorie: d.category, Farbe: d.color, Marke: d.brand.trim(), Ort: d.location, Verlustdatum: d.lostDate, Merkmale: d.features.trim(), Kontakt: d.contact.trim() })
  await laden()
  return treffer(d, db.items)
}
export async function verlustLoeschen(id) {
  await sp.papierkorb(LISTEN.verluste, id)
  await laden()
}
export async function abholungBeantragen(itemId, d) {
  const item = await holeFund(itemId)
  if (item.status !== 'verfuegbar' && item.status !== 'angefragt') throw Error('Für dieses Fundstück kann gerade keine Abholung beantragt werden.')
  if (db.claims.some((c) => c.itemId === item.id && c.vonMir && c.status === 'offen')) throw Error('Du hast für dieses Fundstück schon eine Anfrage gestellt.')
  await sp.neu(LISTEN.anfragen, { Title: d.name.trim(), FundId: item.id, Klasse: d.className.trim(), Kontakt: d.contact.trim(), Nachweis: d.ownershipProof.trim() })
  await laden()
}
export async function entscheiden(id, ja, notiz) {
  await laden()
  const c = db.claims.find((x) => x.id === id)
  const item = c && finde(c.itemId)
  if (!item) throw Error('Diese Anfrage gibt es nicht mehr.')
  if (c.status !== 'offen') throw Error('Über diese Anfrage wurde schon entschieden.')
  if (ja && item.status !== 'verfuegbar' && item.status !== 'angefragt') throw Error('Dieses Fundstück ist schon vergeben oder archiviert.')
  await entscheidung(id, ja ? 'genehmigt' : 'abgelehnt', notiz.trim())
  if (ja) await sp.setze(LISTEN.fund, item.id, { Fundstatus: 'reserviert' })
  await protokolliere(`Abholanfrage ${id} für ${item.number} ${ja ? 'genehmigt' : 'abgelehnt'}`)
  await laden()
}
