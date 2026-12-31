import { Resvg } from '@resvg/resvg-js'
import satori from 'satori'
import { idFrom } from '../server/http.js'
import { readPhoto, readStory } from '../server/stories.js'
import { COPY } from '../src/copy/index.js'
import { createFormat } from '../src/story/format.js'
import type { Story } from '../src/story/schema.js'
import type { Wrapped } from '../src/wrapped/types.js'

type Style = Record<string, string | number>
type Node = { type: string; props: { style?: Style; src?: string; width?: number; height?: number; children?: (Node | string)[] | string } }

const WIDTH = 1200
const HEIGHT = 630
const INK = '#0A0A0B'
const BONE = '#ECE9E1'
const ACCENT = '#3454FF'
const RING = 600
const FACE = 236
const DRAWABLE = /^[\p{Script=Latin}\p{N}\p{P}\p{Zs}+]+$/u

const box = (style: Style, ...children: (Node | string)[]): Node => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } })
const line = (text: string, size: number, color = BONE, weight = 600, tight = -0.04): Node => box({ fontSize: size, color, fontWeight: weight, letterSpacing: size * tight, lineHeight: 1.05 }, text)
const picture = (src: string, size: number, style: Style = {}): Node => ({ type: 'img', props: { src, width: size, height: size, style: { width: size, height: size, ...style } } })

const ring = ({ days, record, span }: Wrapped): string => {
  const most = Math.max(...days)
  const centre = RING / 2
  const inner = FACE / 2 + 12
  const spoke = (value: number, index: number) => {
    const angle = (index / days.length) * Math.PI * 2 - Math.PI / 2
    const outer = inner + 4 + (value / most) * (centre - inner - 8)
    const best = index === record.index
    const seen = index >= span.from && index < span.to
    const at = (radius: number) => `${(centre + Math.cos(angle) * radius).toFixed(1)} ${(centre + Math.sin(angle) * radius).toFixed(1)}`
    return `<path d="M${at(inner)}L${at(outer)}" stroke="${best ? ACCENT : BONE}" stroke-width="${best ? 6 : 1.6}" opacity="${seen ? 1 : 0.28}"/>`
  }
  const ordered = days.map((value, index) => ({ value, index })).sort((one, other) => Number(one.index === record.index) - Number(other.index === record.index))
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${RING}" height="${RING}">${ordered.map(({ value, index }) => spoke(value, index)).join('')}</svg>`
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
}

const fitted = (text: string, size: number, room: number) => Math.min(size, room / (Array.from(text).length * 0.56))

const card = ({ person, locale, region, wrapped }: Story, photo: string | null): Node => {
  const copy = COPY[locale]
  const format = createFormat(region)
  const { totals, followers, year } = wrapped
  const impressions = format.count(totals.impressions)
  const name = DRAWABLE.test(person.name) ? person.name : ''
  const side = followers.gained > 0 ? `+${format.count(followers.gained)} ${copy.film.newFollowers(followers.gained).join(' ')}` : totals.reached > 0 ? `${format.count(totals.reached)} ${copy.film.reached(totals.reached)}` : ''
  const face = photo
    ? picture(photo, FACE, { borderRadius: FACE })
    : box({ width: FACE, height: FACE, borderRadius: FACE, backgroundColor: BONE, alignItems: 'center', justifyContent: 'center' }, line((Array.from(name)[0] ?? 'in').toLocaleUpperCase(), 110, INK))
  return box(
    { width: WIDTH, height: HEIGHT, backgroundColor: INK, position: 'relative', fontFamily: 'Geist' },
    box({ position: 'absolute', left: WIDTH - RING - 18, top: (HEIGHT - RING) / 2, width: RING, height: RING }, picture(ring(wrapped), RING)),
    box({ position: 'absolute', left: WIDTH - RING / 2 - 18 - FACE / 2, top: (HEIGHT - FACE) / 2 }, face),
    box(
      { position: 'absolute', left: 60, top: 56, bottom: 56, width: 560, flexDirection: 'column', justifyContent: 'space-between' },
      box({ flexDirection: 'column', gap: 8 }, line(name || copy.meta.card(year), fitted(name || copy.meta.card(year), 56, 540)), ...(name ? [line(copy.meta.card(year), 34, 'rgba(236,233,225,0.62)', 500, -0.02)] : [])),
      box({ flexDirection: 'column', gap: 10 }, line(impressions, fitted(impressions, 132, 600), BONE, 600, -0.06), line(copy.film.impressions(totals.impressions), 38, BONE, 500, -0.02), ...(side ? [line(side, 38, '#7F93FF', 500, -0.02)] : [])),
    ),
  )
}

export async function GET(request: Request): Promise<Response> {
  const { origin } = new URL(request.url)
  const id = idFrom(request)
  try {
    const stored = id ? await readStory(id) : null
    if (!id || !stored) return Response.redirect(new URL('/og.jpg', origin), 302)
    const asset = async (path: string) => (await fetch(new URL(path, origin))).arrayBuffer()
    const [medium, bold, extended, photo] = await Promise.all([asset('/fonts/geist-500.woff'), asset('/fonts/geist-600.woff'), asset('/fonts/geist-600-ext.woff'), stored.hasPhoto ? readPhoto(id) : null])
    const svg = await satori(card(stored.story, photo && `data:image/jpeg;base64,${photo.toString('base64')}`) as never, {
      width: WIDTH,
      height: HEIGHT,
      fonts: [
        { name: 'Geist', data: medium, weight: 500, style: 'normal' },
        { name: 'Geist', data: bold, weight: 600, style: 'normal' },
        { name: 'Geist Extended', data: extended, weight: 600, style: 'normal' },
      ],
    })
    const image = new Resvg(svg, { fitTo: { mode: 'width', value: WIDTH } }).render().asPng()
    return new Response(new Uint8Array(image), { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=300, s-maxage=86400' } })
  } catch (error) {
    console.error(error)
    return Response.redirect(new URL('/og.jpg', origin), 302)
  }
}
