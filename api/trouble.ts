import { deviceOf } from '../server/device.js'
import { json, readBody, sameOrigin } from '../server/http.js'
import { parseTrouble } from '../src/make/trouble.js'

// Videos are made on the device, so without this line a failure there would leave no trace.
export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return json({ error: 'origin' }, 403)
  const trouble = parseTrouble(await readBody(request))
  if (!trouble) return json({ error: 'invalid' }, 400)
  console.error('video trouble', JSON.stringify({ ...trouble, device: deviceOf(request.headers.get('user-agent')) }))
  return json({}, 201)
}
