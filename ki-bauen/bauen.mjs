// Packt das Modell TinyCLIP-ViT-40M-32 (Microsoft, MIT) und die Wörter aus woerter.mjs in Dateien für das Webpart.
// Nur nötig, wenn sich woerter.mjs ändert. Vorher in diesem Ordner:
//   npm install
//   config.json, model.safetensors und tokenizer.json von huggingface.co/wkcn/TinyCLIP-ViT-40M-32-Text-19M-LAION400M nach ./modell laden
import fs from 'node:fs'
import { lade } from './modell.mjs'
import { DINGE, FARBEN } from './woerter.mjs'
import { laenge1 } from '../src/webparts/fundbuero/app/ki/netz.js'

const ZIEL = '../src/webparts/fundbuero/app/ki/', G = 32, TEIL = 3_750_000
const M = lade(process.argv[2] ?? 'modell'), stuecke = [], plan = {}
let ende = 0
const dazu = (feld) => { while (ende % 4) { stuecke.push(Buffer.alloc(1)); ende++ } const ab = ende, b = Buffer.from(feld.buffer, feld.byteOffset, feld.byteLength); stuecke.push(b); ende += b.length; return [ab, feld.length] }

for (const [k, { shape }] of Object.entries(M.h)) {
  if (!/^vision_model|^visual_projection/.test(k) || /position_ids/.test(k)) continue
  const w = M.g(k)
  if (shape.length < 2 || /position_embedding/.test(k)) { plan[k] = { w: dazu(w) }; continue }
  const n = w.length / G, masse = new Float64Array(n), q = new Uint8Array(w.length / 2), s = new Int16Array(n)
  for (let g = 0; g < n; g++) { let m = 0; for (let i = g * G; i < (g + 1) * G; i++) if (Math.abs(w[i]) > Math.abs(m)) m = w[i]; masse[g] = -m / 8 }
  const f = masse.reduce((a, b) => Math.max(a, Math.abs(b)), 0) / 32767
  for (let g = 0; g < n; g++) {
    s[g] = Math.round(masse[g] / f)
    for (let i = g * G; i < (g + 1) * G; i++) { const z = s[g] ? Math.max(-8, Math.min(7, Math.round(w[i] / (s[g] * f)))) + 8 : 8; q[i >> 1] |= z << (i % 2 * 4) }
  }
  plan[k] = { q: dazu(q), s: dazu(s), f }
}
// Textvektoren mit 8 Bit: erst alle Dinge, dann je Ding alle Farben
const achtBit = (v) => { const m = v.reduce((a, x) => Math.max(a, Math.abs(x)), 0); return [Int8Array.from(v, (x) => Math.round(x / m * 127)), m / 127] }
const vektoren = [], masse = []
const merke = (v) => { const [a, m] = achtBit(v); vektoren.push(...a); masse.push(m) }
for (const [, , , p] of DINGE) {
  const summe = new Float32Array(512)
  for (const q of p) for (const s of [`a photo of a ${q}`, `a ${q} lying on a table`]) (await M.text(s)).forEach((x, i) => { summe[i] += x })
  merke(laenge1(summe))
}
for (const [, , , p] of DINGE) for (const e of Object.values(FARBEN)) merke(await M.text(`a photo of a ${e} ${p[0]}`))
plan.worte = { w: dazu(Int8Array.from(vektoren)), m: dazu(Float32Array.from(masse)) }

const alles = Buffer.concat(stuecke), teile = Math.ceil(alles.length / TEIL)
for (let t = 0; t < teile; t++) fs.writeFileSync(`${ZIEL}teil${t + 1}.js`, `export default '${alles.subarray(t * TEIL, (t + 1) * TEIL).toString('base64')}'\n`)
fs.writeFileSync(`${ZIEL}plan.js`, `// Erzeugt von ki-bauen/bauen.mjs, nicht von Hand ändern.
// Modell: TinyCLIP-ViT-40M-32-Text-19M-LAION400M, Copyright (c) Microsoft Corporation, MIT-Lizenz (ki-bauen/LIZENZ-TinyCLIP.txt)
export const BYTES = ${alles.length}
export const NETZ = ${JSON.stringify(M.V)}
export const DINGE = ${JSON.stringify(DINGE.map((d) => d.slice(0, 3)))}
export const FARBNAMEN = ${JSON.stringify(Object.keys(FARBEN))}
export const PLAN = ${JSON.stringify(plan)}
export const TEILE = [${Array.from({ length: teile }, (_, t) => `\n  () => import(/* webpackChunkName: 'ki-${t + 1}' */ './teil${t + 1}'),`).join('')}
]
`)
console.log(teile, 'Teile,', (alles.length / 1e6).toFixed(1), 'MB')
