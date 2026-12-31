import type { Copy } from '../../copy/types'
import { ADDRESS } from '../../project'
import { capitalised, type Format } from '../../story/format'
import type { XStory } from '../../story/schema'
import { KINDS, MOST_DOTS, MOST_PEOPLE, MOST_POSTS, TALLEST_DAY, TALLEST_HOUR, type DotsReel } from './reel'

const UNITS = [1, 2, 5]
const SHARED = 0.03
const MARKS = 4

export const roundUnit = (least: number): number => {
  for (let scale = 1; ; scale *= 10) for (const unit of UNITS) if (unit * scale >= least) return unit * scale
}

export const buildDots = (story: XStory, { film, dots }: Pick<Copy, 'film' | 'dots'>, format: Format): DotsReel => {
  const { person, wrapped } = story
  const { year, days, span, record, impressions, reactions, hours, followers, posts, handle } = wrapped
  const highest = days[record.index] ?? 0
  const unit = roundUnit(Math.max(highest / TALLEST_DAY, impressions / MOST_DOTS))
  const made = hours.reduce((sum, count) => sum + count, 0)
  const reacted = KINDS.reduce((sum, kind) => sum + reactions[kind], 0)
  const share = (posts[0]?.value ?? 0) / impressions

  // Without posts there is no favourite hour, so the months take its place.
  const timed = made > 0
  const months = days.reduce<number[]>((all, value, index) => {
    const month = new Date(Date.UTC(year, 0, 1 + index)).getUTCMonth()
    all[month] = (all[month] ?? 0) + value
    return all
  }, [])
  const columns = timed ? hours : months
  const each = roundUnit(Math.max(...columns) / TALLEST_HOUR)
  const peak = columns.indexOf(Math.max(...columns))
  const names = columns.map((_, index) => (timed ? dots.hour(index) : capitalised(format.month(index))))
  const marks = names
    .map((name, at) => ({ at, name: timed ? name : Array.from(name).slice(0, 3).join('') }))
    .filter(({ at }) => at === peak || (at % (columns.length / MARKS) === 0 && Math.abs(at - peak) > 1))

  const gathered = followers || made || impressions
  const climb = {
    value: `${followers > 0 ? '+' : ''}${format.count(gathered)}`,
    label: followers > 0 ? film.newFollowers(followers).join(' ') : made > 0 ? dots.written(made) : film.soFar,
    dots: Math.max(1, Math.round(gathered / roundUnit(gathered / MOST_PEOPLE))),
  }

  const busiest = days
    .map((value, index) => ({ value, index }))
    .filter(({ value }) => value > 0)
    .sort((one, other) => other.value - one.value)
    .map(({ value, index }) => ({ title: capitalised(format.dayOfYear(year, index)), value }))
  const top = posts.length > 0 ? posts.map((post) => ({ title: post.title || film.post(format.day(post.at)), value: post.value })) : busiest

  const seenOn = (value: number) => `${format.count(value)} ${film.impressions(value)}`

  const figures = [
    { value: highest, label: film.impressions(highest) },
    { value: record.likes, label: dots.likes(record.likes) },
    { value: record.followers, label: film.newFollowers(record.followers).join(' ') },
  ]
    .filter(({ value }) => value > 0)
    .map(({ value, label }) => ({ value: format.count(value), label }))
  const records = Math.min(figures.length, record.records) as 1 | 2 | 3
  const seen = film.records[1].join(' ')
  const heading = film.wheel.join(' ')

  return {
    title: dots.title(year),
    year: String(year),
    figures: dots.figures,
    handle: handle && `@${handle}`,
    name: person.name || (handle ? `@${handle}` : film.you),
    line: person.headline || (share >= SHARED ? film.hit(format.rate(share)) : made > 0 ? dots.made(format.count(made)) : seenOn(impressions)),
    invite: `${film.invite} ${ADDRESS}`,
    days: { values: days, from: span.from, to: span.to, best: record.index, unit, heading: film.perDay, note: dots.column(format.count(unit)), label: format.shortDayOfYear(year, record.index), value: format.count(highest) },
    total: { value: format.count(impressions), label: film.impressions(impressions), note: film.dot(format.count(unit)), dots: Math.max(1, Math.round(impressions / unit)) },
    climb,
    record: { label: format.dayOfYear(year, record.index), line: records === 1 ? seen : film.records[records].join(' '), figures },
    hours: {
      counts: columns.map((count) => Math.ceil(count / each)),
      peak,
      names,
      marks,
      label: timed ? dots.favourite : film.orbit.months.join(' '),
      note: timed ? dots.posts(format.count(made), format.count(each)) : film.dot(format.count(each)),
    },
    reactions: {
      heading: dots.reactions(format.count(reacted)),
      cards: KINDS.map((kind) => ({ kind, label: dots.kinds[kind], value: format.count(reactions[kind]), share: reacted > 0 ? format.share(reactions[kind] / reacted) : '' })),
      best: KINDS.reduce((best, kind, index) => (reactions[kind] > reactions[KINDS[best] ?? 'likes'] ? index : best), 0),
    },
    posts: { heading, cards: top.slice(0, MOST_POSTS).map(({ title, value }) => ({ title, value: format.count(value), label: film.impressions(value) })) },
    summary: [
      followers > 0
        ? { label: climb.label, value: climb.value, foot: record.followers > 0 ? `+${format.count(record.followers)} · ${format.shortDayOfYear(year, record.index)}` : made > 0 ? dots.made(format.count(made)) : '' }
        : { label: dots.kinds.likes, value: format.count(reactions.likes), foot: `${format.count(reactions.reposts)} ${dots.reposts(reactions.reposts)}` },
      { label: seen, value: format.dayOfYear(year, record.index), foot: seenOn(highest) },
      timed ? { label: dots.favourite, value: names[peak] ?? '', foot: dots.made(format.count(made)) } : { label: film.orbit.months.join(' '), value: names[peak] ?? '', foot: seenOn(months[peak] ?? 0) },
      { label: heading, value: top[0]?.title ?? '', foot: seenOn(top[0]?.value ?? 0), words: posts.length > 0 },
    ],
  }
}
