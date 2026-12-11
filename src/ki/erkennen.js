// Erkennt auf dem Gerät, was auf einem Foto zu sehen ist. Das Foto wird dafür nirgendwohin geschickt.
import { bildVektor } from './netz.js'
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
  for (const [k, p] of Object.entries(PLAN)) netz[k] = p.q ? { q: als(Uint8Array, p.q), s: als(Int16Array, p.s), f: p.f } : p.m ? { w: als(Int8Array, p.w), m: als(Float32Array, p.m) } : als(Float32Array, p.w)
  return netz
}

async function bildpunkte(blob) {
  const bild = await createImageBitmap(blob), k = Math.min(bild.width, bild.height)
  // In zwei Schritten verkleinern, sonst werden feine Muster zu Rauschen
  let von = bild, x = (bild.width - k) / 2, y = (bild.height - k) / 2, s = k
  for (const z of k > 448 ? [448, 224] : [224]) {
    const c = document.createElement('canvas')
    c.width = c.height = z
    const g = c.getContext('2d', { willReadFrequently: true })
    g.imageSmoothingQuality = 'high'
    g.drawImage(von, x, y, s, s, 0, 0, z, z)
    von = c; x = 0; y = 0; s = z
  }
  bild.close?.()
  return von.getContext('2d').getImageData(0, 0, 224, 224).data
}

const FARBE_AB = 0.35 // darunter lieber keine Farbe nennen
function rangliste(bild, worte, ab, n) {
  const punkte = Array.from({ length: n }, (_, i) => {
    let s = 0
    for (let k = 0, o = (ab + i) * 512; k < 512; k++) s += bild[k] * worte.w[o + k]
    return s * worte.m[ab + i] * 100
  })
  const max = Math.max(...punkte), e = punkte.map((p) => Math.exp(p - max)), summe = e.reduce((a, b) => a + b)
  return e.map((x, i) => [i, x / summe]).sort((a, b) => b[1] - a[1])
}
// Ergebnis: die drei wahrscheinlichsten Dinge, das beste zuerst
export async function erkennen(blob) {
  const netz = await vorbereiten()
  const v = await bildVektor(await bildpunkte(blob), (k) => netz[k], NETZ)
  return rangliste(v, netz.worte, 0, DINGE.length).slice(0, 3).map(([i, anteil]) => {
    const [f, sicher] = rangliste(v, netz.worte, DINGE.length + i * FARBNAMEN.length, FARBNAMEN.length)[0]
    return { name: DINGE[i][0], category: DINGE[i][2], color: sicher >= FARBE_AB ? FARBNAMEN[f] : '', anteil, farbeBeste: FARBNAMEN[f], farbeAnteil: sicher }
  })
}
