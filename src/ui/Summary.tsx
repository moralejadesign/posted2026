import { useEffect, useRef } from 'react'
import type { Copy } from '../copy/types'
import type { Film } from '../film/film'
import { contextOf } from '../film/pen'
import { paintSummary, SUMMARY } from '../film/summary'
import { Button } from './Button'
import { keepImage, onApple } from './env'

const PREVIEW = 0.4

export const Summary = ({ film, name, ui: { studio } }: { film: Film | null; name: string; ui: Copy['ui'] }) => {
  const preview = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (film && preview.current) paintSummary(contextOf(preview.current), film, location.host, PREVIEW)
  }, [film])

  const download = () => {
    if (!film) return
    const canvas = Object.assign(document.createElement('canvas'), SUMMARY)
    paintSummary(contextOf(canvas), film, location.host, 1)
    keepImage(canvas, name)
  }

  return (
    <section className="summary">
      <canvas ref={preview} width={SUMMARY.width * PREVIEW} height={SUMMARY.height * PREVIEW} aria-hidden="true" onClick={download} />
      <div>
        <h2>{studio.summary.title}</h2>
        <Button quiet disabled={!film} onClick={download}>{onApple() ? studio.photos.save : studio.summary.save}</Button>
        {onApple() && <p className="small">{studio.photos.image}</p>}
      </div>
    </section>
  )
}
