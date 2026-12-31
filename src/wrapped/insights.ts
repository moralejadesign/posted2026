import { DAY, ExportError, type AudienceKind, type Export, type PostStat, type Share } from '../export/analytics'
import { archetypeOf } from './archetypes'
import type { Post, Wrapped } from './types'

const TOP_POSTS = 5
const TOP_SHARES = 8
const TITLE = 64
const WEEK = 7
const MONTHS = 12
const STEADY_MONTHS = 10
const HALVES_DAYS = 300
const POST = /\/posts\/[^_/]+_(.+?)-(?:share|ugcPost|activity)-\d+/

const yearOf = (at: number) => new Date(at).getUTCFullYear()
const startOf = (year: number) => Date.UTC(year, 0, 1)
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
const mean = (values: number[]) => (values.length === 0 ? 0 : sum(values) / values.length)
const ratio = (part: number, whole: number) => (whole <= 0 ? 0 : Number((part / whole).toFixed(4)))

const busiestYear = (days: { at: number }[]): number => {
  const tally = new Map<number, number>()
  for (const { at } of days) tally.set(yearOf(at), (tally.get(yearOf(at)) ?? 0) + 1)
  return [...tally].sort((one, other) => other[1] - one[1] || other[0] - one[0])[0]?.[0] ?? new Date().getUTCFullYear()
}

const decoded = (text: string) => {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

export const titleOf = (url: string): string => {
  const words = decoded(POST.exec(url)?.[1] ?? '')
    .normalize('NFC')
    .split('-')
    .filter(Boolean)
  let fits = 0
  while (fits < words.length && words.slice(0, fits + 1).join(' ').length <= TITLE) fits++
  const title = words.slice(0, Math.max(1, fits)).join(' ').slice(0, TITLE)
  return title && `${title.charAt(0).toUpperCase()}${title.slice(1)}…`
}

const placeOf = (name: string) =>
  name
    .replace(/,.*$/, '')
    .replace(/^Greater |^Área metropolitana de | D\.?C\.?(?= |$)| Bay Area$| Metropolitan (?:Area|Region)$| Area$| y alrededores$| e Região$/g, '')
    .replace(/ Metropolitan (?:Area|Region)$/, '')
    .trim() || name

const audienceOf = ({ viewers, followers }: Export['audience'], kind: AudienceKind, clean = (name: string) => name): Share[] => {
  const rows = viewers[kind]?.length ? viewers[kind] : (followers[kind] ?? [])
  const merged = new Map<string, number>()
  for (const { name, share } of rows) if (share > 0) merged.set(clean(name), Math.min(1, (merged.get(clean(name)) ?? 0) + share))
  return [...merged].map(([name, share]) => ({ name, share })).sort((one, other) => other.share - one.share).slice(0, TOP_SHARES)
}

const topPosts = (posts: PostStat[], year: number): Post[] => {
  const unique = new Map(posts.filter((post) => yearOf(post.at) === year && post.value > 0).map((post) => [post.url, post]))
  return [...unique.values()]
    .sort((one, other) => other.value - one.value)
    .slice(0, TOP_POSTS)
    .map(({ url, at, value }) => ({ title: titleOf(url), at, value }))
}

const cumulative = (values: number[]) => {
  let running = 0
  return values.map((value) => (running += value))
}

export const buildWrapped = (source: Export): Wrapped => {
  const year = busiestYear(source.days)
  const length = Math.round((startOf(year + 1) - startOf(year)) / DAY)
  const indexOf = (at: number) => Math.round((at - startOf(year)) / DAY)
  const spread = <T extends { at: number }>(rows: T[], pick: (row: T) => number) => {
    const series = Array.from({ length }, () => 0)
    for (const row of rows) if (yearOf(row.at) === year) series[indexOf(row.at)] = pick(row)
    return series
  }
  const seen = source.days.filter((day) => yearOf(day.at) === year).map((day) => indexOf(day.at))
  const span = { from: Math.min(...seen), to: Math.max(...seen) + 1 }
  const days = spread(source.days, (day) => day.impressions)
  const engagements = spread(source.days, (day) => day.engagements)
  const gains = spread(source.followers.days, (day) => day.gained)
  const totals = { impressions: sum(days), engagements: sum(engagements), reached: source.reached }
  if (totals.impressions <= 0) throw new ExportError('empty')

  const monthOf = (index: number) => new Date(startOf(year) + index * DAY).getUTCMonth()
  const months = Array.from({ length: MONTHS }, (_, month) => sum(days.filter((_, index) => monthOf(index) === month)))
  const whole = months.filter((_, month) => {
    const first = indexOf(Date.UTC(year, month, 1))
    return first >= span.from && indexOf(Date.UTC(year, month + 1, 1)) <= span.to
  })
  const covered = days.slice(span.from, span.to)
  const week = Array.from({ length: WEEK }, (_, weekday) => {
    const same = covered.filter((_, offset) => (new Date(startOf(year) + (span.from + offset) * DAY).getUTCDay() + WEEK - 1) % WEEK === weekday)
    return same.length === 0 ? null : Math.round(mean(same))
  })

  const best = days.indexOf(Math.max(...days))
  const isRecord = (series: number[]) => (series[best] ?? 0) > 0 && series[best] === Math.max(...series)
  const gained = sum(gains)
  const later = sum(source.followers.days.filter((day) => yearOf(day.at) > year).map((day) => day.gained))
  const total = Math.max(0, source.followers.total - later)
  const posts = topPosts(source.posts, year)
  const half = Math.floor(covered.length / 2)
  const traits = {
    topShare: ratio(posts[0]?.value ?? 0, totals.impressions),
    floor: whole.length >= STEADY_MONTHS ? ratio(Math.min(...whole), mean(whole)) : 0,
    climb: covered.length >= HALVES_DAYS ? ratio(sum(covered.slice(half)), sum(covered.slice(0, half))) : 0,
    rate: ratio(totals.engagements, totals.impressions),
    growth: ratio(gained, total - gained),
  }
  return {
    year,
    span,
    days,
    totals,
    record: { index: best, engagements: engagements[best] ?? 0, followers: gains[best] ?? 0, records: 1 + Number(isRecord(gains)) + Number(isRecord(engagements)) },
    week,
    months,
    followers: { total, gained, curve: gained > 0 ? cumulative(gains.slice(span.from, span.to)) : [] },
    posts,
    audience: {
      places: audienceOf(source.audience, 'location', placeOf),
      roles: audienceOf(source.audience, 'role'),
      industries: audienceOf(source.audience, 'industry'),
      companies: audienceOf(source.audience, 'company'),
    },
    archetype: archetypeOf(traits),
    traits,
  }
}

export const coverage = ({ span }: Wrapped) => span.to - span.from
