import { useEffect, useState } from 'react'
import type { Copy } from '../copy/types'
import { visit, type Shared } from '../keep/link'
import { parseStory } from '../story/schema'
import { Anchor, Button } from './Button'
import { useFilm } from './film'
import { Player } from './Player'

type Found = { state: 'loading' } | { state: 'missing' } | { state: 'failed' } | { state: 'here'; shared: Shared }

export const Visitor = ({ id, ui }: { id: string; ui: Copy['ui'] }) => {
  const [found, setFound] = useState<Found>({ state: 'loading' })
  const [tries, setTries] = useState(0)
  useEffect(() => {
    let live = true
    visit(id)
      .then((shared) => {
        const story = parseStory(shared?.story)
        if (live) setFound(shared && story ? { state: 'here', shared: { ...shared, story } } : { state: 'missing' })
      })
      .catch(() => live && setFound({ state: 'failed' }))
    return () => void (live = false)
  }, [id, tries])
  const shared = found.state === 'here' ? found.shared : null
  const film = useFilm(shared?.story ?? null, shared?.hasPhoto ? `/api/photo?id=${id}&v=${shared.version}` : null)

  if (found.state === 'missing' || found.state === 'failed')
    return (
      <main className="alone">
        <h1>{found.state === 'missing' ? ui.visitor.missing : ui.share.failed}</h1>
        {found.state === 'missing' ? (
          <>
            <p className="lead">{ui.visitor.missingBody}</p>
            <Anchor href="/">{ui.visitor.mine}</Anchor>
          </>
        ) : (
          <Button onClick={() => setTries(tries + 1)}>{ui.retry}</Button>
        )}
      </main>
    )
  const title = shared ? ui.visitor.title(shared.story.person.name, shared.story.wrapped.year) : ''
  return (
    <main className="split visitor">
      <div className="stage">
        <Player film={film} ui={ui} label={title} />
      </div>
      <div className="side" data-ready={shared !== null}>
        <h1>{title}</h1>
        <p className="lead">{ui.lead}</p>
        <Anchor href="/">{ui.visitor.mine}</Anchor>
      </div>
    </main>
  )
}
