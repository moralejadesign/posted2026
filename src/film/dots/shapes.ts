import { fit, glyphs, S, widthOf, type Ctx } from '../pen'
import { IN, INOUT, LINEAR, OUT, POP, bezier, go, lerp } from '../time'
import { bell, clamp, cloudOf, hash, lattice, smooth, stencil, type Cloud, type Shape } from './cloud'
import type { Face } from './face'
import type { DotsReel, Kind } from './reel'
import { onHits, pulse, s, STEP } from './score'

export const M = 56
export const FRONT = 506
export const STACK = 92
export const CARD = { gap: 24, width: (S - M * 2 - 24) / 2, height: 420, top: S - M - 420 * 2 - 24 }
export const RING = { x: 540, y: 742, radius: 436, tilt: 0.42, roll: -0.17, face: 132, lift: 66 }
export const FINAL = { x: 540, y: 400, radius: 318 }

export const AT = {
  followers: [s(5), s(5, 4), s(5, 8), s(5, 12), s(6)],
  drop: s(7),
  hours: [s(8, 8), s(8, 10), s(8, 12), s(9)],
  cards: [s(9, 8), s(9, 12), s(10), s(10, 4)],
  posts: [s(11), s(11, 4), s(11, 8), s(11, 12), s(12)],
  end: s(13),
  wipe: s(13, 4),
} as const

const TAU = Math.PI * 2
const FULL = 0.41

type Dot = { x: number; y: number; r: number; v: number; h: number; k?: number }

const resting = (dots: Dot[]): Cloud => {
  const cloud = cloudOf(dots.length)
  dots.forEach((dot, index) => {
    cloud.x[index] = dot.x
    cloud.y[index] = dot.y
    cloud.r[index] = dot.r
    cloud.v[index] = dot.v
    cloud.k[index] = dot.k ?? 0
    cloud.h[index] = dot.h
  })
  return cloud
}

const copy = (from: Cloud, to: Cloud) => {
  to.x.set(from.x)
  to.y.set(from.y)
  to.r.set(from.r)
  to.v.set(from.v)
  to.k.set(from.k)
  to.h.set(from.h)
}

const radiusOf = (gap: number, light: number) => gap * FULL * (0.86 + 0.14 * clamp(light))

const footed = (y: number) => 1 - smooth(S - 150, S - 88, y)

export const cover = (face: Face): Shape => {
  const [gap, cx, cy, size] = [6.9, 590, 610, 1230]
  const far: { x: number; y: number; r: number }[] = []
  const dots = lattice(gap, [0, 60, S, S]).flatMap(({ x, y, i, j }): Dot[] => {
    const [dx, dy] = [(x - cx) / 500, (y - cy) / 520]
    const r = Math.hypot(dx, dy)
    const noise = hash(i, j, 5)
    const edge = 1 - smooth(0.62, 1.02, r + (noise - 0.5) * 0.2)
    if (noise > edge * 2.6) return []
    const title = 1 - (1 - smooth(400, 560, x + (y - 60) * 0.72)) * (1 - smooth(270, 330, y))
    const halo = bell(r - 0.88, 0.13) * smooth(-0.35, 0.75, dx - (y - cy) / 1100)
    const v = face.light((x - cx) / size + 0.503, (y - cy) / size + 0.469) * edge * title * footed(y) * (1 + 0.9 * halo)
    if (v < 0.045) return []
    const angle = Math.atan2(dy, dx) + (hash(i, j, 6) - 0.5) * 0.9
    const reach = 140 + 700 * hash(i, j, 7) ** 1.4
    far.push({ x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, r })
    return [{ x, y, r: radiusOf(gap, v), v, k: halo * 0.95, h: hash(i, j, 1) }]
  })
  const rest = resting(dots)
  return {
    count: rest.count,
    place: (t, out) => {
      copy(rest, out)
      const held = go(t, s(0) - 2, STEP * 3.6, 0, 0.6) + go(t, s(0, 4), STEP * 3.6, 0, 0.27) + go(t, s(0, 8), STEP * 3, 0, 0.13)
      const wave = go(t, s(0, 8), STEP * 7, 0.45, 1.25, LINEAR)
      const beat = pulse(t)
      for (let index = 0; index < rest.count; index++) {
        const { x, y, r } = far[index]!
        const loose = held >= 0.999 ? 0 : (1 - held) ** (1.1 + rest.h[index]! * 1.1)
        out.x[index]! += x * loose
        out.y[index]! += y * loose
        out.v[index]! *= (0.3 + 0.7 * (1 - loose)) * (1 + 0.16 * beat)
        out.k[index] = Math.max(rest.k[index]! * (0.35 + 0.65 * held), loose * 0.5, bell(r - wave, 0.09) * smooth(0.6, 0.8, r) * 0.9)
      }
    },
  }
}

const YEAR = { top: 176, size: 640 }

export const yearDigits = ({ year }: DotsReel): Shape => {
  const gap = 14
  const lines = [year.slice(0, 2), year.slice(2)]
  const style = { weight: 600, track: -0.07 }
  const size = Math.min(...lines.map((line) => fit(line, { ...style, size: YEAR.size }, 960)))
  const mask = stencil((ctx) => lines.forEach((line, index) => glyphs(ctx, line, S / 2 - widthOf(line, { ...style, size }) / 2, YEAR.top + size * 0.71 + index * size * 0.742, { ...style, size, color: '#fff' })))
  const rest = resting(lattice(gap).flatMap(({ x, y, i, j }): Dot[] => (mask(x, y) < 0.4 ? [] : [{ x, y, r: radiusOf(gap, 1), v: 1, h: hash(i, j, 1) }])))
  const middle = YEAR.top + size * 0.73
  const hits = [s(1, 2), s(1, 4), s(1, 8), s(1, 12)]
  return {
    count: rest.count,
    place: (t, out) => {
      copy(rest, out)
      const band = lerp(330, 1230, onHits(t, hits, STEP * 2.4))
      const shine = lerp(0, 2.6, onHits(t, hits, STEP * 2.4))
      const beat = pulse(t)
      for (let index = 0; index < rest.count; index++) {
        const [x, y] = [rest.x[index]!, rest.y[index]!]
        const wave = bell(x * 0.8 + y * 0.6 - band, 105)
        out.v[index] = Math.max((0.3 + 0.7 * (0.5 + 0.5 * Math.sin(x * 0.0055 - y * 0.0042 + 0.7 - shine))) * (1 + 0.18 * beat), wave)
        out.k[index] = wave
        out.r[index]! *= 1 + 0.12 * beat * wave
        out.x[index]! += (y < middle ? -1 : 1) * 7 * beat
      }
    },
  }
}

const BEST_ANGLE = (300 / 360) * TAU

const spinAt = (t: number) => go(t, s(2, 0), STEP * 16, 2.1, 0, INOUT) - go(t, s(3, 4), STEP * 12, 0, 0.05, LINEAR)

const onRing = (angle: number): [number, number] => {
  const [x, y] = [Math.cos(angle) * RING.radius, Math.sin(angle) * RING.radius * RING.tilt]
  return [RING.x + x * Math.cos(RING.roll) - y * Math.sin(RING.roll), RING.y + x * Math.sin(RING.roll) + y * Math.cos(RING.roll)]
}

const levelsOf = ({ days }: DotsReel) => days.values.map((value) => Math.max(1, Math.round(value / days.unit)))

const HEADING = { right: 640, bottom: 250 }

const angleOf = ({ days }: DotsReel, day: number, t: number) => BEST_ANGLE + spinAt(t) + ((day - days.best) / days.values.length) * TAU

// The columns are as tall as they can be without any of them crossing the heading while the year turns.
const rises = new WeakMap<DotsReel, number>()

const riseOf = (reel: DotsReel) => {
  const known = rises.get(reel)
  if (known !== undefined) return known
  const levels = levelsOf(reel)
  let step = Math.min(12, 455 / (levels[reel.days.best] ?? 1))
  for (let t = s(2, 2); t <= s(4); t += STEP)
    levels.forEach((level, day) => {
      const [x, y] = onRing(angleOf(reel, day, t))
      if (day !== reel.days.best && x < HEADING.right && y < RING.y) step = Math.min(step, (y - HEADING.bottom) / level)
    })
  rises.set(reel, step)
  return step
}

export const ringTop = (reel: DotsReel, t: number): [number, number] => {
  const [x, y] = onRing(BEST_ANGLE + spinAt(t))
  return [x, y - Math.max(1, Math.round((reel.days.values[reel.days.best] ?? 0) / reel.days.unit)) * riseOf(reel) * go(t, s(3), STEP * 2.6)]
}

export const ring = (reel: DotsReel): Shape => {
  const { values, best, from, to } = reel.days
  const levels = levelsOf(reel)
  const step = riseOf(reel)
  const starts = [s(2), s(2, 4), s(2, 8), s(2, 12)]
  const count = levels.reduce((total, level) => total + level, 0)
  return {
    count,
    place: (t, out) => {
      const glow = go(t, s(3), STEP * 2)
      const beat = pulse(t)
      const flash = t < s(2) ? 0 : Math.exp((s(2) - t) / 9)
      let index = 0
      levels.forEach((level, day) => {
        const angle = angleOf(reel, day, t)
        const depth = 0.5 + 0.5 * Math.sin(angle)
        const hot = day === best
        const quarter = Math.min(3, Math.floor((day / values.length) * 4))
        const wait = ((day / values.length) * 4 - quarter) * STEP
        const grown = hot ? go(t, s(3), STEP * 2.6) : go(t, starts[quarter]! + wait, STEP * 2.4, 0, 1, POP) * (1 + 0.1 * beat * hash(day, 2))
        const near = hot ? 1 : Math.abs(day - best) < 12 ? 0.6 : 0
        const known = day >= from && day < to ? 1 : 0.4
        const [x, y] = onRing(angle)
        const radius = Math.min(step * 0.62, hot ? 3.3 : 1.75 + depth * 0.8)
        for (let floor = 0; floor < level; floor++, index++) {
          out.x[index] = x
          out.y[index] = y - (floor * step + (day & 1 ? step / 2 : 0)) * grown
          out.r[index] = Math.max(0.9, radius) * (1 + 0.7 * flash)
          out.v[index] = (hot ? 0.75 : (0.24 + 0.62 * depth) * (0.68 + (0.6 * floor) / level)) * known * (0.35 + 0.65 * Math.min(1, grown)) * (1 + 0.15 * beat)
          out.v[index]! += flash
          out.k[index] = Math.max(near * glow, flash * 0.8)
          out.h[index] = hash(day, floor)
        }
      })
    },
  }
}

const DOME = { area: 577_000, top: 508, curve: 1132 }

export const dome = ({ total }: DotsReel): Shape => {
  const gap = clamp(Math.sqrt(DOME.area / total.dots), 9, 58)
  const cy = DOME.top + DOME.curve
  const lit = lattice(gap, [0, 0, S, S - Math.max(0, gap - 20)])
    .map((point) => ({ ...point, far: Math.hypot(point.x - S / 2, point.y - cy) }))
    .sort((one, other) => one.far - other.far)
    .slice(0, total.dots)
  const rim = lit.at(-1)?.far ?? DOME.curve
  const rest = resting(lit.map(({ x, y, i, j }) => ({ x, y, r: radiusOf(gap, 0.9), v: 1, h: hash(i, j, 1) })))
  const down = lit.map(({ far }) => rim - far)
  const hits = [s(4, 2), s(4, 4), s(4, 8), s(4, 12)]
  return {
    count: rest.count,
    place: (t, out) => {
      copy(rest, out)
      const sun = lerp(170, 720, onHits(t, hits, STEP * 2.6))
      const beat = pulse(t)
      for (let index = 0; index < rest.count; index++) {
        const [x, y, deep] = [rest.x[index]!, rest.y[index]!, down[index]!]
        const near = bell(x - sun, 330)
        const cloud = 0.5 + 0.5 * Math.sin(x * 0.016 + Math.sin(y * 0.021) * 2.2 + t * 0.012) * Math.sin(y * 0.027 - x * 0.006)
        const ripple = bell(deep - (1 - clamp(beat)) * 420, 60) * 0.22
        out.v[index] = Math.max(0.09, Math.exp(-deep / 150) * (0.4 + 0.75 * near) + 0.3 * cloud * Math.exp(-deep / 330) + ripple)
        out.k[index] = Math.exp(-deep / (gap * 3.4)) * near * 0.9
        out.y[index]! -= beat * 9 * Math.exp(-deep / 200)
      }
    },
  }
}

const FOLLOWERS = { x: 540, y: 655, radius: 372, face: 92, turn: 2.399963 }
const PULL = bezier(0.62, -0.12, 0.9, 0.5)
const JOINED = [0.1, 0.24, 0.44, 0.7, 1]

const closing = (t: number) => go(t, s(6, 5), AT.drop - s(6, 5), 0, 1, PULL)

export const faceAmong = (t: number) => {
  const gone = closing(t)
  return { x: FOLLOWERS.x, y: lerp(FOLLOWERS.y, BURST.y, gone), radius: FOLLOWERS.face * go(t, AT.followers[0] - 6, 22, 0, 1, POP) * (1 - 0.8 * gone) }
}

// Every new follower is a dot that flies in and takes the next place of a sunflower, in the order they arrived.
export const bloom = ({ climb: { dots: count } }: DotsReel): Shape => {
  const inner = FOLLOWERS.face + 16
  const radius = Math.min(FOLLOWERS.radius, Math.sqrt(inner ** 2 + count * 26 ** 2))
  const room = (radius ** 2 - inner ** 2) / count
  const size = Math.min(9, Math.sqrt(room) * 0.47)
  const seats = Array.from({ length: count }, (_, index) => {
    const wave = JOINED.findIndex((share) => (index + 0.5) / count <= share)
    const before = JOINED[wave - 1] ?? 0
    const place = ((index + 0.5) / count - before) / ((JOINED[wave] ?? 1) - before)
    return { r: Math.sqrt(inner ** 2 + (index + 0.5) * room), angle: index * FOLLOWERS.turn, land: (AT.followers[wave] ?? 0) + (place * 1.5 + hash(index, 3) * 0.5) * STEP - (wave === 0 ? STEP : 0), chance: hash(index, 1) }
  })
  const fly = STEP * 3.8
  return {
    count,
    place: (t, out) => {
      const beat = pulse(t)
      const tight = closing(t)
      const spin = (t - AT.followers[0]) * 0.0032
      const { x: cx, y: cy } = faceAmong(t)
      seats.forEach(({ r, angle, land, chance }, index) => {
        const raw = clamp((t - land + fly) / fly)
        const near = OUT(raw)
        const ring = bell(r - lerp(inner, radius * 1.25, clamp((t - land) / 30)), 60)
        const reach = lerp(r + 560 + 300 * chance, r, near) * (1 + 0.022 * beat) * (1 - 0.86 * tight)
        const turned = angle + spin - (1 - near) * (1.5 + chance) + tight * (3.4 - 1.5 * (r / radius))
        const arm = 0.5 + 0.5 * Math.sin(((index % 34) / 34) * TAU * 3 + r * 0.012 - t * 0.035)
        const fresh = Math.exp(-Math.max(0, t - land) / 15) * smooth(0, 0.2, raw)
        out.x[index] = cx + Math.cos(turned) * reach
        out.y[index] = cy + Math.sin(turned) * reach
        out.r[index] = size * (1 + 0.35 * fresh)
        out.v[index] = smooth(0, 0.2, raw) * (0.26 + 0.6 * arm * arm + 0.5 * fresh + 0.12 * beat + 0.4 * tight) * (1 + 0.2 * ring)
        out.k[index] = Math.max(fresh * 1.1, clamp(tight * 1.6))
        out.h[index] = chance
      })
    },
  }
}

export const BURST = { x: 540, y: 545, face: 128 }

export const burst = (): Shape => {
  const [gap, inner] = [11.5, 148]
  const rays = Array.from({ length: 96 }, (_, ray) => 130 + 280 * hash(ray, 9) ** 1.6 + (ray % 8 === 0 ? 170 : 0))
  const from: { dx: number; dy: number; r: number }[] = []
  const rest = resting(
    lattice(gap).flatMap(({ x, y, i, j }): Dot[] => {
      const [dx, dy] = [x - BURST.x, y - BURST.y]
      const r = Math.hypot(dx, dy)
      if (r < inner) return []
      const turn = ((Math.atan2(dy, dx) / TAU + 1) % 1) * 96
      const ray = Math.floor(turn)
      const reach = lerp(rays[ray] ?? 0, rays[(ray + 1) % 96] ?? 0, turn - ray)
      const light = clamp(1.22 - ((r - inner) * (1 + 0.75 * (dy / r) ** 2)) / reach)
      const v = light * smooth(205, 300, y) * (1 - smooth(790, 860, y))
      if (hash(i, j, 4) > light * 1.9 || v < 0.045) return []
      from.push({ dx, dy, r })
      return [{ x, y, r: radiusOf(gap, v), v, k: 0.35 + light * 0.6, h: hash(i, j, 1) }]
    }),
  )
  return {
    count: rest.count,
    place: (t, out) => {
      copy(rest, out)
      const open = go(t, AT.drop, STEP * 3.4)
      const beat = t < AT.drop ? 0 : pulse(t)
      for (let index = 0; index < rest.count; index++) {
        const { dx, dy, r } = from[index]!
        const shock = bell(r - inner - (1 - clamp(beat)) * 460, 70) * clamp(beat * 2.4) * open
        const size = lerp(0.13 + 0.05 * hash(index, 2), 1 + 0.05 * beat + 0.05 * shock, open)
        out.x[index] = BURST.x + dx * size
        out.y[index] = BURST.y + dy * size
        out.v[index] = lerp(1, rest.v[index]! * (1 + 0.9 * shock), open)
        out.r[index]! *= 1 + 0.35 * shock
        out.k[index] = lerp(0.25, Math.max(rest.k[index]!, shock), open)
      }
    },
  }
}

const DOT = 11.2
const FALL = 32

export const HOURS = { base: 905, width: S - M * 2 }

// Each hit lands a quarter of the posts, so all four weigh the same whatever the schedule.
export const landings = ({ counts }: DotsReel['hours']): number[] => {
  const total = Math.max(1, counts.reduce((sum, count) => sum + count, 0))
  let before = 0
  return counts.map((count) => {
    const hit = Math.min(3, Math.floor(((before + count / 2) / total) * 4))
    before += count
    return hit
  })
}

export const rain = ({ hours }: DotsReel): Shape => {
  const { counts, peak } = hours
  const most = Math.max(1, ...counts)
  const hits = landings(hours)
  const width = HOURS.width / counts.length
  const wide = Math.floor(width / DOT)
  const row = Math.min(DOT, 430 / (Math.ceil(most / wide) * 2))
  const dots = counts.flatMap((count, hour) => Array.from({ length: count }, (_, index) => ({ hour, count, index, floor: Math.floor(index / wide) * 2 + ((index % wide) & 1), side: (index % wide) - (wide - 1) / 2 })))
  return {
    count: Math.max(1, dots.length),
    place: (t, out) => {
      const light = go(t, s(9), STEP * 2)
      const leave = s(9, 5)
      const beat = pulse(t)
      out.v.fill(0)
      dots.forEach(({ hour, count, index, floor, side }, at) => {
        const land = AT.hours[hits[hour]!]! + floor * 0.3 + hash(hour, index, 2) * 3
        const fall = clamp((t - land + FALL) / FALL)
        const jump = t < land ? 0 : beat * floor * row * 0.07
        const gone = go(t, leave + hour * 0.35, STEP * 2.8, 0, 1, IN)
        const lit = hour === peak ? 1 : bell(hour - peak, 1.1) * 0.5
        out.x[at] = M + (hour + 0.5) * width + side * DOT
        out.y[at] = lerp(-60 - hash(hour, index, 4) * 260, HOURS.base - floor * row - jump, fall ** 1.8) + gone * 420
        out.r[at] = Math.min(6.2, row * 0.56)
        out.v[at] = 0.26 + 0.62 * (count / most) + 0.12 * hash(hour, index) + 0.3 * (1 - fall)
        out.v[at]! *= 1 - gone
        out.k[at] = Math.max(lit * light, (1 - fall) * 0.6)
        out.h[at] = hash(hour, index, 1) * (hour === peak ? 0.85 : 1)
      })
    },
  }
}

const ICONS: Record<Kind, (ctx: Ctx) => void> = {
  likes: (ctx) => {
    ctx.moveTo(0, 92)
    ctx.bezierCurveTo(-150, -10, -112, -112, -52, -112)
    ctx.bezierCurveTo(-22, -112, -4, -92, 0, -72)
    ctx.bezierCurveTo(4, -92, 22, -112, 52, -112)
    ctx.bezierCurveTo(112, -112, 150, -10, 0, 92)
  },
  reposts: (ctx) => {
    for (const side of [1, -1]) {
      ctx.moveTo(-82 * side, -119 * side)
      ctx.lineTo(-130 * side, -59 * side)
      ctx.lineTo(-95.5 * side, -59 * side)
      ctx.lineTo(-95.5 * side, 71.5 * side)
      ctx.lineTo(22 * side, 71.5 * side)
      ctx.lineTo(22 * side, 44.5 * side)
      ctx.lineTo(-68.5 * side, 44.5 * side)
      ctx.lineTo(-68.5 * side, -59 * side)
      ctx.lineTo(-34 * side, -59 * side)
      ctx.closePath()
    }
  },
  replies: (ctx) => {
    ctx.ellipse(0, -16, 128, 98, 0, 0, TAU)
    ctx.moveTo(-84, 42)
    ctx.lineTo(-104, 112)
    ctx.lineTo(-10, 74)
    ctx.closePath()
  },
  saves: (ctx) => {
    ctx.moveTo(-72, -114)
    ctx.lineTo(72, -114)
    ctx.lineTo(72, 108)
    ctx.lineTo(0, 52)
    ctx.lineTo(-72, 108)
    ctx.closePath()
  },
}

export const cardAt = (index: number) => ({ x: M + (index % 2) * (CARD.width + CARD.gap), y: CARD.top + Math.floor(index / 2) * (CARD.height + CARD.gap) })

export const icons = ({ reactions }: DotsReel): Shape & { card: Uint8Array } => {
  const gap = 10.4
  const cards: number[] = []
  const rest = resting(
    reactions.cards.flatMap(({ kind }, card) => {
      const { x: left, y: top } = cardAt(card)
      const [cx, cy] = [left + CARD.width - 158, top + 186]
      const mask = stencil((ctx) => {
        ctx.translate(cx, cy)
        ctx.scale(0.92, 0.92)
        ctx.beginPath()
        ICONS[kind](ctx)
        ctx.fill()
      })
      return lattice(gap, [left, top, left + CARD.width, top + CARD.height]).flatMap(({ x, y, i, j }): Dot[] => {
        if (mask(x, y) < 0.45) return []
        cards.push(card)
        const v = 0.16 + 0.9 * clamp(0.62 - 0.42 * ((x - cx) / 170) - 0.42 * ((y - cy) / 170))
        return [{ x, y, r: radiusOf(gap, v), v, h: hash(i, j, 1) }]
      })
    }),
  )
  const card = Uint8Array.from(cards)
  return {
    count: rest.count,
    card,
    place: (t, out) => {
      copy(rest, out)
      const beat = pulse(t)
      const best = go(t, s(10, 8), STEP * 2)
      for (let index = 0; index < rest.count; index++) {
        const mine = card[index]!
        const { x: left, y: top } = cardAt(mine)
        const [dx, dy] = [rest.x[index]! - left - CARD.width + 158, rest.y[index]! - top - 186]
        const landed = t >= AT.cards[mine]!
        const grown = 1 + (landed ? 0.07 * beat : 0)
        const shimmer = bell(dx + dy - lerp(-320, 420, go(t, AT.cards[mine]!, STEP * 4, 0, 1, LINEAR)), 70)
        out.x[index]! += dx * (grown - 1)
        out.y[index]! += dy * (grown - 1)
        out.k[index] = Math.max(shimmer, mine === reactions.best ? bell((dx + dy) / 170 + 0.1, 0.55) * best : 0)
        out.v[index]! += shimmer * 0.4
      }
    },
  }
}

export const numeral = (rank: number, at: number): Shape => {
  const gap = 12
  const style = { size: 640, weight: 600, track: -0.05 }
  const mask = stencil((ctx) => glyphs(ctx, String(rank), 996 - widthOf(String(rank), style), 1000, { ...style, color: '#fff' }))
  const rest = resting(
    lattice(gap, [M, 520, S - M, 1004]).flatMap(({ x, y, i, j }): Dot[] => {
      if (mask(x, y) < 0.4) return []
      const v = 1 - 0.55 * ((y - 540) / 460)
      return [{ x, y, r: radiusOf(gap, v), v, h: hash(i, j, 1) }]
    }),
  )
  return {
    count: rest.count,
    place: (t, out) => {
      copy(rest, out)
      const beat = pulse(t)
      const pass = lerp(560, 1180, go(t, at, STEP * 4, 0, 1, LINEAR))
      const stay = rank === 1 ? go(t, at, STEP * 3) : 0
      const sway = Math.sin((t - at) * 0.045) * 60
      for (let index = 0; index < rest.count; index++) {
        const slant = rest.x[index]! + (rest.y[index]! - 760) * 0.7
        out.k[index] = Math.max(bell(slant - pass, 70), stay * (bell(slant - 700 - sway, 150) * 0.95 + 0.25 * beat))
        out.v[index]! *= 1 + 0.25 * beat
        out.r[index]! *= 1 + 0.08 * beat
      }
    },
  }
}

const SWEEP = bezier(0.5, 0, 0.2, 1)

export const splitAt = (t: number, y: number) => lerp(980, 60, go(t, AT.wipe, STEP * 6.4, 0, 1, SWEEP)) - (y - FINAL.y) * 0.42

export const portraitDots = (face: Face): Shape => {
  const { x: cx, y: cy, radius } = FINAL
  const gap = 6.8
  const size = (radius * 2) / 0.84
  const [ox, oy] = [cx - radius - 0.08 * size, cy - radius - 0.03 * size]
  const far = radius * 1.17
  const outside: number[] = []
  const rest = resting(
    lattice(gap, [cx - far, cy - far, cx + far, cy + far]).flatMap(({ x, y, i, j }): Dot[] => {
      const r = Math.hypot(x - cx, y - cy) / radius
      const noise = hash(i, j, 5)
      const halo = r > 1.015
      if (r > 1.16 || (halo && noise > (1.18 - r) * 3.2)) return []
      const v = halo ? 0.35 + 0.6 * hash(i, j, 6) : face.light((x - ox) / size, (y - oy) / size)
      if (v < 0.045) return []
      outside.push(halo ? 1 : 0)
      return [{ x, y, r: radiusOf(gap, v), v, h: hash(i, j, 1) }]
    }),
  )
  return {
    count: rest.count,
    place: (t, out) => {
      copy(rest, out)
      const beat = pulse(t)
      const crash = t < AT.end ? 0 : Math.exp((AT.end - t) / 9)
      for (let index = 0; index < rest.count; index++) {
        const [x, y, chance] = [rest.x[index]!, rest.y[index]!, rest.h[index]!]
        const thrown = crash * (outside[index] ? 0.5 * chance : 0.1 + 0.1 * chance)
        out.x[index]! += (x - cx) * thrown
        out.y[index]! += (y - cy) * thrown
        const past = x - splitAt(t, y)
        const edge = bell(past, 62)
        if (outside[index]) {
          const lit = smooth(-30, 90, past)
          const twinkle = 0.55 + 0.45 * Math.sin(t * 0.09 + chance * 60)
          out.v[index]! *= 0.3 + 0.7 * lit * twinkle + 0.5 * edge + 0.7 * crash
          out.k[index] = Math.max(edge, lit * 0.8, crash)
        } else {
          out.v[index] = past > 24 * hash(index, 6) ? 0 : Math.max(rest.v[index]! * (1 + 0.2 * beat + 0.8 * crash), edge * 0.8)
          out.k[index] = Math.max(edge * 1.1, 0.55 * crash)
        }
      }
    },
  }
}

