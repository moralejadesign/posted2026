import type { Copy } from '../copy/types'
import { ACCENT, BONE, INK, baseline, disc, fit, glyphs, handles, text, within, type Ctx } from '../film/pen'
import { IN, INOUT, OUT, POP, go, lerp } from '../film/time'

export type Captions = Copy['ui']['guide']['captions']

export const GUIDE = { width: 1200, height: 900, seconds: 13 }

type Point = { x: number; y: number }
type Box = Point & { width: number; height: number }

const PAGE: Box = { x: 60, y: 48, width: 1080, height: 600 }
const RANGE: Box = { x: 104, y: 150, width: 360, height: 88 }
const EXPORT: Box = { x: 836, y: 150, width: 260, height: 88 }
const MENU: Box = { x: 104, y: 252, width: 360, height: 392 }
const ROW = 72
const ROWS = 4
const PICK: Box = { x: MENU.x + 12, y: MENU.y + 12 + ROW * 3, width: MENU.width - 24, height: ROW }
const APPLY: Box = { x: MENU.x + 236, y: MENU.y + MENU.height - 70, width: 104, height: 56 }
const DIALOG: Box = { x: 380, y: 286, width: 440, height: 240 }
const AGREE: Box = { x: DIALOG.x + 236, y: DIALOG.y + 140, width: 172, height: 72 }
const TARGET: Point = { x: 600, y: 348 }
const RING = 122
const FILE: Box = { x: 0, y: 0, width: 190, height: 232 }

const SOFT = 'rgba(10,10,11,0.12)'
const FAINT = 'rgba(10,10,11,0.06)'
const MIDDLE = 'rgba(10,10,11,0.34)'

export const AT = { menu: 1.35, pick: 2.75, apply: 3.55, second: 4.5, export: 5.75, agree: 6.95, third: 8.2, drop: 10.1, end: 12.55 }

const middle = ({ x, y, width, height }: Box): Point => ({ x: x + width / 2, y: y + height / 2 })

const STOPS: [number, number, Point][] = [
  [0.55, 1.15, { x: RANGE.x + 268, y: RANGE.y + 62 }],
  [1.75, 2.45, { x: PICK.x + 236, y: PICK.y + 48 }],
  [2.95, 3.35, { x: APPLY.x + 74, y: APPLY.y + 38 }],
  [4.75, 5.5, { x: EXPORT.x + 206, y: EXPORT.y + 64 }],
  [6.15, 6.7, { x: AGREE.x + 122, y: AGREE.y + 48 }],
  [8.3, 8.7, { x: 250, y: 560 }],
  [8.95, 9.95, { x: TARGET.x + 44, y: TARGET.y + 60 }],
]

const CLICKS = [AT.menu, AT.pick, AT.apply, AT.export, AT.agree]

const fill = (ctx: Ctx, { x, y, width, height }: Box, color: string) => {
  ctx.fillStyle = color
  ctx.fillRect(x, y, width, height)
}

const outline = (ctx: Ctx, { x, y, width, height }: Box, color: string, thickness = 3) => {
  ctx.strokeStyle = color
  ctx.lineWidth = thickness
  ctx.strokeRect(x + thickness / 2, y + thickness / 2, width - thickness, height - thickness)
}

const selected = (ctx: Ctx, box: Box, amount: number) => {
  if (amount <= 0) return
  const gap = lerp(34, 12, amount)
  const around = { x: box.x - gap, y: box.y - gap, width: box.width + gap * 2, height: box.height + gap * 2 }
  ctx.save()
  ctx.globalAlpha = Math.min(1, amount)
  outline(ctx, around, ACCENT, 5)
  ctx.translate(around.x + around.width / 2, around.y + around.height / 2)
  ctx.scale(1.5, 1.5)
  handles(ctx, -around.width / 3, -around.height / 3, around.width / 1.5, around.height / 1.5, ACCENT)
  ctx.restore()
}

const tick = (ctx: Ctx, { x, y }: Point, size: number) => {
  ctx.strokeStyle = BONE
  ctx.lineWidth = size / 5
  ctx.lineCap = 'square'
  ctx.lineJoin = 'miter'
  ctx.beginPath()
  ctx.moveTo(x - size * 0.42, y + size * 0.02)
  ctx.lineTo(x - size * 0.1, y + size * 0.32)
  ctx.lineTo(x + size * 0.44, y - size * 0.32)
  ctx.stroke()
}

const label = (ctx: Ctx, value: string, { x, y, width, height }: Box, size: number, color: string, align: 'left' | 'center' = 'center', pad = 24) => {
  const fitted = fit(value, { size, weight: 600 }, width - pad * 2)
  text(ctx, value, { x: align === 'center' ? x + width / 2 : x + pad, y: y + (height - fitted) / 2, size: fitted, weight: 600, color, align })
}

const pressed = (t: number, at: number) => go(t, at - 0.06, 0.06, 0, 1) * (1 - go(t, at + 0.02, 0.2))

const inside = (ctx: Ctx, box: Box, scale: number, paint: () => void) => {
  const { x, y } = middle(box)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.translate(-x, -y)
  paint()
  ctx.restore()
}

const chart = (ctx: Ctx, t: number) => {
  const area = { x: 104, y: 330, width: 992, height: 274 }
  const wide = 1 - go(t, AT.apply + 0.1, 0.35, 0, 1, IN)
  const bars = (count: number, grown: (index: number) => number, color: (index: number) => string) => {
    const step = area.width / count
    for (let index = 0; index < count; index++) {
      const wave = 0.32 + 0.3 * Math.abs(Math.sin(index * 1.7)) + 0.3 * Math.abs(Math.sin(index * 0.23 + 1))
      const height = area.height * wave * grown(index)
      fill(ctx, { x: area.x + index * step, y: area.y + area.height - height, width: step * 0.68, height }, color(index))
    }
  }
  if (wide > 0) bars(7, () => wide, () => SOFT)
  else bars(73, (index) => go(t, AT.apply + 0.4 + index * 0.008, 0.6), (index) => (index === 51 ? ACCENT : MIDDLE))
}

const chevron = (ctx: Ctx, { x, y }: Point) => {
  ctx.strokeStyle = INK
  ctx.lineWidth = 5
  ctx.lineCap = 'butt'
  ctx.lineJoin = 'miter'
  ctx.beginPath()
  ctx.moveTo(x - 12, y - 6)
  ctx.lineTo(x, y + 7)
  ctx.lineTo(x + 12, y - 6)
  ctx.stroke()
}

const menu = (ctx: Ctx, t: number, words: Captions) => {
  const open = go(t, AT.menu + 0.02, 0.28) * (1 - go(t, AT.apply + 0.05, 0.16, 0, 1, IN))
  if (open <= 0) return
  within(
    ctx,
    () => ctx.rect(MENU.x - 6, MENU.y, MENU.width + 12, MENU.height * open + 6),
    () => {
      fill(ctx, MENU, BONE)
      outline(ctx, MENU, INK)
      for (let row = 0; row < ROWS; row++) {
        const box = { ...PICK, y: MENU.y + 12 + ROW * row }
        if (row < ROWS - 1) {
          disc(ctx, box.x + 34, box.y + ROW / 2, 13, SOFT)
          fill(ctx, { x: box.x + 66, y: box.y + ROW / 2 - 10, width: 120 + row * 26, height: 20 }, SOFT)
        }
      }
      const chosen = go(t, AT.pick, 0.12)
      const hover = go(t, 2.2, 0.2)
      fill(ctx, PICK, `rgba(52,84,255,${Math.max(0.16 * hover, chosen)})`)
      const color = chosen > 0.5 ? BONE : INK
      disc(ctx, PICK.x + 34, PICK.y + ROW / 2, 15, color)
      disc(ctx, PICK.x + 34, PICK.y + ROW / 2, chosen > 0.5 ? 7 : 11, chosen > 0.5 ? ACCENT : BONE)
      label(ctx, words.days, { ...PICK, x: PICK.x + 42, width: PICK.width - 42 }, 42, color, 'left')
      const ready = go(t, AT.pick + 0.05, 0.2)
      inside(ctx, APPLY, 1 - 0.08 * pressed(t, AT.apply), () => {
        fill(ctx, APPLY, ready > 0 ? ACCENT : SOFT)
        tick(ctx, middle(APPLY), 34)
      })
    },
  )
}

const dialog = (ctx: Ctx, t: number) => {
  const open = go(t, AT.export + 0.12, 0.3, 0, 1, POP) * (1 - go(t, AT.agree + 0.06, 0.16, 0, 1, IN))
  if (open <= 0.01) return
  ctx.fillStyle = `rgba(10,10,11,${0.28 * Math.min(1, open)})`
  ctx.fillRect(PAGE.x, PAGE.y, PAGE.width, PAGE.height)
  inside(ctx, DIALOG, open, () => {
    fill(ctx, DIALOG, BONE)
    outline(ctx, DIALOG, INK)
    fill(ctx, { x: DIALOG.x + 32, y: DIALOG.y + 36, width: 270, height: 24 }, MIDDLE)
    fill(ctx, { x: DIALOG.x + 32, y: DIALOG.y + 78, width: 350, height: 18 }, SOFT)
    inside(ctx, AGREE, 1 - 0.08 * pressed(t, AT.agree), () => {
      fill(ctx, AGREE, ACCENT)
      tick(ctx, middle(AGREE), 42)
    })
  })
}

const page = (ctx: Ctx, t: number, words: Captions) => {
  const shift = go(t, 0, 0.55, 720, 0) - go(t, AT.third, 0.45, 0, 1240, IN)
  if (shift <= -1239) return
  ctx.save()
  if (t < 1) ctx.translate(0, shift)
  else ctx.translate(shift, 0)
  within(
    ctx,
    () => ctx.rect(PAGE.x, PAGE.y, PAGE.width, PAGE.height),
    () => {
      fill(ctx, PAGE, BONE)
      fill(ctx, { ...PAGE, height: 64 }, FAINT)
      disc(ctx, PAGE.x + 44, PAGE.y + 32, 11, SOFT)
      disc(ctx, PAGE.x + 78, PAGE.y + 32, 11, SOFT)
      disc(ctx, PAGE.x + 112, PAGE.y + 32, 11, SOFT)
      fill(ctx, { x: 104, y: 274, width: 230, height: 22 }, SOFT)
      chart(ctx, t)
      inside(ctx, RANGE, 1 - 0.05 * pressed(t, AT.menu), () => {
        outline(ctx, RANGE, INK, 4)
        label(ctx, t < AT.apply ? words.week : words.days, { ...RANGE, width: RANGE.width - 56 }, 40, INK, 'left')
        chevron(ctx, { x: RANGE.x + RANGE.width - 44, y: RANGE.y + RANGE.height / 2 })
      })
      const lit = go(t, AT.export - 0.02, 0.1)
      inside(ctx, EXPORT, 1 - 0.06 * pressed(t, AT.export), () => {
        if (lit > 0) fill(ctx, EXPORT, ACCENT)
        else outline(ctx, EXPORT, INK, 4)
        label(ctx, words.export, EXPORT, 42, lit > 0 ? BONE : INK)
      })
    },
  )
  selected(ctx, RANGE, go(t, 0.75, 0.35, 0, 1, POP) * (1 - go(t, AT.menu, 0.15)))
  selected(ctx, EXPORT, go(t, AT.second + 0.25, 0.35, 0, 1, POP) * (1 - go(t, AT.export, 0.15)))
  menu(ctx, t, words)
  dialog(ctx, t)
  ctx.restore()
}

const sheet = (ctx: Ctx, { x, y }: Point, scale: number) => {
  if (scale <= 0.01) return
  const { width, height } = FILE
  const fold = 48
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.translate(-width / 2, -height / 2)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(width - fold, 0)
  ctx.lineTo(width, fold)
  ctx.lineTo(width, height)
  ctx.lineTo(0, height)
  ctx.closePath()
  ctx.fillStyle = BONE
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 5
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(width - fold, 0)
  ctx.lineTo(width - fold, fold)
  ctx.lineTo(width, fold)
  ctx.stroke()
  for (let row = 0; row < 3; row++) for (let column = 0; column < 3; column++) fill(ctx, { x: 24 + column * 50, y: 66 + row * 28, width: 42, height: 18 }, SOFT)
  fill(ctx, { x: 0, y: height - 72, width, height: 72 }, ACCENT)
  label(ctx, '.xlsx', { x: 0, y: height - 72, width, height: 72 }, 44, BONE)
  ctx.restore()
}

const along = (t: number, index: number): Point => {
  const start: Point = { x: 660, y: 560 }
  return STOPS.slice(0, index).reduce((from, [begin, end, to]) => {
    const moved = go(t, begin, end - begin, 0, 1, INOUT)
    return { x: lerp(from.x, to.x, moved), y: lerp(from.y, to.y, moved) }
  }, start)
}

const target = (ctx: Ctx, t: number) => {
  const shown = go(t, AT.third + 0.35, 0.4, 0, 1, POP) * (1 - go(t, AT.end, 0.35, 0, 1, IN))
  if (shown <= 0.01) return
  const landed = go(t, AT.drop, 0.5, 0, 1, POP)
  ctx.save()
  ctx.translate(TARGET.x, TARGET.y)
  ctx.scale(shown, shown)
  const spokes = 180
  for (let index = 0; index < spokes; index++) {
    const angle = (index / spokes) * Math.PI * 2 - Math.PI / 2
    const wave = 0.14 + 0.24 * Math.abs(Math.sin(index * 2.3)) + (index % 17 === 0 ? 0.42 : 0) + (index === 151 ? 0.6 : 0)
    const length = 8 + 150 * wave * go(t, AT.drop + 0.05 + index * 0.003, 0.7)
    ctx.strokeStyle = index === 151 && landed > 0 ? ACCENT : BONE
    ctx.lineWidth = index === 151 && landed > 0 ? 7 : 2.5
    ctx.beginPath()
    ctx.moveTo(Math.cos(angle) * (RING + 14), Math.sin(angle) * (RING + 14))
    ctx.lineTo(Math.cos(angle) * (RING + 14 + length), Math.sin(angle) * (RING + 14 + length))
    ctx.stroke()
  }
  disc(ctx, 0, 0, RING, landed > 0 ? ACCENT : '#1B1B1E')
  ctx.fillStyle = BONE
  if (landed > 0) {
    ctx.scale(landed, landed)
    ctx.beginPath()
    ctx.moveTo(-30, -46)
    ctx.lineTo(52, 0)
    ctx.lineTo(-30, 46)
    ctx.closePath()
    ctx.fill()
  } else {
    const bob = Math.sin(t * 7) * 6
    ctx.fillRect(-7, -48 + bob, 14, 62)
    ctx.beginPath()
    ctx.moveTo(-34, 8 + bob)
    ctx.lineTo(34, 8 + bob)
    ctx.lineTo(0, 48 + bob)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}

const pointer = (ctx: Ctx, t: number) => {
  const { x, y } = along(t, STOPS.length)
  const gone = go(t, AT.drop + 0.2, 0.25)
  if (gone >= 1) return
  const click = Math.max(...CLICKS.map((at) => pressed(t, at)))
  for (const at of CLICKS) {
    const wave = go(t, at, 0.5)
    if (wave <= 0 || wave >= 1) continue
    ctx.strokeStyle = `rgba(52,84,255,${1 - wave})`
    ctx.lineWidth = 8 * (1 - wave) + 1
    ctx.beginPath()
    ctx.arc(x, y, 16 + 70 * wave, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.save()
  ctx.globalAlpha = go(t, 0.25, 0.25) * (1 - gone)
  ctx.translate(x, y)
  ctx.scale(3.1 - 0.4 * click, 3.1 - 0.4 * click)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  for (const [dx, dy] of [[0, 21], [5, 16.5], [8.5, 24.5], [12.3, 22.8], [8.9, 15], [15.5, 15]] as const) ctx.lineTo(dx, dy)
  ctx.closePath()
  ctx.lineJoin = 'round'
  ctx.strokeStyle = BONE
  ctx.lineWidth = 3.4
  ctx.stroke()
  ctx.fillStyle = INK
  ctx.fill()
  ctx.restore()
}

const file = (ctx: Ctx, t: number) => {
  if (t < AT.agree + 0.1 || t > AT.drop + 0.3) return
  const from = middle(EXPORT)
  const rest = { x: 250, y: 500 }
  const fall = go(t, AT.agree + 0.1, 0.6, 0, 1, OUT)
  const held = along(t, STOPS.length)
  const pull = go(t, 8.7, 0.2)
  const x = lerp(lerp(from.x, rest.x, fall), held.x - 40, pull)
  const y = lerp(lerp(from.y, rest.y, fall) - Math.sin(fall * Math.PI) * 60, held.y - 60, pull)
  sheet(ctx, { x, y }, go(t, AT.agree + 0.1, 0.35, 0, 1, POP) * (1 - go(t, AT.drop, 0.25, 0, 1, IN)))
}

const caption = (ctx: Ctx, t: number, number: string, value: string, from: number, to: number) => {
  if (t < from || t >= to + 0.25) return
  const y = 776
  const shift = go(t, from, 0.45, 1, 0) - go(t, to, 0.22, 0, 1, IN)
  const size = fit(value, { size: 96, weight: 600, track: -0.05 }, 900)
  within(
    ctx,
    () => ctx.rect(0, 690, GUIDE.width, 172),
    () => {
      disc(ctx, 120, y + shift * 180, 54, ACCENT)
      text(ctx, number, { x: 120, y: y - 32 + shift * 180, size: 64, weight: 600, track: 0, color: BONE, align: 'center' })
      glyphs(ctx, value, 206, y - size / 2 + shift * 180 + baseline(size), { size, weight: 600, track: -0.05, color: BONE })
    },
  )
}

const steps = (ctx: Ctx, t: number) => {
  const spans = [[0, AT.second], [AT.second, AT.third], [AT.third, GUIDE.seconds]] as const
  const width = (PAGE.width - 24) / 3
  spans.forEach(([from, to], index) => {
    const box = { x: PAGE.x + index * (width + 12), y: 876, width, height: 6 }
    fill(ctx, box, 'rgba(236,233,225,0.2)')
    fill(ctx, { ...box, width: width * Math.min(1, Math.max(0, (t - from) / (to - from))) }, BONE)
  })
}

export const paintGuide = (ctx: Ctx, words: Captions, seconds: number, pixel: number) => {
  ctx.setTransform(pixel, 0, 0, pixel, 0, 0)
  fill(ctx, { x: 0, y: 0, width: GUIDE.width, height: GUIDE.height }, INK)
  const t = seconds % GUIDE.seconds
  target(ctx, t)
  page(ctx, t, words)
  file(ctx, t)
  pointer(ctx, t)
  caption(ctx, t, '1', words.range, 0.05, AT.second - 0.2)
  caption(ctx, t, '2', words.file, AT.second, AT.third - 0.2)
  caption(ctx, t, '3', words.here, AT.third, AT.end)
  steps(ctx, t)
}

