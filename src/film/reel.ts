export type Spot = { name: string; value: string; weight: number }

export type Card = { title: string; value: string; unit: string }

export type Column = { value: string; label: string[] }

export type Tile = { label: string; value: string; foot: string; words?: boolean }

export type Reel = {
  title: string
  invite: string
  year: string
  first: string
  name: string
  lines: string[]
  about: string[]
  ring: { days: number[]; from: number; to: number; best: number; label: string; value: string; heading: string[]; note: string[] }
  total: { value: string; word: string }
  field: { value: string; label: string; note: string; dots: number }
  climb: { value: string; label: string; foot: string; curve: number[] }
  record: { label: string; line: string[]; columns: [Column | null, Column | null, Column | null] }
  week: { heading: string; note: string; days: { name: string; value: string }[]; best: number }
  orbit: { heading: string[]; spots: Spot[] }
  wheel: { left: string; right: string; cards: (Card | null)[] }
  summary: Tile[]
}

export const WHEEL = 5
export const TILES = 4
export const SPOTS = 8
export const FIELD_DOTS = 43 * 66
