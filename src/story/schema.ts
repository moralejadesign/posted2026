import { ARCHETYPES, type Person, type Post, type Share, type Wrapped } from '../wrapped/types.js'
import type { XYear } from '../x/types.js'
import { isLocale, safeRegion, type Locale } from './locale.js'

export const NETWORKS = ['linkedin', 'x'] as const

export type Network = (typeof NETWORKS)[number]
type Told = { version: 1; locale: Locale; region: string; person: Person }
export type LinkedInStory = Told & { network: 'linkedin'; wrapped: Wrapped }
export type XStory = Told & { network: 'x'; wrapped: XYear }
export type Story = LinkedInStory | XStory
export type Figures = { year: number; impressions: number; followers: number; gained: number; weekday: number; places: Share[]; roles: Share[] }

export const NAME_LIMIT = 48
export const HEADLINE_LIMIT = 90

const MOST = 1e12
const TEXT = 80

class Invalid extends Error {}

type Fields = Record<string, unknown>

const fields = (value: unknown): Fields => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Invalid()
  return value as Fields
}

const number = (value: unknown, most = MOST): number => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > most) throw new Invalid()
  return value
}

const whole = (value: unknown, most = MOST): number => {
  if (!Number.isInteger(value)) throw new Invalid()
  return number(value, most)
}

const list = <T>(value: unknown, least: number, most: number, read: (item: unknown) => T): T[] => {
  if (!Array.isArray(value) || value.length < least || value.length > most) throw new Invalid()
  return value.map(read)
}

export const cleanText = (value: unknown, most: number): string => {
  if (typeof value !== 'string') throw new Invalid()
  return Array.from(value.normalize('NFC').replace(/[\p{Cc}\p{Cs}\p{Bidi_Control}]/gu, ' ').replace(/\s+/g, ' ').trim()).slice(0, most).join('')
}

const share = (value: unknown): Share => {
  const { name, share } = fields(value)
  return { name: cleanText(name, TEXT), share: number(share, 1) }
}

const post = (value: unknown): Post => {
  const { title, at, value: seen } = fields(value)
  return { title: cleanText(title, TEXT), at: whole(at, 4.2e12), value: whole(seen) }
}

const rising = (value: unknown, most: number): number[] => {
  const curve = list(value, 0, most, (day) => whole(day))
  if (curve.some((day, at) => at > 0 && day < (curve[at - 1] ?? 0))) throw new Invalid()
  return curve
}

const HANDLE = /^[A-Za-z0-9_]{0,15}$/

const KINDS = ['likes', 'reposts', 'replies', 'saves'] as const

const xYearFrom = (value: unknown): XYear => {
  const data = fields(value)
  const [span, reactions, record] = ['span', 'reactions', 'record'].map((key) => fields(data[key])) as [Fields, Fields, Fields]
  const days = list(data.days, 365, 366, (day) => whole(day))
  const from = whole(span.from, days.length - 1)
  const to = whole(span.to, days.length)
  const index = whole(record.index, days.length - 1)
  const impressions = days.reduce((total, day) => total + day, 0)
  if (typeof data.handle !== 'string' || !HANDLE.test(data.handle) || to <= from || impressions <= 0 || days[index] !== Math.max(...days)) throw new Invalid()
  return {
    year: whole(data.year, 2100),
    handle: data.handle,
    span: { from, to },
    days,
    impressions,
    reactions: Object.fromEntries(KINDS.map((kind) => [kind, whole(reactions[kind])])) as XYear['reactions'],
    hours: list(data.hours, 24, 24, (hour) => whole(hour, 1e6)),
    record: { index, likes: whole(record.likes), followers: whole(record.followers), records: Math.max(1, whole(record.records, 3)) },
    followers: whole(data.followers),
    posts: list(data.posts, 0, 5, post),
  }
}

const wrappedFrom = (value: unknown): Wrapped => {
  const data = fields(value)
  const [span, totals, record, followers, audience, traits] = ['span', 'totals', 'record', 'followers', 'audience', 'traits'].map((key) => fields(data[key])) as [
    Fields, Fields, Fields, Fields, Fields, Fields,
  ]
  const days = list(data.days, 365, 366, (day) => whole(day))
  const from = whole(span.from, days.length - 1)
  const to = whole(span.to, days.length)
  const index = whole(record.index, days.length - 1)
  const impressions = days.reduce((total, day) => total + day, 0)
  const archetype = ARCHETYPES.find((id) => id === data.archetype)
  const curve = rising(followers.curve, days.length)
  if (!archetype || to <= from || impressions <= 0 || days[index] !== Math.max(...days)) throw new Invalid()
  const shares = (key: string) => list(audience[key], 0, 8, share)
  return {
    year: whole(data.year, 2100),
    span: { from, to },
    days,
    totals: { impressions, engagements: whole(totals.engagements), reached: whole(totals.reached) },
    record: { index, engagements: whole(record.engagements), followers: whole(record.followers), records: Math.max(1, whole(record.records, 3)) },
    week: list(data.week, 7, 7, (day) => (day === null ? null : whole(day))),
    months: list(data.months, 12, 12, (month) => whole(month)),
    followers: { total: whole(followers.total), gained: whole(followers.gained), curve },
    posts: list(data.posts, 0, 5, post),
    audience: { places: shares('places'), roles: shares('roles'), industries: shares('industries'), companies: shares('companies') },
    archetype,
    traits: { topShare: number(traits.topShare), floor: number(traits.floor), climb: number(traits.climb), rate: number(traits.rate), growth: number(traits.growth) },
  }
}

export const parseStory = (value: unknown): Story | null => {
  try {
    const data = fields(value)
    if (data.version !== 1 || !isLocale(data.locale)) return null
    const person = fields(data.person)
    const told: Told = { version: 1, locale: data.locale, region: safeRegion(data.locale, data.region), person: { name: cleanText(person.name, NAME_LIMIT), headline: cleanText(person.headline, HEADLINE_LIMIT) } }
    if (data.network === 'x') return { ...told, network: 'x', wrapped: xYearFrom(data.wrapped) }
    // Links created before there were two networks do not say which one they are.
    if (data.network !== undefined && data.network !== 'linkedin') return null
    return { ...told, network: 'linkedin', wrapped: wrappedFrom(data.wrapped) }
  } catch (error) {
    if (error instanceof Invalid) return null
    throw error
  }
}

export const figuresOf = ({ wrapped }: LinkedInStory): Figures => {
  const { year, totals, followers, week, audience } = wrapped
  const averages = week.map((day) => day ?? -1)
  return { year, impressions: totals.impressions, followers: followers.total, gained: followers.gained, weekday: averages.indexOf(Math.max(...averages)), places: audience.places, roles: audience.roles }
}

export const parseFigures = (value: unknown): Figures | null => {
  try {
    const data = fields(value)
    const [year, impressions] = [whole(data.year, 2100), whole(data.impressions)]
    if (year < 2003 || impressions === 0) return null
    return { year, impressions, followers: whole(data.followers), gained: whole(data.gained), weekday: whole(data.weekday, 6), places: list(data.places, 0, 8, share), roles: list(data.roles, 0, 8, share) }
  } catch (error) {
    if (error instanceof Invalid) return null
    throw error
  }
}
