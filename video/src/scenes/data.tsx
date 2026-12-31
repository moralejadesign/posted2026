import React from 'react'
import { Easing } from 'remotion'
import { ACCENT, BONE, C, Canvas, Ground, INK, Odo, Rise, S, Text, lerp } from '../kit'
import { n, person, title } from '../person'
import { Handles } from './intro'
import { CUT, IN, INOUT, OUT, POP, b, go, kick, ticks, useT } from '../time'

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

type Dot = [number, number, number]
const TARGET = Math.round(person.reached / 100)

// Campo de borde a borde arriba, número a todo el ancho abajo
const FIELD: Dot[] = (() => {
  const p = S / 66
  const dots: Dot[] = []
  for (let r = 0; r < 43; r++) for (let q = 0; q < 66; q++) {
    const [x, y] = [p / 2 + q * p, p / 2 + r * p]
    dots.push([x, y, Math.hypot(x - C, y - C)])
  }
  // El hueco de la foto se abre por anillos completos para que quede simétrico; lo que sobra sale de las esquinas
  dots.sort((u, v) => u[2] - v[2])
  let hole = dots.length - TARGET
  while (hole > 0 && Math.abs(dots[hole][2] - dots[hole - 1][2]) < 0.01) hole--
  return dots.slice(hole, hole + TARGET)
})()

export const People = () => {
  const t = useT()
  const s = b(CUT.people)
  const end = b(CUT.followers)
  const open = go(t, s - 14, 15, 60, 790, IN)
  return (
    <Ground color={ACCENT} style={{ clipPath: t < s + 2 ? `circle(${open}px at 50% 50%)` : undefined }}>
      <Canvas draw={(c) => {
        c.fillStyle = BONE
        for (const [x, y, d] of FIELD) {
          const born = go(t, s - 4 + d * 0.055, 20, 0, 1, POP)
          const gone = go(t, end - 24 + d * 0.018, 11, 1, 0, IN)
          const wave = 0.5 + 0.5 * Math.cos((d - 120) / 62 - ((t - s) / b(2)) * Math.PI * 2)
          const r = (1.8 + wave * 5.3) * born * gone
          if (r < 0.2) continue
          c.beginPath(); c.arc(x, y, r, 0, 7); c.fill()
        }
      }} />
      <Text size={270} x={48} y={700} weight={600}><Odo value={n(person.reached)} at={s - 4} dur={34} out={end - 16} /></Text>
      <Rise size={42} x={62} bottom={56} at={s + 14} out={end - 18} lines={['personas alcanzadas']} />
      <Rise size={42} right={62} bottom={56} align="right" at={s + 20} out={end - 18} lines={['Cada punto son 100']} />
    </Ground>
  )
}

export const Followers = () => {
  const t = useT()
  const s = b(CUT.followers)
  const end = b(CUT.record)
  let run = 0
  const cum = person.gained.map((v) => (run += v))
  const last = cum.length - 1
  const total = cum[last]
  const midDay = last / 2
  const value = (day: number) => {
    if (day <= 0) return 0
    const i = Math.min(last - 1, Math.floor(day))
    return lerp(cum[i], cum[i + 1], Math.min(1, day - i))
  }
  const k = (C - 172) / (total - value(midDay))
  // La foto recorre el año sobre la línea hasta la mitad; después la línea sigue sola
  const camera = go(t, s + 6, b(3.8), 0, midDay, INOUT)
  const head = camera + go(t, s + b(2.9), b(3.9), 0, midDay + 2, Easing.bezier(0.42, 0, 0.72, 1))
  const px = S / last
  const dayAt = (x: number) => camera + (x - C) / px
  const yAt = (x: number) => C - (value(dayAt(x)) - value(camera)) * k
  const fall = go(t, s - 1, 24, 0, 1, INOUT)
  const headX = C + (head - camera) * px
  // En el quiebre la línea se tensa hasta el golpe
  const tension = go(t, b(24), b(4), 0, 1, IN)
  return (
    <Ground color={INK}>
      <Canvas draw={(c) => {
        const p = 10
        const deep = lerp(3400, 430, fall)
        c.fillStyle = ACCENT
        if (fall <= 0) c.fillRect(0, 0, S, S)
        else for (let gx = p / 2; gx < S; gx += p) {
          const edge = lerp(-60, gx > headX ? S + 60 : yAt(gx), fall)
          for (let gy = p / 2; gy < S; gy += p) {
            const depth = gy - edge
            if (depth < 0) continue
            const r = 7.4 * (1 - depth / deep)
            if (r < 0.5) continue
            c.beginPath(); c.arc(gx, gy, r, 0, 7); c.fill()
          }
        }
        const line = go(t, s + 10, 14, 0, 7) + tension * 26 + kick(t) * 5
        if (line > 0.1) {
          c.strokeStyle = BONE; c.lineWidth = line; c.lineJoin = 'round'
          c.beginPath()
          for (let x = 0; x <= Math.min(S, headX); x += 3) c.lineTo(x, yAt(x))
          if (headX < S) c.lineTo(headX, yAt(headX))
          c.stroke()
        }
      }} />
      <Text size={216} x={44} y={56} weight={600}><Odo value={`+${n(person.followers.gained)}`} at={s + 12} dur={100} /></Text>
      <Rise size={44} x={62} y={262} at={s + 22} lines={['seguidores nuevos']} />
      <Rise size={44} right={62} bottom={60} align="right" at={s + b(5)} lines={[`${n(person.followers.total)} en total`]} />
    </Ground>
  )
}

const mix = (p: number) => [0x0a, 0x0a, 0x0b].map((v, i) => Math.round(lerp(v, [0x34, 0x54, 0xff][i], p))).join(',')

const BEST = person.week.reduce((top, [, v], i) => (v > person.week[top][1] ? i : top), 0)

export const Week = () => {
  const t = useT()
  const s = b(CUT.week)
  const end = b(CUT.places)
  const roll = go(t, s - 8, b(2) + 8, -17, 0, (x) => 1 - Math.pow(1 - x, 4))
  const iris = go(t, end - 15, 15, 780, 70, IN)
  const landed = go(t, s + b(2), 14)
  const rows = Array.from({ length: 11 }, (_, j) => Math.round(roll) + j - 5)
  return (
    <Ground color={BONE} style={{ clipPath: t > end - 16 ? `circle(${iris}px at 50% 50%)` : undefined }}>
      {rows.map((i) => {
        const [day, v] = person.week[(((i + BEST) % 7) + 7) % 7]
        const off = i - roll
        const near = Math.min(4, Math.abs(off))
        if (near > 3.6) return null
        const o = near < 1 ? lerp(1, 0.42, near) : near < 2 ? lerp(0.42, 0.26, near - 1) : near < 3 ? lerp(0.26, 0.15, near - 2) : lerp(0.15, 0, (near - 3) / 0.6)
        const top = C - 62 + off * 122
        return (
          <React.Fragment key={i}>
            <Text size={92} right={C + 108} y={top} lh={124 / 92} color={`rgba(10,10,11,${o})`} weight={600} align="right">{day}</Text>
            <Text size={92} x={C + 108} y={top} lh={124 / 92} color={`rgba(${mix(i === 0 ? landed : 0)},${o})`} weight={600}>{n(v)}</Text>
          </React.Fragment>
        )
      })}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 100, background: `linear-gradient(${BONE} 78%, rgba(236,233,225,0))` }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 100, background: `linear-gradient(rgba(236,233,225,0), ${BONE} 22%)` }} />
      <Rise size={36} x={62} y={40} at={s + 8} lines={['El día con más movimiento']} />
      <Rise size={36} right={62} bottom={40} align="right" at={s + 14} lines={['Impresiones promedio']} />
    </Ground>
  )
}

export const Places = () => {
  const t = useT()
  const s = b(CUT.places)
  const end = b(CUT.posts)
  const spots: [number, number, 'r' | 'l' | 'b'][] = [
    [-28, 262, 'b'], [152, 262, 'b'], [62, 402, 'r'], [196, 402, 'b'], [262, 402, 'b'], [118, 402, 'l'], [-42, 542, 'b'], [21, 396, 'b'],
  ]
  const zoom = go(t, end - 16, 16, 0, 1, IN)
  const rings = [262, 402, 542, 690]
  return (
    <Ground color={INK}>
      <svg width={S} height={S} style={{ position: 'absolute' }}>
        {rings.map((r, i) => <circle key={r} cx={C} cy={C} r={r * go(t, s - 4 + i * 4, 34, 0.2, 1) * (1 + zoom * 2.4)} fill="none" stroke={BONE} strokeOpacity={0.2 * go(t, s - 4 + i * 4, 20) * (1 - zoom)} strokeWidth={2} />)}
      </svg>
      {person.places.map(([name, share], i) => {
        const [deg, r, side] = spots[i]
        const at = s - 4 + i * 2.5
        const p = go(t, at, 38)
        if (t < at) return null
        const step = 2.4 / Math.sqrt(r / 262)
        const a = ((deg - (1 - p) * 150 + (ticks(t, CUT.places) - 3) * step) * Math.PI) / 180
        const d = 52 * Math.sqrt(share)
        const reach = r * p * (1 + zoom * 2.6)
        const x = C + Math.cos(a) * reach
        const y = C + Math.sin(a) * reach
        const label = go(t, at + 14, 18)
        const pos: React.CSSProperties = side === 'r' ? { left: d + 14, top: '50%', translate: '0 -50%' } : side === 'l' ? { right: d + 14, top: '50%', translate: '0 -50%' } : { top: d + 10, left: '50%', translate: '-50% 0' }
        return (
          <div key={name} style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, width: d, height: d, scale: String(lerp(0.4, 1, p) * (1 + zoom * 1.6)), borderRadius: '50%', background: i === 0 ? ACCENT : BONE, color: i === 0 ? BONE : INK, display: 'grid', placeItems: 'center', fontSize: Math.max(30, d * 0.36), fontWeight: 600, letterSpacing: '-0.04em' }}>
            {share}%
            <span style={{ position: 'absolute', color: BONE, opacity: label, fontSize: i === 0 ? 48 : 36, fontWeight: 500, letterSpacing: '-0.02em', whiteSpace: 'nowrap', lineHeight: 1.1, ...pos }}>{name}</span>
          </div>
        )
      })}
      <Rise size={52} x={64} y={60} lh={1.05} at={s + 10} out={end - 18} lines={['Desde', 'dónde leen']} />
    </Ground>
  )
}

const at5 = (q: number, v: number[]) => {
  const f = Math.max(0, Math.min(v.length - 1.0001, q + 2))
  const i = Math.floor(f)
  return lerp(v[i], v[i + 1], f - i)
}

// Rueda de tarjetas: cuenta regresiva hasta la publicación más vista
export const Posts = () => {
  const t = useT()
  const s = b(CUT.posts)
  // Cada giro arranca un poco antes y llega justo en la caja (pulsos impares)
  const snap = (beat: number) => go(t, s + b(beat) - 9, 24, 0, 1, Easing.bezier(0.6, 0, 0.1, 1))
  const spin = 4.6 - go(t, s - 8, 32, 0, 1.6) - snap(1) - snap(3) - snap(5)
  const enter = go(t, s - 8, 34, 1, 0) + go(t, b(CUT.outro) - 15, 15, 0, 1.25, IN)
  const creep = go(t, s + b(5.6), b(1.4), 0, 1, (x) => x)
  const count = person.posts.length
  return (
    <Ground color={INK}>
      <Rise size={40} right={C + 108} y={C - 20} align="right" at={s + 10} out={b(CUT.outro) - 18} lines={['Lo más visto']} />
      <Rise size={40} x={C + 108} y={C - 20} at={s + 14} out={b(CUT.outro) - 18} lines={['del año']} />
      <div style={{ position: 'absolute', inset: 0, perspective: 1100, perspectiveOrigin: '50% 50%' }}>
        {person.posts.map(([title, v], i) => {
          const q = ((((i - spin + 2) % count) + count) % count) - 2
          const tilt = at5(q, [-84, -52, -10, 10, 52, 84])
          const top = at5(q, [-560, -206, 118, 646, 970, 1330]) + enter * (q < 0.5 ? -760 : 760) + creep * (q < 0.5 ? -7 : 7)
          const shade = Math.min(1, Math.max(0, Math.abs(q - 0.5) - 0.5)) * 0.42
          const first = i === 0
          return (
            <div key={title} style={{ position: 'absolute', left: 90, top, width: 900, height: 316, background: first ? ACCENT : BONE, color: first ? BONE : INK, transform: `rotateX(${tilt}deg)`, transformOrigin: q < 0.5 ? '50% 100%' : '50% 0%', zIndex: Math.round(10 - Math.abs(q - 0.5) * 3), padding: '34px 40px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ fontSize: 46, lineHeight: 1.1, letterSpacing: '-0.03em', maxWidth: 760, textWrap: 'balance' }}>{title}</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
                <span style={{ fontSize: 118, fontWeight: 600, letterSpacing: '-0.06em', lineHeight: 0.86 }}>{n(v)}</span>
                <span style={{ fontSize: 36, letterSpacing: '-0.02em' }}>impresiones</span>
              </div>
              <div style={{ position: 'absolute', inset: 0, background: INK, opacity: shade }} />
            </div>
          )
        })}
      </div>
    </Ground>
  )
}

export const Record = () => {
  const t = useT()
  const s = b(CUT.record)
  const end = b(CUT.week)
  const r = person.record
  const cols: [string, string, string, string[]][] = [
    [INK, BONE, n(r.impressions), ['impresiones']],
    [ACCENT, BONE, n(r.followers), ['seguidores', 'nuevos']],
    [BONE, INK, n(r.engagements), ['interacciones']],
  ]
  const strip = go(t, s + 6, 20, 0, 1, INOUT) * (1 - go(t, end - 24, 12, 0, 1, IN))
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: 'Geist', fontWeight: 500 }}>
      {cols.map(([bg, fg, v, l], i) => {
        const up = go(t, s - 12 + i * 4, 20, S, 0, Easing.bezier(0.5, 0, 0.1, 1))
        const wide = i === 2 ? go(t, end - 15, 15, 0, 720, IN) : 0
        const beat = b(CUT.record + 1 + i)
        return (
          <div key={v} style={{ position: 'absolute', left: i * 360 - wide, top: 0, width: 360.5 + wide, height: S, background: bg, color: fg, translate: `0 ${up}px` }}>
            <Rise size={36} x={30} y={46} lh={1.12} at={beat - 4} out={i === 2 ? end - 22 : undefined} lines={l} />
            <Text size={100} x={26} bottom={48} weight={600}><Odo value={v} at={beat - 8} dur={32} out={i === 2 ? end - 22 : undefined} /></Text>
          </div>
        )
      })}
      {strip > 0 && (
        <div style={{ position: 'absolute', left: 147, width: 786, top: 265, height: 134, background: INK, color: BONE, border: `3px solid ${BONE}`, display: 'grid', placeItems: 'center', fontSize: 92, fontWeight: 600, letterSpacing: '-0.05em', lineHeight: 1, paddingBottom: 8, boxSizing: 'border-box', whiteSpace: 'nowrap', clipPath: `inset(0 ${(1 - strip) * 50}%)` }}>{r.label}</div>
      )}
      <Rise size={48} x={360} w={360} y={676} align="center" lh={1.08} color={BONE} at={b(CUT.record + 4) - 4} out={end - 24} lines={['Tres récords', 'en un día']} />
    </div>
  )
}

// Cierra con la misma caja de selección que abre el video: termina de escribirse en el golpe final
const Signature: React.FC<{ at: number }> = ({ at }) => {
  const t = useT()
  if (t < at) return null
  const shown = Math.min(title.length, Math.floor(((t - at) / b(1)) * (title.length - 1)) + 1)
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 58, display: 'flex', justifyContent: 'center' }}>
      <div style={{ position: 'relative', background: ACCENT, border: `2px solid ${BONE}`, padding: '9px 18px 12px', fontSize: 38, lineHeight: 1, letterSpacing: '-0.02em', whiteSpace: 'pre' }}>
        {title.slice(0, shown)}
        <Handles fill={ACCENT} />
      </div>
    </div>
  )
}

export const Outro = () => {
  const t = useT()
  const s = b(CUT.outro)
  return (
    <Ground color={INK}>
      <Text size={100} x={0} w={S} y={96} align="center" weight={600}>
        {[...person.name].map((ch, i) => (
          <span key={i} style={{ display: 'inline-block', whiteSpace: 'pre', clipPath: 'inset(-0.04em -0.2em -0.2em)' }}>
            <span style={{ display: 'inline-block', translate: `0 ${go(t, s + 8 + i * 1.6, 32, 125, 0, OUT)}%` }}>{ch}</span>
          </span>
        ))}
      </Text>
      <Rise size={46} x={0} w={S} y={808} align="center" lh={1.16} at={s + b(1)} gap={6} lines={person.headlineLines} />
      <Signature at={s + b(3)} />
    </Ground>
  )
}
