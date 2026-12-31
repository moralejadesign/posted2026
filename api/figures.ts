import { saveFigures } from '../server/figures.js'
import { json, readBody, sameOrigin } from '../server/http.js'
import { clientHash } from '../server/stories.js'
import { parseFigures } from '../src/story/schema.js'

export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return json({ error: 'origin' }, 403)
  const figures = parseFigures(await readBody(request))
  if (!figures) return json({ error: 'invalid' }, 400)
  try {
    return (await saveFigures(figures, clientHash(request, 'figures'))) ? json({}, 201) : json({ error: 'busy' }, 429)
  } catch (error) {
    console.error(error)
    return json({ error: 'failed' }, 500)
  }
}
