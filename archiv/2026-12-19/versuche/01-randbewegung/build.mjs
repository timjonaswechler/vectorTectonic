import { build } from 'esbuild'
import { buildPage } from '../gemeinsam/offline.mjs'

await buildPage(build, import.meta.url, 'Randbewegung.html')
