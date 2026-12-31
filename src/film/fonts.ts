import { FAMILY, forgetMeasures } from './pen'

const SOURCE = '/fonts/geist.woff2'

const fontSet = (): FontFaceSet => (typeof document === 'undefined' ? (globalThis as unknown as { fonts: FontFaceSet }).fonts : document.fonts)

let loading: Promise<void> | null = null

const load = async () => {
  const face = new FontFace(FAMILY, `url(${new URL(SOURCE, globalThis.location.origin).href})`, { weight: '100 900' })
  fontSet().add(await face.load())
  forgetMeasures()
}

export const fontsReady = (): Promise<void> => {
  loading ??= load().catch((error: unknown) => {
    loading = null
    throw error
  })
  return loading
}
