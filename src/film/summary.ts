import { paintDotsSummary } from './dots/summary'
import type { Film, LinesFilm } from './film'
import { ACCENT, BONE, C, INK, S, blend, clipped, fit, handles, text, widthOf, type Ctx, type Style } from './pen'
import type { Reel, Tile } from './reel'
import { balanced } from './scenes/data'
import { portrait } from './scenes/intro'

export const SUMMARY = { width: S, height: 1350 }

const EDGE = 56
const TOP = 590
const BAND = 290
const SUN = { x: 752, y: 296, inner: 148, reach: 134 }
const SIDE = 392
const NAME = 190
const FLOOR = 556
const LINE = 38.4

const fill = (ctx: Ctx, color: string, x: number, y: number, width: number, height: number) => {
  ctx.fillStyle = color
  ctx.fillRect(x, y, width, height)
}

const days = (ctx: Ctx, { ring }: Reel) => {
  const most = Math.max(1, ...ring.days)
  const line = (index: number) => {
    const angle = (index / ring.days.length) * Math.PI * 2 - Math.PI / 2
    const radius = SUN.inner + 4 + ((ring.days[index] ?? 0) / most) * (SUN.reach - 4)
    ctx.moveTo(SUN.x + Math.cos(angle) * SUN.inner, SUN.y + Math.sin(angle) * SUN.inner)
    ctx.lineTo(SUN.x + Math.cos(angle) * radius, SUN.y + Math.sin(angle) * radius)
  }
  for (const seen of [false, true]) {
    ctx.strokeStyle = seen ? BONE : blend('ink', 'bone', 0.28)
    ctx.lineWidth = 2
    ctx.beginPath()
    ring.days.forEach((_, index) => index !== ring.best && (index >= ring.from && index < ring.to) === seen && line(index))
    ctx.stroke()
  }
  ctx.strokeStyle = ACCENT
  ctx.lineWidth = 8
  ctx.beginPath()
  line(ring.best)
  ctx.stroke()
}

const wrapped = (value: string, style: Style): string[] =>
  value.split(/\s+/).reduce<string[]>((lines, word) => {
    const last = lines.at(-1)
    const longer = `${last} ${word}`
    return last !== undefined && widthOf(longer, style) <= SIDE ? [...lines.slice(0, -1), longer] : [...lines, word]
  }, [])

const nameStyle = (name: string): Style => {
  const style = (size: number) => ({ size, weight: 600 })
  const fits = (size: number) => {
    const lines = wrapped(name, style(size))
    return lines.length * size <= NAME && lines.every((line) => widthOf(line, style(size)) <= SIDE)
  }
  let size = 92
  while (size > 40 && !fits(size)) size -= 2
  return style(size)
}

const person = (ctx: Ctx, { title, name, about }: Reel) => {
  const label = { size: fit(title, { size: 30, weight: 600 }, SIDE - 36), weight: 600 }
  const width = widthOf(title, label) + 36
  fill(ctx, ACCENT, EDGE, EDGE, width, 58)
  text(ctx, title, { ...label, x: EDGE + 18, y: EDGE, line: 58 / label.size, color: BONE })
  handles(ctx, EDGE, EDGE, width, 58)

  const style = nameStyle(name)
  let y = 158
  for (const line of wrapped(name, style)) {
    text(ctx, clipped(line, style, SIDE), { ...style, x: EDGE - 3, y, color: BONE })
    y += style.size
  }
  y += 22
  const small = { size: 32, track: -0.02 }
  for (const line of about.flatMap((part) => wrapped(part, small)).slice(0, Math.floor((FLOOR - y) / LINE))) {
    text(ctx, clipped(line, small, SIDE), { ...small, x: EDGE, y, line: 1.2, color: blend('ink', 'bone', 0.68) })
    y += LINE
  }
}

const tile = (ctx: Ctx, { label, value, foot, words }: Tile, x: number, y: number, width: number, height: number, light: boolean) => {
  const [back, front] = light ? [BONE, INK] : [INK, BONE]
  const room = width - EDGE - 40
  fill(ctx, back, x, y, width, height)
  const small = { size: 32, track: -0.02 }
  const soft = light ? blend('bone', 'ink', 0.62) : blend('ink', 'bone', 0.62)
  text(ctx, clipped(label, small, room), { ...small, x: x + EDGE, y: y + 26, color: soft })
  if (words) balanced(value, 44, room).forEach((line, index) => text(ctx, line, { size: 44, weight: 600, track: -0.03, x: x + EDGE, y: y + 74 + index * 46, color: front }))
  else {
    const size = fit(value, { size: 96, weight: 600 }, room)
    text(ctx, value, { size, weight: 600, x: x + EDGE - 3, y: y + 118 - size / 2, color: front })
  }
  text(ctx, clipped(foot, small, room), { ...small, x: x + EDGE, y: y + height - 26 - small.size, color: front })
}

const invitation = (ctx: Ctx, { invite }: Reel) => {
  const style = { size: 36, weight: 600, track: -0.02 }
  const [width, height] = [widthOf(invite, style) + 40, 54]
  const [x, y] = [S - EDGE - width, TOP + BAND - 68]
  fill(ctx, INK, x, y, width, height)
  text(ctx, invite, { ...style, x: x + 20, y, line: height / style.size, color: BONE })
  handles(ctx, x, y, width, height)
}

const paintTiles = (ctx: Ctx, { reel, portrait: face }: LinesFilm, pixel: number) => {
  ctx.setTransform(pixel, 0, 0, pixel, 0, 0)
  fill(ctx, INK, 0, 0, SUMMARY.width, SUMMARY.height)
  days(ctx, reel)
  ctx.save()
  ctx.translate(SUN.x - C, SUN.y - C)
  portrait(ctx, face, (SUN.inner - 14) * 2, 0, BONE)
  ctx.restore()
  person(ctx, reel)

  fill(ctx, ACCENT, 0, TOP, S, BAND)
  const { value, word } = reel.total
  const size = fit(value, { size: 224, weight: 600 }, S - EDGE * 2 + 16)
  text(ctx, value, { size, weight: 600, x: EDGE - size * 0.04, y: TOP + 100 - size / 2, color: BONE })
  text(ctx, word, { size: 40, x: EDGE, y: TOP + BAND - 62, color: BONE })
  invitation(ctx, reel)

  const rows = Math.ceil(reel.summary.length / 2)
  const height = (SUMMARY.height - TOP - BAND) / rows
  reel.summary.forEach((one, index) => {
    const [column, row] = [index % 2, Math.floor(index / 2)]
    const alone = column === 0 && index === reel.summary.length - 1
    tile(ctx, one, column * C, TOP + BAND + row * height, alone ? S : C, height, (column + row) % 2 === 0)
  })
}

export const paintSummary = (ctx: Ctx, film: Film, pixel: number) => (film.network === 'x' ? paintDotsSummary(ctx, film, pixel) : paintTiles(ctx, film, pixel))
