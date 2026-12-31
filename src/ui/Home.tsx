import { useMemo } from 'react'
import type { Copy } from '../copy/types'
import { firstName } from '../film/build'
import { regionFrom, type Locale } from '../story/locale'
import { SAMPLE_PHOTO, sampleStory } from '../sample'
import { Button } from './Button'
import { Choice, type Chosen } from './Choice'
import { goTo } from './env'
import { useFilm } from './film'
import { Player } from './Player'

type Props = Chosen & { locale: Locale; ui: Copy['ui']; note?: string; hasVideo: boolean; onPick: () => void }

export const Home = ({ locale, ui, note, hasVideo, onPick, ...chosen }: Props) => {
  const { network } = chosen
  const story = useMemo(() => sampleStory(network, locale, regionFrom(locale, navigator.languages)), [network, locale])
  const film = useFilm(story, SAMPLE_PHOTO)
  const name = firstName(story?.person.name ?? '')
  return (
    <main>
      <section className="split home">
        <div className="side">
          <Choice {...chosen} label={ui.choose} />
          <h1>{ui.headline}</h1>
          <p className="lead">{ui.lead}</p>
          <div className="actions">
            <Button onClick={() => goTo('guide')}>{ui.start}</Button>
            <button type="button" className="text" onClick={() => (hasVideo ? goTo('video') : onPick())}>{hasVideo ? ui.mine : ui.haveFile}</button>
          </div>
          {note && <p className="small">{note}</p>}
        </div>
        <div className="stage">
          <Player key={network} network={network} film={film} ui={ui} label={ui.sample(name)} />
          <p className="small caption">{ui.sample(name)}</p>
        </div>
      </section>
      <section className="faq">
        <h2>{ui.faq.title}</h2>
        <div>
          {ui.faq.items.map(({ ask, answer }) => (
            <details key={ask} name="faq">
              <summary>{ask}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  )
}
