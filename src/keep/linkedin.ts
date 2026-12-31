const PROFILE = /(?:^|[/.])linkedin\.com\/(?:mwlite\/)?in\/([^/?#\s]+)/i
const HANDLE = /^[\p{L}\p{N}][\p{L}\p{M}\p{N}-]{2,99}$/u
const PHOTOS = 'https://unavatar.io/linkedin/'
const TIMEOUT = 12_000
const LARGEST = 5_000_000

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

export const linkedinPhoto = async (handle: string, signal: AbortSignal): Promise<Blob> => {
  const response = await fetch(`${PHOTOS}${encodeURIComponent(handle)}?fallback=false`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT)]),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  })
  const photo = response.ok ? await response.blob() : null
  if (!photo || !photo.type.startsWith('image/') || photo.size > LARGEST) throw new Error(`No photo: ${response.status}`)
  return photo
}
