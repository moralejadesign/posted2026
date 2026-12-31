import { ADDRESS } from '../project'
import { BONE, INK, S, text, widthOf, type Ctx } from './pen'
import type { Rect } from './place'

const HEIGHT = 54
const PAD = 20
const STYLE = { size: 30, weight: 600, track: -0.015 }

export const corner = (): Rect => {
  const width = widthOf(ADDRESS, STYLE) + PAD * 2
  return { x: S - width, y: 0, width, height: HEIGHT }
}

export const address = (ctx: Ctx, shown = 1) => {
  if (shown <= 0) return
  const { x, width, height } = corner()
  const y = (shown - 1) * height
  ctx.fillStyle = INK
  ctx.fillRect(x, y, width, height)
  text(ctx, ADDRESS, { ...STYLE, x: x + PAD, y, line: height / STYLE.size, color: BONE })
}
