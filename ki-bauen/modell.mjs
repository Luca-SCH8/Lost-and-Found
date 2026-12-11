import fs from 'node:fs'
import sharp from 'sharp'
import { CLIPTokenizer } from '@huggingface/transformers'
import { bildVektor, schichten, laenge1 } from '../src/webparts/fundbuero/app/ki/netz.js'
export function lade(m) {
  const b = fs.readFileSync(m + '/model.safetensors'), n = Number(b.readBigUInt64LE(0)), h = JSON.parse(b.subarray(8, 8 + n)), c = JSON.parse(fs.readFileSync(m + '/config.json')), cache = {}
  const g = (k) => cache[k] ??= (() => { const [a, e] = h[k].data_offsets, u = new Uint8Array(b.subarray(8 + n + a, 8 + n + e)); return new Float32Array(u.buffer) })()
  const v = c.vision_config, t = c.text_config
  const tok = new CLIPTokenizer(JSON.parse(fs.readFileSync(m + '/tokenizer.json')), {})
  return { g, h, V: { D: v.hidden_size, K: v.num_attention_heads, n: v.num_hidden_layers, P: v.patch_size },
    bild: async (px, gg = g) => bildVektor(px, gg, { D: v.hidden_size, K: v.num_attention_heads, n: v.num_hidden_layers, P: v.patch_size }),
    text: async (s) => {
      const ids = tok.encode(s), D = t.hidden_size, T = ids.length, x = new Float32Array(T * D), e = g('text_model.embeddings.token_embedding.weight'), p = g('text_model.embeddings.position_embedding.weight')
      if (ids[0] !== 49406 || ids[T - 1] !== 49407) throw Error('Token ' + ids)
      for (let i = 0; i < T; i++) for (let d = 0; d < D; d++) x[i * D + d] = e[ids[i] * D + d] + p[i * D + d]
      await schichten(x, T, D, t.num_attention_heads, t.num_hidden_layers, g, 'text_model.', true)
      const l = x.slice((T - 1) * D), w = g('text_model.final_layer_norm.weight'), bb = g('text_model.final_layer_norm.bias')
      let mm = 0, vv = 0; for (const z of l) mm += z / D; for (const z of l) vv += (z - mm) ** 2 / D
      for (let i = 0; i < D; i++) l[i] = (l[i] - mm) / Math.sqrt(vv + 1e-5) * w[i] + bb[i]
      const pr = g('text_projection.weight'), y = new Float32Array(512)
      for (let o = 0; o < 512; o++) for (let i = 0; i < D; i++) y[o] += pr[o * D + i] * l[i]
      return laenge1(y)
    } }
}
export const pixel = async (f, fit = 'cover') => new Uint8Array(await sharp(f).rotate().resize(224, 224, { fit, background: '#808080' }).flatten({ background: '#fff' }).ensureAlpha().raw().toBuffer())
