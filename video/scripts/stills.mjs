// node scripts/stills.mjs carpeta cuadro ...
import path from 'node:path'
import { bundle } from '@remotion/bundler'
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer'
const [dir, ...frames] = process.argv.slice(2)
const serveUrl = await bundle({ entryPoint: path.resolve('src/Root.tsx') })
const puppeteerInstance = await openBrowser('chrome')
await Promise.all(frames.map(async (f) => {
  const inputProps = { samples: 1, shutter: 0, sound: false }
  const composition = await selectComposition({ serveUrl, id: 'Wrapped', inputProps, puppeteerInstance })
  await renderStill({ composition, serveUrl, inputProps, puppeteerInstance, frame: Number(f), output: `${dir}/${f}.png` })
}))
await puppeteerInstance.close({ silent: true })
process.exit(0)
