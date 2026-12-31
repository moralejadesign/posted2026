import { useDeferredValue, useMemo, useRef, useState } from 'react'
import type { Copy } from '../copy/types'
import { firstName } from '../film/build'
import { paintFilm } from '../film/film'
import { contextOf, S } from '../film/pen'
import { chooseFigures, savesFigures, sendFigures } from '../keep/figures'
import type { Crop, Source } from '../keep/photo'
import { PROFILES } from '../keep/profile'
import type { Kept, Link } from '../keep/store'
import { HEADLINE_LIMIT, NAME_LIMIT } from '../story/schema'
import { slugOf } from '../story/slug'
import { Button } from './Button'
import { canSend, copyText, keepFile, keepImage, onApple, save, send, usePhone } from './env'
import { useFilm } from './film'
import { useMaker } from './maker'
import { Photo } from './Photo'
import { Player } from './Player'
import { Share } from './Share'
import { Summary } from './Summary'

const CLOSING = 1700
const SHORT = 300

const posting = {
  linkedin: (words: string) => `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(words)}`,
  x: (words: string) => `https://x.com/intent/post?text=${encodeURIComponent(words)}`,
}

type Props = {
  kept: Kept
  ui: Copy['ui']
  source: Source | null
  crop: Crop
  photoFailed: boolean
  onPerson: (person: Partial<Kept['story']['person']>) => void
  onPhoto: (file: Blob) => void
  onCrop: (crop: Crop, photo: string) => void
  onLink: (link: Link | null) => void
  onRestart: () => void
}

export const Studio = ({ kept, ui, source, crop, photoFailed, onPerson, onPhoto, onCrop, onLink, onRestart }: Props) => {
  const { studio } = ui
  const { story, photo, link } = kept
  const { network, person, wrapped } = story
  const { nameFrom } = PROFILES[network]
  const phone = usePhone()
  const apple = onApple()
  const clock = useRef(0)
  const [hold, setHold] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)
  const [saving, setSaving] = useState(savesFigures)
  const film = useFilm(useDeferredValue(story), useDeferredValue(photo))
  const base = `${['posted2026', slugOf(person.name)].filter(Boolean).join('-')}`
  const { making, make, cancel } = useMaker(film, `${base}.mp4`)
  const days = wrapped.span.to - wrapped.span.from
  const ready = making.state === 'ready' ? making.file : null
  const sendable = useMemo(() => ready !== null && (phone || apple) && canSend(ready), [ready, phone, apple])

  const download = async () => {
    if (saving && story.network === 'linkedin') void sendFigures(story)
    const file = ready ?? (await make())
    if (file && (apple || !phone)) keepFile(file)
  }

  const words = `${studio.postText(wrapped.year)}${link ? `\n\n${location.origin}/${link.id}` : ''}`

  const still = () => {
    if (!film) return
    const canvas = Object.assign(document.createElement('canvas'), { width: S, height: S })
    paintFilm(contextOf(canvas), film, hold ?? clock.current, 1)
    keepImage(canvas, `${base}-frame.png`)
  }

  const holding = { onFocus: () => setHold(CLOSING), onBlur: () => setHold(null) }
  return (
    <main className="split studio">
      <div className="stage">
        <Player network={network} film={film} ui={ui} label={ui.visitor.title(person.name, wrapped.year)} hold={hold} clock={clock} />
      </div>
      <div className="side">
        <h1>{studio.title(firstName(person.name))}</h1>
        {days < SHORT && <p className="notice">{ui.short(days)}</p>}
        <Photo network={network} handle={kept.handle} photo={photo} source={source} crop={crop} ui={ui} failed={photoFailed} onFile={onPhoto} onCrop={onCrop} onHold={(held) => setHold(held ? CLOSING : null)} onHandle={(handle) => person.name.trim() === '' && nameFrom(handle) && onPerson({ name: nameFrom(handle) })} />
        <label>
          <span>{studio.name}</span>
          <input type="text" autoComplete="name" value={person.name} maxLength={NAME_LIMIT} onChange={(event) => onPerson({ name: event.target.value })} {...holding} />
        </label>
        <label>
          <span>{studio.headline}</span>
          <input type="text" value={person.headline} placeholder={studio.headlineHint} maxLength={HEADLINE_LIMIT} onChange={(event) => onPerson({ headline: event.target.value })} {...holding} />
        </label>
        <div className="make">
          {making.state === 'making' ? (
            <div className="progress" style={{ ['--at' as string]: `${making.percent}%` }}>
              <span role="status">{studio.making(making.percent)}</span>
              <button type="button" className="text" onClick={cancel}>{studio.cancel}</button>
            </div>
          ) : ready ? (
            <>
              {sendable ? (
                <Button onClick={() => void send(ready, apple ? undefined : words)}>{apple ? studio.photos.save : studio.send}</Button>
              ) : (
                <a className="button" href={posting[network](words)} target="_blank" rel="noopener noreferrer" onClick={() => void copyText(words).then(setCopied)}>
                  {studio.post}<i /><i /><i /><i />
                </a>
              )}
              {sendable && apple ? (
                <Button quiet onClick={() => void send(ready, words)}>{studio.send}</Button>
              ) : (
                <Button quiet onClick={() => save(ready, ready.name)}>{phone ? studio.download : studio.again}</Button>
              )}
              <p className="small" role="status">{sendable ? (apple ? studio.photos.video : studio.ready) : `${copied ? studio.copiedText : studio.ready}. ${studio.postHint}`}</p>
            </>
          ) : (
            <>
              <Button disabled={!film} onClick={() => void download()}>{studio.download}</Button>
              {network === 'linkedin' && (
                <label className="figures">
                  <input
                    type="checkbox"
                    checked={saving}
                    onChange={({ target }) => {
                      chooseFigures(target.checked)
                      setSaving(target.checked)
                    }}
                  />
                  <span>{studio.figures}</span>
                </label>
              )}
            </>
          )}
          {(making.state === 'failed' || making.state === 'unsupported') && <p className="small" role="alert">{studio[making.state]}</p>}
        </div>
        <Summary film={film} name={`${base}.png`} ui={ui} />
        <Share kept={kept} ui={ui} onLink={onLink} />
        <div className="extras">
          <button type="button" className="text faint" disabled={!film} onClick={still}>{studio.image}</button>
          <button type="button" className="text faint" onClick={onRestart}>{studio.restart}</button>
        </div>
      </div>
    </main>
  )
}
