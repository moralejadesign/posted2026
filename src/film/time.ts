export const FPS = 60
export const BEAT = (60 / 117.75) * FPS
export const DURATION = 1800
export const CUT = { lockup: 0, year: 4, ring: 8, total: 13, people: 16, climb: 20, record: 28, week: 36, orbit: 40, wheel: 44, outro: 52 } as const

const LAST_HIT = 56

export type Ease = (progress: number) => number

export const b = (beat: number) => beat * BEAT

const curve = (a: number, c: number, at: number) => ((1 - 3 * c + 3 * a) * at + (3 * c - 6 * a)) * at * at + 3 * a * at

const slope = (a: number, c: number, at: number) => 3 * (1 - 3 * c + 3 * a) * at * at + 2 * (3 * c - 6 * a) * at + 3 * a

export const bezier = (x1: number, y1: number, x2: number, y2: number): Ease => (x) => {
  if (x <= 0) return 0
  if (x >= 1) return 1
  let low = 0
  let high = 1
  let at = x
  for (let step = 0; step < 24; step++) {
    const miss = curve(x1, x2, at) - x
    if (Math.abs(miss) < 1e-6) break
    if (miss > 0) high = at
    else low = at
    const next = at - miss / slope(x1, x2, at)
    at = next > low && next < high ? next : (low + high) / 2
  }
  return curve(y1, y2, at)
}

export const OUT = bezier(0.16, 1, 0.3, 1)
export const IN = bezier(0.7, 0, 0.84, 0)
export const INOUT = bezier(0.76, 0, 0.24, 1)
export const POP = bezier(0.3, 1.45, 0.5, 1)
export const SNAP = bezier(0.6, 0, 0.1, 1)
export const LIFT = bezier(0.5, 0, 0.1, 1)
export const RUSH = bezier(0.42, 0, 0.72, 1)
export const LINEAR: Ease = (x) => x
export const SETTLE: Ease = (x) => 1 - (1 - x) ** 4

export const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount

export const go = (t: number, start: number, length: number, from = 0, to = 1, ease: Ease = OUT) => {
  const progress = (t - start) / length
  if (progress <= 0) return from
  if (progress >= 1) return to
  return lerp(from, to, ease(progress))
}

export const kick = (t: number) => {
  const beat = Math.floor(t / BEAT + 1e-6)
  if (beat < 0 || beat > LAST_HIT) return 0
  const snare = beat % 2 === 1
  const quiet = beat >= CUT.climb && beat < CUT.record
  const accent = snare || beat === CUT.record || beat === LAST_HIT
  const level = quiet ? (snare ? 0.55 : 0) : accent ? 1.15 : 0.75
  return level * Math.exp(-(t - beat * BEAT) / 6.5)
}

export const ticks = (t: number, from: number) => {
  const passed = (t - b(from)) / BEAT
  const whole = Math.floor(passed)
  return whole + OUT(Math.min(1, ((passed - whole) * BEAT) / Math.min(20, BEAT)))
}
