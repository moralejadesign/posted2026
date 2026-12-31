import { address } from './address'
import { paintDotsCover } from './dots/film'
import type { Film, LinesFilm } from './film'
import { ACCENT, BONE, C, INK, S, blend, fit, glyphs, ground, handles, text, widthOf, type Ctx } from './pen'
import type { Reel } from './reel'
import { portrait } from './scenes/intro'

const EDGE = 56
const SUN = { x: C, y: 374, inner: 268, stub: 12, reach: 560 }
const FACE = 508
const FLOOR = 700
const NUMBER = { size: 252, weight: 600, track: -0.065 }
const MIDDLE = 830
const CAPS = 0.355
const FOOT = 1007
const TAG = { size: 40, weight: 600, track: -0.02 }

const rays = (ctx: Ctx, { ring }: Reel) => {
  const most = Math.max(1, ...ring.days)
  const step = (Math.PI * 2) / ring.days.length
  const ray = (index: number, thickness: number) => {
    const angle = index * step - Math.PI / 2
    const half = (step * thickness) / 2
    const radius = SUN.inner + SUN.stub + Math.sqrt((ring.days[index] ?? 0) / most) * SUN.reach
    ctx.moveTo(SUN.x + Math.cos(angle - half) * SUN.inner, SUN.y + Math.sin(angle - half) * SUN.inner)
    ctx.lineTo(SUN.x + Math.cos(angle - half) * radius, SUN.y + Math.sin(angle - half) * radius)
    ctx.lineTo(SUN.x + Math.cos(angle + half) * radius, SUN.y + Math.sin(angle + half) * radius)
    ctx.lineTo(SUN.x + Math.cos(angle + half) * SUN.inner, SUN.y + Math.sin(angle + half) * SUN.inner)
    ctx.closePath()
  }
  for (const seen of [false, true]) {
    ctx.fillStyle = seen ? BONE : blend('accent', 'bone', 0.4)
    ctx.beginPath()
    ring.days.forEach((_, index) => index !== ring.best && (index >= ring.from && index < ring.to) === seen && ray(index, 0.64))
    ctx.fill()
  }
  ctx.fillStyle = INK
  ctx.beginPath()
  ray(ring.best, 2.6)
  ctx.fill()
}

const paintSun = (ctx: Ctx, { reel, portrait: face }: LinesFilm, pixel: number) => {
  ctx.setTransform(pixel, 0, 0, pixel, 0, 0)
  ground(ctx, ACCENT)
  rays(ctx, reel)
  ctx.save()
  ctx.translate(SUN.x - C, SUN.y - C)
  portrait(ctx, face, FACE, 0, BONE)
  ctx.restore()

  ctx.fillStyle = INK
  ctx.fillRect(0, FLOOR, S, S - FLOOR)
  const { value, word } = reel.total
  const size = fit(value, NUMBER, S - EDGE * 2 + 16)
  glyphs(ctx, value, EDGE - size * 0.05, MIDDLE + size * CAPS, { ...NUMBER, size, color: BONE })
  text(ctx, word, { size: 48, x: EDGE, y: FOOT - 24, color: BONE })

  const [width, height] = [widthOf(reel.title, TAG) + 40, 64]
  const [x, y] = [S - EDGE - width, FOOT - height / 2]
  ctx.fillStyle = ACCENT
  ctx.fillRect(x, y, width, height)
  text(ctx, reel.title, { ...TAG, x: x + 20, y, line: height / TAG.size, color: BONE })
  handles(ctx, x, y, width, height, ACCENT)
  address(ctx)
}

export const paintCover = (ctx: Ctx, film: Film, pixel: number) => (film.network === 'x' ? paintDotsCover(ctx, film, pixel) : paintSun(ctx, film, pixel))
