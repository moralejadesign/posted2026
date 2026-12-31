import { useState } from 'react'
import type { Copy } from '../copy/types'
import { Busy, publish, stampOf, unpublish } from '../keep/link'
import type { Kept, Link } from '../keep/store'
import { Button } from './Button'
import { copyText } from './env'

type Props = { kept: Kept; ui: Copy['ui']; onLink: (link: Link | null) => void }
type Note = keyof Pick<Copy['ui']['share'], 'copied' | 'updated' | 'removed' | 'failed' | 'busy'>

export const Share = ({ kept, ui: { share, studio }, onLink }: Props) => {
  const [working, setWorking] = useState(false)
  const [note, setNote] = useState<Note | null>(null)
  const { link, story } = kept
  const url = link ? `${location.origin}/${link.id}` : ''
  const stale = link !== null && link.stamp !== stampOf(kept)

  const run = async (task: () => Promise<Note | null>) => {
    setWorking(true)
    setNote(null)
    setNote(await task().catch((error: unknown) => (error instanceof Busy ? 'busy' : 'failed')))
    setWorking(false)
  }

  const create = () =>
    run(async () => {
      const next = await publish(kept)
      onLink(next)
      return link ? 'updated' : (await copyText(`${location.origin}/${next.id}`)) ? 'copied' : null
    })

  const remove = () =>
    run(async () => {
      if (link) await unpublish(link)
      onLink(null)
      return 'removed'
    })

  const text = encodeURIComponent(studio.postText(story.wrapped.year))
  const address = encodeURIComponent(url)
  return (
    <section className="share">
      {link ? (
        <>
          <div className="address">
            <a href={url} target="_blank" rel="noopener">{url.replace(/^https?:\/\//, '')}</a>
            <button type="button" className="text" onClick={() => void run(async () => ((await copyText(url)) ? 'copied' : 'failed'))}>{note === 'copied' ? share.copied : share.copy}</button>
          </div>
          <nav className="places">
            <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${address}`} target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a href={`https://wa.me/?text=${text}%20${address}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
            <a href={`https://x.com/intent/post?text=${text}&url=${address}`} target="_blank" rel="noopener noreferrer">X</a>
            <button type="button" className="text faint" disabled={working} onClick={() => void remove()}>{share.remove}</button>
          </nav>
          {stale && <Button quiet disabled={working} onClick={() => void create()}>{share.update}</Button>}
        </>
      ) : (
        <>
          <Button quiet disabled={working} onClick={() => void create()}>{working ? share.making : share.make}</Button>
          <p className="small">{share.consent}</p>
        </>
      )}
      <p className="small" role="status">{note && note !== 'copied' ? share[note] : ''}</p>
    </section>
  )
}
