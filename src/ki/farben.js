// Farbanteile eines Fotos: Jeder Bildpunkt zählt zu den nächstliegenden Farbnamen, die Bildmitte zählt mehr als der Rand.
const NAMEN = [[20, 20, 22], [245, 245, 245], [128, 128, 130], [40, 90, 190], [25, 35, 80], [140, 190, 230], [200, 30, 35], [240, 130, 175], [120, 60, 150], [50, 130, 60], [245, 210, 50], [240, 125, 30], [110, 70, 40], [215, 195, 160], [185, 188, 192], [200, 160, 70]]
function lab(r, g, b) {
  const l = (x) => { x /= 255; return x > 0.04045 ? ((x + 0.055) / 1.055) ** 2.4 : x / 12.92 }, R = l(r), G = l(g), B = l(b), f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047), y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}
const LAB = NAMEN.map((n) => lab(...n))
export const ANZAHL = NAMEN.length * 2 + 8
// rgba: quadratisches Bild mit s x s Punkten
export function farbMerkmal(rgba, s) {
  const n = NAMEN.length, y = new Float32Array(ANZAHL), summe = [0, 0], schritt = Math.max(1, Math.floor(s / 64)), m = [0, 0, 0, 0, 0, 0]
  for (let i = schritt >> 1; i < s; i += schritt) for (let j = schritt >> 1; j < s; j += schritt) {
    const o = (i * s + j) * 4, c = lab(rgba[o], rgba[o + 1], rgba[o + 2]), dx = (j / s - 0.5) * 2, dy = (i / s - 0.5) * 2, r = dx * dx + dy * dy, w = [Math.exp(-r * 4), r > 0.8 ? 1 : 0]
    const e = LAB.map((q) => Math.exp(-((c[0] - q[0]) ** 2 * 0.6 + (c[1] - q[1]) ** 2 + (c[2] - q[2]) ** 2) / 500)), z = e.reduce((a, b) => a + b, 1e-6)
    for (let k = 0; k < 2; k++) { summe[k] += w[k]; for (let q = 0; q < n; q++) y[k * n + q] += w[k] * e[q] / z }
    for (let q = 0; q < 3; q++) { m[q] += w[0] * c[q]; m[q + 3] += w[0] * c[q] * c[q] }
  }
  for (let k = 0; k < 2; k++) for (let q = 0; q < n; q++) y[k * n + q] = Math.sqrt(y[k * n + q] / summe[k])
  for (let q = 0; q < 3; q++) { const a = m[q] / summe[0]; y[2 * n + q] = a / 100; y[2 * n + 3 + q] = Math.sqrt(Math.max(0, m[q + 3] / summe[0] - a * a)) / 50 }
  y[2 * n + 6] = Math.hypot(y[2 * n + 1], y[2 * n + 2]); y[2 * n + 7] = 1
  return y
}
