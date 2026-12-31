import React from 'react'
import { BONE, C, Ground, INK } from '../kit'
import { person } from '../person'
import { CUT, IN, POP, b, go, ticks, useT } from '../time'

export const Handles: React.FC<{ fill?: string }> = ({ fill = INK }) => (
  <>
    {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => (
      <span key={`${x}${y}`} style={{ position: 'absolute', width: 12, height: 12, background: fill, border: `2px solid ${BONE}`, left: x ? undefined : -7, right: x ? -7 : undefined, top: y ? undefined : -7, bottom: y ? -7 : undefined, boxSizing: 'border-box' }} />
    ))}
  </>
)

const Typed: React.FC<{ text: string; at: number; step: number; dy: number; out: number }> = ({ text, at, step, dy, out }) => {
  const t = useT()
  if (t < at || t >= out + text.length * 1.4) return null
  const shown = Math.min(Math.floor((t - at) / step) + 1, text.length - Math.max(0, Math.floor((t - out) / 1.4)))
  return (
    <div style={{ position: 'relative', border: `2px solid ${BONE}`, padding: '6px 12px 10px', translate: `0 ${dy}px`, lineHeight: 1, whiteSpace: 'nowrap' }}>
      {text.slice(0, Math.max(1, shown))}
      <Handles />
    </div>
  )
}

const ArrowBox: React.FC<{ at: number; deg: number; dy: number; out: number }> = ({ at, deg, dy, out }) => {
  const t = useT()
  if (t < at || t >= out) return null
  const w = go(t, at, 14, 0, 78) * (1 - go(t, out - 8, 8, 0, 1, IN))
  return (
    <div style={{ position: 'relative', boxSizing: 'border-box', width: Math.max(4, w), height: 78, border: `2px solid ${BONE}`, translate: `0 ${dy}px` }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
        <svg width={46} height={46} viewBox="0 0 46 46" style={{ position: 'absolute', left: '50%', top: 14, marginLeft: -23, rotate: `${deg}deg` }}>
          <path d="M5 23H40M25 8L40 23L25 38" fill="none" stroke={BONE} strokeWidth={6} />
        </svg>
      </div>
      <Handles />
    </div>
  )
}

// Las cajas se escriben, las flechas buscan el centro y todo se alinea antes del golpe
export const IntroLockup = () => {
  const t = useT()
  const s1 = go(t, b(2), 14, 0, 1, POP)
  const s2 = go(t, b(2.5), 14, 0, 1, POP)
  const s3 = go(t, b(3), 14, 0, 1, POP)
  const jog = (a: number, c: number) => a * s1 + (c - a) * s2 - c * s3
  const out = b(3.45)
  const row: React.CSSProperties = { position: 'absolute', top: C - 50, height: 100, display: 'flex', alignItems: 'center', fontSize: 78, letterSpacing: '-0.045em' }
  return (
    <Ground color={INK}>
      <div style={{ ...row, right: C + 78 }}>
        <Typed text={String(person.year)} at={b(1.1)} step={4} dy={jog(16, -14)} out={out} />
        <ArrowBox at={b(1.5)} deg={-90 + 45 * s1 + 90 * s2 - 45 * s3} dy={jog(-14, 18)} out={out + 6} />
      </div>
      <div style={{ ...row, left: C + 78 }}>
        <ArrowBox at={b(1)} deg={-270 + 45 * s1 + 90 * s2 - 45 * s3} dy={jog(18, -12)} out={out + 6} />
        <Typed text={person.first} at={b(0.25)} step={3} dy={jog(-12, 16)} out={out} />
      </div>
    </Ground>
  )
}

export const IntroYear = () => {
  const t = useT()
  const s = b(CUT.year)
  const end = b(CUT.ring)
  const digits = [
    { x: 268, y: 262, r: -9 }, { x: 790, y: 300, r: 7 }, { x: 300, y: 800, r: 6 }, { x: 800, y: 812, r: -11 },
  ]
  const spin = go(t, end - 15, 15, 0, 1, IN)
  return (
    <Ground color={INK}>
      <div style={{ position: 'absolute', inset: 0, isolation: 'isolate', background: '#000' }}>
        {digits.map((g, i) => {
          const at = s + (i * b(1)) / 2 - 3
          if (t < at) return null
          const p = go(t, at, 26, 0, 1)
          const drift = Math.max(0, ticks(t, CUT.year + 2)) * 1.6 * (i % 2 ? -1 : 1)
          const k = 0.25 + 0.75 * p + spin * 1.3
          const x = C + (g.x - C) * (0.2 + 0.8 * p + spin * 2)
          const y = C + (g.y - C) * (0.2 + 0.8 * p + spin * 2)
          return (
            <div key={i} style={{ position: 'absolute', left: x, top: y, translate: '-50% -50%', rotate: `${g.r + drift + (1 - p) * (i % 2 ? 70 : -70) + spin * (i % 2 ? 40 : -40)}deg`, scale: String(k), fontSize: 900, fontWeight: 500, lineHeight: 0.8, letterSpacing: '-0.05em', color: '#fff', mixBlendMode: 'difference' }}>{String(person.year)[i]}</div>
          )
        })}
        <div style={{ position: 'absolute', inset: 0, background: BONE, mixBlendMode: 'multiply' }} />
      </div>
    </Ground>
  )
}
