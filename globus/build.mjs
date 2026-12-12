import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'

const [template, style, license, bundle] = await Promise.all([
  readFile('src/index.html','utf8'),
  readFile('src/style.css','utf8'),
  readFile('node_modules/three/LICENSE','utf8'),
  build({
    entryPoints: ['src/app.js'], outfile: 'app.js', bundle: true, minify: true,
    format: 'iife', target: 'es2022', write: false, legalComments: 'inline'
  })
])

const script = bundle.outputFiles[0].text.replaceAll(/<\/script/gi, '<\\/script')
const html = template.replace('/*STYLE*/', () => style)
  .replace('/*CODE*/', () => '/*! three.js\n' + license + '*/\n' + script)

await writeFile('vectorTectonic.html', html)
console.log('vectorTectonic.html · ' + Math.round(Buffer.byteLength(html) / 1024) + ' KiB')
