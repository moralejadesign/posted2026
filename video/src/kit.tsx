import React, { useLayoutEffect, useRef } from 'react'
import { AbsoluteFill, Img, staticFile } from 'remotion'
import { person } from './person'
import { IN, OUT, go, useT } from './time'

export const S = 1080
export const C = S / 2
export const INK = '#0A0A0B'
export const BONE = '#ECE9E1'
export const ACCENT = '#3454FF'

export const Ground: React.FC<{ color: string; style?: React.CSSProperties; children?: React.ReactNode }> = ({ color, style, children }) => (
  <AbsoluteFill style={{ background: color, color: color === BONE ? INK : BONE, fontFamily: 'Geist', fontWeight: 500, overflow: 'hidden', ...style }}>{children}</AbsoluteFill>
)

export type Crop = { x: number; y: number; size: number }

export const Photo: React.FC<{ size: number; radius: number; crop?: Crop; ring?: string; gap?: number }> = ({ size, radius, crop = person.focus, ring, gap = 0 }) => {
  const w = size / crop.size
  return (
    <div style={{ position: 'absolute', left: C - size / 2, top: C - size / 2, width: size, height: size, borderRadius: radius, overflow: 'hidden', boxShadow: ring && gap > 0.1 ? `0 0 0 ${gap}px ${ring}` : undefined }}>
      <Img src={staticFile(person.photo)} style={{ position: 'absolute', width: w, height: w, left: size / 2 - crop.x * w, top: size / 2 - crop.y * w, maxWidth: 'none' }} />
    </div>
  )
}

export const track = (size: number) => (size > 120 ? '-0.06em' : size > 60 ? '-0.045em' : '-0.02em')

type Box = { size: number; x?: number; y?: number; right?: number; bottom?: number; color?: string; weight?: number; align?: 'left' | 'right' | 'center'; w?: number; lh?: number }

export const Text: React.FC<Box & { children: React.ReactNode }> = ({ size, x, y, right, bottom, color, weight = 500, align = 'left', w, lh = 1, children }) => (
  <div style={{ position: 'absolute', left: x, top: y, right, bottom, width: w, color, fontSize: size, fontWeight: weight, lineHeight: lh, letterSpacing: track(size), textAlign: align, whiteSpace: 'nowrap' }}>{children}</div>
)

// Texto que sube desde detrás de una máscara, línea por línea
export const Rise: React.FC<Box & { lines: string[]; at: number; out?: number; gap?: number }> = ({ lines, at, out, gap = 4, ...box }) => {
  const t = useT()
  return (
    <Text {...box}>
      {lines.map((line, i) => {
        const y = go(t, at + i * gap, 30, 112, 0) - (out === undefined ? 0 : go(t, out + i * 2, 12, 0, 112, IN))
        return (
          <div key={line} style={{ clipPath: 'inset(-0.04em -0.2em -0.16em)' }}>
            <div style={{ translate: `0 ${y * 1.12}%` }}>{line}</div>
          </div>
        )
      })}
    </Text>
  )
}

// Cada dígito rueda y frena en su sitio; el ancho final queda reservado desde el inicio
export const Odo: React.FC<{ value: string; at: number; dur?: number; out?: number }> = ({ value, at, dur = 54, out }) => {
  const t = useT()
  const exit = out === undefined ? 0 : go(t, out, 12, 0, 1.15, IN)
  return (
    <span style={{ display: 'inline-block', lineHeight: 1 }}>
      {[...value].map((ch, i) => {
        const digit = /\d/.test(ch)
        const turns = digit ? 9 + i * 2 : 1
        const p = go(t, at + i * 2, dur + i * 3, 0, 1)
        const pos = p * turns
        return (
          <span key={i} style={{ display: 'inline-block', position: 'relative', clipPath: 'inset(0.09em -0.3em 0.09em)' }}>
            <span style={{ visibility: 'hidden' }}>{ch}</span>
            {Array.from({ length: turns + 1 }, (_, j) => j).filter((j) => Math.abs(j - pos) < 1.1).map((j) => (
              <span key={j} style={{ position: 'absolute', left: '50%', top: 0, translate: `-50% ${(j - pos - exit) * 105}%` }}>
                {digit ? (j === 0 ? '' : (((Number(ch) - (turns - j)) % 10) + 10) % 10) : j === 0 ? '' : ch}
              </span>
            ))}
          </span>
        )
      })}
    </span>
  )
}

export const Canvas: React.FC<{ draw: (c: CanvasRenderingContext2D) => void }> = ({ draw }) => {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!
    c.setTransform(1.5, 0, 0, 1.5, 0, 0)
    c.clearRect(0, 0, S, S)
    draw(c)
  })
  return <canvas ref={ref} width={S * 1.5} height={S * 1.5} style={{ position: 'absolute', inset: 0, width: S, height: S }} />
}

export const rnd = (seed: number) => {
  const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}

export const lerp = (a: number, z: number, p: number) => a + (z - a) * p
export const eased = OUT
