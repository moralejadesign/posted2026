import React from 'react'
import { AbsoluteFill, staticFile, useCurrentFrame } from 'remotion'
import { Audio } from '@remotion/media'
import { ACCENT, BONE, C, INK, Photo, S, lerp } from './kit'
import { person, title } from './person'
import { IntroLockup, IntroYear } from './scenes/intro'
import { Followers, Outro, People, Places, Posts, Record, Ring, Total, Week } from './scenes/data'
import { CUT, Clock, DURATION, FPS, IN, INOUT, OUT, POP, b, go, kick, useT } from './time'

// La foto es una sola capa continua: cambia de tamaño entre escenas, nunca de lugar
const SIZES: [number, number][] = [
  [CUT.ring, 300], [CUT.total, 176], [CUT.people, 200], [CUT.followers, 168], [CUT.record, 200], [CUT.week, 164], [CUT.places, 200], [CUT.posts, 156], [CUT.outro, 420],
]

const Hero = () => {
  const t = useT()
  let size = go(t, 0, 20, 40, 132, POP)
  size = lerp(size, 200, go(t, b(CUT.year) - 4, 20, 0, 1, POP))
  SIZES.forEach(([cut, to]) => { size = lerp(size, to, go(t, b(cut) - 6, cut === CUT.outro ? 40 : 24, 0, 1, cut === CUT.outro ? OUT : POP)) })
  if (t > b(CUT.outro)) size += go(t, b(CUT.outro), 240, 0, 14, (x) => x)
  const pulse = 1 + 0.028 * kick(t)
  const s = size * pulse
  const span = (from: number, to: number, gap: number) => gap * go(t, b(from) - 2, 14) * (1 - go(t, b(to) - 16, 10))
  const rings: [string, number][] = [[BONE, span(CUT.total, CUT.people, 14)], [BONE, span(CUT.followers, CUT.record, 7)]]
  const [ring, gap] = rings.find(([, g]) => g > 0.1) ?? [INK, 0]
  return <Photo size={s} radius={s / 2} ring={ring} gap={gap} />
}

const BAND = 68
const TitleRing = () => {
  const t = useT()
  const open = go(t, b(CUT.year) - 2, 26, 0, 1, POP) * (1 - go(t, b(CUT.ring) - 17, 13, 0, 1, IN))
  if (open <= 0.001) return null
  const r = 123
  const spin = -8 + (1 - go(t, b(CUT.year) - 2, 50)) * -200 + (t - b(6.5)) * 0.22
  return (
    <svg width={S} height={S} style={{ position: 'absolute', inset: 0 }}>
      <circle cx={C} cy={C} r={70 + (30 + BAND) * open} fill={ACCENT} />
      <g transform={`translate(${C} ${C}) rotate(${spin}) scale(${0.6 + 0.4 * open})`} opacity={Math.min(1, open * 1.4)}>
        <path id="title-ring" d={`M${-r} 0A${r} ${r} 0 1 1 ${r} 0A${r} ${r} 0 1 1 ${-r} 0`} fill="none" />
        {[0, 1].map((k) => (
          <text key={k} fill={BONE} fontFamily="Geist" fontWeight={600} fontSize={31} letterSpacing="-0.01em" textAnchor="middle">
            <textPath href="#title-ring" startOffset={`${25 + k * 50}%`}>{title}</textPath>
          </text>
        ))}
        {[-1, 1].map((k) => <circle key={k} cx={k * (r + 11)} cy={0} r={4.5} fill={BONE} />)}
      </g>
    </svg>
  )
}

const SCENES: [React.FC, number, number][] = [
  [IntroLockup, b(CUT.lockup), b(CUT.year) - 3], [IntroYear, b(CUT.year) - 3, b(CUT.ring) - 1], [Ring, b(CUT.ring) - 1, b(CUT.total)],
  [Total, b(CUT.total), b(CUT.people) + 1], [People, b(CUT.people) - 14, b(CUT.followers) - 1], [Followers, b(CUT.followers) - 1, b(CUT.record) + 20],
  [Places, b(CUT.week) + 30, b(CUT.posts)], [Week, b(CUT.week), b(CUT.places)], [Posts, b(CUT.posts), b(CUT.outro)], [Record, b(CUT.record) - 12, b(CUT.week)], [Outro, b(CUT.outro), DURATION + 9],
]

export type FilmProps = { samples: number; shutter: number; sound: boolean }

// Con samples > 1 cada cuadro se divide en subcuadros y luego se promedian: desenfoque de movimiento real
export const Film: React.FC<FilmProps> = ({ samples, shutter, sound }) => {
  const frame = useCurrentFrame()
  const t = Math.floor(frame / samples) + ((frame % samples) / samples) * shutter
  return (
    <Clock.Provider value={t}>
      <AbsoluteFill style={{ background: INK }}>
        {SCENES.map(([Scene, from, to], i) => (t >= from && t < to ? <Scene key={i} /> : null))}
        <TitleRing />
        <Hero />
      </AbsoluteFill>
      {sound && <Audio src={staticFile('soundtrack-linkedin-wrapup.mp3')} />}
    </Clock.Provider>
  )
}
