import { normal, FARBEN } from './kern.js'

const gruppen = [
  ['sporthalle', 'turnhalle'], ['handy', 'smartphone', 'mobiltelefon'],
  ['hoodie', 'kapuzenpullover', 'kapuzenpulli'], ['pulli', 'pullover'],
  ['portemonnaie', 'geldboerse', 'geldbeutel'], ['maeppchen', 'federmappe', 'etui'],
  ['trinkflasche', 'wasserflasche', 'flasche'], ['brotdose', 'lunchbox', 'brotbox'],
  ['turnbeutel', 'sportbeutel'], ['rucksack', 'schulranzen']
]
const farben = FARBEN.map(normal)
const woerter = text => text.split(/[^\p{L}\d]+/u).map(normal).filter(Boolean)

function begriff(w) {
  const farbe = farben.find(f => w.startsWith(f) && /^(e|er|es|en|em)$/.test(w.slice(f.length)))
  const wort = farbe || w
  return { wort, alternativ: gruppen.find(g => g.includes(wort)) || [] }
}

function punkte({ wort, alternativ }, felder) {
  let beste = 0
  for (const [text, gewicht] of felder) {
    if (text.includes(wort)) beste = Math.max(beste, gewicht + 5)
    else if (alternativ.some(a => text.includes(a))) beste = Math.max(beste, gewicht)
    else if (wort.length >= 5 && wort.length <= 40 && !/\d/.test(wort)) {
      const limit = wort.length >= 8 ? 2 : 1
      if (woerter(text).some(w => Math.abs(w.length - wort.length) <= limit && abstand(w, wort) <= limit))
        beste = Math.max(beste, 1)
    }
  }
  return beste
}

export function suche(items, eingabe) {
  const frage = woerter(eingabe).filter(w => !['in','im','am','an','der','die','das','mit','auf','dem','den'].includes(w)).map(begriff)
  if (!frage.length) return items
  const nummer = normal(eingabe)
  return items.map(item => {
    if (normal(item.number) === nummer) return { item, wert: Infinity }
    const felder = [
      [item.title, 8], [item.color, 6], [item.foundLocation, 6],
      [normal(item.number), 8], [item.description, 3], [item.category?.includes('/') ? '' : item.category, 2]
    ].map(([text, gewicht]) => [String(text || '').toLowerCase().replace(/[äöüß]/g, normal), gewicht])
    const werte = frage.map(w => punkte(w, felder))
    return { item, wert: werte.every(Boolean) ? werte.reduce((a,b) => a+b, 0) : 0 }
  }).filter(t => t.wert).sort((a,b) => b.wert - a.wert).map(t => t.item)
}

// Levenshtein-Abstand: Wie viele Buchstaben muss man ändern? Fängt Tippfehler ab.
function abstand(a, b) {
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
