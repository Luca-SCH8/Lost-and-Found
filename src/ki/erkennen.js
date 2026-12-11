// Erkennt auf dem Gerät, was auf einem Foto zu sehen ist. Das Foto wird dafür nirgendwohin geschickt.
import { bildVektor, SEITE } from './netz.js'
import { farbMerkmal } from './farben.js'
import { BYTES, DINGE, FARBNAMEN, NETZ, PLAN, TEILE } from './plan.js'

const ADJEKTIV = { Lila: 'lilafarben', Orange: 'orangefarben', Beige: 'beigefarben', Silber: 'silbern', Gold: 'golden' }
const ENDUNG = { m: 'er', f: 'e', n: 'es', p: 'e' }
// "Jacke" + "Blau" = "Blaue Jacke"
export function bezeichnung(name, farbe) {
  const ding = DINGE.find((d) => d[0] === name)
  if (!farbe || !ding) return name
  const a = (ADJEKTIV[farbe] ?? farbe.toLowerCase()) + ENDUNG[ding[1]]
  return `${a[0].toUpperCase()}${a.slice(1)} ${name}`
}

// Als normales Skript geladen, nicht als Modul: So klappt es auch, wenn die Seite per Doppelklick geöffnet wird.
const teilLaden = (nr) => new Promise((ja, nein) => {
  let inhalt = ''
  const skript = document.createElement('script')
  window.avhKi = (t) => { inhalt = t }
  skript.src = `./ki/teil${nr}.js`
  skript.onload = () => { skript.remove(); if (inhalt) ja(inhalt); else nein(Error('Modell unvollständig')) }
  skript.onerror = () => { skript.remove(); nein(Error('Modell nicht gefunden')) }
  document.head.append(skript)
})

let modell = null
export function vorbereiten() {
  modell ??= laden().catch((e) => { modell = null; throw e })
  return modell
}
async function laden() {
  const alles = new Uint8Array(BYTES)
  let ab = 0
  for (let nr = 1; nr <= TEILE; nr++) { // nacheinander, das spart Arbeitsspeicher
    const roh = atob(await teilLaden(nr))
    for (let i = 0; i < roh.length; i++) alles[ab + i] = roh.charCodeAt(i)
    ab += roh.length
  }
  if (ab !== BYTES) throw Error('Modell unvollständig')
  const als = (Art, [o, n]) => new Art(alles.buffer, o, n)
  const netz = {}
  const gepackt = (p) => ({ q: als(Uint8Array, p.q), s: als(Int16Array, p.s), f: p.f, fein: p.fein && gepackt(p.fein) })
  for (const [k, p] of Object.entries(PLAN)) netz[k] = p.q ? gepackt(p) : als(Float32Array, p.w)
  return netz
}

// Das ganze Foto auf ein kleines Quadrat bringen. In Schritten verkleinern, sonst werden feine Muster zu Rauschen
async function bildpunkte(blob) {
  const bild = await createImageBitmap(blob)
  let von = bild, b = bild.width, h = bild.height, fertig = false
  while (!fertig) {
    const c = document.createElement('canvas')
    c.width = b > 2 * SEITE ? Math.ceil(b / 2) : SEITE
    c.height = h > 2 * SEITE ? Math.ceil(h / 2) : SEITE
    const g = c.getContext('2d', { willReadFrequently: true })
    g.imageSmoothingQuality = 'high'
    g.drawImage(von, 0, 0, b, h, 0, 0, c.width, c.height)
    fertig = c.width === SEITE && c.height === SEITE
    von = c; b = c.width; h = c.height
  }
  bild.close?.()
  return von.getContext('2d').getImageData(0, 0, SEITE, SEITE).data
}

const FARBE_AB = 0.2 // darunter lieber keine Farbe nennen
// Vergleicht die Merkmale des Fotos mit jeder gelernten Zeile, das Wahrscheinlichste zuerst
function rangliste(merkmale, gewichte) {
  const n = merkmale.length, punkte = Array.from({ length: gewichte.length / n }, (_, i) => {
    let s = 0
    for (let k = 0; k < n; k++) s += merkmale[k] * gewichte[i * n + k]
    return s * 60
  })
  const max = Math.max(...punkte), e = punkte.map((p) => Math.exp(p - max)), summe = e.reduce((a, b) => a + b)
  return e.map((x, i) => [i, x / summe]).sort((a, b) => b[1] - a[1])
}
// Ergebnis: die drei wahrscheinlichsten Dinge, das beste zuerst
export async function erkennen(blob) {
  const netz = await vorbereiten(), punkte = await bildpunkte(blob)
  const v = await bildVektor(punkte, (k) => netz[k], NETZ)
  const [f, sicher] = rangliste([...v, ...farbMerkmal(punkte, SEITE)], netz.farben)[0]
  return rangliste(v, netz.dinge).slice(0, 3).map(([i, anteil]) => ({ name: DINGE[i][0], category: DINGE[i][2], color: sicher >= FARBE_AB ? FARBNAMEN[f] : '', anteil, farbeBeste: FARBNAMEN[f], farbeAnteil: sicher }))
}
