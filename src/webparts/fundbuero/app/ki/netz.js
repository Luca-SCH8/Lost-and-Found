// Rechnet ein kleines Bilderkennungsnetz (Vision Transformer) in reinem JavaScript.
// Kein WebAssembly, kein Worker, kein eval: So läuft es auch mit den strengen Sicherheitsregeln von SharePoint.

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
  if (!w.q) { for (let i = 0; i < zeile.length; i++) zeile[i] = w[ab + i]; return }
  for (let i = 0; i < zeile.length; i += 2) {
    const s = w.s[(ab + i) >> 5] * w.f, b = w.q[(ab + i) >> 1]
    zeile[i] = ((b & 15) - 8) * s
    zeile[i + 1] = ((b >> 4) - 8) * s
  }
}
// x: T Zeilen mit "ein" Werten, w: "aus" Zeilen mit "ein" Werten
function linear(x, T, w, b, ein, aus) {
  const y = new Float32Array(T * aus), zeile = new Float32Array(ein)
  for (let o = 0; o < aus; o++) {
    const v = b ? b[o] : 0
    auspacken(w, o * ein, zeile)
    for (let t = 0; t < T; t++) y[t * aus + o] = skalar(x, t * ein, zeile, 0, ein) + v
  }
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
    const s = 1 / Math.sqrt(v / D + 1e-5)
    for (let i = 0; i < D; i++) y[o + i] = (x[o + i] - m) * s * g[i] + b[i]
  }
  return y
}
function gelu(x) {
  for (let i = 0; i < x.length; i++) {
    const v = x[i], z = Math.abs(v) * Math.SQRT1_2, t = 1 / (1 + 0.3275911 * z)
    const e = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z)
    x[i] = 0.5 * v * (1 + (v < 0 ? -e : e))
  }
}
function aufmerksamkeit(x, T, D, K, g, p, kausal) {
  const q = linear(x, T, g(p + 'q_proj.weight'), g(p + 'q_proj.bias'), D, D), k = linear(x, T, g(p + 'k_proj.weight'), g(p + 'k_proj.bias'), D, D), v = linear(x, T, g(p + 'v_proj.weight'), g(p + 'v_proj.bias'), D, D)
  const y = new Float32Array(T * D), d = D / K, f = 1 / Math.sqrt(d), a = new Float32Array(T)
  for (let h = 0; h < K; h++) for (let t = 0; t < T; t++) {
    const n = kausal ? t + 1 : T
    let max = -Infinity, sum = 0
    for (let s = 0; s < n; s++) { a[s] = skalar(q, t * D + h * d, k, s * D + h * d, d) * f; if (a[s] > max) max = a[s] }
    for (let s = 0; s < n; s++) { a[s] = Math.exp(a[s] - max); sum += a[s] }
    const yo = t * D + h * d
    for (let s = 0; s < n; s++) { const w = a[s] / sum, vo = s * D + h * d; for (let i = 0; i < d; i++) y[yo + i] += w * v[vo + i] }
  }
  return linear(y, T, g(p + 'out_proj.weight'), g(p + 'out_proj.bias'), D, D)
}
// Nach jeder Schicht kurz Luft lassen, damit die Seite bedienbar bleibt
const pause = () => new Promise((r) => setTimeout(r, 0))
export async function schichten(x, T, D, K, n, g, p, kausal) {
  for (let l = 0; l < n; l++) {
    const q = `${p}encoder.layers.${l}.`
    const a = aufmerksamkeit(norm(x, T, D, g(q + 'layer_norm1.weight'), g(q + 'layer_norm1.bias')), T, D, K, g, q + 'self_attn.', kausal)
    for (let i = 0; i < x.length; i++) x[i] += a[i]
    await pause()
    const h = linear(norm(x, T, D, g(q + 'layer_norm2.weight'), g(q + 'layer_norm2.bias')), T, g(q + 'mlp.fc1.weight'), g(q + 'mlp.fc1.bias'), D, 4 * D)
    gelu(h)
    const m = linear(h, T, g(q + 'mlp.fc2.weight'), g(q + 'mlp.fc2.bias'), 4 * D, D)
    for (let i = 0; i < x.length; i++) x[i] += m[i]
    await pause()
  }
  return x
}
export function laenge1(v) { const s = 1 / Math.sqrt(skalar(v, 0, v, 0, v.length)); return v.map((x) => x * s) }

const MITTEL = [0.48145466, 0.4578275, 0.40821073], STREUUNG = [0.26862954, 0.26130258, 0.27577711]
// rgba: 224 x 224 Bildpunkte. Ergebnis: 512 Zahlen, die den Bildinhalt beschreiben
export async function bildVektor(rgba, g, { D, K, n, P }) {
  const R = 224 / P, T = R * R + 1, x = new Float32Array(T * D), w = g('vision_model.embeddings.patch_embedding.weight'), pos = g('vision_model.embeddings.position_embedding.weight')
  x.set(g('vision_model.embeddings.class_embedding'))
  const E = 3 * P * P, stuecke = new Float32Array(R * R * E)
  for (let r = 0; r < R; r++) for (let c = 0; c < R; c++) {
    for (let f = 0, i = (r * R + c) * E; f < 3; f++) for (let a = 0; a < P; a++) for (let b = 0; b < P; b++, i++) stuecke[i] = (rgba[((r * P + a) * 224 + c * P + b) * 4 + f] / 255 - MITTEL[f]) / STREUUNG[f]
  }
  x.set(linear(stuecke, R * R, w, null, E, D), D)
  for (let i = 0; i < x.length; i++) x[i] += pos[i]
  const y = await schichten(norm(x, T, D, g('vision_model.pre_layrnorm.weight'), g('vision_model.pre_layrnorm.bias')), T, D, K, n, g, 'vision_model.', false)
  return laenge1(linear(norm(y.slice(0, D), 1, D, g('vision_model.post_layernorm.weight'), g('vision_model.post_layernorm.bias')), 1, g('visual_projection.weight'), null, D, 512))
}
