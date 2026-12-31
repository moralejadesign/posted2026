import { useEffect, useMemo, useState } from 'react'
import { COPY } from '../copy'
import { ExportError, readExport, type Problem } from '../export/analytics'
import { cropPhoto, openPhoto, settle, START, type Crop, type Source } from '../keep/photo'
import { isSame, keep, read, recall, write, type Kept } from '../keep/store'
import { NAME, STORY_ID } from '../project'
import { LOCALES, LOCALE_NAMES, localeFrom, regionFrom, type Locale } from '../story/locale'
import { cleanText, NAME_LIMIT } from '../story/schema'
import { buildWrapped } from '../wrapped/insights'
import { pickExport, useBring } from './bring'
import { goTo, useView } from './env'
import { Guide } from './Guide'
import { Home } from './Home'
import { Moraleja } from './Moraleja'
import { Star } from './Star'
import { Studio } from './Studio'
import { Visitor } from './Visitor'

const LANGUAGE = 'posted2026:language'
const visited = STORY_ID.test(location.pathname.slice(1)) ? location.pathname.slice(1) : null

const useLocale = () => {
  const [locale, setLocale] = useState(() => localeFrom(new URLSearchParams(location.search).get('lang') ?? read(LANGUAGE), navigator.languages))
  useEffect(() => {
    document.documentElement.lang = locale
    if (!visited) document.title = `${NAME} · ${COPY[locale].ui.headline}`
  }, [locale])
  const choose = (next: Locale) => {
    write(LANGUAGE, next)
    setLocale(next)
  }
  return [locale, choose] as const
}

const spoken = (kept: Kept, locale: Locale): Kept => (kept.story.locale === locale ? kept : { ...kept, story: { ...kept.story, locale, region: regionFrom(locale, navigator.languages) } })

export const App = () => {
  const [locale, setLocale] = useLocale()
  const { ui } = COPY[locale]
  const asked = useView()
  const [saved, setSaved] = useState<Kept | null>(recall)
  const [problem, setProblem] = useState<Problem | null>(null)
  const [reading, setReading] = useState(false)
  const [source, setSource] = useState<Source | null>(null)
  const [crop, setCrop] = useState<Crop>(START)
  const [photoFailed, setPhotoFailed] = useState(false)
  const kept = useMemo(() => saved && spoken(saved, locale), [saved, locale])
  const view = asked === 'video' && !kept ? 'home' : asked

  useEffect(() => keep(saved), [saved])

  const change = (edit: (now: Kept) => Partial<Kept>) => setSaved((now) => now && { ...now, ...edit(now) })

  const readFile = async (file: File) => {
    setReading(true)
    setProblem(null)
    try {
      const found = await readExport(file)
      const wrapped = buildWrapped(found)
      const same = kept !== null && isSame(kept, found) ? kept : null
      const person = same?.story.person ?? { name: cleanText(found.name, NAME_LIMIT), headline: '' }
      if (!same) {
        setSource(null)
        setCrop(START)
        setPhotoFailed(false)
      }
      setSaved({ source: found.name, handle: found.handle ?? same?.handle ?? null, story: { version: 1, locale, region: regionFrom(locale, navigator.languages), person, wrapped }, photo: same?.photo ?? null, link: same?.link ?? null })
      goTo('video')
    } catch (error) {
      if (!(error instanceof ExportError)) console.error(error)
      setProblem(error instanceof ExportError ? error.problem : 'format')
      goTo('guide')
    } finally {
      setReading(false)
    }
  }

  const readPhoto = async (file: Blob) => {
    try {
      const opened = await openPhoto(file)
      const start = settle(opened, START)
      const photo = cropPhoto(opened, start)
      setSource(opened)
      setCrop(start)
      setPhotoFailed(false)
      change(() => ({ photo }))
    } catch {
      setPhotoFailed(true)
    }
  }

  const take = (file: File) => {
    if (visited) return
    if (view === 'video' && /^image\/|\.hei[cf]$/i.test(file.type || file.name)) return void readPhoto(file)
    void readFile(file)
  }
  const over = useBring(take)

  const pick = async () => {
    const file = await pickExport()
    if (file) take(file)
  }

  const restart = () => {
    setSaved(null)
    setSource(null)
    setCrop(START)
    setPhotoFailed(false)
    goTo('guide')
  }

  return (
    <div className="page">
      <header>
        <a
          className="name"
          href="/"
          onClick={(event) => {
            if (visited || event.metaKey || event.ctrlKey) return
            event.preventDefault()
            goTo('home')
          }}
        >
          {NAME}
        </a>
        <Star label={ui.star} />
        <nav aria-label={ui.language}>
          {LOCALES.map((option) => (
            <button key={option} type="button" lang={option} aria-label={LOCALE_NAMES[option]} aria-pressed={option === locale} onClick={() => setLocale(option)}>
              {option}
            </button>
          ))}
        </nav>
      </header>
      {visited ? (
        <Visitor id={visited} ui={ui} />
      ) : view === 'guide' ? (
        <Guide locale={locale} ui={ui} problem={problem} reading={reading} onPick={() => void pick()} />
      ) : view === 'video' && kept ? (
        <Studio
          key={`${kept.handle}|${kept.source}`}
          kept={kept}
          ui={ui}
          source={source}
          crop={crop}
          photoFailed={photoFailed}
          onPerson={(person) => change(({ story }) => ({ story: { ...story, person: { ...story.person, ...person } } }))}
          onPhoto={(file) => void readPhoto(file)}
          onCrop={(next, photo) => {
            setCrop(next)
            change(() => ({ photo }))
          }}
          onLink={(link) => change(() => ({ link }))}
          onRestart={restart}
        />
      ) : (
        <Home locale={locale} ui={ui} hasVideo={kept !== null} onPick={() => void pick()} />
      )}
      <footer>
        <Moraleja label={ui.by} />
        <span>{ui.independent}</span>
      </footer>
      {over && !visited && <div className="drop" aria-hidden="true"><p>{ui.guide.dropNow}</p></div>}
    </div>
  )
}
