import { useEffect, useState } from 'react'
import type { Copy } from '../copy/types'
import type { Problem } from '../export/analytics'
import { ANALYTICS } from '../project'
import type { XFile } from '../x/read'
import { Anchor, Button } from './Button'
import { Choice, type Chosen } from './Choice'
import { usePhone } from './env'
import { Phone, Trouble } from './Guide'

type Props = Chosen & { ui: Copy['ui']; words: Copy['x']; got: Record<XFile['kind'], boolean>; problem: Problem | null; reading: boolean; onPick: () => void }

const FILES = ['overview', 'content'] as const

export const GuideX = ({ ui, words: { guide, paid }, got, problem, reading, onPick, ...chosen }: Props) => {
  const phone = usePhone()
  const [opened, setOpened] = useState(false)
  const [back, setBack] = useState(false)
  const started = got.overview || got.content

  useEffect(() => {
    if (!opened) return
    const returned = () => document.visibilityState === 'visible' && setBack(true)
    document.addEventListener('visibilitychange', returned)
    return () => document.removeEventListener('visibilitychange', returned)
  }, [opened])

  return (
    <main className="split guide files">
      <div className="side">
        <Choice {...chosen} label={ui.choose} />
        <h1>{guide.title}</h1>
        <p className="notice">{paid}</p>
        {phone && <Phone ui={ui} network="x" />}
        <div className="open">
          <p className="lead">{back ? guide.waiting : guide.plain}</p>
          <Anchor quiet={back || started || phone} href={ANALYTICS.x} target="_blank" rel="noopener noreferrer" onClick={() => setOpened(true)}>
            {opened ? guide.again : guide.open}
          </Anchor>
        </div>
      </div>
      <div className="side">
        <ol className="steps">
          {guide.steps.map(([title, body]) => (
            <li key={title}>
              <h2>{title}</h2>
              <p>{body}</p>
            </li>
          ))}
        </ol>
        <Trouble ui={ui} problem={problem} />
        <div className="open">
          <ul className="got" role="status">
            {FILES.map((file) => (
              <li key={file} data-here={got[file]}>
                <span>{guide.files[file]}</span>
                <b>{got[file] ? guide.here : guide.missing}</b>
              </li>
            ))}
          </ul>
          <Button quiet={!back && !started} disabled={reading} onClick={onPick}>
            {reading ? ui.guide.reading : started ? guide.rest : guide.choose}
          </Button>
          {!phone && <p className="small">{guide.drop}</p>}
        </div>
      </div>
    </main>
  )
}
