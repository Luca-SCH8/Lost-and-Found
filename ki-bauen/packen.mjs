// 4 Bit je Zahl in Gruppen zu 32. Für jede Gruppe wird der Maßstab gesucht, der den kleinsten Fehler macht.
export function packe(w, bits = 4) {
  const G = 32, n = w.length / G, masse = new Float64Array(n), q = new Uint8Array(w.length / 2), s = new Int16Array(n), U = 2 ** (bits - 1)
  for (let g = 0; g < n; g++) {
    const v = w.subarray(g * G, (g + 1) * G); let m = 0, best = Infinity; for (const x of v) if (Math.abs(x) > Math.abs(m)) m = x
    for (let k = 0.6; k <= 1.16; k += 0.04) for (const vz of [1, -1]) { const a = vz * -m / U * k; if (!a) continue; let f = 0; for (const x of v) { const z = Math.max(-U, Math.min(U - 1, Math.round(x / a))); f += (x - z * a) ** 2 } if (f < best) { best = f; masse[g] = a } }
  }
  const f = masse.reduce((a, b) => Math.max(a, Math.abs(b)), 0) / 32767
  for (let g = 0; g < n; g++) { s[g] = Math.round(masse[g] / f); for (let i = g * G; i < (g + 1) * G; i++) q[i >> 1] |= ((s[g] ? Math.max(-U, Math.min(U - 1, Math.round(w[i] / (s[g] * f)))) : 0) + 8) << (i % 2 * 4) }
  return { q, s, f }
}

export const entpacke = ({ q, s, f }) => Float32Array.from({ length: q.length * 2 }, (_, i) => (((q[i >> 1] >> (i % 2 * 4)) & 15) - 8) * s[i >> 5] * f)
// Doppelt so genau: der Rest, der beim ersten Runden übrig bleibt, wird noch einmal gepackt
export function packeFein(w) {
  const a = packe(w), g = entpacke(a)
  return { ...a, fein: packe(w.map((x, i) => x - g[i])) }
}
export const EMPFINDLICH = /patch_embedding|encoder\.layers\.0\./
