import React, { useLayoutEffect, useRef } from 'react'
import { AbsoluteFill, Img, staticFile } from 'remotion'
import { person } from './person'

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
