import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { neon, neonConfig } from '@neondatabase/serverless'
import { parseStory, type Story } from '../src/story/schema.js'
import { slugOf } from '../src/story/slug.js'

neonConfig.fetchEndpoint = (host) => `https://${host}/sql`

const HOURLY = 12
const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'
const TAIL = 10

const setting = (name: 'DATABASE_URL' | 'HASH_SECRET'): string => {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is not set`)
  return value
}

export const database = () => neon(setting('DATABASE_URL'))

const hashed = (value: string) => createHash('sha256').update(value).digest('hex')

export const clientHash = (request: Request, purpose = ''): string => {
  const address = (request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local').trim()
  return hashed(`${setting('HASH_SECRET')}|${purpose && `${purpose}|`}${new Date().toISOString().slice(0, 10)}|${address}`)
}

const random = (length: number) => Array.from(randomBytes(length), (byte) => ALPHABET[byte % ALPHABET.length]).join('')

const matches = (secret: string, stored: string) => {
  const [given, known] = [Buffer.from(hashed(secret)), Buffer.from(stored)]
  return given.length === known.length && timingSafeEqual(given, known)
}

export type Saved = { id: string; secret: string }

export const createStory = async (story: Story, photo: string | null, client: string): Promise<Saved | 'busy'> => {
  const sql = database()
  const id = `${slugOf(story.person.name) || 'story'}-${random(TAIL)}`
  const secret = randomBytes(24).toString('base64url')
  const rows = await sql`
    insert into stories (id, locale, year, data, photo, secret_hash, client_hash)
    select ${id}, ${story.locale}, ${story.wrapped.year}, ${JSON.stringify(story)}::jsonb, decode(${photo}::text, 'base64'), ${hashed(secret)}, ${client}
    where (select count(*) from stories where client_hash = ${client} and created_at > now() - interval '1 hour') < ${HOURLY}
    returning id
  `
  return rows.length === 1 ? { id, secret } : 'busy'
}

const owns = async ({ id, secret }: Saved): Promise<boolean> => {
  const rows = await database()`select secret_hash from stories where id = ${id}`
  return rows.length === 1 && matches(secret, String(rows[0]?.secret_hash))
}

export const updateStory = async (saved: Saved, story: Story, photo: string | null): Promise<boolean> => {
  if (!(await owns(saved))) return false
  const rows = await database()`
    update stories
    set locale = ${story.locale}, year = ${story.wrapped.year}, data = ${JSON.stringify(story)}::jsonb, photo = decode(${photo}::text, 'base64'), updated_at = now()
    where id = ${saved.id}
    returning id
  `
  return rows.length === 1
}

export const deleteStory = async (saved: Saved): Promise<boolean> => {
  if (!(await owns(saved))) return false
  return (await database()`delete from stories where id = ${saved.id} returning id`).length === 1
}

export type Stored = { story: Story; version: number; hasPhoto: boolean }

export const readStory = async (id: string): Promise<Stored | null> => {
  const rows = await database()`select data, photo is not null as has_photo, extract(epoch from updated_at)::bigint as version from stories where id = ${id}`
  const [row] = rows
  const story = row ? parseStory(row.data) : null
  return story && row ? { story, version: Number(row.version), hasPhoto: Boolean(row.has_photo) } : null
}

export const readPhoto = async (id: string): Promise<Buffer | null> => {
  const rows = await database()`select encode(photo, 'base64') as photo from stories where id = ${id}`
  const photo = rows[0]?.photo
  return typeof photo === 'string' && photo ? Buffer.from(photo, 'base64') : null
}
