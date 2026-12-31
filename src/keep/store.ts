import { STORY_ID } from '../project'
import { NETWORKS, parseStory, type Network, type Story } from '../story/schema'
import { PROFILES } from './profile'

export type Link = { id: string; secret: string; stamp: string }
export type Kept = { source: string; handle: string | null; story: Story; photo: string | null; link: Link | null }

const KEYS: Record<Network, string> = { linkedin: 'posted2026:story', x: 'posted2026:story-x' }
const NETWORK = 'posted2026:network'
const PHOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/

export const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    return
  }
}

const linkFrom = (value: unknown): Link | null => {
  const { id, secret, stamp } = (value ?? {}) as Partial<Record<keyof Link, unknown>>
  return typeof id === 'string' && STORY_ID.test(id) && typeof secret === 'string' && typeof stamp === 'string' ? { id, secret, stamp } : null
}

export const recall = (network: Network): Kept | null => {
  try {
    const value = JSON.parse(read(KEYS[network]) ?? 'null') as Record<string, unknown> | null
    const story = parseStory(value?.story)
    if (!value || story?.network !== network) return null
    const photo = typeof value.photo === 'string' && PHOTO.test(value.photo) ? value.photo : null
    return { source: typeof value.source === 'string' ? value.source : '', handle: typeof value.handle === 'string' ? PROFILES[network].handleFrom(value.handle) : null, story, photo, link: linkFrom(value.link) }
  } catch {
    return null
  }
}

export const isSame = (kept: Pick<Kept, 'source' | 'handle'>, found: { name: string; handle: string | null }) =>
  kept.handle && found.handle ? kept.handle === found.handle : kept.source !== '' && kept.source === found.name

export const keep = (network: Network, kept: Kept | null) => write(KEYS[network], kept && JSON.stringify(kept))

export const networkFrom = (asked: string | null): Network => NETWORKS.find((network) => network === (asked ?? read(NETWORK))) ?? 'linkedin'

export const chooseNetwork = (network: Network) => write(NETWORK, network)
