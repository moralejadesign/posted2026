import type { Film } from '../film/film'
import { SOUNDTRACK } from '../project'
import { encodeFilm, type Progress } from './encode'
import { Unsupported } from './unsupported'
import type { Order, Reply } from './worker'

class WorkerFailed extends Error {}

const inWorker = async (film: Film, soundtrack: Blob, tell: Progress, signal: AbortSignal): Promise<ArrayBuffer> => {
  const face = await createImageBitmap(film.portrait.image as ImageBitmapSource)
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  try {
    return await new Promise<ArrayBuffer>((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true })
      worker.onerror = ({ message }) => reject(new WorkerFailed(message))
      worker.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (data.type === 'progress') tell(data.done)
        if (data.type === 'done') resolve(data.video)
        if (data.type === 'failed') reject(data.unsupported ? new Unsupported() : new WorkerFailed(data.reason))
      }
      worker.postMessage({ network: film.network, reel: film.reel, face, soundtrack } satisfies Order, [face])
    })
  } finally {
    worker.terminate()
  }
}

export const makeVideo = async (film: Film, tell: Progress, signal: AbortSignal, warn?: (error: unknown) => void): Promise<Blob> => {
  const response = await fetch(SOUNDTRACK[film.network], { signal })
  if (!response.ok) throw new Error('Soundtrack unavailable')
  const soundtrack = await response.blob()
  const video = await inWorker(film, soundtrack, tell, signal).catch((error: unknown) => {
    signal.throwIfAborted()
    if (!(error instanceof WorkerFailed) && !(error instanceof Unsupported)) throw error
    warn?.(error)
    return encodeFilm(film, soundtrack, tell, signal)
  })
  return new Blob([video], { type: 'video/mp4' })
}
