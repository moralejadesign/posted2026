import { ADDRESS } from '../../project'
import { baseline, clipped, fit, glyphs, ground, odometer, rise, S, text, widthOf, type Align, type Ctx, type Style } from '../pen'
import type { Portrait } from '../scenes/intro'
import { IN, INOUT, LINEAR, OUT, POP, RUSH, SNAP, go, lerp } from '../time'
import { clamp, cloudOf, morph, paintCloud, type Cloud, type Morph, type Shape } from './cloud'
import { readFace, round, type Face } from './face'
import type { DotsReel } from './reel'
import { pulse, s, STEP } from './score'
import { AT, bloom, BURST, burst, CARD, cardAt, cover, dome, faceAmong, FINAL, FRONT, HOURS, icons, landings, M, numeral, portraitDots, rain, RING, ring, ringTop, splitAt, STACK, yearDigits } from './shapes'

export type DotsFilm = { network: 'x'; reel: DotsReel; portrait: Portrait }

export const BLACK = '#000'
export const PANEL = '#161617'
export const WHITE = '#F5F5F3'
export const MUTE = '#85858A'

type Stage = { face: Face; ending: Shape; at: (t: number) => Cloud }

const stageOf = ({ reel, portrait }: DotsFilm): Stage => {
  const face = readFace(portrait)
  const [first, digits, days, total, followers, record, hours, cards, last] = [cover(face), yearDigits(reel), ring(reel), dome(reel), bloom(reel), burst(), rain(reel), icons(reel), portraitDots(face)]
  const ranks = reel.posts.cards.map((_, index, { length }) => numeral(length - index, AT.posts[index] ?? 0))
  const onBeat = (from: Shape, to: Shape, cut: number) => morph({ from, to, start: cut - STEP * 2.5, length: STEP * 3.1, spread: STEP * 0.9, ease: SNAP })
  const changes: [Morph, Shape][] = [
    [onBeat(first, digits, s(1)), digits],
    [onBeat(digits, days, s(2)), days],
    [morph({ from: days, to: total, start: s(4) - STEP * 2.6, length: STEP * 2.6, spread: STEP * 1.4, swirl: 26, ease: RUSH }), total],
    [onBeat(total, followers, AT.followers[0]), followers],
    [morph({ from: followers, to: record, start: s(6, 14), length: AT.drop - s(6, 14), swirl: 10, ease: IN }), record],
    [morph({ from: record, to: hours, start: s(8, 4), length: STEP * 2.6, spread: STEP * 0.8, swirl: 40, ease: INOUT }), hours],
    [morph({ from: hours, to: cards, start: AT.cards[0] - STEP * 3, length: STEP * 3, swirl: 90, ease: SNAP, arrive: (dot) => AT.cards[cards.card[dot] ?? 0] ?? 0 }), cards],
    ...ranks.map((rank, index): [Morph, Shape] => [morph({ from: ranks[index - 1] ?? cards, to: rank, start: (AT.posts[index] ?? 0) - STEP * 1.9, length: STEP * 2.1, spread: STEP * 0.4, swirl: 60, ease: SNAP }), rank]),
    [morph({ from: ranks.at(-1) ?? cards, to: last, start: AT.end - STEP * 2.6, length: STEP * 2.2, spread: STEP * 0.4, swirl: 160, ease: IN }), last],
  ]
  const still = new Map<Shape, Cloud>()
  return {
    face,
    ending: last,
    at: (t) => {
      let shape: Shape = first
      for (const [change, next] of changes) {
        if (t < change.start) break
        if (t < change.end) return change.paint(t)
        shape = next
      }
      const cloud = still.get(shape) ?? cloudOf(shape.count)
      still.set(shape, cloud)
      shape.place(t, cloud)
      return cloud
    },
  }
}

const stages = new WeakMap<DotsReel, { portrait: Portrait; stage: Stage }>()

export const prepared = (film: DotsFilm): Stage => {
  const known = stages.get(film.reel)
  if (known?.portrait === film.portrait) return known.stage
  const stage = stageOf(film)
  stages.set(film.reel, { portrait: film.portrait, stage })
  return stage
}

type Line = Style & { x: number; y: number; at: number; out?: number; color?: string; align?: Align }

// Text sits on its baseline, rises on a hit and leaves before the next scene lands.
const up = (ctx: Ctx, t: number, value: string, { y, color = WHITE, ...line }: Line) =>
  value && t >= line.at - 1 && (line.out === undefined || t < line.out + 16) && rise(ctx, t, { ...line, lines: [value], y: y - baseline(line.size), color })

const count = (ctx: Ctx, t: number, value: string, { y, color = WHITE, ...line }: Line & { length?: number }) =>
  t >= line.at - 1 && (line.out === undefined || t < line.out + 16) && odometer(ctx, t, value, { weight: 500, ...line, y: y - baseline(line.size), color })

const address = (ctx: Ctx, t: number) => {
  const shown = Math.max(go(t, s(0, 6), 14) * (1 - go(t, s(0, 13), 10)), go(t, s(1, 1), 14) * (1 - go(t, AT.end - STEP * 1.6, 8)))
  if (shown <= 0) return
  ctx.globalAlpha = shown
  text(ctx, ADDRESS, { size: 26, weight: 400, x: S - M, y: M + 24 - baseline(26), color: MUTE, align: 'right' })
  ctx.globalAlpha = 1
}

const foot = (ctx: Ctx, t: number, { handle }: DotsReel, face: Face, at: number, out: number) => {
  if (!handle || t < at || t > out + 12) return
  const shown = go(t, at, 18) * (1 - go(t, out, 9, 0, 1, IN))
  round(ctx, face.grey, M + 19, S - M - 13, 19 * shown)
  ctx.globalAlpha = shown
  text(ctx, handle, { size: 26, x: M + 52, y: S - M - 4 - baseline(26), color: WHITE })
  ctx.globalAlpha = 1
}

const box = (ctx: Ctx, x: number, y: number, width: number, height: number) => {
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, 34)
}

const words = (ctx: Ctx, t: number, reel: DotsReel, face: Face) => {
  if (t < s(1)) {
    const out = s(1) - STEP * 2.6
    const size = Math.min(...reel.title.map((line) => fit(line, { size: 112 }, 560)))
    reel.title.forEach((line, index) => up(ctx, t, line, { size, x: M - 4, y: M + size * 0.76 + index * size * 1.02, at: s(0, 2 + index * 2), out: out + index * 2 }))
    foot(ctx, t, reel, face, s(0, 8), out)
  } else if (t < s(2)) {
    up(ctx, t, reel.figures, { size: fit(reel.figures, { size: 64 }, 640), x: M - 3, y: M + 49, at: s(1), out: s(2) - STEP * 2.4 })
  } else if (t < s(4)) {
    const out = s(4) - STEP * 2.6
    reel.days.heading.forEach((line, index) => up(ctx, t, line, { size: 64, x: M - 3, y: M + 49 + index * 65, at: s(2) + index * 4, out }))
    up(ctx, t, reel.days.note, { size: 28, weight: 400, x: M, y: M + 164, at: s(2, 4), out, color: MUTE })
    if (t >= s(3)) {
      const [x, y] = ringTop(reel, t)
      const top = Math.max(y, 74)
      const wide = Math.max(widthOf(reel.days.label, { size: 48 }), widthOf(reel.days.value, { size: 30, weight: 400 }))
      ctx.globalAlpha = 0.82 * go(t, s(3, 4), 12) * (1 - go(t, out, 8))
      ctx.fillStyle = BLACK
      ctx.fillRect(x + 14, top + 34, wide + 24, 100)
      ctx.globalAlpha = 1
      up(ctx, t, reel.days.label, { size: 48, x: x + 24, y: top + 78, at: s(3, 4), out })
      up(ctx, t, reel.days.value, { size: 30, weight: 400, x: x + 25, y: top + 118, at: s(3, 4) + 4, out, color: MUTE })
    }
    foot(ctx, t, reel, face, s(2, 4), out)
  } else if (t < s(5)) {
    const out = s(5) - STEP * 2.2
    const size = fit(reel.total.value, { size: 260, weight: 500 }, S - M * 2 + 10)
    count(ctx, t, reel.total.value, { size, x: M - size * 0.05, y: M + 62 + size * 0.76, at: s(4) - 6, length: STEP * 5.4, out })
    const under = M + 136 + size * 0.76
    up(ctx, t, reel.total.label, { size: 54, x: M, y: under, at: s(4, 4), out })
    up(ctx, t, reel.total.note, { size: 30, weight: 400, x: S - M, y: under - 4, at: s(4, 6), out, color: MUTE, align: 'right' })
  } else if (t < s(7)) {
    const out = s(6, 9)
    const size = fit(reel.climb.value, { size: 196, weight: 500 }, 700)
    count(ctx, t, reel.climb.value, { size, x: M - 8, y: M + 146, at: s(5) - 4, length: s(6) - s(5), out })
    up(ctx, t, reel.climb.label, { size: 48, x: M, y: M + 212, at: s(5, 4), out })
    foot(ctx, t, reel, face, s(5, 4), out)
  } else if (t < s(8, 8)) {
    const out = s(8, 3)
    const { label, line, figures } = reel.record
    up(ctx, t, label, { size: fit(label, { size: 92 }, 700), x: M - 4, y: M + 70, at: AT.drop, out })
    up(ctx, t, line, { size: 28, weight: 400, x: M, y: M + 120, at: s(7, 4), out, color: MUTE })
    figures.forEach(({ value, label: name }, index) => {
      const [x, at] = [M + index * 344, s(7, [4, 8, 12][index] ?? 12)]
      count(ctx, t, value, { size: fit(value, { size: 92, weight: 500 }, 292), x: x - 3, y: 958, at, length: STEP * 3, out: out + index * 2 })
      up(ctx, t, name, { size: fit(name, { size: 30, weight: 400 }, 310), weight: 400, x, y: 1008, at: at + 4, out: out + index * 2, color: MUTE })
    })
  } else if (t < AT.cards[0]) {
    const out = s(9, 5)
    const { names, marks, peak, label, note } = reel.hours
    const hits = landings(reel.hours)
    const now = Math.max(0, AT.hours.findLastIndex((at) => t >= at))
    const from = Math.max(0, hits.indexOf(now))
    const swept = Math.floor(go(t, AT.hours[now] ?? 0, STEP * 2.6, from, Math.max(from, hits.lastIndexOf(now)) + 0.99, LINEAR))
    const settled = t >= AT.hours[3]
    const hour = settled ? peak : swept
    const size = Math.min(...names.map((name) => fit(name, { size: 240 }, 700)))
    if (t >= AT.hours[0] && t < out + 14) {
      const jump = settled ? go(t, AT.hours[3], 14, 1.08, 1, POP) : 1
      if (t < out) {
        ctx.save()
        ctx.translate(M, M + 180)
        ctx.scale(jump, jump)
        glyphs(ctx, names[hour] ?? '', -10, 0, { size, color: settled ? WHITE : '#8f8f93' })
        ctx.restore()
      } else up(ctx, t, names[peak] ?? '', { size, x: M - 10, y: M + 180, at: 0, out })
    }
    up(ctx, t, label, { size: fit(label, { size: 48 }, S - M * 2), x: M, y: M + 252, at: s(8, 10), out })
    up(ctx, t, note, { size: 28, weight: 400, x: M, y: M + 298, at: s(8, 12), out, color: MUTE })
    marks.forEach(({ at: index, name }) => {
      const best = index === peak
      const at = best ? s(9) : AT.hours[hits[index] ?? 0]!
      const [first, last] = [index === 0, index === names.length - 1]
      up(ctx, t, name, { size: 26, weight: best ? 500 : 400, x: first ? M : last ? S - M : M + ((index + 0.5) * HOURS.width) / names.length, y: HOURS.base + 52, at, out, color: best ? WHITE : MUTE, align: first ? 'left' : last ? 'right' : 'center' })
    })
    foot(ctx, t, reel, face, s(8, 10), out)
  }
  if (t >= AT.end - 4) {
    up(ctx, t, reel.name, { size: fit(reel.name, { size: 104 }, S - M * 2), x: S / 2, y: 858, at: AT.end, align: 'center' })
    up(ctx, t, reel.line, { size: fit(reel.line, { size: 36, weight: 400 }, S - M * 2), weight: 400, x: S / 2, y: 916, at: s(13, 4), color: MUTE, align: 'center' })
    up(ctx, t, reel.invite, { size: 34, x: S / 2, y: 1018, at: s(13, 7), align: 'center' })
  }
}

const reactions = (ctx: Ctx, t: number, { reactions: { heading, cards } }: DotsReel) => {
  const leave = AT.posts[0] - STEP * 2.6
  if (t < AT.cards[0] - STEP * 2 || t > leave + 30) return
  up(ctx, t, heading, { size: fit(heading, { size: 60 }, 680), x: M - 2, y: M + 50, at: AT.cards[0], out: leave })
  cards.forEach(({ label, value, share }, index) => {
    const at = AT.cards[index] ?? 0
    const shown = go(t, at - STEP * (index === 0 ? 0.9 : 1.4), STEP * 1.9)
    const gone = go(t, leave + index * 2, STEP * 1.5, 0, 1, IN)
    if (shown <= 0 || gone >= 1) return
    const { x, y } = cardAt(index)
    ctx.save()
    ctx.globalAlpha = Math.min(1, shown * 1.3) * (1 - gone)
    ctx.translate(0, (1 - shown) * 90 - gone * 70)
    ctx.fillStyle = BLACK
    box(ctx, x, y, CARD.width, CARD.height)
    ctx.fill()
    text(ctx, label, { size: 38, x: x + 30, y: y + 58 - baseline(38), color: WHITE })
    text(ctx, share, { size: 28, weight: 400, x: x + CARD.width - 30, y: y + 56 - baseline(28), color: MUTE, align: 'right' })
    count(ctx, t, value, { size: fit(value, { size: 92, weight: 500 }, CARD.width - 60), x: x + 27, y: y + CARD.height - 34, at, length: STEP * 3 })
    ctx.restore()
  })
}

export const linesOf = (value: string, style: Style, room: number, most: number): string[] => {
  const lines = value.split(/\s+/).reduce<string[]>((all, word) => {
    const longer = `${all.at(-1) ?? ''} ${word}`.trim()
    return all.length > 0 && widthOf(longer, style) <= room ? [...all.slice(0, -1), longer] : [...all, word]
  }, [])
  const kept = lines.slice(0, most)
  if (lines.length > most) kept[most - 1] = `${(kept[most - 1] ?? '').replace(/[\s,.;:…]+$/, '')}…`
  return kept.map((line) => clipped(line, style, room))
}

const posts = (ctx: Ctx, t: number, { posts: { heading, cards } }: DotsReel) => {
  const [first] = AT.posts
  if (t < first - STEP * 2 || t > AT.end + 4) return
  const entered = cards.map((_, index) => go(t, (AT.posts[index] ?? 0) - STEP * 1.7, STEP * 2.4, 0, 1, SNAP))
  const fall = go(t, AT.end - STEP * 2, STEP * 2, 0, 1180, IN)
  up(ctx, t, heading, { size: fit(heading, { size: 56 }, 680), x: M, y: M + 48, at: first, out: AT.end - STEP * 1.8 })
  cards.forEach((_, index) => {
    const shown = entered[index] ?? 0
    if (shown <= 0) return
    const rank = cards.length - index
    const card = cards[rank - 1]!
    const deep = entered.slice(index + 1).reduce((total, value) => total + value, 0)
    const inset = deep * 17
    const [x, y, width] = [M + inset, FRONT - deep * STACK + (1 - shown) * 640 + fall, S - 2 * (M + inset)]
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,.55)'
    ctx.shadowBlur = 30 * (ctx.getTransform().a || 1)
    ctx.fillStyle = BLACK
    box(ctx, x, y, width, S - M - FRONT)
    ctx.fill()
    ctx.restore()
    ctx.strokeStyle = 'rgba(255,255,255,.085)'
    ctx.lineWidth = 1.5
    ctx.stroke()
    const [front, strip] = [clamp(1 - deep * 2.2), clamp((deep - 0.45) * 2)]
    if (front > 0) {
      ctx.globalAlpha = front
      const style = { size: 54, weight: 500 }
      linesOf(card.title, style, rank === 1 ? 590 : 540, 3).forEach((line, row) => text(ctx, line, { ...style, x: M + 32, y: y + 76 + row * 58 - baseline(54), color: WHITE }))
      const size = fit(card.value, { size: 132, weight: 500 }, 560)
      glyphs(ctx, card.value, M + 26, y + 438, { size, color: WHITE })
      text(ctx, card.label, { size: 30, weight: 400, x: M + 32, y: y + 484 - baseline(30), color: MUTE })
    }
    if (strip > 0) {
      const size = 32 * (1 - deep * 0.035)
      const base = y + 58 - baseline(size)
      const color = `rgba(245,245,243,${lerp(0.92, 0.36, clamp(deep / 4))})`
      ctx.globalAlpha = strip
      const room = width - 74 - 60 - widthOf(card.value, { size })
      text(ctx, String(rank), { size, weight: 400, x: x + 30, y: base, color: MUTE })
      text(ctx, clipped(card.title, { size }, room), { size, x: x + 74, y: base, color })
      text(ctx, card.value, { size, x: x + width - 30, y: base, color, align: 'right' })
    }
    ctx.globalAlpha = 1
  })
}

const faces = (ctx: Ctx, t: number, { grey, color }: Face) => {
  const beat = pulse(t)
  const small = go(t, s(2) - 4, 22, 0, 1, POP) * (1 - go(t, s(4) - STEP * 2.6, STEP * 1.6, 0, 1, IN))
  if (small > 0.01) {
    const radius = RING.face * small * (1 + 0.03 * beat)
    ctx.fillStyle = BLACK
    ctx.beginPath()
    ctx.arc(RING.x, RING.y - RING.lift, radius + 10, 0, Math.PI * 2)
    ctx.fill()
    round(ctx, grey, RING.x, RING.y - RING.lift, radius)
  }
  if (t > AT.followers[0] - 1 && t < AT.drop) {
    const { x, y, radius } = faceAmong(t)
    round(ctx, grey, x, y, radius * (1 + 0.03 * beat))
  }
  const big = go(t, AT.drop - 1, 20, 0, 1, POP) * (1 - go(t, s(8, 6) - 1, STEP, 0, 1, OUT))
  if (big > 0.01) round(ctx, color, BURST.x, BURST.y, BURST.face * big * (1 + 0.06 * beat))
}

export const reveal = (ctx: Ctx, t: number, { color }: Face) => {
  if (t < AT.wipe) return
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(splitAt(t, 0), 0)
  ctx.lineTo(S * 2, 0)
  ctx.lineTo(S * 2, S)
  ctx.lineTo(splitAt(t, S), S)
  ctx.clip()
  round(ctx, color, FINAL.x, FINAL.y, FINAL.radius)
  ctx.restore()
}

const zoomAt = (t: number) => {
  if (t >= AT.cards[0] - STEP * 3 && t < AT.end) return 1
  return 1 + (t >= s(2) && t < s(4) ? 0.004 : 0.013) * pulse(t)
}

export const paintDots = (ctx: Ctx, film: DotsFilm, t: number, pixel: number) => {
  const { face, at } = prepared(film)
  const { reel } = film
  ctx.setTransform(pixel, 0, 0, pixel, 0, 0)
  ground(ctx, BLACK)
  const panel = go(t, AT.cards[0] - STEP * 1.6, STEP * 1.8) * (1 - go(t, AT.end - STEP, STEP * 1.4, 0, 1, OUT))
  if (panel > 0) {
    ctx.globalAlpha = panel
    ground(ctx, PANEL)
    ctx.globalAlpha = 1
  }
  reactions(ctx, t, reel)
  posts(ctx, t, reel)
  reveal(ctx, t, face)
  paintCloud(ctx, at(t), pixel, zoomAt(t))
  faces(ctx, t, face)
  words(ctx, t, reel, face)
  address(ctx, t)
}

// The first frame of the MP4 is what feeds show before anyone presses play.
export const paintDotsCover = (ctx: Ctx, film: DotsFilm, pixel: number) => paintDots(ctx, film, s(0, 12), pixel)

export const DOTS_POSTER = s(3, 8)
