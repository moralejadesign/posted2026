export type Rect = { x: number; y: number; width: number; height: number }
export type Segment = { x1: number; y1: number; x2: number; y2: number }

const EDGE = 64
const SIZE = 1080
const STEP = 22
const GAP = 30
const CENTRE = SIZE / 2
const CORE = 250

const inflated = ({ x, y, width, height }: Rect, by: number): Rect => ({ x: x - by, y: y - by, width: width + by * 2, height: height + by * 2 })

export const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

export const crosses = ({ x1, y1, x2, y2 }: Segment, { x, y, width, height }: Rect): boolean => {
  let enter = 0
  let leave = 1
  const [dx, dy] = [x2 - x1, y2 - y1]
  for (const [delta, near] of [[-dx, x1 - x], [dx, x + width - x1], [-dy, y1 - y], [dy, y + height - y1]] as const) {
    if (delta === 0) {
      if (near < 0) return false
      continue
    }
    const at = near / delta
    if (delta < 0) enter = Math.max(enter, at)
    else leave = Math.min(leave, at)
  }
  return enter <= leave
}

const distance = (px: number, py: number, { x, y, width, height }: Rect) =>
  Math.hypot(Math.max(x - px, 0, px - x - width), Math.max(y - py, 0, py - y - height))

export const placeLabel = (tip: { x: number; y: number }, size: { width: number; height: number }, taken: Rect[], main: Segment, bars: Segment[]): Rect => {
  let best: Rect = { x: EDGE, y: EDGE, ...size }
  let lowest = Infinity
  for (let y = EDGE; y <= SIZE - EDGE - size.height; y += STEP) {
    for (let x = EDGE; x <= SIZE - EDGE - size.width; x += STEP) {
      const box = { x, y, ...size }
      const roomy = inflated(box, GAP)
      const reach = distance(CENTRE, CENTRE, box)
      const cost =
        distance(tip.x, tip.y, box) +
        (taken.some((other) => overlaps(roomy, other)) ? 4000 : 0) +
        (crosses(main, roomy) ? 2000 : 0) +
        (reach < CORE ? 1500 + (CORE - reach) * 4 : 0) +
        bars.reduce((total, bar) => total + (crosses(bar, inflated(box, 8)) ? 160 : 0), 0)
      if (cost < lowest) {
        lowest = cost
        best = box
      }
    }
  }
  return best
}
