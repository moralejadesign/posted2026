import { Resvg } from '@resvg/resvg-js'
import satori from 'satori'
import { idFrom } from '../server/http.js'
import { readPhoto, readStory } from '../server/stories.js'
import { COPY } from '../src/copy/index.js'
import { metaFor } from '../src/copy/spoken.js'
import { createFormat } from '../src/story/format.js'
import type { Story } from '../src/story/schema.js'
import type { Wrapped } from '../src/wrapped/types.js'
import type { XYear } from '../src/x/types.js'

type Style = Record<string, string | number>
type Node = { type: string; props: { style?: Style; src?: string; width?: number; height?: number; children?: (Node | string)[] | string } }

const WIDTH = 1200
const HEIGHT = 630
const INK = '#0A0A0B'
const BONE = '#ECE9E1'
const ACCENT = '#3454FF'
const RING = 600
const FACE = 236
const SPARK = ['#62F3E4', '#6BFF8C', '#FFE668', '#FFA14A', '#FF6BCB', '#9A7BFF', '#6C9BFF', '#FF6F6F', '#FFFFFF']
const ORBIT = { x: 300, y: 396, radius: 270, tilt: 0.42, roll: -0.17, best: (300 / 180) * Math.PI, tallest: 40, step: 6.6 }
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
  return image(ordered.map(({ value, index }) => spoke(value, index)).join(''))
}

const image = (shapes: string) => `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${RING}" height="${RING}">${shapes}</svg>`).toString('base64')}`

const orbit = ({ days, record }: XYear): string => {
  const most = Math.max(...days)
  const column = (value: number, day: number) => {
    const angle = ORBIT.best + ((day - record.index) / days.length) * Math.PI * 2
    const [across, down] = [Math.cos(angle) * ORBIT.radius, Math.sin(angle) * ORBIT.radius * ORBIT.tilt]
    const x = ORBIT.x + across * Math.cos(ORBIT.roll) - down * Math.sin(ORBIT.roll)
    const y = ORBIT.y + across * Math.sin(ORBIT.roll) + down * Math.cos(ORBIT.roll)
    const best = day === record.index
    return Array.from({ length: Math.max(1, Math.round((value / most) * ORBIT.tallest)) }, (_, floor) => {
      const fill = best ? SPARK[(floor * 5) % SPARK.length] : '#F5F5F3'
      return `<circle cx="${x.toFixed(1)}" cy="${(y - floor * ORBIT.step).toFixed(1)}" r="${best ? 3 : 1.7}" fill="${fill}" opacity="${best ? 1 : (0.55 + 0.3 * Math.sin(angle)).toFixed(2)}"/>`
    }).join('')
  }
  return image(days.map(column).join(''))
}

const fitted = (text: string, size: number, room: number) => Math.min(size, room / (Array.from(text).length * 0.56))

const card = (story: Story, photo: string | null): Node => {
  const { person, locale, region } = story
  const copy = COPY[locale]
  const meta = metaFor(copy, story.network)
  const format = createFormat(region)
  const { year } = story.wrapped
  const { film } = copy
  const figures = story.network === 'x' ? { impressions: story.wrapped.impressions, gained: story.wrapped.followers, reached: 0 } : { impressions: story.wrapped.totals.impressions, gained: story.wrapped.followers.gained, reached: story.wrapped.totals.reached }
  const { impressions, gained, reached } = figures
  const amount = format.count(impressions)
  const handle = story.network === 'x' && story.wrapped.handle ? `@${story.wrapped.handle}` : ''
  const name = DRAWABLE.test(person.name) ? person.name : handle
  const look = story.network === 'x' ? { back: '#000000', side: '#F5F5F3', face: 176, drop: 66, rings: orbit(story.wrapped) } : { back: INK, side: '#7F93FF', face: FACE, drop: 0, rings: ring(story.wrapped) }
  const side = gained > 0 ? `+${format.count(gained)} ${film.newFollowers(gained).join(' ')}` : reached > 0 ? `${format.count(reached)} ${film.reached(reached)}` : ''
  const face = photo
    ? picture(photo, look.face, { borderRadius: look.face })
    : box({ width: look.face, height: look.face, borderRadius: look.face, backgroundColor: BONE, alignItems: 'center', justifyContent: 'center' }, line((Array.from(name.replace('@', ''))[0] ?? 'in').toLocaleUpperCase(), look.face * 0.47, INK))
  return box(
    { width: WIDTH, height: HEIGHT, backgroundColor: look.back, position: 'relative', fontFamily: 'Geist' },
    box({ position: 'absolute', left: WIDTH - RING - 18, top: (HEIGHT - RING) / 2, width: RING, height: RING }, picture(look.rings, RING)),
    box({ position: 'absolute', left: WIDTH - RING / 2 - 18 - look.face / 2, top: (HEIGHT - look.face) / 2 + look.drop }, face),
    box(
      { position: 'absolute', left: 60, top: 56, bottom: 56, width: 560, flexDirection: 'column', justifyContent: 'space-between' },
      box({ flexDirection: 'column', gap: 8 }, line(name || meta.card(year), fitted(name || meta.card(year), 56, 540)), ...(name ? [line(meta.card(year), 34, 'rgba(236,233,225,0.62)', 500, -0.02)] : [])),
      box({ flexDirection: 'column', gap: 10 }, line(amount, fitted(amount, 132, 600), BONE, 600, -0.06), line(film.impressions(impressions), 38, BONE, 500, -0.02), ...(side ? [line(side, 38, look.side, 500, -0.02)] : [])),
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
