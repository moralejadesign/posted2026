import { baseline, clipped, contextOf, fit, S, surface, text, widthOf, type Ctx } from '../pen'
import type { Tile } from '../reel'
import { cloudOf, paintCloud } from './cloud'
import { BLACK, linesOf, MUTE, PANEL, prepared, reveal, WHITE, type DotsFilm } from './film'
import { AT, FINAL, M, splitAt } from './shapes'

const HEIGHT = 1350
const FACE = { x: 758, y: 306, radius: 232 }
const SIDE = 400
const CARDS = { top: 866, gap: 20, width: (S - M * 2 - 20) / 2, height: 196 }

// The moment in which the portrait is half dots and half photo.
const HALF = (() => {
  let t: number = AT.wipe
  while (splitAt(t, FINAL.y) > FINAL.x) t++
  return t
})()

const card = (ctx: Ctx, { label, value, foot, words }: Tile, x: number, y: number) => {
  const room = CARDS.width - 56
  const small = { size: 26, weight: 400 }
  ctx.fillStyle = PANEL
  ctx.beginPath()
  ctx.roundRect(x, y, CARDS.width, CARDS.height, 30)
  ctx.fill()
  text(ctx, clipped(label, small, room), { ...small, x: x + 28, y: y + 46 - baseline(26), color: MUTE })
  if (words) linesOf(value, { size: 34 }, room, 2).forEach((line, index) => text(ctx, line, { size: 34, x: x + 28, y: y + 92 + index * 38 - baseline(34), color: WHITE }))
  else {
    const track = -0.045
    const size = fit(value, { size: 62, track }, room)
    text(ctx, value, { size, track, x: x + 26, y: y + 120 - baseline(size), color: WHITE })
  }
  text(ctx, clipped(foot, small, room), { ...small, x: x + 28, y: y + CARDS.height - 24 - baseline(26), color: MUTE })
}

export const paintDotsSummary = (ctx: Ctx, film: DotsFilm, pixel: number) => {
  const { reel } = film
  const { face, ending } = prepared(film)
  ctx.setTransform(pixel, 0, 0, pixel, 0, 0)
  ctx.fillStyle = BLACK
  ctx.fillRect(0, 0, S, HEIGHT)

  const scale = FACE.radius / FINAL.radius
  const half = surface(S * pixel, S * pixel)
  const own = contextOf(half)
  own.setTransform(pixel, 0, 0, pixel, 0, 0)
  const cloud = cloudOf(ending.count)
  ending.place(HALF, cloud)
  reveal(own, HALF, face)
  paintCloud(own, cloud, pixel)
  ctx.drawImage(half, FACE.x - FINAL.x * scale, FACE.y - FINAL.y * scale, S * scale, S * scale)

  const title = Math.min(...reel.title.map((line) => fit(line, { size: 104 }, SIDE)))
  reel.title.forEach((line, index) => text(ctx, line, { size: title, x: M - 4, y: M + title * 0.76 + index * title * 1.02 - baseline(title), color: WHITE }))
  const name = linesOf(reel.name, { size: 44 }, SIDE, 2)
  const top = 556 - (name.length - 1) * 48 - (reel.handle && reel.handle !== reel.name ? 42 : 0)
  name.forEach((line, index) => text(ctx, line, { size: 44, x: M - 1, y: top + index * 48 - baseline(44), color: WHITE }))
  if (reel.handle && reel.handle !== reel.name) text(ctx, reel.handle, { size: 30, weight: 400, x: M, y: 556 - baseline(30), color: MUTE })

  const size = fit(reel.total.value, { size: 240 }, S - M * 2 + 10)
  text(ctx, reel.total.value, { size, x: M - size * 0.05, y: 768 - baseline(size), color: WHITE })
  text(ctx, reel.total.label, { size: 44, x: M, y: 832 - baseline(44), color: WHITE })

  reel.summary.forEach((tile, index) => card(ctx, tile, M + (index % 2) * (CARDS.width + CARDS.gap), CARDS.top + Math.floor(index / 2) * (CARDS.height + CARDS.gap)))
  const invite = { size: 30, weight: 500 }
  text(ctx, reel.invite, { ...invite, x: S - M - widthOf(reel.invite, invite), y: HEIGHT - 32 - baseline(30), color: WHITE })
}
