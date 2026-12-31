import { contextOf, S, surface, type Ctx, type Surface } from '../pen'
import { lerp, type Ease } from '../time'

export type Cloud = { count: number; x: Float32Array; y: Float32Array; r: Float32Array; v: Float32Array; k: Float32Array; h: Float32Array }

export type Shape = { count: number; place: (t: number, out: Cloud) => void }

const SPARK = [[98, 243, 228], [107, 255, 140], [255, 230, 104], [255, 161, 74], [255, 107, 203], [154, 123, 255], [108, 155, 255], [255, 111, 111], [255, 255, 255], [217, 217, 255]] as const

export const cloudOf = (count: number): Cloud => ({ count, x: new Float32Array(count), y: new Float32Array(count), r: new Float32Array(count), v: new Float32Array(count), k: new Float32Array(count), h: new Float32Array(count) })

export const hash = (i: number, j = 0, k = 0) => {
  let value = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683)) | 0
  value = Math.imul(value ^ (value >>> 13), 1274126177)
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296
}

export const clamp = (value: number, low = 0, high = 1) => (value < low ? low : value > high ? high : value)

export const smooth = (from: number, to: number, value: number) => {
  const at = clamp((value - from) / (to - from))
  return at * at * (3 - 2 * at)
}

export const bell = (value: number, width: number) => Math.exp(-((value / width) ** 2))

export type Point = { x: number; y: number; i: number; j: number }

// One grid at 45 degrees for the whole film: every figure is light over the same dots.
export const lattice = (gap: number, [left, top, right, bottom]: readonly [number, number, number, number] = [0, 0, S, S]): Point[] => {
  const [across, down] = [gap * Math.SQRT2, gap / Math.SQRT2]
  const points: Point[] = []
  for (let j = Math.floor(top / down); j * down <= bottom; j++)
    for (let i = Math.floor(left / across) - 1; i * across <= right + across; i++) {
      const [x, y] = [i * across + (j & 1 ? across / 2 : 0), j * down]
      if (x >= left && x <= right && y >= top) points.push({ x, y, i, j })
    }
  return points
}

const MASK = 270

export const stencil = (paint: (ctx: Ctx) => void) => {
  const ctx = contextOf(surface(MASK, MASK))
  ctx.scale(MASK / S, MASK / S)
  ctx.fillStyle = ctx.strokeStyle = '#fff'
  paint(ctx)
  const { data } = ctx.getImageData(0, 0, MASK, MASK)
  return (x: number, y: number) => {
    const [column, row] = [Math.round((x * MASK) / S - 0.5), Math.round((y * MASK) / S - 0.5)]
    return column < 0 || row < 0 || column >= MASK || row >= MASK ? 0 : (data[(row * MASK + column) * 4 + 3] ?? 0) / 255
  }
}

type Sheet = { canvas: Surface; ctx: Ctx; image: ImageData; whole: Uint32Array }

const sheets = new Map<number, Sheet>()

const sheetOf = (width: number): Sheet => {
  const known = sheets.get(width)
  if (known) return known
  const canvas = surface(width, width)
  const ctx = contextOf(canvas)
  const image = ctx.createImageData(width, width)
  const sheet = { canvas, ctx, image, whole: new Uint32Array(image.data.buffer) }
  if (sheets.size > 3) sheets.clear()
  sheets.set(width, sheet)
  return sheet
}

// Thousands of dots per frame: writing the pixels is many times faster than one arc for each.
export const paintCloud = (ctx: Ctx, cloud: Cloud, pixel: number, zoom = 1) => {
  const width = Math.max(1, Math.round(S * pixel))
  const { canvas, ctx: own, image, whole } = sheetOf(width)
  const { data } = image
  whole.fill(0)
  const middle = (S / 2) * (1 - zoom)
  for (let index = 0; index < cloud.count; index++) {
    const value = cloud.v[index]!
    const radius = cloud.r[index]! * pixel * zoom
    if (value < 0.03 || radius < 0.12) continue
    const cx = (cloud.x[index]! * zoom + middle) * pixel - 0.5
    const cy = (cloud.y[index]! * zoom + middle) * pixel - 0.5
    const outer = radius + 0.5
    if (cx < -outer || cy < -outer || cx > width + outer || cy > width + outer) continue
    const bright = value > 1 ? 1 : value
    const grey = (34 + 214 * bright) * (bright < 0.1 ? bright * 10 : 1)
    const seed = cloud.h[index]!
    const mix = clamp((cloud.k[index]! - seed) * 7)
    let [red, green, blue] = [grey, grey, grey]
    if (mix > 0) {
      const spark = SPARK[Math.floor(((seed * 9973) % 1) * SPARK.length)] ?? SPARK[0]
      const lit = Math.min(1, 0.42 + bright * 0.72)
      red = lerp(red, spark[0] * lit, mix)
      green = lerp(green, spark[1] * lit, mix)
      blue = lerp(blue, spark[2] * lit, mix)
    }
    const [limit, slope] = [outer * outer, 255 / Math.max(0.5, 2 * radius)]
    const [top, bottom] = [Math.max(0, Math.ceil(cy - outer)), Math.min(width - 1, Math.floor(cy + outer))]
    const [left, right] = [Math.max(0, Math.ceil(cx - outer)), Math.min(width - 1, Math.floor(cx + outer))]
    const faint = radius < 0.5 ? radius * 2 : 1
    for (let y = top; y <= bottom; y++) {
      const dy = (y - cy) ** 2
      for (let x = left; x <= right; x++) {
        const inside = limit - dy - (x - cx) ** 2
        if (inside <= 0) continue
        const cover = Math.min(255, inside * slope) * faint
        const at = (y * width + x) * 4
        if (cover <= data[at + 3]!) continue
        data[at] = red
        data[at + 1] = green
        data[at + 2] = blue
        data[at + 3] = cover
      }
    }
  }
  own.putImageData(image, 0, 0)
  ctx.drawImage(canvas, 0, 0, S, S)
}

const STRIP = 34

const byPlace = (cloud: Cloud) => {
  const key = Float64Array.from({ length: cloud.count }, (_, index) => Math.floor(cloud.x[index]! / STRIP) * 10_000 + cloud.y[index]!)
  return Uint32Array.from({ length: cloud.count }, (_, index) => index).sort((one, other) => key[one]! - key[other]!)
}

export type Change = { from: Shape; to: Shape; start: number; length: number; spread?: number; swirl?: number; ease: Ease; arrive?: (dot: number) => number }

export type Morph = { start: number; end: number; paint: (t: number) => Cloud }

export const morph = ({ from, to, start, length, spread = 0, swirl = 70, ease, arrive }: Change): Morph => {
  const [a, b] = [cloudOf(from.count), cloudOf(to.count)]
  const count = Math.max(from.count, to.count)
  const out = cloudOf(count)
  from.place(start, a)
  to.place(start + length + spread, b)
  const [left, right] = [byPlace(a), byPlace(b)]
  const last = arrive ? Math.max(...Array.from({ length: to.count }, (_, dot) => arrive(dot))) : 0
  return {
    start,
    end: Math.max(start + length + spread, last),
    paint: (t) => {
      from.place(t, a)
      to.place(t, b)
      for (let index = 0; index < count; index++) {
        const i = left[Math.floor((index * from.count) / count)]!
        const j = right[Math.floor((index * to.count) / count)]!
        const chance = hash(index, 3)
        const begin = arrive ? arrive(j) - length : start + chance * spread
        const raw = clamp((t - begin) / length)
        const moved = ease(raw)
        const lift = Math.sin(Math.PI * raw)
        const [ax, ay, bx, by] = [a.x[i]!, a.y[i]!, b.x[j]!, b.y[j]!]
        const push = lift * swirl * (hash(index, 5) - 0.5) * 2
        const reach = Math.hypot(bx - ax, by - ay) || 1
        out.x[index] = lerp(ax, bx, moved) - ((by - ay) / reach) * push
        out.y[index] = lerp(ay, by, moved) + ((bx - ax) / reach) * push
        out.r[index] = lerp(a.r[i]!, b.r[j]!, moved)
        out.v[index] = lerp(a.v[i]!, b.v[j]!, moved)
        out.k[index] = lerp(a.k[i]!, b.k[j]!, moved) + lift * 0.3
        out.h[index] = raw < 0.5 ? a.h[i]! : b.h[j]!
      }
      return out
    },
  }
}
