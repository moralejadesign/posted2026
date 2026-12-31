import { COPY } from '../src/copy'
import { readExport } from '../src/export/analytics'
import { initialsOf } from '../src/film/build'
import { paintFilm, type Film } from '../src/film/film'
import { fontsReady } from '../src/film/fonts'
import { ACCENT, BONE, INK, contextOf, glyphs, handles, widthOf } from '../src/film/pen'
import { monogram, type Portrait } from '../src/film/scenes/intro'
import { paintSummary, SUMMARY } from '../src/film/summary'
import { tell } from '../src/film/told'
import { SAMPLE_PHOTO, sampleStory } from '../src/sample'
import { createFormat } from '../src/story/format'
import type { Locale } from '../src/story/locale'
import type { Network, Story } from '../src/story/schema'
import { buildWrapped } from '../src/wrapped/insights'
import { parseX } from '../src/x/read'
import { buildXYear } from '../src/x/year'

const REGIONS: Record<Locale, string> = { es: 'es', en: 'en-US', pt: 'pt-BR' }

const picture = async (url: string): Promise<Portrait> => {
  const image = new Image()
  image.src = url
  await image.decode()
  return { image, size: image.naturalWidth }
}

const story = async (url: string, name: string, headline: string, locale: Locale = 'es'): Promise<Story> => {
  const file = new File([await (await fetch(url)).arrayBuffer()], 'export.xlsx')
  return { version: 1, network: 'linkedin', locale, region: REGIONS[locale], person: { name, headline }, wrapped: buildWrapped(await readExport(file)) }
}

const xStory = (overview: string, content: string, name = '', headline = '', locale: Locale = 'es'): Story => {
  const [days, posts] = [parseX(overview), parseX(content)]
  if (days.kind !== 'overview' || posts.kind !== 'content') throw new Error('Wrong files')
  return { version: 1, network: 'x', locale, region: REGIONS[locale], person: { name, headline }, wrapped: buildXYear(days.days, posts.posts, posts.handle) }
}

const sample = async (network: Network, locale: Locale = 'es') => film(sampleStory(network, locale, REGIONS[locale])!, SAMPLE_PHOTO)

const summary = (of: Film) => {
  const canvas = Object.assign(document.createElement('canvas'), SUMMARY)
  paintSummary(contextOf(canvas), of, 1)
  document.body.replaceChildren(canvas)
}

const film = async (of: Story, photo?: string): Promise<Film> => {
  await fontsReady()
  return { ...tell(of, COPY[of.locale], createFormat(of.region)), portrait: photo ? await picture(photo) : monogram(initialsOf(of.person.name || (of.network === 'x' ? of.wrapped.handle : ''))) }
}

const sheet = (of: Film, times: number[], size = 540, columns = 4) => {
  document.body.replaceChildren()
  const canvas = Object.assign(document.createElement('canvas'), { width: columns * (size + 8), height: Math.ceil(times.length / columns) * (size + 8) })
  const cell = Object.assign(document.createElement('canvas'), { width: size, height: size })
  const [ctx, one] = [contextOf(canvas), contextOf(cell)]
  const took = times.map((t, index) => {
    const from = performance.now()
    paintFilm(one, of, t, size / 1080)
    ctx.drawImage(cell, (index % columns) * (size + 8), Math.floor(index / columns) * (size + 8))
    return Math.round((performance.now() - from) * 10) / 10
  })
  document.body.append(canvas)
  return took
}

Object.assign(window, { lab: { story, xStory, sample, film, sheet, summary, paintFilm } })
document.title = 'ready'

const cases = async () => {
  const { sheetsOf } = await import('../tests/fixtures')
  const { parseSheets } = await import('../src/export/analytics')
  const make = (options: Parameters<typeof sheetsOf>[0], locale: Locale, name: string, headline = ''): Promise<Film> =>
    film({ version: 1, network: 'linkedin', locale, region: REGIONS[locale], person: { name, headline }, wrapped: buildWrapped(parseSheets(sheetsOf(options), 'x.xlsx')) })
  const wave = (index: number) => Math.round(400 + 300 * Math.sin(index / 9) + (index % 37 === 0 ? 1800 : 0))
  return {
    tiny: await make({ days: 7, impressions: (index) => [0, 3, 0, 11, 2, 0, 1][index] ?? 0, engagements: () => 0, followers: null, posts: 0, places: [], reached: 9 }, 'en', 'Bo'),
    huge: await make({ impressions: (index) => 9_000_000 + wave(index) * 9000, reached: 912_345_678, total: 41_000_000, followers: (index) => 90_000 + (index % 11) * 900, engagements: () => 345_678, posts: 2 }, 'pt', 'Maximiliano Fernández-Etxeberria de la Fuente', 'Diretora de operações e estratégia para a América Latina na Companhia Brasileira'),
    spring: await make({ impressions: (index) => (index === 95 ? 9000 : wave(index)), places: [['São Paulo Metropolitan Area', '92%'], ['Greater Rio de Janeiro Metropolitan Area', '4%'], ['Washington DC-Baltimore Area', '< 1%']], posts: 3 }, 'en', '李 小龙', 'Founder'),
  }
}

Object.assign(window, { cases })

const saved = async (blob: Blob, name: string) => {
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name, id: 'save', textContent: name })
  document.body.replaceChildren(link)
  return blob.size
}

const make = async (of: Film, name: string) => {
  const { makeVideo } = await import('../src/make/make')
  const from = performance.now()
  const size = await saved(await makeVideo(of, () => undefined, new AbortController().signal), name)
  return { size, seconds: (performance.now() - from) / 1000 }
}

Object.assign(window, { make, saved })

const guideSheet = async (locale: Locale, times: number[], width = 400, columns = 4) => {
  const { GUIDE, paintGuide } = await import('../src/guide/paint')
  await fontsReady()
  const height = (width * GUIDE.height) / GUIDE.width
  const canvas = Object.assign(document.createElement('canvas'), { width: columns * (width + 8), height: Math.ceil(times.length / columns) * (height + 8) })
  const cell = Object.assign(document.createElement('canvas'), { width, height })
  times.forEach((t, index) => {
    paintGuide(contextOf(cell), COPY[locale].ui.guide.captions, t, width / GUIDE.width)
    contextOf(canvas).drawImage(cell, (index % columns) * (width + 8), Math.floor(index / columns) * (height + 8))
  })
  document.body.replaceChildren(canvas)
}

const guideVideo = async (locale: Locale) => {
  const { BufferTarget, CanvasSource, Mp4OutputFormat, Output, Quality } = await import('mediabunny')
  const { trustStream } = await import('../src/make/encode')
  const { GUIDE, paintGuide } = await import('../src/guide/paint')
  await fontsReady()
  const canvas = Object.assign(document.createElement('canvas'), { width: 960, height: 720 })
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() })
  const video = new CanvasSource(canvas, { codec: 'avc', quality: new Quality({ bitrate: 6_000_000 }), latencyMode: 'quality', onEncodedPacket: trustStream })
  output.addVideoTrack(video, { frameRate: 30 })
  await output.start()
  for (let frame = 0; frame < GUIDE.seconds * 30; frame++) {
    paintGuide(contextOf(canvas), COPY[locale].ui.guide.captions, frame / 30, 960 / GUIDE.width)
    await video.add(frame / 30, 1 / 30)
  }
  await output.finalize()
  return saved(new Blob([output.target.buffer as ArrayBuffer], { type: 'video/mp4' }), `${locale}.mp4`)
}

Object.assign(window, { guideSheet, guideVideo })

const SPIKES: [number, number][] = [[33, 14_000], [96, 9_000], [148, 27_000], [205, 12_000], [262, 19_000], [290, 13_000], [329, 46_000]]

const example = (): Story => {
  let seed = 2026
  const random = () => (seed = (seed * 48_271) % 2_147_483_647) / 2_147_483_647
  const start = Date.UTC(2026, 0, 1)
  const days = Array.from({ length: 363 }, (_, index) => {
    const at = start + index * 86_400_000
    const weekday = [0.55, 0.95, 1.25, 1.3, 1.1, 0.85, 0.5][new Date(at).getUTCDay()] ?? 1
    const spike = SPIKES.reduce((total, [day, height]) => total + (index < day ? 0 : height * Math.exp(-(index - day) / 1.6)), 0)
    const impressions = Math.round((800 + index * 4.2) * weekday * (0.7 + random() * 0.6) + spike)
    return { at, impressions, engagements: Math.round(impressions * (0.018 + random() * 0.012)) }
  })
  const posts = [['choose-typeface', 329, 91_482], ['simple-logo', 148, 63_205], ['sketchbook-notes', 262, 41_876], ['five-palettes', 290, 30_194], ['white-space', 33, 24_730]] as const
  const share = (name: string, percent: number) => ({ name, share: percent / 100 })
  const audience = { location: [share('New York City Metropolitan Area', 14), share('Greater London', 9), share('Toronto', 6), share('San Francisco Bay Area', 5), share('Mexico City Metropolitan Area', 4), share('Madrid', 4), share('Berlin', 3), share('São Paulo', 3)] }
  return {
    version: 1,
    network: 'linkedin',
    locale: 'en',
    region: 'en-US',
    person: { name: 'Alejandra Morales', headline: 'Founder of Moraleja' },
    wrapped: buildWrapped({
      name: 'Alejandra Morales',
      handle: 'alejamorales',
      reached: 231_904,
      days,
      followers: { total: 9_482, days: days.map(({ at, impressions }) => ({ at, gained: Math.round(impressions / 215 + random() * 4) })) },
      posts: posts.map(([slug, day, value]) => ({ url: `https://www.linkedin.com/posts/example_${slug}-share-1-a`, at: start + day * 86_400_000, value })),
      audience: { followers: audience, viewers: audience },
    }),
  }
}

const card = async (of: Film) => {
  const [square, wide] = [[1080, 1080], [1200, 630]].map(([width, height]) => Object.assign(document.createElement('canvas'), { width, height })) as [HTMLCanvasElement, HTMLCanvasElement]
  paintFilm(contextOf(square), of, 205, 1)
  const ctx = contextOf(wide)
  ctx.fillRect(0, 0, 1200, 630)
  ctx.drawImage(square, 60, -225)
  return saved(await new Promise<Blob>((resolve) => wide.toBlob((blob) => blob && resolve(blob), 'image/jpeg', 0.9)), 'og.jpg')
}

const BANNER: [number, number, number][] = [[1050, 2, 0], [380, 3, 0], [205, 0, 1], [1310, 1, 1], [560, 2, 1], [1530, 3, 1]]

const banner = async (of: Film) => {
  const TILE = 600
  const canvas = Object.assign(document.createElement('canvas'), { width: TILE * 4, height: TILE * 2 })
  const cell = Object.assign(document.createElement('canvas'), { width: TILE, height: TILE })
  const [ctx, one] = [contextOf(canvas), contextOf(cell)]
  ctx.fillStyle = INK
  ctx.fillRect(0, 0, TILE * 2, TILE)
  const name = { size: 196, weight: 600, track: -0.06 }
  const width = widthOf('posted2026', name)
  const [x, y] = [(TILE * 2 - width) / 2, 336]
  ctx.fillStyle = ACCENT
  ctx.fillRect(x - 36, y - 176, width + 72, 244)
  glyphs(ctx, 'posted2026', x, y, { ...name, color: BONE })
  handles(ctx, x - 36, y - 176, width + 72, 244)
  const line = { size: 44, weight: 500, track: -0.02 }
  const words = 'Your year on LinkedIn, made into a video'
  glyphs(ctx, words, (TILE * 2 - widthOf(words, line)) / 2, 488, { ...line, color: BONE })
  for (const [t, column, row] of BANNER) {
    paintFilm(one, of, t, TILE / 1080)
    ctx.drawImage(cell, column * TILE, row * TILE)
  }
  return saved(await new Promise<Blob>((resolve) => canvas.toBlob((blob) => blob && resolve(blob), 'image/jpeg', 0.92)), 'banner.jpg')
}

Object.assign(window, { example, card, banner })
