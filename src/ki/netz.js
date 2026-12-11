// Rechnet das Bilderkennungsnetz (Vision Transformer, SigLIP 2) auf dem Gerät.
// Wo der Browser WebAssembly erlaubt, hilft ein kleiner schneller Rechenkern (turbo). Sonst, etwa bei strengen
// Sicherheitsregeln in SharePoint oder auf alten iPads, läuft alles in reinem JavaScript: gleiches Ergebnis, nur langsamer.
import TURBO from './turbo.js'

// Plätze im Speicher des Rechenkerns: Eingabe X, Ergebnis Y, vier Gewichtszeilen Z (ausgepackt) und Q mit S (gepackt), Grundwerte B
const BLOCK = 64, GROSS = BLOCK * 3072 * 4, X = 0, Y = GROSS, Z = 2 * GROSS, Q = Z + 4 * 3072 * 4, S = Q + 4 * 1536, B = S + 4 * 96 * 4
let turbo
function kern() {
  if (turbo !== undefined) return turbo
  turbo = null
  try {
    const w = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(TURBO), (c) => c.charCodeAt(0)))).exports
    turbo = { aus: w.aus, mal: w.mal, f: new Float32Array(w.m.buffer), b: new Uint8Array(w.m.buffer) }
  } catch { /* nicht erlaubt oder zu alt: JavaScript rechnet */ }
  return turbo
}
export const ohneTurbo = () => { turbo = null } // zum Testen

function skalar(a, ao, b, bo, n) {
  let s0 = 0, s1 = 0, s2 = 0, s3 = 0, i = 0
  for (; i + 3 < n; i += 4) {
    s0 += a[ao + i] * b[bo + i]; s1 += a[ao + i + 1] * b[bo + i + 1]
    s2 += a[ao + i + 2] * b[bo + i + 2]; s3 += a[ao + i + 3] * b[bo + i + 3]
  }
  for (; i < n; i++) s0 += a[ao + i] * b[bo + i]
  return s0 + s1 + s2 + s3
}
// Gewichte liegen gepackt vor: 4 Bit je Zahl, dazu ein Maßstab für je 32 Zahlen. Ausgepackt wird immer nur eine Zeile.
function auspacken(w, ab, zeile) {
  for (let i = 0; i < zeile.length; i += 2) {
    const s = w.s[(ab + i) >> 5] * w.f, b = w.q[(ab + i) >> 1]
    zeile[i] = ((b & 15) - 8) * s
    zeile[i + 1] = ((b >> 4) - 8) * s
  }
}
// x: T Zeilen mit "ein" Werten, w: "aus" Zeilen mit "ein" Werten, ab der Zeile "von"
function linear(x, T, w, b, ein, aus, von = 0) {
  const y = einfach(x, T, w, b, ein, aus, von)
  // Empfindliche Gewichte sind genauer gespeichert: als Summe von zwei Packungen
  if (w.fein) einfach(x, T, w.fein, null, ein, aus, von).forEach((v, i) => { y[i] += v })
  return y
}
function einfach(x, T, w, b, ein, aus, von) {
  const t = kern(), y = new Float32Array(T * aus)
  if (t) {
    for (let a = 0; a < T; a += BLOCK) {
      const A = Math.min(BLOCK, T - a)
      t.f.set(x.subarray(a * ein, (a + A) * ein), X)
      for (let o = 0; o < aus; o += 4) {
        const r = (von + o) * ein
        t.b.set(w.q.subarray(r >> 1, (r >> 1) + 2 * ein), Q)
        for (let i = 0; i < ein >> 3; i++) t.f[(S >> 2) + i] = w.s[(r >> 5) + i] * w.f
        for (let i = 0; i < 4; i++) t.f[(B >> 2) + i] = b ? b[von + o + i] : 0
        t.aus(Q, S, Z, 4 * ein)
        t.mal(X, Z, Y + o * 4, A, ein, aus * 4, B)
      }
      y.set(t.f.subarray(Y >> 2, (Y >> 2) + A * aus), a * aus)
    }
    return y
  }
  // Ohne Rechenkern: vier Gewichtszeilen auf einmal, so wird jede Eingabezahl nur einmal gelesen
  const z = new Float32Array(4 * ein)
  for (let o = 0; o < aus; o += 4) {
    auspacken(w, (von + o) * ein, z)
    const b0 = b ? b[von + o] : 0, b1 = b ? b[von + o + 1] : 0, b2 = b ? b[von + o + 2] : 0, b3 = b ? b[von + o + 3] : 0
    for (let i = 0; i < T; i++) {
      let s0 = b0, s1 = b1, s2 = b2, s3 = b3
      for (let k = 0, xo = i * ein; k < ein; k++) {
        const v = x[xo + k]
        s0 += v * z[k]; s1 += v * z[ein + k]; s2 += v * z[2 * ein + k]; s3 += v * z[3 * ein + k]
      }
      const yo = i * aus + o
      y[yo] = s0; y[yo + 1] = s1; y[yo + 2] = s2; y[yo + 3] = s3
    }
  }
  return y
}
// A Zeilen von x mal m Zeilen von w, beide n lang und nicht gepackt
function produkt(x, A, w, m, n) {
  const t = kern()
  if (t) {
    t.f.set(x, X)
    t.f.fill(0, B >> 2, (B >> 2) + 4)
    for (let o = 0; o < m; o += 4) {
      t.f.set(w.subarray(o * n, (o + 4) * n), Z >> 2)
      t.mal(X, Z, Y + o * 4, A, n, m * 4, B)
    }
    return t.f.slice(Y >> 2, (Y >> 2) + A * m)
  }
  const y = new Float32Array(A * m)
  for (let i = 0; i < A; i++) for (let o = 0; o < m; o++) y[i * m + o] = skalar(x, i * n, w, o * n, n)
  return y
}
function norm(x, T, D, g, b) {
  const y = new Float32Array(x.length)
  for (let t = 0; t < T; t++) {
    const o = t * D
    let m = 0, v = 0
    for (let i = 0; i < D; i++) m += x[o + i]
    m /= D
    for (let i = 0; i < D; i++) v += (x[o + i] - m) ** 2
    const s = 1 / Math.sqrt(v / D + 1e-6)
    for (let i = 0; i < D; i++) y[o + i] = (x[o + i] - m) * s * g[i] + b[i]
  }
  return y
}
function gelu(x) {
  for (let i = 0; i < x.length; i++) { const v = x[i]; x[i] = 0.5 * v * (1 + Math.tanh(0.7978845608 * (v + 0.044715 * v * v * v))) }
}
// q: A Fragen, k und v: T Antworten. Jeder der K Köpfe rechnet für sich
function aufmerksamkeit(q, k, v, A, T, D, K) {
  const y = new Float32Array(A * D), d = D / K, f = 1 / Math.sqrt(d), fragen = new Float32Array(A * d), antworten = new Float32Array(T * d), werte = new Float32Array(d * T)
  for (let h = 0; h < K; h++) {
    for (let t = 0; t < A; t++) for (let i = 0; i < d; i++) fragen[t * d + i] = q[t * D + h * d + i] * f
    for (let s = 0; s < T; s++) for (let i = 0; i < d; i++) { antworten[s * d + i] = k[s * D + h * d + i]; werte[i * T + s] = v[s * D + h * d + i] }
    const a = produkt(fragen, A, antworten, T, d)
    for (let t = 0; t < A; t++) {
      let max = -Infinity, sum = 0
      for (let s = t * T; s < (t + 1) * T; s++) if (a[s] > max) max = a[s]
      for (let s = t * T; s < (t + 1) * T; s++) { a[s] = Math.exp(a[s] - max); sum += a[s] }
      for (let s = t * T; s < (t + 1) * T; s++) a[s] /= sum
    }
    const z = produkt(a, A, werte, d, T)
    for (let t = 0; t < A; t++) for (let i = 0; i < d; i++) y[t * D + h * d + i] = z[t * d + i]
  }
  return y
}
export function laenge1(v) { const s = 1 / Math.sqrt(skalar(v, 0, v, 0, v.length)); return v.map((x) => x * s) }

// Nach jeder Schicht kurz Luft lassen, damit die Seite bedienbar bleibt
const pause = () => new Promise((r) => setTimeout(r, 0))
// rgba: SEITE x SEITE Bildpunkte. Ergebnis: D Zahlen, die den Bildinhalt beschreiben
export const SEITE = 256
export async function bildVektor(rgba, g, { D, K, n, P }) {
  const R = SEITE / P, T = R * R, E = 3 * P * P, stuecke = new Float32Array(T * E)
  const voll = (x, A, p, ein, aus, von) => linear(x, A, g(p + 'weight'), g(p + 'bias'), ein, aus, von), glatt = (x, A, p) => norm(x, A, D, g(p + 'weight'), g(p + 'bias'))
  const plus = (x, y) => { for (let i = 0; i < x.length; i++) x[i] += y[i] }
  const mlp = (x, A, p) => { const h = voll(x, A, p + 'fc1.', D, 4 * D); gelu(h); return voll(h, A, p + 'fc2.', 4 * D, D) }
  for (let r = 0; r < R; r++) for (let c = 0; c < R; c++) {
    for (let f = 0, i = (r * R + c) * E; f < 3; f++) for (let a = 0; a < P; a++) for (let b = 0; b < P; b++, i++) stuecke[i] = rgba[((r * P + a) * SEITE + c * P + b) * 4 + f] / 127.5 - 1
  }
  const x = voll(stuecke, T, 'embeddings.patch_embedding.', E, D)
  plus(x, g('embeddings.position_embedding.weight'))
  for (let l = 0; l < n; l++) {
    const p = `encoder.layers.${l}.`, a = p + 'self_attn.', e = glatt(x, T, p + 'layer_norm1.')
    plus(x, voll(aufmerksamkeit(voll(e, T, a + 'q_proj.', D, D), voll(e, T, a + 'k_proj.', D, D), voll(e, T, a + 'v_proj.', D, D), T, T, D, K), T, a + 'out_proj.', D, D))
    await pause()
    plus(x, mlp(glatt(x, T, p + 'layer_norm2.'), T, p + 'mlp.'))
    await pause()
  }
  // Zum Schluss fasst eine gelernte Frage alle Bildstücke zu einem Vektor zusammen
  const e = glatt(x, T, 'post_layernorm.'), w = g('head.attention.in_proj_weight'), b = g('head.attention.in_proj_bias')
  const y = voll(aufmerksamkeit(linear(g('head.probe'), 1, w, b, D, D), linear(e, T, w, b, D, D, D), linear(e, T, w, b, D, D, 2 * D), 1, T, D, K), 1, 'head.attention.out_proj.', D, D)
  plus(y, mlp(glatt(y, 1, 'head.layernorm.'), 1, 'head.mlp.'))
  return laenge1(y)
}
