import { useEffect, useRef, useState } from 'react'
import type { Copy } from '../copy/types'
import type { Problem } from '../export/analytics'
import { ANALYTICS } from '../project'
import type { Locale } from '../story/locale'
import type { Network } from '../story/schema'
import { AT } from '../guide/paint'
import { Anchor, Button } from './Button'
import { Choice, type Chosen } from './Choice'
import { canFloat, copyText, useCalm, usePhone } from './env'

type Props = Chosen & { locale: Locale; ui: Copy['ui']; problem: Problem | null; reading: boolean; onPick: () => void }

type Screen = Pick<Props, 'locale' | 'ui'> & { video: React.RefObject<HTMLVideoElement | null>; onStep: (step: number) => void }

export const homeOf = (network: Network) => `${location.origin}/${network === 'x' ? '?network=x' : ''}`

const stepAt = (seconds: number) => (seconds < AT.second ? 0 : seconds < AT.third ? 1 : 2)

const Tutorial = ({ locale, ui, video, onStep }: Screen) => {
  const calm = useCalm()
  return (
    <video
      key={locale}
      ref={video}
      className="tutorial"
      src={`/guide/${locale}.mp4`}
      poster={`/guide/${locale}.jpg`}
      width={960}
      height={720}
      muted
      loop
      playsInline
      autoPlay={!calm}
      controls={calm}
      preload="auto"
      aria-label={ui.guide.video}
      onTimeUpdate={(event) => onStep(stepAt(event.currentTarget.currentTime))}
    />
  )
}

export const Phone = ({ ui, network }: Pick<Props, 'ui' | 'network'>) => {
  const [sent, setSent] = useState(false)
  const send = async () => {
    const url = homeOf(network)
    if (navigator.share) return navigator.share({ url }).catch(() => undefined)
    if (await copyText(url)) setSent(true)
  }
  return (
    <section className="phone">
      <h2>{ui.phone.title}</h2>
      <p>{ui.phone.body}</p>
      <Button onClick={() => void send()}>{sent ? ui.phone.sent : ui.phone.send}</Button>
      <p className="small">{ui.phone.app}</p>
    </section>
  )
}

export const Trouble = ({ ui, problem }: Pick<Props, 'ui' | 'problem'>) =>
  problem && (
    <div className="problem" role="alert">
      <strong>{ui.problems[problem].title}</strong>
      <p>{ui.problems[problem].fix}</p>
    </div>
  )

export const Guide = ({ locale, ui, problem, reading, onPick, ...chosen }: Props) => {
  const { guide } = ui
  const phone = usePhone()
  const video = useRef<HTMLVideoElement>(null)
  const [opened, setOpened] = useState(false)
  const [back, setBack] = useState(false)
  const [shown, setShown] = useState(0)
  const floats = canFloat()

  useEffect(() => {
    if (!opened) return
    const returned = () => {
      if (document.visibilityState !== 'visible') return
      setBack(true)
      if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => undefined)
    }
    document.addEventListener('visibilitychange', returned)
    return () => document.removeEventListener('visibilitychange', returned)
  }, [opened])

  useEffect(() => () => void (document.pictureInPictureElement && document.exitPictureInPicture().catch(() => undefined)), [])

  const open = () => {
    const element = video.current
    if (element && floats && element.readyState > 0) {
      void element.play().catch(() => undefined)
      element.requestPictureInPicture().catch(() => undefined)
    }
    setOpened(true)
  }

  const now = back || problem ? 2 : shown
  const { captions } = guide
  const titles = [captions.range, captions.file, captions.here]
  return (
    <main className="split guide">
      <div className="stage">
        <Tutorial locale={locale} ui={ui} video={video} onStep={setShown} />
      </div>
      <div className="side">
        <Choice {...chosen} label={ui.choose} />
        <h1>{guide.title}</h1>
        {phone && <Phone ui={ui} network="linkedin" />}
        <Trouble ui={ui} problem={problem} />
        <div className="open">
          <p className="lead">{back ? guide.waiting : floats && !phone ? guide.intro : guide.plain}</p>
          <Anchor quiet={back || phone} href={ANALYTICS.linkedin} target="_blank" rel="noopener noreferrer" onClick={open}>
            {opened ? guide.again : guide.open}
          </Anchor>
        </div>
        <ol className="steps">
          {guide.steps.map((body, index) => (
            <li key={index} data-now={index === now}>
              <h2>{titles[index]}</h2>
              <p>{body}</p>
            </li>
          ))}
        </ol>
        <div className="open">
          <Button quiet={!back} disabled={reading} onClick={onPick}>
            {reading ? guide.reading : guide.choose}
          </Button>
          {!phone && <p className="small">{guide.drop}</p>}
        </div>
      </div>
    </main>
  )
}
