import { address } from './address'
import { DOTS_POSTER, paintDots, type DotsFilm } from './dots/film'
import { BONE, INK, ground, type Ctx } from './pen'
import type { Reel } from './reel'
import { climb, field, orbit, outro, record, ring, total, week, wheel } from './scenes/data'
import { lockup, portrait, titleRing, year, type Portrait } from './scenes/intro'
import { CUT, DURATION, INOUT, LINEAR, OUT, POP, b, go, kick, lerp } from './time'

export type LinesFilm = { network: 'linkedin'; reel: Reel; portrait: Portrait }
export type Film = LinesFilm | DotsFilm

type Scene = { paint: (ctx: Ctx, t: number, reel: Reel, pixel: number) => void; from: number; to: number }

const SCENES: Scene[] = [
  { paint: lockup, from: b(CUT.lockup), to: b(CUT.year) - 3 },
  { paint: year, from: b(CUT.year) - 3, to: b(CUT.ring) - 1 },
  { paint: ring, from: b(CUT.ring) - 1, to: b(CUT.total) },
  { paint: total, from: b(CUT.total), to: b(CUT.people) + 1 },
  { paint: field, from: b(CUT.people) - 14, to: b(CUT.climb) - 1 },
  { paint: climb, from: b(CUT.climb) - 1, to: b(CUT.record) + 20 },
  { paint: orbit, from: b(CUT.week) + 30, to: b(CUT.wheel) },
  { paint: week, from: b(CUT.week), to: b(CUT.orbit) },
  { paint: wheel, from: b(CUT.wheel), to: b(CUT.outro) },
  { paint: record, from: b(CUT.record) - 12, to: b(CUT.week) },
  { paint: outro, from: b(CUT.outro), to: DURATION + 9 },
]

const SIZES = [
  [CUT.ring, 300], [CUT.total, 176], [CUT.people, 200], [CUT.climb, 168], [CUT.record, 200], [CUT.week, 164], [CUT.orbit, 200], [CUT.wheel, 156], [CUT.outro, 420],
] as const

const diameter = (t: number) => {
  let size = go(t, 0, 20, 40, 132, POP)
  size = lerp(size, 200, go(t, b(CUT.year) - 4, 20, 0, 1, POP))
  for (const [cut, to] of SIZES) {
    const last = cut === CUT.outro
    size = lerp(size, to, go(t, b(cut) - 6, last ? 40 : 24, 0, 1, last ? OUT : POP))
  }
  return (size + go(t, b(CUT.outro), 240, 0, 14, LINEAR)) * (1 + 0.028 * kick(t))
}

const span = (t: number, from: number, to: number, gap: number) => gap * go(t, b(from) - 2, 14) * (1 - go(t, b(to) - 16, 10))

const paintLines = (ctx: Ctx, { reel, portrait: face }: LinesFilm, t: number, pixel: number) => {
  ctx.setTransform(pixel, 0, 0, pixel, 0, 0)
  ground(ctx, INK)
  for (const { paint, from, to } of SCENES) {
    if (t < from || t >= to) continue
    ctx.save()
    paint(ctx, t, reel, pixel)
    ctx.restore()
  }
  titleRing(ctx, t, reel)
  portrait(ctx, face, diameter(t), Math.max(span(t, CUT.total, CUT.people, 14), span(t, CUT.climb, CUT.record, 7)), BONE)
  address(ctx, go(t, b(0.25), 20) * (1 - go(t, b(CUT.outro) - 4, 14, 0, 1, INOUT)))
}

export const paintFilm = (ctx: Ctx, film: Film, t: number, pixel: number) => (film.network === 'x' ? paintDots(ctx, film, t, pixel) : paintLines(ctx, film, t, pixel))

export const CHAPTERS = [CUT.lockup, CUT.ring, CUT.total, CUT.people, CUT.climb, CUT.record, CUT.week, CUT.orbit, CUT.wheel, CUT.outro].map((beat) => b(beat) / DURATION)

export const POSTER = { linkedin: b(11.4), x: DOTS_POSTER }

