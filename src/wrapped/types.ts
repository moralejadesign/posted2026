export const ARCHETYPES = ['hit', 'steady', 'climber', 'talker', 'magnet'] as const

export type ArchetypeId = (typeof ARCHETYPES)[number]
export type Traits = { topShare: number; floor: number; climb: number; rate: number; growth: number }
export type Share = { name: string; share: number }
export type Post = { title: string; at: number; value: number }
export type Audience = { places: Share[]; roles: Share[]; industries: Share[]; companies: Share[] }

export type Wrapped = {
  year: number
  span: { from: number; to: number }
  days: number[]
  totals: { impressions: number; engagements: number; reached: number }
  record: { index: number; engagements: number; followers: number; records: number }
  week: (number | null)[]
  months: number[]
  followers: { total: number; gained: number; curve: number[] }
  posts: Post[]
  audience: Audience
  archetype: ArchetypeId
  traits: Traits
}

export type Person = { name: string; headline: string }
