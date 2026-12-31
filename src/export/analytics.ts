import { handleFrom } from '../keep/linkedin.js'
import { readWorkbook, type Rows } from './workbook.js'

export const DAY = 86_400_000

export type Share = { name: string; share: number }
export type PostStat = { url: string; at: number; value: number }
export type AudienceKind = 'company' | 'location' | 'size' | 'seniority' | 'role' | 'industry'
export type Audience = Partial<Record<AudienceKind, Share[]>>
export type Problem = 'format' | 'table' | 'page' | 'empty' | 'dates'

export type Export = {
  name: string
  handle: string | null
  reached: number
  days: { at: number; impressions: number; engagements: number }[]
  followers: { total: number; days: { at: number; gained: number }[] }
  posts: PostStat[]
  audience: { followers: Audience; viewers: Audience }
}

export class ExportError extends Error {
  constructor(readonly problem: Problem) {
    super(problem)
  }
}

const LIMIT = 20_000_000
const TRACE = 0.004
const POSTS_AT = 4
const WIDE = 10
const FILE = /^[^_]+_(.+?)_\d{4}-\d{2}-\d{2}/
const OWNER = /linkedin\.com\/posts\/([^_/?]+)_/
const DATE = /^(\d{1,4})\D(\d{1,2})\D(\d{1,4})$/
const SERIAL = /^\d{5}(?:\.0+)?$/
const EPOCH = Date.UTC(1899, 11, 30)

const KINDS: Record<string, AudienceKind> = {
  company: 'company',
  empresa: 'company',
  location: 'location',
  ubicacion: 'location',
  localidade: 'location',
  localizacao: 'location',
  'company size': 'size',
  'tamano de la empresa': 'size',
  'tamano de empresa': 'size',
  'tamanho da empresa': 'size',
  seniority: 'seniority',
  'nivel de responsabilidad': 'seniority',
  'nivel de experiencia': 'seniority',
  'job title': 'role',
  cargo: 'role',
  puesto: 'role',
  industry: 'industry',
  sector: 'industry',
  setor: 'industry',
}

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .trim()
    .toLowerCase()

const cell = (row: string[] | undefined, index: number) => row?.[index] ?? ''

export const count = (text: string): number => {
  const value = text.trim()
  if (/^\d+(\.0+)?$/.test(value) || /^\d+(\.\d+)?e\+?\d+$/i.test(value)) return Math.round(Number(value))
  return Number(value.replace(/\D/g, '')) || 0
}

export const percent = (text: string): number => {
  if (text.includes('<')) return TRACE
  const value = parseFloat(text.replace(/[^\d.,]/g, '').replace(',', '.'))
  return Number.isFinite(value) ? Math.min(1, value / 100) : 0
}

const isDate = (text: string) => DATE.test(text) || SERIAL.test(text)
const isLink = (text: string) => /^https?:\/\//.test(text)

const utc = (year: number, month: number, day: number): number | null => {
  const full = year < 100 ? 2000 + year : year
  const date = new Date(Date.UTC(full, month - 1, day))
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day && full >= 2003 && full <= 2100 ? date.getTime() : null
}

const ORDERS: ((parts: [number, number, number]) => number | null)[] = [
  ([month, day, year]) => utc(year, month, day),
  ([day, month, year]) => utc(year, month, day),
  ([year, month, day]) => utc(year, month, day),
]

const partsOf = (text: string): [number, number, number] | null => {
  const found = DATE.exec(text)
  return found ? [Number(found[1]), Number(found[2]), Number(found[3])] : null
}

export const dateReader = (series: string[]) => {
  const steps = ORDERS.map((order) => {
    const read = series.map((text) => {
      const parts = partsOf(text)
      return parts ? order(parts) : null
    })
    if (read.some((at, index) => at === null && !SERIAL.test(series[index] ?? ''))) return -1
    return read.filter((at, index) => index > 0 && at !== null && Math.abs(at - (read[index - 1] ?? Infinity)) === DAY).length
  })
  const most = Math.max(...steps)
  const order = ORDERS[steps.indexOf(most)]
  if (most < 0 || !order) throw new ExportError('dates')
  return (text: string): number | null => {
    if (SERIAL.test(text)) return EPOCH + Math.floor(Number(text)) * DAY
    const parts = partsOf(text)
    return parts ? order(parts) : null
  }
}

type DateReader = ReturnType<typeof dateReader>

const datedRows = (rows: Rows) => rows.filter((row) => isDate(cell(row, 0)))
const widest = (rows: Rows) => Math.max(0, ...rows.map((row) => row.filter(Boolean).length))
const share = (rows: Rows) => rows.filter((row) => cell(row, 0) !== '' && cell(row, 2).includes('%'))

const postsOf = (sheets: Rows[], date: DateReader): PostStat[] => {
  const sheet = sheets.find((rows) => rows.some((row) => isLink(cell(row, POSTS_AT))) && widest(rows) < WIDE)
  return (sheet ?? []).flatMap((row) => {
    const at = date(cell(row, POSTS_AT + 1))
    return isLink(cell(row, POSTS_AT)) && at !== null ? [{ url: cell(row, POSTS_AT), at, value: count(cell(row, POSTS_AT + 2)) }] : []
  })
}

const audienceOf = (rows: Rows | undefined): Audience =>
  share(rows ?? []).reduce<Audience>((groups, row) => {
    const kind = KINDS[plain(cell(row, 0))]
    if (kind && cell(row, 1)) (groups[kind] ??= []).push({ name: cell(row, 1), share: percent(cell(row, 2)) })
    return groups
  }, {})

const reachedOf = (sheets: Rows[]): number => {
  const sheet = sheets.find((rows) => rows.length >= 2 && rows.length < WIDE && datedRows(rows).length === 0 && !rows.some((row) => row.some(isLink) || cell(row, 2).includes('%')))
  const named = sheet?.find((row) => /reach|alcan/.test(plain(cell(row, 0))))
  return count(cell(named ?? sheet?.[2], 1))
}

const nameIn = (file: string) => (FILE.exec(file.normalize('NFC'))?.[1] ?? '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim()

const handleOf = (sheets: Rows[]): string | null => {
  const tally = new Map<string, number>()
  for (const text of sheets.flat(2)) {
    const handle = handleFrom(OWNER.exec(text)?.[1] ?? '')
    if (handle) tally.set(handle, (tally.get(handle) ?? 0) + 1)
  }
  return [...tally].sort((one, other) => other[1] - one[1])[0]?.[0] ?? null
}

export const parseSheets = (sheets: Rows[], fileName: string, title = ''): Export => {
  const dated = sheets.map((rows) => ({ rows, days: datedRows(rows) })).filter(({ days }) => days.length > 0)
  const activity = dated.find(({ days }) => widest(days) >= 3)
  if (!activity) throw new ExportError(sheets.some((rows) => rows.some((row) => row.some(isLink))) ? 'table' : 'format')
  const followers = dated.find((sheet) => sheet !== activity && widest(sheet.days) === 2)
  const date = dateReader(activity.days.map((row) => cell(row, 0)))
  const audiences = sheets.filter((rows) => share(rows).length > 0 && !rows.some((row) => row.some(isLink)))
  const days = activity.days.flatMap((row) => {
    const at = date(cell(row, 0))
    return at === null ? [] : [{ at, impressions: count(cell(row, 1)), engagements: count(cell(row, 2)) }]
  })
  if (!days.some((day) => day.impressions > 0)) throw new ExportError('empty')
  return {
    name: nameIn(fileName) || nameIn(title),
    handle: handleOf(sheets),
    reached: reachedOf(sheets),
    days,
    followers: {
      total: count(cell(followers?.rows[0], 1)),
      days: (followers?.days ?? []).flatMap((row) => {
        const at = date(cell(row, 0))
        return at === null ? [] : [{ at, gained: count(cell(row, 1)) }]
      }),
    },
    posts: postsOf(sheets, date),
    audience: { followers: audienceOf(audiences[0]), viewers: audienceOf(audiences[1]) },
  }
}

const OLD_OFFICE = 0xd0cf11e0

export const readExport = async (file: File): Promise<Export> => {
  if (/\.csv$/i.test(file.name)) throw new ExportError('table')
  if (file.size > LIMIT || file.size < 4) throw new ExportError('format')
  const buffer = await file.arrayBuffer()
  if (new DataView(buffer).getUint32(0) === OLD_OFFICE) throw new ExportError('page')
  const { title, sheets } = await readWorkbook(buffer).catch(() => {
    throw new ExportError('format')
  })
  return parseSheets(sheets, file.name, title)
}
