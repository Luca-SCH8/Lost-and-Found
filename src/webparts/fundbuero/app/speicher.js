// Fundstücke aus der SharePoint-Liste.
// Die Rechte prüft SharePoint. "team" hier entscheidet nur, was angezeigt wird.
import { FERTIG, LISTE, PRIVAT, einrichten } from './einrichten'
import { verbinde } from './sp'

const LEER = { zustand: 'laedt', fehler: '', team: false, darfEinrichten: false, items: [] }
const hoerer = new Set()
let db = LEER
let sp = null
let geladenUm = 0

export const abonnieren = (f) => { hoerer.add(f); return () => hoerer.delete(f) }
export const stand = () => db
const setze = (neu) => { db = { ...db, ...neu }; hoerer.forEach((f) => f()) }
export const finde = (id) => db.items.find((i) => i.id === Number(id))

const HINZUFUEGEN = 2 // Recht AddListItems

export async function starten({ holen, darfEinrichten }) {
  sp = verbinde(holen)
  setze({ ...LEER, darfEinrichten })
  try {
    const pfad = sp.liste(LISTE)
    const liste = await sp.vielleicht(`${pfad}?$select=Description`)
    if (liste?.Description !== FERTIG) { setze({ zustand: 'neu' }); return }
    const r = await sp.lesen(`${pfad}/effectivebasepermissions`)
    setze({ team: (Number((r.EffectiveBasePermissions ?? r).Low) & HINZUFUEGEN) !== 0 })
    await laden()
  } catch (e) { setze({ zustand: 'fehler', fehler: e.message }) }
}
export const jetztEinrichten = () => einrichten(sp)

export async function laden() {
  const items = (await sp.alle(LISTE, '$select=*,AttachmentFiles&$expand=AttachmentFiles')).map((z) => {
    const anhang = [...(z.AttachmentFiles ?? [])].sort((a, b) => a.FileName.localeCompare(b.FileName)).pop()
    const foundDate = z.Funddatum || z.Created.slice(0, 10)
    return {
      id: z.Id, number: `FB-${foundDate.slice(0, 4)}-${String(z.Id).padStart(4, '0')}`, title: z.Title, category: z.Kategorie ?? '', color: z.Farbe ?? '', foundLocation: z.Fundort ?? '', foundDate,
      description: z.Beschreibung ?? '', photo: anhang?.ServerRelativeUrl ?? null, status: z.Fundstatus || 'entwurf',
    }
  })
  if (db.team) {
    const privat = new Map((await sp.alle(PRIVAT, '$select=Id,Title,Merkmal')).map(z => [z.Title, z]))
    for (const item of items) {
      const z = privat.get(String(item.id))
      item.geheim = z?.Merkmal || ''
      item.pruefId = z?.Id
    }
  }
  geladenUm = Date.now()
  setze({ zustand: 'bereit', fehler: '', items })
}
// Beim Blättern nachladen, aber nicht bei jedem Klick
export async function auffrischen() {
  if (db.zustand !== 'bereit' || Date.now() - geladenUm < 20000) return
  geladenUm = Date.now()
  try { await laden() } catch { /* alter Stand bleibt sichtbar */ }
}

const felder = (d) => ({ Title: d.title.trim(), Kategorie: d.category, Farbe: d.color, Fundort: d.foundLocation, Funddatum: d.foundDate, Beschreibung: d.description.trim() })
async function fotoSpeichern(id, foto) {
  const alte = (await sp.lesen(`${sp.liste(LISTE)}/items(${id})/AttachmentFiles?$select=FileName`)).value
  if (foto) await sp.anhaengen(LISTE, id, `foto-${Date.now()}.jpg`, foto.blob)
  for (const a of alte) await sp.anhangLoeschen(LISTE, id, a.FileName)
}

async function merkmalSpeichern(id, daten, alt) {
  const Merkmal = daten.geheim?.trim()
  if (!Merkmal) throw Error('Bitte ein geheimes Merkmal angeben.')
  if (alt?.pruefId) await sp.setze(PRIVAT, alt.pruefId, { Merkmal })
  else await sp.neu(PRIVAT, { Title: String(id), Merkmal })
}

// photo: null = keins, { blob, url } = neu aufgenommen, Text = schon gespeichert
export async function fundAnlegen(daten) {
  if (!daten.geheim?.trim()) throw Error('Bitte ein geheimes Merkmal angeben.')
  // Erst als "entwurf" anlegen. Für alle sichtbar wird der Fund, wenn das Foto sicher gespeichert ist.
  const z = await sp.neu(LISTE, { ...felder(daten), Fundstatus: 'entwurf' })
  if (daten.photo) {
    try { await fotoSpeichern(z.Id, daten.photo) } catch (e) {
      try { await sp.papierkorb(LISTE, z.Id) } catch { /* bleibt als "Unvollständig" in der Verwaltung */ }
      throw Error(`Das Foto ließ sich nicht hochladen. Bitte noch einmal speichern. (${e.message})`)
    }
  }
  await merkmalSpeichern(z.Id, daten)
  await sp.setze(LISTE, z.Id, { Fundstatus: 'verfuegbar' })
  await laden()
  return finde(z.Id)
}
export async function fundAendern(id, daten) {
  if (!daten.geheim?.trim()) throw Error('Bitte ein geheimes Merkmal angeben.')
  const alt = finde(id)
  await merkmalSpeichern(id, daten, alt)
  if (daten.photo === null ? alt?.photo : daten.photo.blob) await fotoSpeichern(id, daten.photo)
  await sp.setze(LISTE, id, { ...felder(daten), ...(alt?.status === 'entwurf' ? { Fundstatus: 'verfuegbar' } : {}) })
  await laden()
}
export async function setzeStatus(id, status, geprueft) {
  if (status === 'abgeholt' && (!db.team || !geprueft)) throw Error('Bitte zuerst das Eigentum prüfen.')
  await sp.setze(LISTE, id, { Fundstatus: status })
  await laden()
}
export async function fundLoeschen(id) {
  const privat = finde(id)?.pruefId
  await sp.papierkorb(LISTE, id)
  if (privat) await sp.papierkorb(PRIVAT, privat)
  await laden()
}
