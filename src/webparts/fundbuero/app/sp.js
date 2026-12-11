// Kleine Hülle um die REST-Schnittstelle von SharePoint.
// "holen" kommt vom Webpart (SPHttpClient, kümmert sich um Anmeldung und Request Digest) oder im Test von einer Nachbildung.

const JSON_KOPF = { Accept: 'application/json;odata=nometadata', 'Content-Type': 'application/json;odata=nometadata', 'odata-version': '' }

export class SpFehler extends Error {
  constructor(status, text) {
    super(text)
    this.status = status
  }
}

async function pruefe(antwort) {
  if (antwort.ok) return antwort
  let text = ''
  try {
    const j = await antwort.json()
    const m = (j['odata.error'] ?? j.error)?.message
    text = (typeof m === 'string' ? m : m?.value) ?? ''
  } catch { /* keine JSON-Antwort */ }
  if (antwort.status === 403 || antwort.status === 401) throw new SpFehler(antwort.status, 'Für diese Aktion fehlt dir in SharePoint die Berechtigung.')
  if (antwort.status === 429 || antwort.status === 503) throw new SpFehler(antwort.status, 'SharePoint ist gerade überlastet. Versuche es in einer Minute noch einmal.')
  throw new SpFehler(antwort.status, text || `SharePoint meldet einen Fehler (${antwort.status}).`)
}
const inhalt = async (antwort) => {
  if (antwort.status === 204) return null
  const t = await antwort.text()
  return t ? JSON.parse(t) : null
}

export const text = (s) => `'${encodeURIComponent(String(s).replace(/'/g, "''"))}'`

export function verbinde(holen) {
  const lesen = async (pfad) => inhalt(await pruefe(await holen(`_api/web/${pfad}`, { method: 'GET', headers: JSON_KOPF })))
  const senden = async (pfad, daten, kopf = {}) => inhalt(await pruefe(await holen(`_api/web/${pfad}`, { method: 'POST', headers: { ...JSON_KOPF, ...kopf }, body: daten === undefined ? undefined : JSON.stringify(daten) })))
  const liste = (name) => `lists/getbytitle(${text(name)})`
  return {
    lesen,
    senden,
    liste,
    // Gibt null zurück, wenn es das Gesuchte nicht gibt
    vielleicht: async (pfad) => {
      try { return await lesen(pfad) } catch (e) { if (e.status === 404) return null; throw e }
    },
    aendern: (pfad, daten) => senden(pfad, daten, { 'X-HTTP-Method': 'MERGE', 'IF-MATCH': '*' }),
    // Alle Einträge, auch wenn es mehr als eine Seite ist
    alle: async (name, abfrage) => {
      const werte = []
      let pfad = `_api/web/${liste(name)}/items?$top=2000&${abfrage}`
      while (pfad) {
        const seite = await inhalt(await pruefe(await holen(pfad, { method: 'GET', headers: JSON_KOPF })))
        werte.push(...seite.value)
        pfad = seite['odata.nextLink'] ?? seite['@odata.nextLink']
      }
      return werte
    },
    neu: (name, daten) => senden(`${liste(name)}/items`, daten),
    setze: (name, id, daten) => senden(`${liste(name)}/items(${id})`, daten, { 'X-HTTP-Method': 'MERGE', 'IF-MATCH': '*' }),
    papierkorb: (name, id) => senden(`${liste(name)}/items(${id})/recycle()`),
    anhaengen: async (name, id, datei, blob) => inhalt(await pruefe(await holen(`_api/web/${liste(name)}/items(${id})/AttachmentFiles/add(FileName=${text(datei)})`, { method: 'POST', headers: { Accept: JSON_KOPF.Accept, 'odata-version': '' }, body: blob }))),
    anhangLoeschen: (name, id, datei) => senden(`${liste(name)}/items(${id})/AttachmentFiles/getByFileName(${text(datei)})`, undefined, { 'X-HTTP-Method': 'DELETE', 'IF-MATCH': '*' }),
  }
}
