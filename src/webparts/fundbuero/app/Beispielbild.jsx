// Beispielbilder für Fundstücke ohne Foto.
// Das Motiv kommt aus Titel und Kategorie. Alle Motive sind petrol eingefärbt, damit sie keine falsche Farbe zeigen.
// Die echte Farbe steht als Farbfeld daneben.

import { BEISPIEL } from './bilder'

const FARBWERT = {
  Schwarz: '#2b3038', Weiß: '#ffffff', Grau: '#8d939b', Blau: '#2f6fc0', Dunkelblau: '#1f3560', Hellblau: '#8cc0e8', Rot: '#cf3a34', Pink: '#e583a6', Lila: '#7a56a8',
  Grün: '#3d8f55', Gelb: '#f0c22e', Orange: '#e87f2c', Braun: '#8a5a38', Beige: '#dcc7a0', Silber: '#c3cad1', Gold: '#d3a638', Bunt: 'conic-gradient(#cf3a34, #f0c22e, #3d8f55, #2f6fc0, #cf3a34)',
}
const REGELN = [
  [/brotdose|lunchbox|brotbox/, 'brotdose'], [/flasche|becher/, 'flasche'], [/rechner/, 'rechner'], [/ohrh|airpod|kabellos|in-ear|earbud/, 'ohrhoerer'], [/kopfh|headset/, 'kopfhoerer'],
  [/handy|smartphone|iphone|tablet|ipad/, 'handy'], [/jacke|mantel|weste|parka/, 'jacke'], [/hoodie|pulli|pullover|sweat/, 'hoodie'], [/mütze|beanie|kappe|cap\b/, 'muetze'], [/shirt|trikot|hemd|bluse/, 'shirt'],
  [/schlüssel/, 'schluessel'], [/mäppchen|etui.*stift|federtasche/, 'maeppchen'], [/rucksack|ranzen|schultasche/, 'rucksack'], [/börse|geldbeutel|portemonnaie|ausweis/, 'boerse'],
  [/heft|buch|ordner|mappe|block/, 'heft'], [/brille|etui/, 'brille'], [/schuh|sneaker/, 'schuh'], [/beutel|tasche/, 'beutel'], [/\bring\b|kette|armband/, 'schmuck'],
]
const STANDARD = { Kleidung: 'hoodie', Elektronik: 'handy', Schulmaterial: 'maeppchen', 'Trinkflasche / Brotdose': 'flasche', Schlüssel: 'schluessel', 'Geldbörse / Ausweis': 'boerse', 'Schmuck / Accessoires': 'schmuck', Sportzeug: 'beutel', Brille: 'brille' }

export default function Beispielbild({ item, klein }) {
  const titel = item.title.toLowerCase()
  const motiv = REGELN.find(([r]) => r.test(titel))?.[1] ?? STANDARD[item.category] ?? 'karton'
  return (
    <>
      <img src={BEISPIEL[motiv]} alt={`Beispielbild, nicht der echte Gegenstand: ${item.title}`} loading="lazy" />
      {!klein && <span className="beispiel">{item.color && <i style={{ background: FARBWERT[item.color] }} />}Beispielbild{item.color && `, Farbe: ${item.color}`}</span>}
    </>
  )
}
