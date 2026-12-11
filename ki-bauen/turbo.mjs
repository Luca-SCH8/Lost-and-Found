// Übersetzt turbo.wat nach turbo.js. Nur nötig, wenn turbo.wat geändert wurde: node turbo.mjs
import fs from 'node:fs'
import wabt from 'wabt'
const m = (await wabt()).parseWat('turbo.wat', fs.readFileSync('turbo.wat', 'utf8'), { simd: true })
m.validate({ simd: true })
fs.writeFileSync('../src/webparts/fundbuero/app/ki/turbo.js', `// Erzeugt aus ki-bauen/turbo.wat, nicht von Hand ändern.\nexport default '${Buffer.from(m.toBinary({}).buffer).toString('base64')}'\n`)
