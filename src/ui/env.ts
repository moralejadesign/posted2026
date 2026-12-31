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

export const onApple = () => /iP(?:hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export const canSend = (file: File) => navigator.canShare?.({ files: [file] }) === true

export const send = (file: File, text?: string) => navigator.share({ files: [file], ...(text ? { text } : {}) }).catch(() => undefined)

export const save = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob)
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

// On an iPhone or iPad a download goes to Files; only the share menu can put it in Photos.
export const keepFile = (file: File) => (onApple() && canSend(file) ? void send(file) : save(file, file.name))

export const keepImage = (canvas: HTMLCanvasElement, name: string) => canvas.toBlob((blob) => blob && keepFile(new File([blob], name, { type: 'image/png' })), 'image/png')
