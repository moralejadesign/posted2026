import { useEffect, useMemo, useState } from 'react'
import { COPY } from '../copy'
import { wordsFor } from '../copy/spoken'
import { ExportError, readExport, type Problem } from '../export/analytics'
import { cropPhoto, openPhoto, settle, START, type Crop, type Source } from '../keep/photo'
import { chooseNetwork, isSame, keep, networkFrom, read, recall, write, type Kept } from '../keep/store'
import { NAME, STORY_ID } from '../project'
import { LOCALES, LOCALE_NAMES, localeFrom, regionFrom, type Locale } from '../story/locale'
import { cleanText, NAME_LIMIT, NETWORKS, type Network, type Story } from '../story/schema'
import { buildWrapped } from '../wrapped/insights'
import { readX, XError, type XFile } from '../x/read'
import { buildXYear } from '../x/year'
import { pickExport, useBring } from './bring'
import { goTo, useView } from './env'
import { Guide } from './Guide'
import { GuideX } from './GuideX'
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
  }, [locale])
  const choose = (next: Locale) => {
    write(LANGUAGE, next)
    setLocale(next)
  }
  return [locale, choose] as const
}

const spoken = (kept: Kept, locale: Locale): Kept => (kept.story.locale === locale ? kept : { ...kept, story: { ...kept.story, locale, region: regionFrom(locale, navigator.languages) } })

type Found = { name: string; handle: string | null }
type Told = Pick<Story, 'version' | 'locale' | 'region' | 'person'>
type Files = { overview: Extract<XFile, { kind: 'overview' }> | null; content: Extract<XFile, { kind: 'content' }> | null }

const NO_FILES: Files = { overview: null, content: null }

export const App = () => {
  const [locale, setLocale] = useLocale()
  const [network, setNetwork] = useState(() => networkFrom(new URLSearchParams(location.search).get('network')))
  const ui = wordsFor(COPY[locale], network)
  const asked = useView()
  const [saved, setSaved] = useState<Record<Network, Kept | null>>(() => ({ linkedin: recall('linkedin'), x: recall('x') }))
  const [files, setFiles] = useState(NO_FILES)
  const [problem, setProblem] = useState<Problem | null>(null)
  const [reading, setReading] = useState(false)
  const [source, setSource] = useState<Source | null>(null)
  const [crop, setCrop] = useState<Crop>(START)
  const [photoFailed, setPhotoFailed] = useState(false)
  const mine = saved[network]
  const kept = useMemo(() => mine && spoken(mine, locale), [mine, locale])
  const view = asked === 'video' && !kept ? 'home' : asked

  useEffect(() => NETWORKS.forEach((one) => keep(one, saved[one])), [saved])

  useEffect(() => {
    if (!visited) document.title = `${NAME} · ${ui.headline}`
  }, [ui.headline])

  const change = (edit: (now: Kept) => Partial<Kept>) =>
    setSaved((all) => {
      const now = all[network]
      return now ? { ...all, [network]: { ...now, ...edit(now) } } : all
    })

  const forgetPhoto = () => {
    setSource(null)
    setCrop(START)
    setPhotoFailed(false)
  }

  const choose = (next: Network) => {
    if (next === network) return
    chooseNetwork(next)
    setNetwork(next)
    setProblem(null)
    forgetPhoto()
  }

  const arrive = (from: Network, found: Found, name: string, finish: (told: Told) => Story) => {
    const before = saved[from]
    const same = before && isSame(before, found) ? before : null
    if (!same || from !== network) forgetPhoto()
    const told: Told = { version: 1, locale, region: regionFrom(locale, navigator.languages), person: { name: same?.story.person.name || name, headline: same?.story.person.headline ?? '' } }
    const next: Kept = { source: found.name, handle: found.handle ?? same?.handle ?? null, story: finish(told), photo: same?.photo ?? null, link: same?.link ?? null }
    setSaved((all) => ({ ...all, [from]: next }))
    goTo('video')
  }

  const readers: Record<Network, (brought: File[]) => Promise<void>> = {
    linkedin: async ([file]) => {
      if (!file) return
      const found = await readExport(file)
      const wrapped = buildWrapped(found)
      arrive('linkedin', found, cleanText(found.name, NAME_LIMIT), (told) => ({ ...told, network: 'linkedin', wrapped }))
    },
    x: async (brought) => {
      const results = await Promise.allSettled(brought.map(readX))
      const read = results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []))
      if (read.length === 0) throw results.find((result) => result.status === 'rejected')?.reason
      const now = read.reduce<Files>((all, file) => ({ ...all, [file.kind]: file }), files)
      setFiles(now)
      if (!now.overview || !now.content) return goTo('guide')
      const wrapped = buildXYear(now.overview.days, now.content.posts, now.content.handle)
      arrive('x', { name: '', handle: wrapped.handle || null }, '', (told) => ({ ...told, network: 'x', wrapped }))
      setFiles(NO_FILES)
    },
  }

  // A file from the other network is welcome too: the choice follows what the file is.
  const readFiles = async (brought: File[]) => {
    setReading(true)
    setProblem(null)
    const other: Network = network === 'x' ? 'linkedin' : 'x'
    try {
      await readers[network](brought).catch((error: unknown) =>
        readers[other](brought).then(
          () => choose(other),
          () => Promise.reject(error),
        ),
      )
    } catch (error) {
      const known = error instanceof ExportError || error instanceof XError
      if (!known) console.error(error)
      setProblem(known ? error.problem : 'format')
      goTo('guide')
    } finally {
      setReading(false)
    }
  }

  const readPhoto = async (file: Blob) => {
    try {
      const opened = await openPhoto(file)
      const start = settle(opened, START)
      const photo = cropPhoto(opened, start, network === 'x')
      setSource(opened)
      setCrop(start)
      setPhotoFailed(false)
      change(() => ({ photo }))
    } catch {
      setPhotoFailed(true)
    }
  }

  const take = (brought: File[]) => {
    const [first] = brought
    if (visited || !first) return
    if (view === 'video' && /^image\/|\.hei[cf]$/i.test(first.type || first.name)) return void readPhoto(first)
    void readFiles(brought)
  }
  const over = useBring(take)

  const pick = async () => take(await pickExport(network))

  const restart = () => {
    setSaved((all) => ({ ...all, [network]: null }))
    setFiles(NO_FILES)
    forgetPhoto()
    goTo('guide')
  }

  const chosen = { network, onNetwork: choose }
  const guide = { ...chosen, ui, problem, reading, onPick: () => void pick() }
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
        <Visitor id={visited} locale={locale} />
      ) : view === 'guide' ? (
        network === 'x' ? <GuideX {...guide} words={COPY[locale].x} got={{ overview: files.overview !== null, content: files.content !== null }} /> : <Guide {...guide} locale={locale} />
      ) : view === 'video' && kept ? (
        <Studio
          key={`${network}|${kept.handle}|${kept.source}`}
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
        <Home {...chosen} locale={locale} ui={ui} note={network === 'x' ? COPY[locale].x.paid : undefined} hasVideo={kept !== null} onPick={() => void pick()} />
      )}
      <footer>
        <Moraleja label={ui.by} />
        <span>{ui.independent}</span>
      </footer>
      {over && !visited && <div className="drop" aria-hidden="true"><p>{ui.guide.dropNow}</p></div>}
    </div>
  )
}
