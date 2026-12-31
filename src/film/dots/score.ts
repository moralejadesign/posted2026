import { FPS, OUT, go, type Ease } from '../time'

const BPM = 117.54
const PHASE = 0.028 * FPS
const STEPS = 16

export const STEP = (60 / BPM / 4) * FPS

// Every kick and clap of the song on a grid of sixteenths, one line per bar: five bars of groove, two without bass, the drop and the last hit.
const GROOVE = 'x...o...x...o...'
const BREAK = '....o.......o...'
const DROP = 'X...o...x...o...'
const BARS = [GROOVE, GROOVE, GROOVE, GROOVE, GROOVE, BREAK, BREAK, DROP, GROOVE, GROOVE, GROOVE, GROOVE, GROOVE, 'X...............']
const POWER: Record<string, number> = { X: 1.5, x: 0.6, o: 0.85 }

export const s = (bar: number, step = 0) => PHASE + (bar * STEPS + step) * STEP

export const HITS = BARS.flatMap((bar, index) => [...bar].flatMap((mark, step) => (mark === '.' ? [] : [{ at: s(index, step), power: POWER[mark] ?? 0 }])))

export const pulse = (t: number) => {
  let level = 0
  for (const { at, power } of HITS) {
    if (at > t) break
    level = Math.max(level, power * Math.exp((at - t) / 7))
  }
  return level
}

// Moves one share of the way on each hit, so growth is heard as well as seen.
export const onHits = (t: number, hits: readonly number[], length = STEP * 2.6, ease: Ease = OUT) => hits.reduce((sum, at) => sum + go(t, at, length, 0, 1, ease), 0) / Math.max(1, hits.length)
