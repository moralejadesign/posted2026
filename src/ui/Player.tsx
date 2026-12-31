import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import type { Copy } from '../copy/types'
import { paintFilm, POSTER, type Film } from '../film/film'
import { contextOf, S } from '../film/pen'
import { DURATION, FPS } from '../film/time'
import { SOUNDTRACK } from '../project'
import type { Network } from '../story/schema'
import { useCalm } from './env'
import { Icon } from './icons'

type Props = { network: Network; film: Film | null; ui: Copy['ui']; label: string; hold?: number | null; clock?: RefObject<number> }

const DRIFT = 5
const LONGEST_STEP = 100

export const Player = ({ network, film, ui, label, hold = null, clock }: Props) => {
  const calm = useCalm()
  const own = useRef(calm ? POSTER[network] : 0)
  const time = clock ?? own
  const canvas = useRef<HTMLCanvasElement>(null)
  const audio = useRef<HTMLAudioElement>(null)
  const range = useRef<HTMLInputElement>(null)
  const [playing, setPlaying] = useState(!calm)
  const [sound, setSound] = useState(false)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const watcher = new ResizeObserver(([entry]) => setWidth(Math.min(S, Math.round((entry?.contentRect.width ?? 0) * Math.min(2, devicePixelRatio)))))
    watcher.observe(element)
    return () => watcher.disconnect()
  }, [])

  const show = useCallback(
    (t: number) => {
      const element = canvas.current
      if (!element || !film || width === 0) return
      if (element.width !== width) element.width = element.height = width
      paintFilm(contextOf(element), film, t, width / S)
      if (range.current) {
        range.current.value = String(Math.round(t))
        range.current.style.setProperty('--at', `${(t / DURATION) * 100}%`)
      }
    },
    [film, width],
  )

  useEffect(() => {
    const song = audio.current
    const moving = playing && hold === null
    if (!moving) {
      song?.pause()
      show(hold ?? time.current)
      return
    }
    const listen = () => {
      if (!song || !sound || document.hidden) return song?.pause()
      song.currentTime = time.current / FPS
      song.play().catch(() => setSound(false))
    }
    listen()
    document.addEventListener('visibilitychange', listen)
    let last = performance.now()
    let frame = requestAnimationFrame(function step(now) {
      let t = time.current + (Math.min(LONGEST_STEP, Math.max(0, now - last)) / 1000) * FPS
      last = now
      if (song && sound && !song.paused && song.currentTime > 0) {
        const heard = song.currentTime * FPS
        t = Math.abs(heard - t) > DRIFT ? heard : t + (heard - t) * 0.1
      }
      if (t >= DURATION) {
        t = 0
        if (song && sound) {
          song.currentTime = 0
          song.play().catch(() => setSound(false))
        }
      }
      time.current = t
      show(t)
      frame = requestAnimationFrame(step)
    })
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', listen)
    }
  }, [playing, sound, hold, show, time])

  const seek = (value: number) => {
    time.current = Math.min(DURATION - 1, value)
    if (audio.current) audio.current.currentTime = time.current / FPS
    show(time.current)
  }

  const listenUp = () => {
    if (!sound && !playing) setPlaying(true)
    setSound(!sound)
  }

  return (
    <figure className="player">
      <canvas ref={canvas} width={2} height={2} role="img" aria-label={label} data-ready={film !== null} onClick={() => setPlaying(!playing)} />
      <div className="controls">
        <button type="button" className="icon" aria-label={playing ? ui.pause : ui.play} onClick={() => setPlaying(!playing)}>
          <Icon name={playing ? 'pause' : 'play'} />
        </button>
        <input ref={range} type="range" min={0} max={DURATION - 1} step={1} defaultValue={0} aria-label={ui.seek} onInput={(event) => seek(Number(event.currentTarget.value))} />
        <button type="button" className="sound" onClick={listenUp}>
          <Icon name={sound ? 'sound' : 'mute'} />
          <span>{sound ? ui.mute : ui.sound}</span>
        </button>
      </div>
      <audio ref={audio} src={SOUNDTRACK[network]} preload="metadata" />
    </figure>
  )
}
