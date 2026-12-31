import type { Story } from '../story/schema'
import type { Kept, Link } from './store'

export class Busy extends Error {}

export type Shared = { story: Story; version: number; hasPhoto: boolean }

const TIMEOUT = 15_000

export const stampOf = ({ story, photo }: Pick<Kept, 'story' | 'photo'>): string => {
  let hash = 0x811c9dc5
  for (const character of `${JSON.stringify(story)}|${photo ?? ''}`) hash = Math.imul(hash ^ (character.codePointAt(0) ?? 0), 0x01000193)
  return (hash >>> 0).toString(36)
}

const send = (path: string, method: string, kept?: Pick<Kept, 'story' | 'photo'>, secret?: string) =>
  fetch(path, {
    method,
    signal: AbortSignal.timeout(TIMEOUT),
    headers: { 'content-type': 'application/json', ...(secret ? { authorization: `Bearer ${secret}` } : {}) },
    ...(kept ? { body: JSON.stringify({ story: kept.story, photo: kept.photo?.split(',')[1] ?? null }) } : {}),
  })

const create = async (kept: Pick<Kept, 'story' | 'photo'>): Promise<Link> => {
  const response = await send('/api/story', 'POST', kept)
  if (response.status === 429) throw new Busy()
  if (!response.ok) throw new Error(`Link failed: ${response.status}`)
  const { id, secret } = (await response.json()) as { id: string; secret: string }
  return { id, secret, stamp: stampOf(kept) }
}

export const publish = async (kept: Kept): Promise<Link> => {
  if (!kept.link) return create(kept)
  const response = await send(`/api/story?id=${kept.link.id}`, 'PUT', kept, kept.link.secret)
  if (response.status === 404) return create(kept)
  if (!response.ok) throw new Error(`Update failed: ${response.status}`)
  return { ...kept.link, stamp: stampOf(kept) }
}

export const unpublish = async ({ id, secret }: Link): Promise<void> => {
  const response = await send(`/api/story?id=${id}`, 'DELETE', undefined, secret)
  if (!response.ok && response.status !== 404) throw new Error(`Delete failed: ${response.status}`)
}

export const visit = async (id: string): Promise<Shared | null> => {
  const response = await fetch(`/api/story?id=${id}`, { signal: AbortSignal.timeout(TIMEOUT) })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`Story failed: ${response.status}`)
  return (await response.json()) as Shared
}
