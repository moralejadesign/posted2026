import { contextOf, surface, type Ctx, type Surface } from '../pen'
import type { Portrait } from '../scenes/intro'
import { clamp } from './cloud'

const SIZE = 320
const REACH = 12
const CROP = { x: 0.08, y: 0.03, size: 0.84 }

export type Face = { light: (u: number, v: number) => number; color: Surface; grey: Surface }

const luma = (data: Uint8ClampedArray, at: number, red: number, green: number, blue: number) => ((data[at] ?? 0) * red + (data[at + 1] ?? 0) * green + (data[at + 2] ?? 0) * blue) / 255

export const readFace = ({ image, size }: Portrait): Face => {
  const drawn = (width: number, [x, y, side]: [number, number, number]) => {
    const canvas = surface(width, width)
    const ctx = contextOf(canvas)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, x, y, side, side, 0, 0, width, width)
    return { canvas, ctx }
  }
  const { ctx } = drawn(SIZE, [0, 0, size])
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE)
  // Little red, so lips and warm backgrounds stay darker than skin and teeth.
  const near = Float32Array.from({ length: SIZE * SIZE }, (_, index) => luma(data, index * 4, 0.12, 0.63, 0.25))
  const sums = new Float64Array((SIZE + 1) ** 2)
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) sums[(y + 1) * (SIZE + 1) + x + 1] = near[y * SIZE + x]! + sums[y * (SIZE + 1) + x + 1]! + sums[(y + 1) * (SIZE + 1) + x]! - sums[y * (SIZE + 1) + x]!
  const around = (x: number, y: number) => {
    const [left, right, top, bottom] = [Math.max(0, x - REACH), Math.min(SIZE, x + REACH + 1), Math.max(0, y - REACH), Math.min(SIZE, y + REACH + 1)]
    const at = (column: number, row: number) => sums[row * (SIZE + 1) + column]!
    return (at(right, bottom) - at(left, bottom) - at(right, top) + at(left, top)) / ((right - left) * (bottom - top))
  }
  const light = (u: number, v: number) => {
    const [x, y] = [Math.floor(u * SIZE), Math.floor(v * SIZE)]
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return 0
    const here = near[y * SIZE + x]!
    return clamp((here + 1.5 * (here - around(x, y)) - 0.09) * 1.5) ** 0.9
  }

  const crop: [number, number, number] = [CROP.x * size, CROP.y * size, CROP.size * size]
  const grey = drawn(640, crop)
  const pixels = grey.ctx.getImageData(0, 0, 640, 640)
  for (let at = 0; at < pixels.data.length; at += 4) {
    const value = clamp((luma(pixels.data, at, 0.3, 0.59, 0.11) - 0.5) * 1.08 + 0.5) * 255
    pixels.data[at] = pixels.data[at + 1] = pixels.data[at + 2] = value
  }
  grey.ctx.putImageData(pixels, 0, 0)
  return { light, color: drawn(640, crop).canvas, grey: grey.canvas }
}

export const round = (ctx: Ctx, picture: Surface, x: number, y: number, radius: number) => {
  if (radius <= 0.5) return
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.clip()
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(picture, x - radius, y - radius, radius * 2, radius * 2)
  ctx.restore()
}
