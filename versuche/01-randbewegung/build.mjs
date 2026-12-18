import { readFile, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'

const read = (file) => readFile(new URL(file, import.meta.url), 'utf8')
const [template, style, font, threeLicense, fontLicense, js] = await Promise.all([
  read('src/index.html'),
  read('src/style.css'),
  readFile(
    new URL('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', import.meta.url),
  ),
  read('node_modules/three/LICENSE'),
  read('node_modules/@fontsource-variable/inter/LICENSE'),
  build({
    entryPoints: ['src/main.js'],
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['es2022', 'safari16'],
    write: false,
    legalComments: 'inline',
  }),
])

const html = template
  .replace('/* styles */', () => style.replace('FONT_DATA', () => font.toString('base64')))
  .replace('/* app */', () => js.outputFiles[0].text.replaceAll('</script', '<\\/script'))
  .replace('</body>', () => '<!--\n' + threeLicense + '\n' + fontLicense + '\n-->\n</body>')

await writeFile(new URL('Randbewegung.html', import.meta.url), html)
console.log('Randbewegung.html · ' + Math.round(Buffer.byteLength(html) / 1024) + ' KiB · offline')
