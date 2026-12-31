import type { Copy, Pair } from '../copy/types'
import { ADDRESS } from '../project'
import { capitalised, type Format } from '../story/format'
import type { LinkedInStory } from '../story/schema'
import type { Share, Wrapped } from '../wrapped/types'
import { FIELD_DOTS, SPOTS, TILES, WHEEL, type Card, type Column, type Reel, type Spot, type Tile } from './reel'

const DAY = 86_400_000
const ENOUGH = 3
const LINE = 34
const UNITS = [1, 2, 5]

type Scene = { story: LinkedInStory; copy: Copy['film']; format: Format }

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? ''

export const initialsOf = (name: string): string => {
  const words = name.replace(/[^\p{L}\p{N}\s]/gu, '').trim().split(/\s+/).filter(Boolean)
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : [words[0]]
  return picked.map((word) => Array.from(word ?? '')[0] ?? '').join('').toLocaleUpperCase() || 'in'
}

export const dotUnit = (value: number): number => {
  for (let scale = 1; ; scale *= 10) for (const unit of UNITS) if (value / (unit * scale) <= FIELD_DOTS) return unit * scale
}

const twoLines = (text: string): string[] => {
  const words = text.split(' ')
  if (text.length <= LINE || words.length < 2) return [text]
  const lengths = words.slice(1).map((_, index) => Math.max(words.slice(0, index + 1).join(' ').length, words.slice(index + 1).join(' ').length))
  const split = lengths.indexOf(Math.min(...lengths)) + 1
  return [words.slice(0, split).join(' '), words.slice(split).join(' ')]
}

const closing = ({ story, copy, format }: Scene): string[] => {
  const { person, wrapped } = story
  if (person.headline) return twoLines(person.headline)
  const { traits, followers, archetype, totals, year, span } = wrapped
  const proof = { hit: traits.topShare, steady: traits.floor, climber: traits.climb, talker: traits.rate, magnet: traits.growth }
  if (proof[archetype] <= 0)
    return [`${format.count(totals.impressions)} ${copy.impressions(totals.impressions)}`, copy.between(format.shortDayOfYear(year, span.from), format.shortDayOfYear(year, span.to - 1))]
  const reasons = {
    hit: () => copy.hit(format.share(traits.topShare)),
    steady: () => copy.steady,
    climber: () => copy.climber(format.ratio(traits.climb)),
    talker: () => copy.talker(format.rate(traits.rate)),
    magnet: () => copy.magnet(format.count(Math.max(0, followers.total - followers.gained)), format.count(followers.total)),
  }
  return [copy.archetypes[archetype], reasons[archetype]()]
}

const fieldOf = ({ story, copy, format }: Scene): Reel['field'] => {
  const { reached, engagements, impressions } = story.wrapped.totals
  const [value, label] = reached > 0 ? [reached, copy.reached(reached)] : engagements > 0 ? [engagements, copy.engagements(engagements)] : [impressions, copy.impressions(impressions)]
  const unit = dotUnit(value)
  return { value: format.count(value), label, note: copy.dot(format.count(unit)), dots: Math.max(1, Math.round(value / unit)) }
}

const climbOf = ({ story, copy, format }: Scene): Reel['climb'] => {
  const { followers, days, span, totals, year } = story.wrapped
  if (followers.gained > 0 && followers.curve.length > 1) {
    return {
      value: `+${format.count(followers.gained)}`,
      label: copy.newFollowers(followers.gained).join(' '),
      foot: followers.total > 0 ? copy.total(format.count(followers.total)) : '',
      curve: followers.curve,
    }
  }
  let running = 0
  const curve = days.slice(span.from, span.to).map((value) => (running += value))
  return {
    value: format.count(totals.impressions),
    label: copy.soFar,
    foot: copy.between(format.shortDayOfYear(year, span.from), format.shortDayOfYear(year, span.to - 1)),
    curve: curve.length > 1 ? curve : [0, running],
  }
}

const recordOf = ({ story, copy, format }: Scene): Reel['record'] => {
  const { days, record, year } = story.wrapped
  const seen = days[record.index] ?? 0
  const impressions: Column = { value: format.count(seen), label: [copy.impressions(seen)] }
  const followers: Column | null = record.followers > 0 ? { value: format.count(record.followers), label: copy.newFollowers(record.followers) } : null
  const engagements: Column | null = record.engagements > 0 ? { value: format.count(record.engagements), label: [copy.engagements(record.engagements)] } : null
  const columns: Reel['record']['columns'] = followers || engagements ? [impressions, engagements && followers, engagements ?? followers] : [null, impressions, null]
  const records = record.records === 3 && followers && engagements ? 3 : record.records >= 2 && (followers || engagements) ? 2 : 1
  return { label: format.dayOfYear(year, record.index), line: copy.records[records], columns }
}

const spotsFrom = (rows: Share[], format: Format, rename: (name: string) => string): Spot[] =>
  rows.filter((row) => row.share > 0).map((row) => ({ name: rename(row.name), value: format.share(row.share), weight: row.share }))

const orbitOf = ({ story, copy, format }: Scene): Reel['orbit'] => {
  const { audience, months, totals } = story.wrapped
  const byMonth = months
    .map((value, index) => ({ name: format.month(index), share: value / totals.impressions }))
    .sort((one, other) => other.share - one.share)
    .slice(0, SPOTS)
  const groups: { heading: Pair; spots: Spot[] }[] = [
    { heading: copy.orbit.places, spots: spotsFrom(audience.places, format, (name) => copy.cities[name] ?? name) },
    { heading: copy.orbit.roles, spots: spotsFrom(audience.roles, format, (name) => name) },
    { heading: copy.orbit.industries, spots: spotsFrom(audience.industries, format, (name) => name) },
    { heading: copy.orbit.companies, spots: spotsFrom(audience.companies, format, (name) => name) },
    { heading: copy.orbit.months, spots: spotsFrom(byMonth, format, (name) => name) },
  ]
  return groups.find(({ spots }) => spots.length >= ENOUGH) ?? groups.reduce((most, group) => (group.spots.length > most.spots.length ? group : most))
}

const busiest = ({ days, year }: Wrapped, taken: Set<number>) =>
  days
    .map((value, index) => ({ value, index, at: Date.UTC(year, 0, 1) + index * DAY }))
    .filter(({ value, at }) => value > 0 && !taken.has(at))
    .sort((one, other) => other.value - one.value)

const wheelOf = ({ story, copy, format }: Scene): Reel['wheel'] => {
  const { wrapped } = story
  const card = (title: string, value: number): Card => ({ title, value: format.count(value), unit: copy.impressions(value) })
  const posts = wrapped.posts.map((post) => card(post.title || copy.post(format.day(post.at)), post.value))
  const extra = busiest(wrapped, new Set()).map(({ value, index }) => card(capitalised(format.dayOfYear(wrapped.year, index)), value))
  const filled: (Card | null)[] = [...posts, ...extra].slice(0, WHEEL)
  while (filled.length < WHEEL) filled.push(null)
  return { left: copy.wheel[0], right: copy.wheel[1], cards: filled }
}

const summaryOf = ({ story, copy, format }: Scene): Tile[] => {
  const { followers, totals, record, days, year, posts, week, audience } = story.wrapped
  const impressions = (value: number) => `${format.count(value)} ${copy.impressions(value)}`
  const engagements = totals.engagements > 0 ? `${format.count(totals.engagements)} ${copy.engagements(totals.engagements)}` : ''
  const [post] = posts
  const [place] = audience.places
  const averages = week.map((value) => value ?? -1)
  const top = Math.max(...averages)
  const tiles: (Tile | false | undefined)[] = [
    followers.gained > 0 && { label: copy.newFollowers(followers.gained).join(' '), value: `+${format.count(followers.gained)}`, foot: followers.total > 0 ? copy.total(format.count(followers.total)) : '' },
    totals.reached > 0 && { label: copy.reached(totals.reached), value: format.count(totals.reached), foot: engagements },
    { label: copy.records[1].join(' '), value: format.dayOfYear(year, record.index), foot: impressions(days[record.index] ?? 0) },
    post && { label: copy.wheel.join(' '), value: post.title || copy.post(format.day(post.at)), foot: impressions(post.value), words: true },
    { label: copy.week, value: format.weekday(averages.indexOf(top)), foot: `${copy.average}: ${format.count(top)}` },
    place && place.share > 0 && { label: copy.orbit.places.join(' '), value: copy.cities[place.name] ?? place.name, foot: format.share(place.share) },
  ]
  return tiles.filter((tile) => !!tile).slice(0, TILES)
}

export const buildReel = (story: LinkedInStory, copy: Copy['film'], format: Format): Reel => {
  const scene: Scene = { story, copy, format }
  const { wrapped, person } = story
  const { year, days, span, record, totals, week } = wrapped
  const averages = week.map((value) => value ?? -1)
  return {
    title: copy.title(year),
    invite: `${copy.invite} ${ADDRESS}`,
    year: String(year),
    first: firstName(person.name) || copy.you,
    name: person.name || copy.you,
    lines: closing(scene),
    about: person.headline ? [person.headline] : closing(scene),
    ring: {
      days,
      from: span.from,
      to: span.to,
      best: record.index,
      label: format.dayOfYear(year, record.index),
      value: `${format.count(days[record.index] ?? 0)} ${copy.impressions(days[record.index] ?? 0)}`,
      heading: copy.perDay,
      note: copy.eachLine(year),
    },
    total: { value: format.count(totals.impressions), word: copy.impressions(totals.impressions) },
    field: fieldOf(scene),
    climb: climbOf(scene),
    record: recordOf(scene),
    week: {
      heading: copy.week,
      note: copy.average,
      days: week.map((value, index) => ({ name: format.weekday(index), value: value === null ? '—' : format.count(value) })),
      best: averages.indexOf(Math.max(...averages)),
    },
    orbit: orbitOf(scene),
    wheel: wheelOf(scene),
    summary: summaryOf(scene),
  }
}
