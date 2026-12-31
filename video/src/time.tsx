import { createContext, useContext } from 'react'
import { Easing, interpolate } from 'remotion'

// Digital Motions desde 0:34.7, a 117.75 BPM
export const FPS = 60
export const BEAT = (60 / 117.75) * FPS
export const DURATION = 1800
// Frases de la canción: 20 a 28 (se va el bombo), 28 (drop), 36, 44, 52 y golpe final en 56
export const CUT = { lockup: 0, year: 4, ring: 8, total: 13, people: 16, followers: 20, record: 28, week: 36, places: 40, posts: 44, outro: 52 }

export const Clock = createContext(0)
export const useT = () => useContext(Clock)
export const b = (beat: number) => beat * BEAT

export const OUT = Easing.bezier(0.16, 1, 0.3, 1)
export const IN = Easing.bezier(0.7, 0, 0.84, 0)
export const INOUT = Easing.bezier(0.76, 0, 0.24, 1)
export const POP = Easing.bezier(0.3, 1.45, 0.5, 1)

export const go = (t: number, start: number, dur: number, from = 0, to = 1, easing: (n: number) => number = OUT) =>
  interpolate(t, [start, start + dur], [from, to], { easing, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })

// Energía de la batería: salta en cada pulso y cae. La caja va en los impares y pega más; en el quiebre queda sola
export const kick = (t: number) => {
  const beat = Math.floor(t / BEAT + 1e-6)
  if (beat < 0 || beat > 56) return 0
  const snare = beat % 2 === 1
  const level = beat >= 20 && beat < 28 ? (snare ? 0.55 : 0) : snare || beat === 28 || beat === 56 ? 1.15 : 0.75
  return level * Math.exp(-(t - beat * BEAT) / 6.5)
}

// Cuenta pulsos con un paso marcado en cada golpe, en vez de avanzar parejo
export const ticks = (t: number, from: number, every = 1) => {
  const p = (t - b(from)) / b(every)
  const whole = Math.floor(p)
  return whole + OUT(Math.min(1, ((p - whole) * b(every)) / Math.min(20, b(every))))
}
