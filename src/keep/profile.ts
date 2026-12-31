import type { Network } from '../story/schema'
import { handleFrom, linkedinPhoto, nameFrom } from './linkedin'
import { xHandleFrom, xPhoto } from './x'

type Profile = { handleFrom: (text: string) => string | null; nameFrom: (handle: string) => string; photo: (handle: string, signal: AbortSignal) => Promise<Blob>; address: (handle: string) => string }

export const PROFILES: Record<Network, Profile> = {
  linkedin: { handleFrom, nameFrom, photo: linkedinPhoto, address: (handle) => `linkedin.com/in/${handle}` },
  x: { handleFrom: xHandleFrom, nameFrom: () => '', photo: xPhoto, address: (handle) => `@${handle}` },
}
