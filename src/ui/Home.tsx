import { useMemo } from 'react'
import type { Copy } from '../copy/types'
import { firstName } from '../film/build'
import { regionFrom, type Locale } from '../story/locale'
import { SAMPLE_PHOTO, sampleStory } from '../sample'
import { Button } from './Button'
import { goTo } from './env'
import { useFilm } from './film'
import { Player } from './Player'

type Props = { locale: Locale; ui: Copy['ui']; hasVideo: boolean; onPick: () => void }

export const Home = ({ locale, ui, hasVideo, onPick }: Props) => {
  const story = useMemo(() => sampleStory(locale, regionFrom(locale, navigator.languages)), [locale])
  const film = useFilm(story, SAMPLE_PHOTO)
  const name = firstName(story?.person.name ?? '')
  return (
    <main>
      <section className="split home">
        <div className="side">
          <h1>{ui.headline}</h1>
          <p className="lead">{ui.lead}</p>
          <div className="actions">
            <Button onClick={() => goTo('guide')}>{ui.start}</Button>
            <button type="button" className="text" onClick={() => (hasVideo ? goTo('video') : onPick())}>{hasVideo ? ui.mine : ui.haveFile}</button>
          </div>
        </div>
        <div className="stage">
          <Player film={film} ui={ui} label={ui.sample(name)} />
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
