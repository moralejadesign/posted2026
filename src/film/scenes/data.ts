import { corner } from '../address'
import { FIELD_DOTS, type Card, type Reel } from '../reel'
import {
  ACCENT, BONE, C, INK, S, baseline, blend, clipped, contextOf, disc, dot, fit, fitAll, frame, glyphs, graphemes, ground, handles, letters, odometer, rise, surface, text,
  widthOf, within, type Ctx, type Surface,
} from '../pen'
import { placeLabel, type Rect, type Segment } from '../place'
import { BEAT, CUT, IN, INOUT, LIFT, LINEAR, POP, RUSH, SETTLE, SNAP, b, go, kick, lerp, ticks } from '../time'

const remembered = <T>(make: (reel: Reel) => T) => {
  const made = new WeakMap<Reel, T>()
  return (reel: Reel): T => {
    const known = made.get(reel)
    if (known !== undefined) return known
    const fresh = make(reel)
    made.set(reel, fresh)
    return fresh
  }
}

const INNER = 168
const REACH = 345

const ringLayout = remembered((reel) => {
  const { ring } = reel
  const most = Math.max(1, ...ring.days)
  const angle = (index: number) => (index / ring.days.length) * Math.PI * 2 - Math.PI / 2
  const reachOf = (value: number) => INNER + 5 + (value / most) * REACH
  const segment = (index: number): Segment => {
    const radius = reachOf(ring.days[index] ?? 0)
    const [cos, sin] = [Math.cos(angle(index)), Math.sin(angle(index))]
    return { x1: C + cos * INNER, y1: C + sin * INNER, x2: C + cos * radius, y2: C + sin * radius }
  }
  const size = fit(ring.label, { size: 64, weight: 600 }, 470)
  const width = Math.max(widthOf(ring.label, { size, weight: 600 }), widthOf(ring.value, { size: 40 }))
  const heading = fitAll(ring.heading, { size: 64 }, 480)
  const main = segment(ring.best)
  const bars = ring.days.flatMap((value, index) => (index !== ring.best && value > most * 0.25 ? [segment(index)] : []))
  const taken: Rect[] = [
    { x: 62, y: S - 58 - heading * 1.02 * ring.heading.length, width: Math.max(...ring.heading.map((line) => widthOf(line, { size: heading }))), height: heading * 1.02 * ring.heading.length },
    { x: S - 64 - Math.max(...ring.note.map((line) => widthOf(line, { size: 36 }))), y: S - 62 - 43.2 * ring.note.length, width: 400, height: 43.2 * ring.note.length },
  ]
  return { most, angle, size, heading, taken, label: placeLabel({ x: main.x2, y: main.y2 }, { width, height: 114 }, [...taken, corner()], main, bars) }
})

export const ring = (ctx: Ctx, t: number, reel: Reel) => {
  const start = b(CUT.ring)
  const end = b(CUT.total)
  const { days, from, to, best, label, value, heading, note } = reel.ring
  const layout = ringLayout(reel)
  const burst = go(t, end - 15, 15, 0, 1, IN)
  const swing = (1 - go(t, start, b(2.3))) * 0.5
  const beat = kick(t) * 9
  ground(ctx, INK)
  const line = (index: number, amount: number, extra: number) => {
    const angle = layout.angle(index) - swing
    const radius = lerp(INNER + (5 + ((days[index] ?? 0) / layout.most) * REACH) * amount + extra, 800, burst)
    ctx.moveTo(C + Math.cos(angle) * INNER, C + Math.sin(angle) * INNER)
    ctx.lineTo(C + Math.cos(angle) * radius, C + Math.sin(angle) * radius)
  }
  for (const seen of [false, true]) {
    ctx.strokeStyle = seen ? BONE : blend('ink', 'bone', lerp(0.28, 1, burst))
    ctx.lineWidth = lerp(2.5, 17, burst)
    ctx.beginPath()
    days.forEach((_, index) => {
      if (index === best || (index >= from && index < to) !== seen) return
      const amount = go(t, start - 2 + (index / days.length) * b(1.7), 22)
      if (amount > 0) line(index, amount, beat * amount)
    })
    ctx.stroke()
  }
  const hit = go(t, start + b(1.95), 22, 0, 1, POP)
  if (hit > 0) {
    ctx.strokeStyle = ACCENT
    ctx.lineWidth = lerp(8, 17, burst)
    ctx.beginPath()
    line(best, hit, 0)
    ctx.stroke()
  }
  if (burst > 0.98) ground(ctx, BONE)
  const out = end - 18
  for (const [box, at] of [...layout.taken.map((box) => [box, start + 6] as const), [layout.label, start + b(1.95) + 4] as const]) {
    const shown = go(t, at, 20) * (1 - go(t, out, 8))
    ctx.fillStyle = INK
    if (shown > 0) ctx.fillRect(box.x - 10, box.y - 4, (box.width + 20) * shown, box.height + 6)
  }
  rise(ctx, t, { lines: heading, size: layout.heading, x: 62, y: S - 58 - layout.heading * 1.02 * heading.length, line: 1.02, color: BONE, at: start + 6, out })
  rise(ctx, t, { lines: note, size: 36, x: S - 64, y: S - 62 - 43.2 * note.length, line: 1.2, align: 'right', color: BONE, at: start + 16, out })
  rise(ctx, t, { lines: [label], size: layout.size, weight: 600, x: layout.label.x, y: layout.label.y, color: BONE, at: start + b(1.95) + 4, out })
  rise(ctx, t, { lines: [value], size: 40, x: layout.label.x + 2, y: layout.label.y + 74, color: BONE, at: start + b(1.95) + 9, out })
}

const ROW = 216
const SPACE = 96

export const total = (ctx: Ctx, t: number, reel: Reel) => {
  const start = b(CUT.total)
  const { value, word } = reel.total
  const style = { size: 236, weight: 600, track: -0.065 }
  const size = fit(value, style, 990)
  const wide = widthOf(value, { ...style, size })
  const wordSize = fit(word, style, 1500)
  const middle = C - wide / 2
  const rows = [
    { text: word, size: wordSize, x: -330, way: -1, step: 46, color: INK },
    { text: value, size, x: middle, way: 1, step: 7, color: ACCENT },
    { text: value, size, x: C + 114 - wide - SPACE, way: -1, step: 46, color: INK, stroke: 2.5 },
    { text: value, size, x: middle, way: -1, step: 7, color: INK },
    { text: word, size: wordSize, x: -90, way: 1, step: 46, color: INK },
  ]
  ground(ctx, BONE)
  rows.forEach((row, index) => {
    const box = { ...style, size: row.size, color: row.color, ...(row.stroke ? { stroke: row.stroke } : {}) }
    const pitch = widthOf(row.text, box) + SPACE
    const x = row.x + go(t, start - 6 + Math.abs(index - 2) * 3, 44, -1900 * row.way, 0) + (ticks(t, CUT.total) - 2) * row.step * row.way
    const y = index * ROW + (208 - 236) / 2 + (236 - row.size) / 2 + baseline(row.size)
    for (let left = x - Math.ceil((x + pitch) / pitch) * pitch; left < S; left += pitch) if (left + pitch > 0) glyphs(ctx, row.text, left, y, box)
  })
}

type Dot = readonly [number, number, number]

const COLUMNS = 66
const PITCH = S / COLUMNS
const HOLE = 122

const GRID: Dot[] = Array.from({ length: FIELD_DOTS }, (_, index): Dot => {
  const [x, y] = [PITCH / 2 + (index % COLUMNS) * PITCH, PITCH / 2 + Math.floor(index / COLUMNS) * PITCH]
  return [x, y, Math.hypot(x - C, y - C)]
}).sort((one, other) => one[2] - other[2])

const fieldDots = remembered(({ field }) => {
  const count = Math.min(field.dots, FIELD_DOTS)
  let first = Math.min(FIELD_DOTS - count, GRID.findIndex(([, , away]) => away >= HOLE))
  while (first > 0 && Math.abs((GRID[first]?.[2] ?? 0) - (GRID[first - 1]?.[2] ?? 0)) < 0.01) first--
  return GRID.slice(first, first + count)
})

export const field = (ctx: Ctx, t: number, reel: Reel) => {
  const start = b(CUT.people)
  const end = b(CUT.climb)
  const { value, label, note } = reel.field
  const paint = () => {
    ground(ctx, ACCENT)
    ctx.fillStyle = BONE
    ctx.beginPath()
    for (const [x, y, away] of fieldDots(reel)) {
      const born = go(t, start - 4 + away * 0.055, 20, 0, 1, POP)
      const gone = go(t, end - 24 + away * 0.018, 11, 1, 0, IN)
      const wave = 0.5 + 0.5 * Math.cos((away - 120) / 62 - ((t - start) / b(2)) * Math.PI * 2)
      const radius = (1.8 + wave * 5.3) * born * gone
      if (radius >= 0.2) dot(ctx, x, y, radius)
    }
    ctx.fill()
    const size = fit(value, { size: 270, weight: 600 }, 984)
    odometer(ctx, t, value, { size, track: -0.06, x: 48, y: 700 + (270 - size) * 0.8, color: BONE, at: start - 4, length: 34, out: end - 16 })
    const caption = Math.min(42, (42 * 920) / (widthOf(label, { size: 42 }) + widthOf(note, { size: 42 })))
    const y = S - 56 - 42 + (42 - caption) / 2
    rise(ctx, t, { lines: [label], size: caption, x: 62, y, color: BONE, at: start + 14, out: end - 18 })
    rise(ctx, t, { lines: [note], size: caption, x: S - 62, y, align: 'right', color: BONE, at: start + 20, out: end - 18 })
  }
  if (t < start + 2) within(ctx, () => ctx.arc(C, C, go(t, start - 14, 15, 60, 790, IN), 0, Math.PI * 2), paint)
  else paint()
}

const TOP = 172

const climbLayout = remembered(({ climb }) => {
  const { curve } = climb
  const last = curve.length - 1
  const value = (day: number) => {
    if (day <= 0) return curve[0] ?? 0
    const index = Math.min(last - 1, Math.floor(day))
    return lerp(curve[index] ?? 0, curve[index + 1] ?? 0, Math.min(1, day - index))
  }
  const middle = last / 2
  const [before, after] = [value(middle) - value(0), value(last) - value(middle)]
  return { last, middle, value, scale: (C - TOP) / Math.max(after, before * 0.5, 1) }
})

export const climb = (ctx: Ctx, t: number, reel: Reel) => {
  const start = b(CUT.climb)
  const { last, middle, value, scale } = climbLayout(reel)
  const camera = go(t, start + 6, b(3.8), 0, middle, INOUT)
  const head = camera + go(t, start + b(2.9), b(3.9), 0, middle + 2, RUSH)
  const day = S / last
  const lineAt = (x: number) => C - (value(camera + (x - C) / day) - value(camera)) * scale
  const fall = go(t, start - 1, 24, 0, 1, INOUT)
  const headX = C + (head - camera) * day
  ground(ctx, INK)
  if (fall <= 0) ground(ctx, ACCENT)
  else {
    const pitch = 10
    const deep = lerp(3400, 430, fall)
    ctx.fillStyle = ACCENT
    ctx.beginPath()
    for (let x = pitch / 2; x < S; x += pitch) {
      const edge = lerp(-60, x > headX ? S + 60 : lineAt(x), fall)
      for (let y = Math.max(pitch / 2, Math.ceil((edge - pitch / 2) / pitch) * pitch + pitch / 2); y < S; y += pitch) {
        const radius = 7.4 * (1 - (y - edge) / deep)
        if (radius < 0.5) break
        dot(ctx, x, y, radius)
      }
    }
    ctx.fill()
  }
  const thick = go(t, start + 10, 14, 0, 7) + go(t, b(24), b(4), 0, 1, IN) * 26 + kick(t) * 5
  if (thick > 0.1) {
    ctx.strokeStyle = BONE
    ctx.lineWidth = thick
    ctx.lineJoin = 'round'
    ctx.beginPath()
    for (let x = 0; x <= Math.min(S, headX); x += 3) ctx.lineTo(x, lineAt(x))
    if (headX < S) ctx.lineTo(headX, lineAt(headX))
    ctx.stroke()
  }
  const size = fit(reel.climb.value, { size: 216, weight: 600 }, 760)
  odometer(ctx, t, reel.climb.value, { size, track: -0.06, x: 44, y: 56, color: BONE, at: start + 12, length: 100 })
  rise(ctx, t, { lines: [reel.climb.label], size: 44, x: 62, y: 46 + size, color: BONE, at: start + 22 })
  rise(ctx, t, { lines: [reel.climb.foot], size: 44, x: S - 62, y: S - 104, align: 'right', color: BONE, at: start + b(5) })
}

const COLUMN = S / 3

export const record = (ctx: Ctx, t: number, reel: Reel) => {
  const start = b(CUT.record)
  const end = b(CUT.week)
  const { label, line, columns } = reel.record
  const looks = [[INK, BONE], [ACCENT, BONE], [BONE, INK]] as const
  columns.forEach((column, index) => {
    const [back, front] = looks[index] ?? looks[0]
    const up = go(t, start - 12 + index * 4, 20, S, 0, LIFT)
    const wide = index === 2 ? go(t, end - 15, 15, 0, 720, IN) : 0
    const x = index * COLUMN
    ctx.fillStyle = back
    ctx.fillRect(x - wide, up, COLUMN + 0.5 + wide, S)
    if (!column) return
    const beat = b(CUT.record + 1 + index)
    const out = index === 2 ? end - 22 : undefined
    const size = fit(column.value, { size: 100, weight: 600 }, COLUMN - 50)
    within(
      ctx,
      () => ctx.rect(x, up, COLUMN, S),
      () => {
        rise(ctx, t, { lines: column.label, size: fitAll(column.label, { size: 36 }, COLUMN - 56), x: x + 30, y: up + 78, line: 1.12, color: front, at: beat - 4, ...(out ? { out } : {}) })
        odometer(ctx, t, column.value, { size, track: -0.045, x: x + 26, y: up + S - 48 - size, color: front, at: beat - 8, length: 32, ...(out ? { out } : {}) })
      },
    )
  })
  const strip = go(t, start + 6, 20, 0, 1, INOUT) * (1 - go(t, end - 24, 12, 0, 1, IN))
  if (strip > 0) {
    const [x, y, width, height] = [147, 265, 786, 134]
    within(
      ctx,
      () => ctx.rect(C - (width / 2) * strip, y, width * strip, height),
      () => {
        ctx.fillStyle = INK
        ctx.fillRect(x, y, width, height)
        frame(ctx, x, y, width, height, 3)
        const size = fit(label, { size: 92, weight: 600, track: -0.05 }, width - 80)
        text(ctx, label, { size, weight: 600, track: -0.05, x: C, y: y + (height - 8 - size) / 2, align: 'center', color: BONE })
      },
    )
  }
  rise(ctx, t, { lines: line, size: fitAll(line, { size: 48 }, COLUMN - 32), x: C, y: 676, align: 'center', line: 1.08, color: BONE, at: b(CUT.record + 4) - 4, out: end - 24 })
}

const WEEK = 7
const SHADES = [1, 0.42, 0.26, 0.15, 0] as const

export const week = (ctx: Ctx, t: number, reel: Reel) => {
  const start = b(CUT.week)
  const end = b(CUT.orbit)
  const { days, best, heading, note } = reel.week
  const roll = go(t, start - 8, b(2) + 8, -17, 0, SETTLE)
  const landed = go(t, start + b(2), 14)
  const size = fitAll([...days.map((day) => day.name), ...days.map((day) => day.value)], { size: 92, weight: 600 }, C - 108 - 40)
  const paint = () => {
    ground(ctx, BONE)
    for (let index = Math.round(roll) - 5; index <= Math.round(roll) + 5; index++) {
      const day = days[(((index + best) % WEEK) + WEEK) % WEEK]
      const near = Math.abs(index - roll)
      if (near > 3.6 || !day) continue
      const step = Math.floor(near)
      const shade = lerp(SHADES[step] ?? 0, SHADES[step + 1] ?? 0, step === 3 ? (near - 3) / 0.6 : near - step)
      const y = C - 62 + (index - roll) * 122 + (124 - size) / 2
      text(ctx, day.name, { size, weight: 600, x: C - 108, y, align: 'right', color: blend('ink', 'ink', 0, shade) })
      text(ctx, day.value, { size, weight: 600, x: C + 108, y, color: blend('ink', 'accent', index === 0 ? landed : 0, shade) })
    }
    for (const [from, solid, to] of [[0, 78, 100], [S, S - 78, S - 100]] as const) {
      const fade = ctx.createLinearGradient(0, solid, 0, to)
      fade.addColorStop(0, BONE)
      fade.addColorStop(1, blend('bone', 'bone', 0, 0))
      ctx.fillStyle = BONE
      ctx.fillRect(0, Math.min(from, solid), S, Math.abs(solid - from))
      ctx.fillStyle = fade
      ctx.fillRect(0, Math.min(solid, to), S, Math.abs(to - solid))
    }
    rise(ctx, t, { lines: [heading], size: 36, x: 62, y: 40, color: INK, at: start + 8 })
    rise(ctx, t, { lines: [note], size: 36, x: S - 62, y: S - 76, align: 'right', color: INK, at: start + 14 })
  }
  if (t > end - 16) within(ctx, () => ctx.arc(C, C, go(t, end - 15, 15, 780, 70, IN), 0, Math.PI * 2), paint)
  else paint()
}

const SPOTS = [
  [-28, 262, 'below'], [152, 262, 'below'], [62, 402, 'right'], [196, 402, 'below'], [262, 402, 'below'], [118, 402, 'left'], [-42, 542, 'below'], [21, 396, 'below'],
] as const
const ORBITS = [262, 402, 542, 690]
const FACE = 122

export const orbit = (ctx: Ctx, t: number, reel: Reel) => {
  const start = b(CUT.orbit)
  const end = b(CUT.wheel)
  const zoom = go(t, end - 16, 16, 0, 1, IN)
  ground(ctx, INK)
  ctx.lineWidth = 2
  ORBITS.forEach((radius, index) => {
    ctx.strokeStyle = blend('bone', 'bone', 0, 0.2 * go(t, start - 4 + index * 4, 20) * (1 - zoom))
    ctx.beginPath()
    ctx.arc(C, C, radius * go(t, start - 4 + index * 4, 34, 0.2, 1) * (1 + zoom * 2.4), 0, Math.PI * 2)
    ctx.stroke()
  })
  const { spots, heading } = reel.orbit
  const largest = Math.max(1e-6, ...spots.map((spot) => spot.weight))
  const top = Math.min(236, Math.max(190, 52 * Math.sqrt(largest * 100)))
  spots.forEach((spot, index) => {
    const [degrees, radius, side] = SPOTS[index] ?? SPOTS[0]
    const at = start - 4 + index * 2.5
    if (t < at) return
    const shown = go(t, at, 38)
    const angle = ((degrees - (1 - shown) * 150 + ((ticks(t, CUT.orbit) - 3) * 2.4) / Math.sqrt(radius / 262)) * Math.PI) / 180
    const reach = radius * shown * (1 + zoom * 2.6)
    const scale = lerp(0.4, 1, shown) * (1 + zoom * 1.6)
    const across = Math.max(74, top * Math.sqrt(spot.weight / largest))
    const lead = index === 0
    ctx.save()
    ctx.translate(C + Math.cos(angle) * reach, C + Math.sin(angle) * reach)
    ctx.scale(scale, scale)
    disc(ctx, 0, 0, across / 2, lead ? ACCENT : BONE)
    const inside = { size: fit(spot.value, { size: Math.max(30, across * 0.36), weight: 600, track: -0.04 }, across * 0.78), weight: 600, track: -0.04 }
    text(ctx, spot.value, { ...inside, x: 0, y: -inside.size / 2, align: 'center', color: lead ? BONE : INK })
    const style = { size: lead ? 48 : 36, track: -0.02 }
    const name = clipped(spot.name, style, side === 'below' ? 330 : 270)
    ctx.globalAlpha = go(t, at + 14, 18)
    const aside = lead ? Math.max(0, FACE + widthOf(name, style) / 2 - (Math.cos(angle) * reach) / scale) : 0
    if (side === 'below') text(ctx, name, { ...style, x: aside, y: across / 2 + 10, align: 'center', line: 1.1, color: BONE })
    else text(ctx, name, { ...style, x: (across / 2 + 14) * (side === 'right' ? 1 : -1), y: -style.size * 0.55, align: side === 'right' ? 'left' : 'right', line: 1.1, color: BONE })
    ctx.restore()
  })
  rise(ctx, t, { lines: heading, size: 52, x: 64, y: 60, line: 1.05, color: BONE, at: start + 10, out: end - 18 })
}

const CARD = { x: 90, width: 900, height: 316, detail: 1.5 }
const DEPTH = 1100
const TILTS = [-84, -52, -10, 10, 52, 84]
const TOPS = [-560, -206, 118, 646, 970, 1330]

const along = (stops: readonly number[], at: number) => {
  const place = Math.max(0, Math.min(stops.length - 1.0001, at + 2))
  const index = Math.floor(place)
  return lerp(stops[index] ?? 0, stops[index + 1] ?? 0, place - index)
}

export const balanced = (title: string, size: number, room: number): string[] => {
  const words = title.split(/\s+/).filter(Boolean)
  const width = (part: string[]) => widthOf(part.join(' '), { size, track: -0.03 })
  if (words.length < 2 || width(words) <= room * 0.62) return [clipped(words.join(' '), { size, track: -0.03 }, room)]
  let split = 1
  for (let index = 1; index < words.length; index++) {
    const worst = (at: number) => Math.max(width(words.slice(0, at)), width(words.slice(at)))
    if (worst(index) < worst(split)) split = index
  }
  return [words.slice(0, split), words.slice(split)].map((part) => clipped(part.join(' '), { size, track: -0.03 }, room))
}

const cardArt = ({ title, value, unit }: Card, color: string): Surface => {
  const canvas = surface(CARD.width * CARD.detail, CARD.height * CARD.detail)
  const ctx = contextOf(canvas)
  ctx.scale(CARD.detail, CARD.detail)
  balanced(title, 46, 780).forEach((line, index) => text(ctx, line, { size: 46, track: -0.03, x: 40, y: 34 + index * 50.6, line: 1.1, color }))
  const size = fit(value, { size: 118, weight: 600, track: -0.06 }, 560)
  const y = CARD.height - 34 - 0.13 * 118
  glyphs(ctx, value, 40, y, { size, weight: 600, track: -0.06, color })
  glyphs(ctx, unit, 40 + widthOf(value, { size, weight: 600, track: -0.06 }) + 16, y, { size: 36, track: -0.02, color })
  return canvas
}

const wheelArt = remembered(({ wheel }) => wheel.cards.map((card, index) => (card ? cardArt(card, index === 0 ? BONE : INK) : null)))

const tilted = (ctx: Ctx, art: Surface, hinge: number, below: boolean, degrees: number, back: string, shade: number, pixel: number) => {
  const [sin, cos] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)]
  const [near, far] = below ? [0, CARD.height] : [-CARD.height, 0]
  const zoom = (along: number) => DEPTH / (DEPTH - along * sin)
  const row = (along: number) => C + (hinge + along * cos - C) * zoom(along)
  const edge = (along: number, right: boolean) => C + (CARD.x + (right ? CARD.width : 0) - C) * zoom(along)
  const [top, bottom] = [row(near), row(far)]
  if (bottom <= 0 || top >= S || bottom - top < 0.5) return
  const shape = () => {
    ctx.beginPath()
    ctx.moveTo(edge(near, false), top)
    ctx.lineTo(edge(near, true), top)
    ctx.lineTo(edge(far, true), bottom)
    ctx.lineTo(edge(far, false), bottom)
    ctx.closePath()
  }
  ctx.fillStyle = back
  shape()
  ctx.fill()
  const source = (y: number) => ((y - C) * DEPTH - DEPTH * (hinge - C)) / (DEPTH * cos + (y - C) * sin)
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.imageSmoothingQuality = 'high'
  for (let line = Math.max(0, Math.ceil(top * pixel)); line < Math.min(S * pixel, Math.floor(bottom * pixel)); line++) {
    const [from, to] = [source(line / pixel), source((line + 1) / pixel)]
    const y = Math.max(0, from - near)
    const height = Math.min(CARD.height, to - near) - y
    if (height <= 0) continue
    const scale = zoom((from + to) / 2)
    ctx.drawImage(art, 0, y * CARD.detail, CARD.width * CARD.detail, height * CARD.detail, (C + (CARD.x - C) * scale) * pixel, line, CARD.width * scale * pixel, 1)
  }
  ctx.restore()
  if (shade > 0) {
    ctx.fillStyle = blend('ink', 'ink', 0, shade)
    shape()
    ctx.fill()
  }
}

export const wheel = (ctx: Ctx, t: number, reel: Reel, pixel: number) => {
  const start = b(CUT.wheel)
  const end = b(CUT.outro)
  const snap = (beat: number) => go(t, start + b(beat) - 9, 24, 0, 1, SNAP)
  const spin = 4.6 - go(t, start - 8, 32, 0, 1.6) - snap(1) - snap(3) - snap(5)
  const enter = go(t, start - 8, 34, 1, 0) + go(t, end - 15, 15, 0, 1.25, IN)
  const creep = go(t, start + b(5.6), b(1.4), 0, 1, LINEAR)
  const { cards, left, right } = reel.wheel
  const side = fitAll([left, right], { size: 40 }, C - 108 - 40)
  const y = C - 20 + (40 - side) / 2
  ground(ctx, INK)
  rise(ctx, t, { lines: [left], size: side, x: C - 108, y, align: 'right', color: BONE, at: start + 10, out: end - 18 })
  rise(ctx, t, { lines: [right], size: side, x: C + 108, y, color: BONE, at: start + 14, out: end - 18 })
  const art = wheelArt(reel)
  const count = cards.length
  cards
    .map((_, index) => ({ index, at: ((((index - spin + 2) % count) + count) % count) - 2 }))
    .sort((one, other) => Math.abs(other.at - 0.5) - Math.abs(one.at - 0.5))
    .forEach(({ index, at }) => {
      const image = art[index]
      if (!image) return
      const below = at >= 0.5
      const top = along(TOPS, at) + enter * (below ? 760 : -760) + creep * (below ? 7 : -7)
      const shade = Math.min(1, Math.max(0, Math.abs(at - 0.5) - 0.5)) * 0.42
      tilted(ctx, image, below ? top : top + CARD.height, below, along(TILTS, at), index === 0 ? ACCENT : BONE, shade, pixel)
    })
}

export const outro = (ctx: Ctx, t: number, reel: Reel) => {
  const start = b(CUT.outro)
  ground(ctx, INK)
  const size = fit(reel.name, { size: 100, weight: 600 }, 960)
  letters(ctx, t, reel.name, { size, weight: 600, x: C, y: 96 + (100 - size) / 2, align: 'center', color: BONE, at: start + 8, step: Math.min(1.6, 40 / Math.max(1, reel.name.length)) })
  rise(ctx, t, { lines: reel.lines, size: fitAll(reel.lines, { size: 46 }, 940), x: C, y: 808, align: 'center', line: 1.16, color: BONE, at: start + BEAT, gap: 6 })
  const at = start + b(3)
  if (t < at) return
  const invite = graphemes(reel.invite)
  const shown = invite.slice(0, Math.min(invite.length, Math.floor(((t - at) / BEAT) * (invite.length - 1)) + 1)).join('')
  const style = { size: 46, weight: 600, track: -0.02 }
  const [width, height] = [widthOf(shown, style) + 44, 76]
  const [x, y] = [C - width / 2, S - 52 - height]
  ctx.fillStyle = ACCENT
  ctx.fillRect(x, y, width, height)
  frame(ctx, x, y, width, height)
  text(ctx, shown, { ...style, x: x + 22, y, line: height / style.size, color: BONE })
  handles(ctx, x, y, width, height, ACCENT)
}

