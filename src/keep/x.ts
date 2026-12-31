import { photoFrom } from './unavatar'

const PROFILE = /(?:^|[/.])(?:x|twitter)\.com\/([A-Za-z0-9_]+)/i
const HANDLE = /^[A-Za-z0-9_]{1,15}$/

export const xHandleFrom = (text: string): string | null => {
  const value = text.trim()
  const handle = PROFILE.exec(value)?.[1] ?? value.replace(/^@/, '')
  return HANDLE.test(handle) ? handle : null
}

export const xPhoto = (handle: string, signal: AbortSignal) => photoFrom('x', handle, signal)
