import type { Reactions } from '../../x/types'
import type { Tile } from '../reel'

export type Kind = keyof Reactions

export type Figure = { value: string; label: string }
export type Reaction = Figure & { kind: Kind; share: string }

export type DotsReel = {
  title: string[]
  year: string
  figures: string
  handle: string
  name: string
  line: string
  invite: string
  days: { values: number[]; from: number; to: number; best: number; unit: number; heading: string[]; note: string; label: string; value: string }
  total: Figure & { note: string; dots: number }
  climb: Figure & { dots: number }
  record: { label: string; line: string; figures: Figure[] }
  hours: { counts: number[]; peak: number; names: string[]; marks: { at: number; name: string }[]; label: string; note: string }
  reactions: { heading: string; cards: Reaction[]; best: number }
  posts: { heading: string; cards: (Figure & { title: string })[] }
  summary: Tile[]
}

export const KINDS: readonly Kind[] = ['likes', 'reposts', 'replies', 'saves']
export const MOST_POSTS = 5
export const MOST_PEOPLE = 2600
export const MOST_DOTS = 4000
export const TALLEST_DAY = 112
export const TALLEST_HOUR = 150
