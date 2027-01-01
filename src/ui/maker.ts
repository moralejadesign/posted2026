import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { Film } from '../film/film'
import { reasonOf, type Step, type Trouble } from '../make/trouble'
import { Unsupported } from '../make/unsupported'
import { stayAwake } from './awake'
import { renew, takeUnfinished } from './renew'

export type Making = { state: 'idle' } | { state: 'making'; percent: number } | { state: 'ready'; file: File } | { state: 'failed' } | { state: 'unsupported' }

const IDLE: Making = { state: 'idle' }
const START: Making = { state: 'making', percent: 0 }
const SETTLE = 600
const QUIET = 30_000

const report = (trouble: Trouble) => void fetch('/api/trouble', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(trouble), keepalive: true }).catch(() => undefined)

export const useMaker = (film: Film | null, name: string, onMade: (file: File) => void) => {
  const [making, setMaking] = useState<Making>(IDLE)
  const job = useRef<AbortController | null>(null)
  const wanted = useRef(false)

  const settle = (state: Making) => {
    wanted.current = false
    setMaking(state)
  }

  const cancel = () => {
    job.current?.abort()
    job.current = null
    settle(IDLE)
  }

  const make = async () => {
    if (!film) return
    job.current?.abort()
    const mine = new AbortController()
    job.current = mine
    wanted.current = true
    setMaking(START)
    const isMine = () => job.current === mine
    const rest = stayAwake()
    let step: Step = 'page'
    let percent = 0
    let quiet: ReturnType<typeof setTimeout> | undefined
    const tell = (at: Step, error: unknown) => report({ network: film.network, step: at, percent, reason: reasonOf(error) })
    const listen = () => {
      clearTimeout(quiet)
      quiet = setTimeout(() => isMine() && tell('quiet', document.visibilityState), QUIET)
    }
    listen()
    try {
      const { makeVideo } = await import('../make/make')
      step = 'video'
      const video = await makeVideo(
        film,
        (done) => {
          if (!isMine()) return
          listen()
          percent = Math.min(99, Math.floor(done * 100))
          setMaking({ state: 'making', percent })
        },
        mine.signal,
        (error) => isMine() && tell('worker', error),
      )
      if (!isMine()) return
      const file = new File([video], name, { type: 'video/mp4' })
      settle({ state: 'ready', file })
      onMade(file)
    } catch (error) {
      if (!isMine()) return
      const unsupported = error instanceof Unsupported
      if (!unsupported) console.error(error)
      tell(unsupported ? 'unsupported' : step, error)
      if (step === 'page' && (await renew(isMine))) return
      if (isMine()) settle({ state: unsupported ? 'unsupported' : 'failed' })
    } finally {
      clearTimeout(quiet)
      rest()
    }
  }

  const resume = useEffectEvent(() => void make())

  useEffect(() => {
    if (!takeUnfinished()) return
    wanted.current = true
    setMaking(START)
  }, [])

  // A photo that arrives late or a corrected name changes the film: a video on its way starts over with it.
  useEffect(() => {
    const soon = film && wanted.current ? setTimeout(resume, SETTLE) : undefined
    return () => {
      clearTimeout(soon)
      job.current?.abort()
      job.current = null
      setMaking(wanted.current ? START : IDLE)
    }
  }, [film, name])

  return { making, make, cancel }
}
