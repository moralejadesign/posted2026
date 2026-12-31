const TIMEOUT = 12_000
const LARGEST = 5_000_000

export const photoFrom = async (place: 'linkedin' | 'x', handle: string, signal: AbortSignal): Promise<Blob> => {
  const response = await fetch(`https://unavatar.io/${place}/${encodeURIComponent(handle)}?fallback=false`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT)]),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  })
  const photo = response.ok ? await response.blob() : null
  if (!photo || !photo.type.startsWith('image/') || photo.size > LARGEST) throw new Error(`No photo: ${response.status}`)
  return photo
}
