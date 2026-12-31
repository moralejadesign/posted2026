import type { Problem } from '../export/analytics.js'
import type { ArchetypeId } from '../wrapped/types.js'

export type Pair = [string, string]

export type Copy = {
  film: {
    you: string
    title: (year: number) => string
    invite: string
    impressions: (count: number) => string
    reached: (count: number) => string
    engagements: (count: number) => string
    newFollowers: (count: number) => Pair
    dot: (people: string) => string
    perDay: Pair
    eachLine: (year: number) => Pair
    total: (count: string) => string
    soFar: string
    between: (from: string, to: string) => string
    records: Record<1 | 2 | 3, Pair>
    week: string
    average: string
    orbit: Record<'places' | 'roles' | 'industries' | 'companies' | 'months', Pair>
    wheel: Pair
    post: (day: string) => string
    archetypes: Record<ArchetypeId, string>
    hit: (share: string) => string
    steady: string
    climber: (ratio: string) => string
    talker: (rate: string) => string
    magnet: (from: string, to: string) => string
    cities: Record<string, string>
  }
  meta: { title: (name: string, year: number) => string; description: string; card: (year: number) => string }
  ui: {
    headline: string
    lead: string
    start: string
    haveFile: string
    language: string
    play: string
    pause: string
    sound: string
    mute: string
    seek: string
    sample: (name: string) => string
    guide: {
      title: string
      intro: string
      plain: string
      steps: [string, string, string]
      open: string
      again: string
      choose: string
      drop: string
      dropNow: string
      waiting: string
      reading: string
      video: string
      captions: { range: string; days: string; week: string; export: string; file: string; here: string }
    }
    phone: { title: string; body: string; send: string; sent: string; app: string; file: string }
    problems: Record<Problem | 'photo', { title: string; fix: string }>
    retry: string
    back: string
    mine: string
    short: (days: number) => string
    studio: {
      title: (name: string) => string
      name: string
      headline: string
      headlineHint: string
      photo: string
      changePhoto: string
      photoSmall: string
      linkedin: { label: string; example: string; get: string; getting: string; finding: string; note: string; bad: string; failed: string }
      zoom: string
      download: string
      making: (percent: number) => string
      cancel: string
      send: string
      ready: string
      again: string
      post: string
      postHint: string
      postText: (year: number) => string
      copiedText: string
      unsupported: string
      failed: string
      restart: string
      image: string
      figures: string
      photos: { save: string; video: string; image: string }
      summary: { title: string; save: string }
    }
    share: {
      make: string
      making: string
      consent: string
      ready: string
      copy: string
      copied: string
      update: string
      updated: string
      remove: string
      removed: string
      failed: string
      busy: string
    }
    visitor: { title: (name: string, year: number) => string; mine: string; missing: string; missingBody: string }
    faq: { title: string; items: { ask: string; answer: string }[] }
    by: string
    star: string
    independent: string
  }
}
