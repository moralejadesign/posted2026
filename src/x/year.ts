import { XError, type XDay, type XPost } from './read.js'
import type { XYear } from './types.js'

const DAY = 86_400_000
const TITLE = 78
const TOP = 5
const HOURS = 24
const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" }

const startOf = (year: number) => Date.UTC(year, 0, 1)
const yearOf = (at: number) => new Date(at).getUTCFullYear()
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
const lengthOf = (year: number) => Math.round((startOf(year + 1) - startOf(year)) / DAY)

export const titleFrom = (text: string): string => {
  const words = text
    .replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => ENTITIES[entity] ?? entity)
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (Array.from(words).length <= TITLE) return words
  const short = Array.from(words).slice(0, TITLE).join('')
  return `${short.slice(0, Math.max(short.lastIndexOf(' '), TITLE / 2)).replace(/[\s,.;:]+$/, '')}…`
}

const busiestYear = (days: XDay[]): number => {
  const tally = new Map<number, number>()
  for (const { at } of days) tally.set(yearOf(at), (tally.get(yearOf(at)) ?? 0) + 1)
  return [...tally].sort((one, other) => other[1] - one[1] || other[0] - one[0])[0]?.[0] ?? new Date().getUTCFullYear()
}

export const buildXYear = (source: XDay[], published: XPost[], handle: string): XYear => {
  const year = busiestYear(source)
  const length = lengthOf(year)
  const own = source.filter((day) => yearOf(day.at) === year)
  const series = (pick: (day: XDay) => number) => {
    const values = Array.from({ length }, () => 0)
    for (const day of own) values[Math.round((day.at - startOf(year)) / DAY)] = pick(day)
    return values
  }
  const seen = own.map((day) => Math.round((day.at - startOf(year)) / DAY))
  const [days, likes, gains] = [series((day) => day.impressions), series((day) => day.likes), series((day) => day.followers)]
  const impressions = sum(days)
  if (impressions <= 0) throw new XError('empty')
  const index = days.indexOf(Math.max(...days))
  const posts = [...new Map(published.filter((post) => yearOf(post.at) === year).map((post) => [post.id, post])).values()]
  return {
    year,
    handle,
    span: { from: Math.min(...seen), to: Math.max(...seen) + 1 },
    days,
    impressions,
    reactions: { likes: sum(likes), reposts: sum(series((day) => day.reposts)), replies: sum(series((day) => day.replies)), saves: sum(series((day) => day.saves)) },
    hours: Array.from({ length: HOURS }, (_, hour) => posts.filter((post) => post.hour === hour).length),
    // How many of the year's records fell on the best day.
    record: { index, likes: likes[index] ?? 0, followers: gains[index] ?? 0, records: [days, likes, gains].filter((values) => (values[index] ?? 0) > 0 && values[index] === Math.max(...values)).length },
    followers: sum(gains),
    posts: posts
      .filter((post) => post.impressions > 0)
      .sort((one, other) => other.impressions - one.impressions)
      .slice(0, TOP)
      .map((post) => ({ title: titleFrom(post.text), at: post.at, value: post.impressions })),
  }
}
