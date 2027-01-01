import { fontsReady } from '../film/fonts'
import type { Film } from '../film/film'
import { encodeFilm } from './encode'
import { reasonOf } from './trouble'
import { Unsupported } from './unsupported'

export type Order = { network: Film['network']; reel: Film['reel']; face: ImageBitmap; soundtrack: Blob }
export type Reply = { type: 'progress'; done: number } | { type: 'done'; video: ArrayBuffer } | { type: 'failed'; unsupported: boolean; reason: string }

const reply = (message: Reply, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(message, transfer)

self.onmessage = async ({ data }: MessageEvent<Order>) => {
  try {
    await fontsReady()
    const portrait = { image: data.face, size: data.face.width }
    const video = await encodeFilm({ network: data.network, reel: data.reel, portrait } as Film, data.soundtrack, (done) => reply({ type: 'progress', done }), new AbortController().signal)
    reply({ type: 'done', video }, [video])
  } catch (error) {
    reply({ type: 'failed', unsupported: error instanceof Unsupported, reason: reasonOf(error) })
  }
}
