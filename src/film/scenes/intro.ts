import type { Reel } from '../reel'
import { BONE, C, INK, baseline, fit, frame, glyphs, graphemes, ground, handles, widthOf, within, type Ctx } from '../pen'
import { BEAT, CUT, IN, POP, b, go, ticks } from '../time'

const LABEL = { size: 78, weight: 500, track: -0.045 }
const ROOM = 310
const PAD = 14
const SIDE = 78

type Typed = { text: string; at: number; step: number; out: number }

const typedLength = (t: number, { text, at, step, out }: Typed) => {
  const { length } = graphemes(text)
  if (t < at || t >= out + length * 1.4) return 0
  return Math.max(1, Math.min(Math.floor((t - at) / step) + 1, length - Math.max(0, Math.floor((t - out) / 1.4))))
}

const typedBox = (ctx: Ctx, t: number, typed: Typed, edge: number, side: 'left' | 'right', drop: number) => {
  const length = typedLength(t, typed)
  if (length === 0) return
  const size = fit(typed.text, LABEL, ROOM)
  const shown = graphemes(typed.text).slice(0, length).join('')
  const width = widthOf(shown, { ...LABEL, size }) + PAD * 2
  const height = 98
  const x = side === 'left' ? edge - width : edge
  const y = C - height / 2 + drop
  frame(ctx, x, y, width, height)
  glyphs(ctx, shown, x + PAD, y + 8 + (LABEL.size - size) / 2 + baseline(size), { ...LABEL, size, color: BONE })
  handles(ctx, x, y, width, height)
}

const arrowWidth = (t: number, at: number, out: number) => (t < at || t >= out ? 0 : Math.max(4, go(t, at, 14, 0, SIDE) * (1 - go(t, out - 8, 8, 0, 1, IN))))

const arrowBox = (ctx: Ctx, x: number, width: number, degrees: number, drop: number) => {
  if (width === 0) return
  const y = C - SIDE / 2 + drop
  frame(ctx, x, y, width, SIDE)
  within(
    ctx,
    () => ctx.rect(x + 2, y + 2, Math.max(0, width - 4), SIDE - 4),
    () => {
      ctx.translate(x + width / 2, y + SIDE / 2)
      ctx.rotate((degrees * Math.PI) / 180)
      ctx.strokeStyle = BONE
      ctx.lineWidth = 6
      ctx.lineJoin = 'miter'
      ctx.beginPath()
      ctx.moveTo(-18, 0)
      ctx.lineTo(17, 0)
      ctx.moveTo(2, -15)
      ctx.lineTo(17, 0)
      ctx.lineTo(2, 15)
      ctx.stroke()
    },
  )
  handles(ctx, x, y, width, SIDE)
}

export const lockup = (ctx: Ctx, t: number, reel: Reel) => {
  const first = go(t, b(2), 14, 0, 1, POP)
  const second = go(t, b(2.5), 14, 0, 1, POP)
  const third = go(t, b(3), 14, 0, 1, POP)
  const jog = (from: number, to: number) => from * first + (to - from) * second - to * third
  const turn = 45 * first + 90 * second - 45 * third
  const out = b(3.45)
  ground(ctx, INK)
  const left = arrowWidth(t, b(1.5), out + 6)
  const right = arrowWidth(t, b(1), out + 6)
  arrowBox(ctx, C - SIDE - left, left, turn - 90, jog(-14, 18))
  arrowBox(ctx, C + SIDE, right, turn - 270, jog(18, -12))
  typedBox(ctx, t, { text: reel.year, at: b(1.1), step: 4, out }, C - SIDE - left, 'left', jog(16, -14))
  typedBox(ctx, t, { text: reel.first, at: b(0.25), step: 3, out }, C + SIDE + right, 'right', jog(-12, 16))
}

const DIGITS = [
  { x: 268, y: 262, turn: -9 },
  { x: 790, y: 300, turn: 7 },
  { x: 300, y: 800, turn: 6 },
  { x: 800, y: 812, turn: -11 },
] as const
const DIGIT = { size: 900, weight: 500, track: -0.05 }

export const year = (ctx: Ctx, t: number, reel: Reel) => {
  const start = b(CUT.year)
  const spin = go(t, b(CUT.ring) - 15, 15, 0, 1, IN)
  ground(ctx, '#000')
  ctx.save()
  ctx.globalCompositeOperation = 'difference'
  DIGITS.forEach((digit, index) => {
    const at = start + (index * BEAT) / 2 - 3
    const glyph = reel.year[index]
    if (t < at || !glyph) return
    const side = index % 2 ? 1 : -1
    const shown = go(t, at, 26)
    const drift = Math.max(0, ticks(t, CUT.year + 2)) * -1.6 * side
    const reach = 0.2 + 0.8 * shown + spin * 2
    const scale = 0.25 + 0.75 * shown + spin * 1.3
    ctx.save()
    ctx.translate(C + (digit.x - C) * reach, C + (digit.y - C) * reach)
    ctx.rotate(((digit.turn + drift + (1 - shown) * 70 * side + spin * 40 * side) * Math.PI) / 180)
    ctx.scale(scale, scale)
    glyphs(ctx, glyph, -widthOf(glyph, DIGIT) / 2, baseline(DIGIT.size, 0.8) - 0.4 * DIGIT.size, { ...DIGIT, color: BONE })
    ctx.restore()
  })
  ctx.restore()
}
