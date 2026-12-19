import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

export async function buildPage(build, base, filename) {
  const read = (file) => readFile(new URL(file, base), 'utf8')
  const [template, style, font, threeLicense, fontLicense, js] = await Promise.all([
    read('src/index.html'),
    read('src/style.css'),
    readFile(new URL('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', base)),
    read('node_modules/three/LICENSE'),
    read('node_modules/@fontsource-variable/inter/LICENSE'),
    build({
      entryPoints: [fileURLToPath(new URL('src/main.js', base))],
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

  await writeFile(new URL(filename, base), html)
  console.log(filename + ' · ' + Math.round(Buffer.byteLength(html) / 1024) + ' KiB · offline')
}
