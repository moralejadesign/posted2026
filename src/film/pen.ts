import { IN, OUT, go, lerp } from './time'

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
export type Surface = HTMLCanvasElement | OffscreenCanvas
export type Align = 'left' | 'right' | 'center'

export const S = 1080
export const C = S / 2
export const INK = '#0A0A0B'
export const BONE = '#ECE9E1'
export const ACCENT = '#3454FF'
export const FAMILY = 'Geist'

const ASCENT = 1.005
const DESCENT = 0.295
const SAMPLE = 100
const FALLBACK = 'system-ui, sans-serif'
const TAU = Math.PI * 2

export type Style = { size: number; weight?: number; track?: number }

type Run = { glyphs: string[]; at: number[]; width: number }

const runs = new Map<string, Run>()

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

export const graphemes = (text: string) => Array.from(segmenter.segment(text), (part) => part.segment)

export const tracking = (size: number) => (size > 120 ? -0.06 : size > 60 ? -0.045 : -0.02)

const fontOf = (size: number, weight: number) => `${weight} ${size}px ${FAMILY}, ${FALLBACK}`

export const surface = (width: number, height: number): Surface =>
  typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width, height }) : new OffscreenCanvas(width, height)

export const contextOf = (canvas: Surface): Ctx => {
  const ctx = canvas.getContext('2d') as Ctx | null
  if (!ctx) throw new Error('No 2d context')
  return ctx
}

let ruler: Ctx | null = null

const measured = (text: string, weight: number): Run => {
  const key = `${weight}|${text}`
  const known = runs.get(key)
  if (known) return known
  ruler ??= contextOf(surface(1, 1))
  ruler.font = fontOf(SAMPLE, weight)
  const glyphs = graphemes(text)
  const at: number[] = []
  let before = ''
  for (const glyph of glyphs) {
    const joined = ruler.measureText(before + glyph).width
    at.push((joined - ruler.measureText(glyph).width) / SAMPLE)
    before += glyph
  }
  const run = { glyphs, at, width: ruler.measureText(text).width / SAMPLE }
  if (runs.size > 2000) runs.clear()
  runs.set(key, run)
  return run
}

export const forgetMeasures = () => runs.clear()

export const widthOf = (text: string, { size, weight = 500, track = tracking(size) }: Style) => {
  const run = measured(text, weight)
  return (run.width + run.glyphs.length * track) * size
}

export const fit = (text: string, style: Style, room: number): number => {
  const track = style.track ?? tracking(style.size)
  const width = widthOf(text, { ...style, track })
  return width <= room ? style.size : (style.size * room) / width
}

export const fitAll = (texts: string[], style: Style, room: number) => Math.min(style.size, ...texts.map((text) => fit(text, style, room)))

export const clipped = (text: string, style: Style, room: number): string => {
  if (widthOf(text, style) <= room) return text
  const glyphs = graphemes(text.replace(/…$/, ''))
  while (glyphs.length > 1 && widthOf(`${glyphs.join('').trimEnd()}…`, style) > room) glyphs.pop()
  return `${glyphs.join('').trimEnd()}…`
}

export const baseline = (size: number, line = 1) => (line * size - (ASCENT + DESCENT) * size) / 2 + ASCENT * size

export type Glyphs = Style & { color: string; stroke?: number }

export const glyphs = (ctx: Ctx, text: string, x: number, y: number, { size, weight = 500, track = tracking(size), color, stroke }: Glyphs) => {
  const run = measured(text, weight)
  ctx.font = fontOf(size, weight)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  if (stroke) {
    ctx.strokeStyle = color
    ctx.lineWidth = stroke
    ctx.lineJoin = 'round'
  } else ctx.fillStyle = color
  run.glyphs.forEach((glyph, index) => {
    if (glyph === ' ') return
    const left = x + ((run.at[index] ?? 0) + index * track) * size
    if (stroke) ctx.strokeText(glyph, left, y)
    else ctx.fillText(glyph, left, y)
  })
}

export type Box = Style & { x: number; y: number; color: string; align?: Align; line?: number }

const leftOf = (text: string, { x, align = 'left', ...style }: Box) => {
  const width = align === 'left' ? 0 : widthOf(text, style)
  return align === 'left' ? x : align === 'right' ? x - width : x - width / 2
}

export const text = (ctx: Ctx, value: string, box: Box) =>
  glyphs(ctx, value, leftOf(value, box), box.y + baseline(box.size, box.line), box)

export const within = (ctx: Ctx, shape: () => void, paint: () => void) => {
  ctx.save()
  ctx.beginPath()
  shape()
  ctx.clip()
  paint()
  ctx.restore()
}

export type Rising = Box & { lines: string[]; at: number; out?: number; gap?: number }

export const rise = (ctx: Ctx, t: number, { lines, at, out, gap = 4, line = 1, ...box }: Rising) => {
  const { size } = box
  const height = line * size
  lines.forEach((value, index) => {
    const shift = go(t, at + index * gap, 30, 112, 0) - (out === undefined ? 0 : go(t, out + index * 2, 12, 0, 112, IN))
    if (Math.abs(shift) >= 111.9) return
    const top = box.y + index * height
    const left = leftOf(value, box)
    const width = widthOf(value, box)
    within(
      ctx,
      () => ctx.rect(left - 0.2 * size, top - 0.04 * size, width + 0.4 * size, height + 0.2 * size),
      () => glyphs(ctx, value, left, top + (shift * 1.12 * height) / 100 + baseline(size, line), box),
    )
  })
}

export type Rolling = Style & { x: number; y: number; color: string; at: number; length?: number; out?: number }

export const odometer = (ctx: Ctx, t: number, value: string, { x, y, color, at, length = 54, out, size, weight = 600, track = tracking(size) }: Rolling) => {
  const exit = out === undefined ? 0 : go(t, out, 12, 0, 1.15, IN)
  if (exit >= 1.15) return
  const style = { size, weight, track }
  let left = x
  graphemes(value).forEach((glyph, index) => {
    const width = widthOf(glyph, style)
    const digit = /^\d$/.test(glyph)
    const turns = digit ? 9 + index * 2 : 1
    const position = go(t, at + index * 2, length + index * 3) * turns
    const cell = left
    left += width
    within(
      ctx,
      () => ctx.rect(cell - 0.3 * size, y + 0.09 * size, width + 0.6 * size, (digit ? 0.82 : 0.98) * size),
      () => {
        for (let turn = Math.max(1, Math.floor(position)); turn <= Math.min(turns, Math.ceil(position)); turn++) {
          const shown = digit ? String((((Number(glyph) - (turns - turn)) % 10) + 10) % 10) : glyph
          const top = y + (turn - position - exit) * 1.05 * size
          glyphs(ctx, shown, cell + (width - widthOf(shown, style)) / 2, top + baseline(size), { ...style, color })
        }
      },
    )
  })
}

export const ground = (ctx: Ctx, color: string) => {
  ctx.fillStyle = color
  ctx.fillRect(0, 0, S, S)
}

export const disc = (ctx: Ctx, x: number, y: number, radius: number, color: string) => {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, Math.max(0, radius), 0, TAU)
  ctx.fill()
}

export const dot = (ctx: Ctx, x: number, y: number, radius: number) => {
  ctx.moveTo(x + radius, y)
  ctx.arc(x, y, radius, 0, TAU)
}

const HANDLE = 12

export const handles = (ctx: Ctx, x: number, y: number, width: number, height: number, fill = INK) => {
  for (const [column, row] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
    const [cx, cy] = [column ? x + width - 1 : x + 1, row ? y + height - 1 : y + 1]
    ctx.fillStyle = BONE
    ctx.fillRect(cx - HANDLE / 2, cy - HANDLE / 2, HANDLE, HANDLE)
    ctx.fillStyle = fill
    ctx.fillRect(cx - HANDLE / 2 + 2, cy - HANDLE / 2 + 2, HANDLE - 4, HANDLE - 4)
  }
}

export const frame = (ctx: Ctx, x: number, y: number, width: number, height: number, thickness = 2, color = BONE) => {
  ctx.strokeStyle = color
  ctx.lineWidth = thickness
  ctx.strokeRect(x + thickness / 2, y + thickness / 2, width - thickness, height - thickness)
}

const CHANNELS = { ink: [10, 10, 11], accent: [52, 84, 255], bone: [236, 233, 225] } as const

export const blend = (from: keyof typeof CHANNELS, to: keyof typeof CHANNELS, amount: number, alpha = 1) =>
  `rgba(${CHANNELS[from].map((value, index) => Math.round(lerp(value, CHANNELS[to][index] ?? 0, amount))).join(',')},${alpha})`

export const letters = (ctx: Ctx, t: number, value: string, { at, step, ...box }: Box & { at: number; step: number }) => {
  const { size, weight = 500, track = tracking(size), color } = box
  const run = measured(value, weight)
  const left = leftOf(value, box)
  run.glyphs.forEach((glyph, index) => {
    const shift = go(t, at + index * step, 32, 125, 0, OUT)
    if (glyph === ' ' || shift >= 125) return
    const x = left + ((run.at[index] ?? 0) + index * track) * size
    const width = widthOf(glyph, { size, weight, track })
    within(
      ctx,
      () => ctx.rect(x - 0.2 * size, box.y - 0.04 * size, width + 0.4 * size, 1.24 * size),
      () => glyphs(ctx, glyph, x, box.y + (shift * size) / 100 + baseline(size), { size, weight, track, color }),
    )
  })
}
