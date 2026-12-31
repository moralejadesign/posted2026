import { useSyncExternalStore } from 'react'

const watch = (query: string) => {
  const media = window.matchMedia(query)
  const subscribe = (tell: () => void) => {
    media.addEventListener('change', tell)
    return () => media.removeEventListener('change', tell)
  }
  return () => useSyncExternalStore(subscribe, () => media.matches)
}

export const useCalm = watch('(prefers-reduced-motion: reduce)')
export const usePhone = watch('(hover: none) and (pointer: coarse) and (max-width: 900px)')

const onHash = (tell: () => void) => {
  window.addEventListener('hashchange', tell)
  return () => window.removeEventListener('hashchange', tell)
}

export type View = 'home' | 'guide' | 'video'

const viewNow = (): View => (location.hash === '#guide' ? 'guide' : location.hash === '#video' ? 'video' : 'home')

export const useView = () => useSyncExternalStore(onHash, viewNow)

export const goTo = (view: View) => {
  if (viewNow() === view) return
  if (view === 'home') {
    history.pushState(null, '', location.pathname + location.search)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  } else location.hash = view
  window.scrollTo(0, 0)
}

export const canFloat = () => typeof document !== 'undefined' && document.pictureInPictureEnabled === true && 'requestPictureInPicture' in HTMLVideoElement.prototype

export const copyText = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export const save = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob)
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
