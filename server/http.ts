import { STORY_ID } from '../src/project.js'

const BODY = 400_000
const PHOTO = 200_000

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } })

export const idFrom = (request: Request): string | null => {
  const id = (new URL(request.url).searchParams.get('id') ?? '').toLowerCase()
  return id.length <= 48 && STORY_ID.test(id) ? id : null
}

export const sameOrigin = (request: Request): boolean => {
  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? new URL(request.url).host
  return origin === null || (URL.canParse(origin) && new URL(origin).host === host)
}

export const readBody = async (request: Request): Promise<Record<string, unknown> | null> => {
  if (Number(request.headers.get('content-length') ?? 0) > BODY) return null
  const text = await request.text()
  if (text.length > BODY) return null
  try {
    const body: unknown = JSON.parse(text)
    return typeof body === 'object' && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : null
  } catch {
    return null
  }
}

export const jpegFrom = (value: unknown): string | null | 'invalid' => {
  if (value === null || value === undefined) return null
  if (typeof value !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return 'invalid'
  const bytes = Buffer.from(value, 'base64')
  const isJpeg = bytes.length > 100 && bytes.length <= PHOTO && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff && bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9
  return isJpeg ? bytes.toString('base64') : 'invalid'
}
