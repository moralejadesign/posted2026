import { idFrom, jpegFrom, json, readBody, sameOrigin } from '../server/http.js'
import { clientHash, createStory, deleteStory, readStory, updateStory } from '../server/stories.js'
import { parseStory } from '../src/story/schema.js'

const failed = (error: unknown) => {
  console.error(error)
  return json({ error: 'failed' }, 500)
}

const secretFrom = (request: Request) => /^Bearer ([\w-]{32})$/.exec(request.headers.get('authorization') ?? '')?.[1] ?? null

export async function GET(request: Request): Promise<Response> {
  const id = idFrom(request)
  if (!id) return json({ error: 'missing' }, 404)
  try {
    const stored = await readStory(id)
    return stored ? json(stored) : json({ error: 'missing' }, 404)
  } catch (error) {
    return failed(error)
  }
}

const write = async (request: Request, save: (story: NonNullable<ReturnType<typeof parseStory>>, photo: string | null) => Promise<Response>) => {
  if (!sameOrigin(request)) return json({ error: 'origin' }, 403)
  const body = await readBody(request)
  const story = parseStory(body?.story)
  const photo = jpegFrom(body?.photo)
  if (!story || photo === 'invalid') return json({ error: 'invalid' }, 400)
  try {
    return await save(story, photo)
  } catch (error) {
    return failed(error)
  }
}

export const POST = (request: Request): Promise<Response> =>
  write(request, async (story, photo) => {
    const saved = await createStory(story, photo, clientHash(request))
    return saved === 'busy' ? json({ error: 'busy' }, 429) : json(saved, 201)
  })

export const PUT = (request: Request): Promise<Response> =>
  write(request, async (story, photo) => {
    const [id, secret] = [idFrom(request), secretFrom(request)]
    return id && secret && (await updateStory({ id, secret }, story, photo)) ? json({ id }) : json({ error: 'missing' }, 404)
  })

export async function DELETE(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return json({ error: 'origin' }, 403)
  const [id, secret] = [idFrom(request), secretFrom(request)]
  try {
    return id && secret && (await deleteStory({ id, secret })) ? json({ id }) : json({ error: 'missing' }, 404)
  } catch (error) {
    return failed(error)
  }
}
