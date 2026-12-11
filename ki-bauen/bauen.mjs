// Packt das Modell SigLIP 2 (Google, Apache 2.0), das Gelernte und die Wörter in Dateien für das Webpart.
// Nur nötig, wenn sich daran etwas ändert. In diesem Ordner:
//   npm install && node bauen.mjs [Ordner der Demo]
// Beim ersten Mal wird der Bildteil des Modells (372 MB) von huggingface.co nach ./modell geladen.
import fs from 'node:fs'
import { packe, packeFein, EMPFINDLICH } from './packen.mjs'
import { DINGE, FARBEN } from './woerter.mjs'

const ZIEL = '../src/webparts/fundbuero/app/ki/', DEMO = process.argv[2], TEIL = 3_750_000, QUELLE = 'https://huggingface.co/google/siglip2-base-patch16-256/resolve/main/model.safetensors'
if (!fs.existsSync('modell/vision.json')) {
  const hole = async (a, b) => { const r = await fetch(QUELLE, { headers: { Range: `bytes=${a}-${b}` } }); if (r.status !== 206) throw Error('Modell nicht erreichbar: ' + r.status); return Buffer.from(await r.arrayBuffer()) }
  const n = Number((await hole(0, 7)).readBigUInt64LE()), v = Object.entries(JSON.parse((await hole(8, 7 + n)).toString())).filter(([k]) => k.startsWith('vision_model'))
  const a = Math.min(...v.map(([, x]) => x.data_offsets[0])), b = Math.max(...v.map(([, x]) => x.data_offsets[1])), teile = []
  for (let i = a; i < b; i += 5e7) teile.push(await hole(8 + n + i, 7 + n + Math.min(b, i + 5e7)))
  fs.mkdirSync('modell', { recursive: true }); fs.writeFileSync('modell/vision.bin', Buffer.concat(teile))
  fs.writeFileSync('modell/vision.json', JSON.stringify(Object.fromEntries(v.map(([k, x]) => [k, { shape: x.shape, ab: x.data_offsets[0] - a, bis: x.data_offsets[1] - a }]))))
}
// gelernt.json: zwei kleine Schichten für Dinge und Farben und Grundwerte, die den Rundungsfehler beim Packen ausgleichen.
// Gelernt mit offenen Fotosammlungen: Open Images, Visual Genome, LVIS/COCO und Openverse.
const gelernt = JSON.parse(fs.readFileSync('gelernt.json')), zahlen = (t) => new Float32Array(new Uint8Array(Buffer.from(t, 'base64')).buffer)
const H = JSON.parse(fs.readFileSync('modell/vision.json')), B = new Uint8Array(fs.readFileSync('modell/vision.bin')).buffer, stuecke = [], plan = {}
let ende = 0
const dazu = (feld) => { while (ende % 4) { stuecke.push(Buffer.alloc(1)); ende++ } const ab = ende, b = Buffer.from(feld.buffer, feld.byteOffset, feld.byteLength); stuecke.push(b); ende += b.length; return [ab, feld.length] }
const eintrag = (p) => ({ q: dazu(p.q), s: dazu(p.s), f: p.f, ...(p.fein && { fein: eintrag(p.fein) }) })
for (const [name, h] of Object.entries(H)) {
  const k = name.replace('vision_model.', ''), w = new Float32Array(B, h.ab, (h.bis - h.ab) / 4)
  if (h.shape.length < 2 || /position|probe/.test(k)) plan[k] = { w: dazu(gelernt.bias[k] ? zahlen(gelernt.bias[k]) : w) }
  else plan[k] = eintrag(EMPFINDLICH.test(k) ? packeFein(w) : packe(w))
}
plan.dinge = { w: dazu(zahlen(gelernt.dinge)) }
plan.farben = { w: dazu(zahlen(gelernt.farben)) }

const alles = Buffer.concat(stuecke), teile = Math.ceil(alles.length / TEIL), text = (t) => alles.subarray(t * TEIL, (t + 1) * TEIL).toString('base64')
const kopf = `// Erzeugt von ki-bauen/bauen.mjs (Zweig sharepoint), nicht von Hand ändern.
// Modell: SigLIP 2 base patch16-256, Copyright Google, Apache-Lizenz 2.0, verkleinert und um zwei gelernte Schichten ergänzt
export const BYTES = ${alles.length}
export const NETZ = { D: 768, K: 12, n: 12, P: 16 }
export const DINGE = ${JSON.stringify(DINGE.map((d) => d.slice(0, 3)))}
export const FARBNAMEN = ${JSON.stringify(Object.keys(FARBEN))}
export const PLAN = ${JSON.stringify(plan)}
`
const leeren = (o) => { for (const f of fs.readdirSync(o)) if (/^teil\d+\.js$/.test(f)) fs.unlinkSync(o + f) }
leeren(ZIEL)
for (let t = 0; t < teile; t++) fs.writeFileSync(`${ZIEL}teil${t + 1}.js`, `export default '${text(t)}'\n`)
fs.writeFileSync(`${ZIEL}plan.js`, `${kopf}export const TEILE = [${Array.from({ length: teile }, (_, t) => `\n  () => import(/* webpackChunkName: 'ki-${t + 1}' */ './teil${t + 1}'),`).join('')}\n]\n`)
if (DEMO) {
  leeren(DEMO + '/public/ki/')
  for (let t = 0; t < teile; t++) fs.writeFileSync(`${DEMO}/public/ki/teil${t + 1}.js`, `window.avhKi('${text(t)}')\n`)
  fs.writeFileSync(`${DEMO}/src/ki/plan.js`, `${kopf}export const TEILE = ${teile}\n`)
  for (const f of ['netz', 'farben', 'turbo']) fs.writeFileSync(`${DEMO}/src/ki/${f}.js`, fs.readFileSync(`${ZIEL}${f}.js`, 'utf8').replace(/from '(\.\/\w+)'/g, "from '$1.js'"))
}
console.log(teile, 'Teile,', (alles.length / 1e6).toFixed(1), 'MB')
