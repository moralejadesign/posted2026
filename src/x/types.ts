import type { Post } from '../wrapped/types.js'

export type Reactions = { likes: number; reposts: number; replies: number; saves: number }

export type XYear = {
  year: number
  handle: string
  span: { from: number; to: number }
  days: number[]
  impressions: number
  reactions: Reactions
  hours: number[]
  record: { index: number; likes: number; followers: number; records: number }
  followers: number
  posts: Post[]
}
