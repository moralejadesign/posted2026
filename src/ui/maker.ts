import { useEffect, useRef, useState } from 'react'
import type { Film } from '../film/film'
import { Unsupported } from '../make/unsupported'

export type Making = { state: 'idle' } | { state: 'making'; percent: number } | { state: 'ready'; file: File } | { state: 'failed' } | { state: 'unsupported' }

const IDLE: Making = { state: 'idle' }

export const useMaker = (film: Film | null, name: string) => {
  const [making, setMaking] = useState<Making>(IDLE)
  const job = useRef<AbortController | null>(null)

  const cancel = () => {
    job.current?.abort()
    job.current = null
    setMaking(IDLE)
  }

  useEffect(() => cancel, [film, name])

  const make = async (): Promise<File | null> => {
    if (!film) return null
    job.current?.abort()
    const mine = new AbortController()
    job.current = mine
    setMaking({ state: 'making', percent: 0 })
    try {
      const { makeVideo } = await import('../make/make')
      const video = await makeVideo(film, (done) => job.current === mine && setMaking({ state: 'making', percent: Math.min(99, Math.floor(done * 100)) }), mine.signal)
      if (job.current !== mine) return null
      const file = new File([video], name, { type: 'video/mp4' })
      setMaking({ state: 'ready', file })
      return file
    } catch (error) {
      if (job.current !== mine) return null
      if (!(error instanceof Unsupported)) console.error(error)
      setMaking({ state: error instanceof Unsupported ? 'unsupported' : 'failed' })
      return null
    }
  }

  return { making, make, cancel }
}
