import { describe, expect, it } from 'vitest'
import { COPY } from '../src/copy'
import { count, dateReader, ExportError, parseSheets, percent } from '../src/export/analytics'
import { buildReel, dotUnit, firstName, initialsOf } from '../src/film/build'
import { crosses, overlaps, placeLabel } from '../src/film/place'
import { FIELD_DOTS, WHEEL } from '../src/film/reel'
import { createFormat } from '../src/story/format'
import { localeFrom, LOCALES, regionFrom } from '../src/story/locale'
import { parseStory, type LinkedInStory } from '../src/story/schema'
import { buildWrapped, coverage, titleOf } from '../src/wrapped/insights'
import { american, european, FILE, serial, sheetsOf, type Options } from './fixtures'

const wrap = (options?: Options, file = FILE) => buildWrapped(parseSheets(sheetsOf(options), file))

const storyOf = (options?: Options, person = { name: 'Ana Ruiz', headline: '' }): LinkedInStory => ({ version: 1, network: 'linkedin', locale: 'es', region: 'es', person, wrapped: wrap(options) })

const reelOf = (options?: Options, locale: (typeof LOCALES)[number] = 'es') => buildReel(storyOf(options), COPY[locale].film, createFormat(locale === 'en' ? 'en-US' : locale))

const problemOf = (run: () => unknown) => {
  try {
    run()
  } catch (error) {
    return error instanceof ExportError ? error.problem : error
  }
  return null
}

describe('reading the export', () => {
  it('reads a full year', () => {
    const wrapped = wrap()
    expect(wrapped.year).toBe(2026)
    expect(wrapped.days).toHaveLength(365)
    expect(coverage(wrapped)).toBe(364)
    expect(wrapped.totals.reached).toBe(12_345)
    expect(wrapped.totals.impressions).toBe(wrapped.days.reduce((total, day) => total + day, 0))
    expect(wrapped.followers.total).toBe(5000)
    expect(wrapped.posts[0]?.title).toBe('Una publicación sobre el tema 0…')
    expect(wrapped.audience.places.map((place) => place.name)).toEqual(['Bogotá', 'Lima', 'Madrid'])
  })

  it.each([['american', american], ['european', european], ['excel serial', serial]])('gives the same year from %s dates', (_, date) => {
    expect(wrap({ date })).toEqual(wrap())
  })

  it('finds sheets by content, in any order', () => {
    expect(buildWrapped(parseSheets([...sheetsOf()].reverse(), FILE)).totals).toEqual(wrap().totals)
  })

  it('keeps only the year that has most days when the range spans two', () => {
    const wrapped = wrap({ from: '2025-12-31', days: 365 })
    expect(wrapped.year).toBe(2026)
    expect(wrapped.span).toEqual({ from: 0, to: 364 })
    expect(wrap({ from: '2026-01-16', days: 365 }).year).toBe(2026)
  })

  it('handles leap years', () => expect(wrap({ from: '2028-01-01', days: 366 }).days).toHaveLength(366))

  it('takes the name from the file', () => {
    const name = (file: string) => parseSheets(sheetsOf(), file).name
    expect(parseSheets(sheetsOf(), 'datos (1).xlsx', FILE).name).toBe('Ana María Ruiz')
    expect(name(FILE)).toBe('Ana María Ruiz')
    expect(name(FILE.replace('.xlsx', ' (1).xlsx'))).toBe('Ana María Ruiz')
    expect(name('datos.xlsx')).toBe('')
  })

  it('says what is wrong with a file', () => {
    expect(problemOf(() => parseSheets([], FILE))).toBe('format')
    expect(problemOf(() => parseSheets([[['a', 'b']]], FILE))).toBe('format')
    expect(problemOf(() => parseSheets([sheetsOf()[2] ?? []], FILE))).toBe('table')
    expect(problemOf(() => wrap({ impressions: () => 0 }))).toBe('empty')
    expect(problemOf(() => dateReader(['99/99/2026', '98/98/2026']))).toBe('dates')
  })

  it('reads Spanish and Portuguese audience labels', () => {
    expect(wrap({ kinds: { location: 'Ubicación', role: 'Cargo' } }).audience.places).toHaveLength(3)
    expect(wrap({ kinds: { location: 'Localidade', role: 'Cargo' } }).audience.roles).toHaveLength(1)
  })

  it('reads numbers and shares however they are written', () => {
    expect([count('1080593'), count('1,080,593'), count('1.080.593'), count('12.0'), count('1.08E6'), count('')]).toEqual([1080593, 1080593, 1080593, 12, 1080000, 0])
    expect([percent('16%'), percent('< 1%'), percent('1,5 %'), percent('')]).toEqual([0.16, 0.004, 0.015, 0])
  })

  it('reads titles from links', () => {
    expect(titleOf('https://www.linkedin.com/posts/ana_hola-mundo-ugcPost-7400000000000000000-x')).toBe('Hola mundo…')
    expect(titleOf('https://www.linkedin.com/feed/update/urn:li:activity:7400000000000000000')).toBe('')
    expect(titleOf('https://www.linkedin.com/posts/ana_%E0%A4%A-share-7400000000000000000')).not.toBe('')
  })
})

describe('a film can always be built', () => {
  const cases: [string, Options][] = [
    ['a full year', {}],
    ['one day', { days: 1, posts: 0, places: [], followers: null }],
    ['seven days', { days: 7 }],
    ['one impression', { days: 7, impressions: (index) => Number(index === 3), engagements: () => 0, followers: null, posts: 0, places: [], reached: 0 }],
    ['nobody reached', { reached: 0 }],
    ['no followers sheet', { followers: null }],
    ['no new followers', { followers: () => 0 }],
    ['no posts', { posts: 0 }],
    ['one post', { posts: 1 }],
    ['no audience', { places: [] }],
    ['one place', { places: [['Quito', '100%']] }],
    ['huge numbers', { impressions: (index) => 9_000_000 + index, reached: 900_000_000, total: 40_000_000, followers: () => 99_999 }],
    ['every day the same', { impressions: () => 5, engagements: () => 5, followers: () => 5 }],
  ]

  it.each(cases)('%s', (_, options) => {
    for (const locale of LOCALES) {
      const reel = reelOf(options, locale)
      expect(reel.invite).toMatch(/\S: recap\.moraleja\.co$/)
      expect(reel.wheel.cards).toHaveLength(WHEEL)
      expect(reel.wheel.cards[0]).not.toBeNull()
      expect(reel.field.dots).toBeGreaterThan(0)
      expect(reel.field.dots).toBeLessThanOrEqual(FIELD_DOTS)
      expect(reel.climb.curve.length).toBeGreaterThan(1)
      expect(reel.climb.curve.at(-1)).toBeGreaterThan(0)
      expect(reel.record.columns.some(Boolean)).toBe(true)
      expect(reel.week.days).toHaveLength(7)
      expect(reel.week.days[reel.week.best]?.value).not.toBe('—')
      expect(reel.orbit.spots.length).toBeGreaterThan(0)
      expect(reel.summary.length).toBeGreaterThanOrEqual(2)
      expect(reel.summary.length).toBeLessThanOrEqual(4)
      expect(reel.summary.every(({ label, value }) => label !== '' && value !== '')).toBe(true)
      expect(JSON.stringify(reel)).not.toMatch(/NaN|Infinity|undefined/)
    }
  })

  it('holds for random exports', () => {
    let seed = 42
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let round = 0; round < 150; round++) {
      const scale = 10 ** Math.floor(random() * 7)
      const quiet = random()
      const story = storyOf({
        from: `202${4 + Math.floor(random() * 4)}-0${1 + Math.floor(random() * 9)}-15`,
        days: 1 + Math.floor(random() * 365),
        impressions: (index) => (index === 0 || random() > quiet ? 1 + Math.floor(random() * scale) : 0),
        followers: random() > 0.3 ? () => Math.floor(random() * 30) : null,
        posts: Math.floor(random() * 8),
        places: random() > 0.5 ? [] : [['Lima', `${Math.ceil(random() * 100)}%`]],
        reached: Math.floor(random() * scale * 50),
      })
      const reel = buildReel(story, COPY.en.film, createFormat('en-US'))
      expect(JSON.stringify(reel)).not.toMatch(/NaN|Infinity|undefined|null,"undefined"/)
      expect(parseStory(JSON.parse(JSON.stringify(story)))).toEqual(story)
    }
  })

  it('only claims a half-year rise or a steady year with a full year of data', () => {
    expect(wrap({ days: 60 }).traits).toMatchObject({ climb: 0, floor: 0 })
    expect(wrap().traits.climb).toBeGreaterThan(1)
    const quiet = reelOf({ days: 7, impressions: () => 2, engagements: () => 0, followers: null, posts: 0 })
    expect(quiet.lines[0]).toBe('14 impresiones')
  })

  it('only claims records that are true', () => {
    const peak = (index: number) => (index === 100 ? 9999 : 1)
    const flat = (index: number) => (index === 50 ? 20 : 1)
    expect(reelOf({ impressions: peak, followers: peak, engagements: peak }).record.line).toEqual(COPY.es.film.records[3])
    expect(reelOf({ impressions: peak, followers: flat, engagements: peak }).record.line).toEqual(COPY.es.film.records[2])
    expect(reelOf({ impressions: peak, followers: flat, engagements: flat }).record.line).toEqual(COPY.es.film.records[1])
  })
})

describe('small pieces', () => {
  it('picks a round unit per dot', () => {
    expect(dotUnit(266_447)).toBe(100)
    expect(dotUnit(3)).toBe(1)
    for (const value of [1, 2838, 2839, 5e5, 1e9]) expect(value / dotUnit(value)).toBeLessThanOrEqual(FIELD_DOTS)
  })

  it('makes initials and first names', () => {
    expect([initialsOf('Jane Doe'), initialsOf('ana'), initialsOf(''), initialsOf('李 小龙'), initialsOf('🚀 Ana Ruiz')]).toEqual(['JD', 'A', 'in', '李小', 'AR'])
    expect(firstName('  Ana   Ruiz ')).toBe('Ana')
  })

  it('keeps the best day label inside the frame and away from its line', () => {
    for (let index = 0; index < 365; index += 5) {
      const angle = (index / 365) * Math.PI * 2 - Math.PI / 2
      const line = { x1: 540 + Math.cos(angle) * 168, y1: 540 + Math.sin(angle) * 168, x2: 540 + Math.cos(angle) * 518, y2: 540 + Math.sin(angle) * 518 }
      const taken = [{ x: 62, y: 890, width: 340, height: 132 }, { x: 676, y: 930, width: 400, height: 88 }]
      const box = placeLabel({ x: line.x2, y: line.y2 }, { width: 430, height: 114 }, taken, line, [])
      expect(box.x).toBeGreaterThanOrEqual(64)
      expect(box.x + box.width).toBeLessThanOrEqual(1016)
      expect(box.y + box.height).toBeLessThanOrEqual(1016)
      expect(crosses(line, box)).toBe(false)
      expect(taken.some((other) => overlaps(box, other))).toBe(false)
    }
  })

  it('detects the language', () => {
    expect(localeFrom(null, ['es-CO', 'en'])).toBe('es')
    expect(localeFrom(null, ['fr-FR', 'pt-BR'])).toBe('pt')
    expect(localeFrom('en', ['es'])).toBe('en')
    expect(localeFrom('xx', ['de'])).toBe('en')
    expect(regionFrom('es', ['en-US', 'es-MX'])).toBe('es-MX')
    expect(createFormat('es').count(4516)).toBe('4.516')
  })

  it('refuses stories that do not add up', () => {
    const good = storyOf()
    const bad = (change: (story: any) => void) => {
      const copy = structuredClone(good) as any
      change(copy)
      return parseStory(copy)
    }
    expect(parseStory(good)).toEqual(good)
    for (const value of [null, [], 'x', 7, {}]) expect(parseStory(value)).toBeNull()
    expect(bad((story) => (story.locale = 'fr'))).toBeNull()
    expect(bad((story) => (story.wrapped.days = [1]))).toBeNull()
    expect(bad((story) => (story.wrapped.days[3] = -1))).toBeNull()
    expect(bad((story) => (story.wrapped.record.index = 2))).toBeNull()
    expect(bad((story) => (story.wrapped.followers.curve = [5, 1]))).toBeNull()
    expect(bad((story) => (story.wrapped.archetype = 'boss'))).toBeNull()
    expect(bad((story) => (story.person.name = 'x'.repeat(500)))?.person.name).toHaveLength(48)
    expect(bad((story) => (story.person.name = 'A\u202Eb\n c'))?.person.name).toBe('A b c')
    expect(bad((story) => (story.extra = 'x'))).not.toHaveProperty('extra')
  })
})
