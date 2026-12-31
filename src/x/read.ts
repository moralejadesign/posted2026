export type XProblem = 'format' | 'empty' | 'dates'
export type XDay = { at: number; impressions: number; followers: number; likes: number; reposts: number; replies: number; saves: number }
export type XPost = { id: string; at: number; hour: number | null; text: string; impressions: number }
export type XFile = { kind: 'overview'; days: XDay[] } | { kind: 'content'; handle: string; posts: XPost[] }

export class XError extends Error {
  constructor(readonly problem: XProblem) {
    super(problem)
  }
}

const LIMIT = 30_000_000
const EPOCH = 1_288_834_974_657n
const ID = /^\d{15,20}$/
const LINK = /(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\//
const DATE = /^(?:[A-Za-z]{3}, )?([A-Za-z]{3}) (\d{1,2}), (\d{4})$/
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const OVERVIEW = ['date', 'impressions', 'likes', 'new follows', 'replies', 'reposts', 'bookmarks', 'unfollows']
const CONTENT = ['post id', 'date', 'post text', 'post link', 'impressions']

export const parseCsv = (text: string): string[][] => {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const source = text.replace(/^\uFEFF/, '')
  for (let at = 0; at < source.length; at++) {
    const character = source[at]
    if (quoted) {
      if (character !== '"') cell += character
      else if (source[at + 1] === '"') cell += source[++at]
      else quoted = false
    } else if (character === '"') quoted = true
    else if (character === ',') {
      row.push(cell)
      cell = ''
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && source[at + 1] === '\n') at++
      rows.push([...row, cell])
      row = []
      cell = ''
    } else cell += character
  }
  if (cell || row.length > 0) rows.push([...row, cell])
  return rows.filter((cells) => cells.some((value) => value.trim() !== ''))
}

const count = (text: string | undefined) => Math.max(0, Math.round(Number((text ?? '').replace(/,/g, '')) || 0))

export const dayFrom = (text: string): number => {
  const [, month = '', day, year] = DATE.exec(text.trim()) ?? []
  const index = MONTHS.indexOf(month.toLowerCase())
  const date = new Date(Date.UTC(Number(year), index, Number(day)))
  if (index < 0 || date.getUTCDate() !== Number(day)) throw new XError('dates')
  return date.getTime()
}

// The export only gives the day; the exact moment is written inside the id of every post.
export const momentOf = (id: string): number | null => (ID.test(id) ? Number((BigInt(id) >> 22n) + EPOCH) : null)

export const parseX = (text: string): XFile => {
  const [first = [], ...rows] = parseCsv(text)
  const names = first.map((name) => name.trim().toLowerCase())
  const has = (wanted: string[]) => wanted.every((name) => names.includes(name))
  const cell = (row: string[], name: string) => row[names.indexOf(name)] ?? ''
  if (has(CONTENT)) {
    const posts = rows.map((row): XPost => {
      const id = cell(row, 'post id').trim()
      const moment = momentOf(id)
      return { id, at: dayFrom(cell(row, 'date')), hour: moment === null ? null : new Date(moment).getHours(), text: cell(row, 'post text'), impressions: count(cell(row, 'impressions')) }
    })
    return { kind: 'content', handle: rows.map((row) => LINK.exec(cell(row, 'post link'))?.[1]).find(Boolean) ?? '', posts }
  }
  if (!has(OVERVIEW)) throw new XError('format')
  const days = rows.map((row) => ({
    at: dayFrom(cell(row, 'date')),
    impressions: count(cell(row, 'impressions')),
    followers: count(cell(row, 'new follows')),
    likes: count(cell(row, 'likes')),
    reposts: count(cell(row, 'reposts')),
    replies: count(cell(row, 'replies')),
    saves: count(cell(row, 'bookmarks')),
  }))
  if (!days.some((day) => day.impressions > 0)) throw new XError('empty')
  return { kind: 'overview', days }
}

export const readX = async (file: File): Promise<XFile> => {
  if (file.size > LIMIT || !/\.csv$/i.test(file.name)) throw new XError('format')
  return parseX(await file.text())
}
