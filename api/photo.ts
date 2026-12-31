import { idFrom } from '../server/http.js'
import { readPhoto } from '../server/stories.js'

export async function GET(request: Request): Promise<Response> {
  const id = idFrom(request)
  const photo = id ? await readPhoto(id).catch(() => null) : null
  if (!photo) return new Response(null, { status: 404, headers: { 'cache-control': 'no-store' } })
  return new Response(new Uint8Array(photo), {
    headers: { 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': 'public, max-age=300, s-maxage=300' },
  })
}
