import { describe, expect, it } from 'vitest'
import { COPY } from '../src/copy'
import { metaFor, wordsFor } from '../src/copy/spoken'
import { buildDots, roundUnit } from '../src/film/dots/build'
import { MOST_DOTS, MOST_PEOPLE, TALLEST_HOUR } from '../src/film/dots/reel'
import { HITS, pulse, s } from '../src/film/dots/score'
import { xHandleFrom } from '../src/keep/x'
import { sampleStory } from '../src/sample'
import linkedinSample from '../src/sample/story.json'
import { createFormat } from '../src/story/format'
import { LOCALES } from '../src/story/locale'
import { parseStory, type XStory } from '../src/story/schema'
import { dayFrom, momentOf, parseCsv, parseX, XError, type XFile } from '../src/x/read'
import { buildXYear, titleFrom } from '../src/x/year'

const DAY = 86_400_000
const EPOCH = 1_288_834_974_657n
const FULL = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' } as const

type Options = { from?: string; days?: number; impressions?: (index: number) => number; followers?: (index: number) => number; posts?: number; hour?: (index: number) => number; newline?: string }

const dateOf = (at: number) => new Date(at).toLocaleDateString('en-US', FULL)
const idAt = (at: number) => String((BigInt(at) - EPOCH) << 22n)

const filesOf = ({ from = '2026-01-01', days = 365, impressions = (index) => 100 + index, followers = () => 2, posts = 12, hour = () => 12, newline = '\n' }: Options = {}) => {
  const start = Date.parse(`${from}T00:00:00Z`)
  const daily = Array.from({ length: days }, (_, index) => `"${dateOf(start + index * DAY)}",${impressions(index)},${impressions(index) >> 3},9,1,0,${followers(index)},1,2,3,4,5,6,7`).reverse()
  const each = Array.from({ length: posts }, (_, index) => {
    const at = start + index * 3 * DAY + hour(index) * 3_600_000
    return `"${idAt(at)}","${dateOf(at)}","Una idea, ""número"" ${index} https://t.co/abc","https://x.com/ana_ruiz/status/${idAt(at)}",${(posts - index) * 50},1,2,0,0,0,0,0,0,0,0,0,0,,`
  })
  return {
    overview: ['Date,Impressions,Likes,Engagements,Bookmarks,Shares,New follows,Unfollows,Replies,Reposts,Profile visits,Create Post,Video views,Media views', ...daily].join(newline),
    content: ['Post id,Date,Post text,Post Link,Impressions,Likes,Engagements,Bookmarks,Shares,New follows,Replies,Reposts,Profile visits,Detail Expands,URL Clicks,Hashtag Clicks,Permalink Clicks,Media views,Video views', ...each].join(newline),
  }
}

const SPOKEN = {
  overview: {
    es: 'Fecha,Impresiones,Me gusta,Interacciones,Guardados,Compartidos,Nuevos seguidores,Dejaron de seguir,Respuestas,Reposts,Visitas al perfil,Crear post,Reproducciones de video,Visualizaciones multimedia',
    pt: 'Data,Impressões,Curtidas,Engajamentos,Itens salvos,Compartilhamentos,Novos seguidores,Deixaram de seguir,Respostas,Reposts,Visitas ao perfil,Criar post,Visualizações de vídeo,Visualizações de mídia',
    ja: '日付,インプレッション数,いいね,エンゲージメント,ブックマーク,共有された回数,新しいフォロー,フォロー解除,返信,リポスト,プロフィールへのアクセス数,ポストを作成,動画再生数,メディアの再生数',
  },
  content: {
    es: 'ID del post,Fecha,Texto del post,Enlace del post,Impresiones,Me gusta,Interacciones,Guardados,Compartidos,Nuevos seguidores,Respuestas,Reposts,Visitas al perfil,Detalles,Clics en URL,Clics en hashtags,Clics en enlaces,Multimedia,Videos',
    pt: 'ID do post,Data,Texto do post,Link do post,Impressões,Curtidas,Engajamentos,Itens salvos,Compartilhamentos,Novos seguidores,Respostas,Reposts,Visitas ao perfil,Detalhes,Cliques em URL,Cliques em hashtags,Cliques em links,Mídia,Vídeos',
    ja: 'ポストID,日付,本文,リンク,インプレッション数,いいね,エンゲージメント,ブックマーク,共有された回数,新しいフォロー,返信,リポスト,プロフィールへのアクセス数,詳細,URL,ハッシュタグ,固定リンク,メディア,動画',
  },
} as const

const named = (text: string, names: string) => names + text.slice(text.indexOf('\n'))
const resaved = (text: string) => parseCsv(text).map((row) => row.map((value) => (/[;"\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value)).join(';')).join('\r\n')

const only = <K extends XFile['kind']>(kind: K, text: string) => {
  const file = parseX(text)
  if (file.kind !== kind) throw new Error('Wrong kind')
  return file as Extract<XFile, { kind: K }>
}

const yearOf = (options?: Options) => {
  const { overview, content } = filesOf(options)
  const posts = only('content', content)
  return buildXYear(only('overview', overview).days, posts.posts, posts.handle)
}

const storyOf = (options?: Options, headline = ''): XStory => ({ version: 1, network: 'x', locale: 'es', region: 'es', person: { name: '', headline }, wrapped: yearOf(options) })

const problemOf = (run: () => unknown) => {
  try {
    run()
  } catch (error) {
    return error instanceof XError ? error.problem : error
  }
  return null
}

describe('reading the two files from X', () => {
  it('tells them apart by their columns', () => {
    const { overview, content } = filesOf()
    expect([parseX(overview).kind, parseX(content).kind]).toEqual(['overview', 'content'])
  })

  it('reads a full year', () => {
    const year = yearOf()
    expect(year).toMatchObject({ year: 2026, handle: 'ana_ruiz', span: { from: 0, to: 365 }, impressions: 102_930, followers: 730 })
    expect(year.record).toEqual({ index: 364, likes: 58, followers: 2, records: 3 })
    expect(year.reactions).toMatchObject({ reposts: 1095, replies: 730, saves: 365 })
    expect(year.posts.map(({ value }) => value)).toEqual([600, 550, 500, 450, 400])
    expect(year.posts[0]?.title).toBe('Una idea, "número" 0')
  })

  it.each(['es', 'pt', 'ja'] as const)('reads the same year when X is in another language: %s', (language) => {
    const { overview, content } = filesOf()
    expect(parseX(named(overview, SPOKEN.overview[language]))).toEqual(parseX(overview))
    expect(parseX(named(content, SPOKEN.content[language]))).toEqual(parseX(content))
  })

  it('does not depend on the names having no commas', () => {
    const { overview } = filesOf()
    expect(parseX(named(overview, SPOKEN.overview.es.replace('Me gusta', 'Me gusta, en total')))).toEqual(parseX(overview))
  })

  it('reads the files after Excel saves them', () => {
    const { overview, content } = filesOf()
    expect(parseX(resaved(overview))).toEqual(parseX(overview))
    expect(parseX(`\uFEFF${resaved(named(content, SPOKEN.content.es))}`)).toEqual(parseX(content))
    expect(parseX(content.replace(/^"(\d{3})\d+"/gm, (_, start: string) => `${start[0]}.${start.slice(1)}E+18`))).toEqual(parseX(content))
    expect(parseX(content.replace(/^"(\d{15})\d+"/gm, '"$10000"'))).toEqual(parseX(content))
  })

  it('does not take a file that only looks similar', () => {
    const { overview, content } = filesOf()
    const wider = overview.split('\n').map((line) => `${line},1`).join('\n')
    for (const text of [named(wider, 'a,b'), named(content.replaceAll('/status/', '/other/'), SPOKEN.content.es), SPOKEN.overview.es, SPOKEN.content.es, named(overview.replaceAll(',9,1,', ',x,1,'), SPOKEN.overview.es)]) expect(problemOf(() => parseX(text))).toBe('format')
    expect(problemOf(() => parseX(named(overview, SPOKEN.overview.es).replaceAll('2026"', '26"')))).toBe('dates')
  })

  it('reads quotes, commas, line breaks and a byte order mark', () => {
    expect(parseCsv('\uFEFFa,b\r\n"1, ""dos""\ntres",4\r\n\r\n')).toEqual([['a', 'b'], ['1, "dos"\ntres', '4']])
    expect(yearOf({ newline: '\r\n' })).toEqual(yearOf())
  })

  it('takes the moment of each post from its id', () => {
    const at = Date.UTC(2026, 10, 10, 16, 30)
    expect(momentOf(idAt(at))).toBe(at)
    expect(momentOf('1.99E+18')).toBeNull()
    const local = new Date(Date.UTC(2026, 0, 1, 12)).getHours()
    expect(yearOf().hours[local]).toBe(12)
  })

  it('reads dates with and without the weekday', () => {
    expect(dayFrom('Thu, Dec 31, 2026')).toBe(Date.UTC(2026, 11, 31))
    expect(dayFrom('Feb 1, 2026')).toBe(Date.UTC(2026, 1, 1))
    for (const text of ['31/12/2026', 'Feb 31, 2026', '']) expect(problemOf(() => dayFrom(text)), text).toBe('dates')
  })

  it('keeps the year that has most days', () => {
    const year = yearOf({ from: '2025-12-11' })
    expect([year.year, year.span, year.days.length]).toEqual([2026, { from: 0, to: 344 }, 365])
  })

  it('says what is wrong with a file', () => {
    expect(problemOf(() => parseX(''))).toBe('format')
    expect(problemOf(() => parseX('a,b\n1,2'))).toBe('format')
    expect(problemOf(() => parseX(filesOf({ impressions: () => 0 }).overview))).toBe('empty')
    expect(problemOf(() => parseX(filesOf().overview.replaceAll('2026"', '26"')))).toBe('dates')
  })

  it('cleans the text of a post', () => {
    expect(titleFrom('Uno &amp; dos\n\n https://t.co/x  &lt;tres&gt;')).toBe('Uno & dos <tres>')
    expect(titleFrom('palabra '.repeat(30)).length).toBeLessThanOrEqual(79)
    expect(titleFrom('https://t.co/x')).toBe('')
  })

  it('reads a handle however it is written', () => {
    for (const text of ['ana_ruiz', '@ana_ruiz', 'https://x.com/ana_ruiz', 'twitter.com/ana_ruiz?s=20']) expect(xHandleFrom(text), text).toBe('ana_ruiz')
    for (const text of ['', 'ana ruiz', 'a'.repeat(16), 'https://example.com/ana']) expect(xHandleFrom(text), text).toBeNull()
  })
})

describe('an X film can always be built', () => {
  const cases: [string, Options][] = [
    ['a full year', {}],
    ['one day', { days: 1, posts: 0 }],
    ['one impression', { days: 7, impressions: (index) => Number(index === 3), followers: () => 0, posts: 0 }],
    ['no posts', { posts: 0 }],
    ['one post', { posts: 1 }],
    ['no new followers', { followers: () => 0 }],
    ['huge numbers', { impressions: (index) => 90_000_000 + index, followers: () => 99_999 }],
    ['thousands of posts in one hour', { posts: 121, hour: () => 5, from: '2026-01-01' }],
    ['every day the same', { impressions: () => 5 }],
  ]

  it.each(cases)('%s', (_, options) => {
    for (const locale of LOCALES) {
      const reel = buildDots(storyOf(options), COPY[locale], createFormat(locale === 'en' ? 'en-US' : locale))
      expect(JSON.stringify(reel)).not.toMatch(/NaN|Infinity|undefined|null/)
      expect(reel.total.dots).toBeGreaterThan(0)
      expect(reel.total.dots).toBeLessThanOrEqual(MOST_DOTS)
      expect(reel.climb.dots).toBeGreaterThan(0)
      expect(reel.climb.dots).toBeLessThanOrEqual(MOST_PEOPLE)
      expect(reel.hours.names).toHaveLength(reel.hours.counts.length)
      expect(Math.max(...reel.hours.counts)).toBeLessThanOrEqual(TALLEST_HOUR)
      expect(reel.hours.counts[reel.hours.peak]).toBeGreaterThan(0)
      expect(reel.posts.cards.length).toBeGreaterThan(0)
      expect(reel.posts.cards.every(({ title }) => title !== '')).toBe(true)
      expect(reel.record.figures.length).toBeLessThanOrEqual(3)
      expect(reel.summary).toHaveLength(4)
      expect(reel.name).not.toBe('')
      expect(reel.line).not.toBe('')
    }
  })

  it('never claims a favourite hour without posts', () => {
    const reel = buildDots(storyOf({ posts: 0 }), COPY.es, createFormat('es'))
    expect(reel.hours.counts).toHaveLength(12)
    expect(reel.hours.names[reel.hours.peak]).toBe('Diciembre')
  })

  it('uses round units', () => expect([0, 1, 1.2, 3, 7, 230, 5001].map(roundUnit)).toEqual([1, 1, 2, 5, 10, 500, 10_000]))
})

describe('stories from two networks', () => {
  it('survive a trip through the server', () => {
    const story = storyOf()
    expect(parseStory(JSON.parse(JSON.stringify(story)))).toEqual(story)
  })

  it('still open the links made before there were two', () => {
    const { network: _, ...old } = { network: '', ...linkedinSample }
    expect(parseStory(old)?.network).toBe('linkedin')
  })

  it('refuses a story that is not what it says', () => {
    const story = storyOf()
    expect(parseStory({ ...story, network: 'linkedin' })).toBeNull()
    expect(parseStory({ ...story, network: 'other' })).toBeNull()
    expect(parseStory({ ...story, wrapped: { ...story.wrapped, handle: '<b>' } })).toBeNull()
    expect(parseStory({ ...story, wrapped: { ...story.wrapped, hours: [1] } })).toBeNull()
  })

  it('has a valid sample of X in every language', () => {
    for (const locale of LOCALES) {
      const story = sampleStory('x', locale, locale === 'en' ? 'en-US' : locale === 'pt' ? 'pt-BR' : 'es')
      expect(parseStory(story)).toEqual(story)
    }
  })

  it('names the right network everywhere', () => {
    for (const locale of LOCALES) {
      const said = (value: unknown): string => (typeof value === 'function' ? said(value(2026, 2026)) : typeof value === 'object' && value !== null ? Object.values(value).map(said).join('\n') : String(value))
      // The guide has its own words for X, and two of the problems can only happen with a LinkedIn file.
      const { guide: _, independent: __, problems: ___, ...words } = wordsFor(COPY[locale], 'x')
      expect(said([words, COPY[locale].x, COPY[locale].dots, metaFor(COPY[locale], 'x')])).not.toMatch(/LinkedIn|xlsx/i)
      expect(wordsFor(COPY[locale], 'linkedin')).toBe(COPY[locale].ui)
    }
  })
})

describe('the score of the song', () => {
  it('puts the drop and the last hit where the song has them', () => {
    expect(s(7) / 60).toBeCloseTo(14.32, 2)
    expect(s(13) / 60).toBeCloseTo(26.57, 2)
    expect(HITS.every(({ at }, index) => index === 0 || at > HITS[index - 1]!.at)).toBe(true)
  })

  it('beats on every hit and rests in between', () => {
    for (const { at, power } of HITS) expect(pulse(at)).toBeGreaterThanOrEqual(power)
    expect(pulse(s(5, 3))).toBeLessThan(0.05)
    expect(pulse(s(13, 8))).toBeLessThan(0.01)
  })
})
