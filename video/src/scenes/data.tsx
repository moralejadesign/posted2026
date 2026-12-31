import React from 'react'
import { ACCENT, BONE, C, Canvas, Ground, INK, Rise, S, lerp } from '../kit'
import { n, person } from '../person'
import { CUT, IN, POP, b, go, kick, ticks, useT } from '../time'

export const Ring = () => {
  const t = useT()
  const s = b(CUT.ring)
  const end = b(CUT.total)
  const max = Math.max(...person.days)
  const r0 = 168
  const burst = go(t, end - 15, 15, 0, 1, IN)
  return (
    <Ground color={INK}>
      <Canvas draw={(c) => {
        person.days.forEach((v, i) => {
          const hit = i === person.record.index
          const p = hit ? go(t, s + b(1.95), 22, 0, 1, POP) : go(t, s - 2 + (i / 365) * b(1.7), 22)
          if (p <= 0) return
          const a = (i / 365) * Math.PI * 2 - Math.PI / 2 - (1 - go(t, s, b(2.3))) * 0.5
          const r = lerp(r0 + (5 + (v / max) * 345) * p + (hit ? 0 : kick(t) * 9 * p), 800, burst)
          c.strokeStyle = hit ? ACCENT : BONE
          c.lineWidth = lerp(hit ? 8 : 2.5, 17, burst)
          c.beginPath(); c.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0); c.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r); c.stroke()
        })
        if (burst > 0.98) { c.fillStyle = BONE; c.fillRect(0, 0, S, S) }
      }} />
      <Rise size={64} x={62} bottom={58} lh={1.02} at={s + 6} out={end - 18} lines={['Impresiones', 'por día']} />
      <Rise size={36} right={64} bottom={62} align="right" lh={1.2} at={s + 16} out={end - 18} lines={['Cada línea', `es un día de ${person.year}`]} />
      <Rise size={64} x={318} y={76} weight={600} at={s + b(1.95) + 4} out={end - 18} lines={[person.record.label]} />
      <Rise size={40} x={320} y={150} at={s + b(1.95) + 9} out={end - 18} lines={[`${n(person.record.impressions)} impresiones`]} />
    </Ground>
  )
}

export const Total = () => {
  const t = useT()
  const s = b(CUT.total)
  const num = n(person.impressions)
  const rows: { text: string; x: number; dir: number; style?: React.CSSProperties }[] = [
    { text: 'impresiones', x: -330, dir: -1 },
    { text: num, x: 46, dir: 1, style: { color: ACCENT } },
    { text: num, x: -430, dir: -1, style: { color: 'transparent', WebkitTextStroke: `2.5px ${INK}` } },
    { text: num, x: 46, dir: -1 },
    { text: 'impresiones', x: -90, dir: 1 },
  ]
  return (
    <Ground color={BONE}>
      {rows.map((r, i) => {
        const at = s - 6 + Math.abs(i - 2) * 3
        const far = go(t, at, 44, -1900 * r.dir, 0)
        const step = i === 0 || i === 2 || i === 4 ? 46 : 7
        const x = r.x + far + (ticks(t, CUT.total) - 2) * step * r.dir
        return (
          <div key={i} style={{ position: 'absolute', left: x, top: i * 216, height: 216, lineHeight: '208px', fontSize: 236, fontWeight: 600, letterSpacing: '-0.065em', whiteSpace: 'nowrap', display: 'flex', gap: 96, ...r.style }}>
            {[-2, -1, 0, 1, 2].map((k) => (
              <span key={k} style={k < 0 ? { position: 'absolute', right: `calc(100% + 96px + ${k === -2 ? 'var(--w, 1080px)' : '0px'})` } : undefined}>{r.text}</span>
            ))}
          </div>
        )
      })}
    </Ground>
  )
}
