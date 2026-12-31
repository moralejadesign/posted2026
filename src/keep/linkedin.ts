import { photoFrom } from './unavatar.js'

const PROFILE = /(?:^|[/.])linkedin\.com\/(?:mwlite\/)?in\/([^/?#\s]+)/i
const HANDLE = /^[\p{L}\p{N}][\p{L}\p{M}\p{N}-]{2,99}$/u

const decoded = (text: string) => {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

export const handleFrom = (text: string): string | null => {
  const value = text.trim()
  const found = PROFILE.exec(value)?.[1] ?? (/[/.\s]/.test(value) ? '' : value.replace(/^@/, ''))
  const handle = decoded(found).normalize('NFC').toLowerCase()
  return HANDLE.test(handle) ? handle : null
}

export const nameFrom = (handle: string): string => {
  const words = handle.split('-').filter((word) => word && !/\d/.test(word))
  return words.length < 2 ? '' : words.map((word) => word.charAt(0).toLocaleUpperCase() + word.slice(1)).join(' ')
}

export const linkedinPhoto = (handle: string, signal: AbortSignal) => photoFrom('linkedin', handle, signal)
