const END = 0x06054b50
const ENTRY = 0x02014b50
const END_SIZE = 22
const ENTRY_SIZE = 46
const LOCAL_SIZE = 30
const STORED = 0
const DEFLATED = 8

type Entry = { method: number; size: number; offset: number }

const inflate = async (bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())

const directory = (view: DataView<ArrayBuffer>): Map<string, Entry> => {
  let end = view.byteLength - END_SIZE
  while (end >= 0 && view.getUint32(end, true) !== END) end--
  if (end < 0) throw new Error('Not a zip archive')
  const decoder = new TextDecoder()
  const entries = new Map<string, Entry>()
  const total = view.getUint16(end + 10, true)
  let at = view.getUint32(end + 16, true)
  for (let index = 0; index < total && view.getUint32(at, true) === ENTRY; index++) {
    const name = view.getUint16(at + 28, true)
    entries.set(decoder.decode(new Uint8Array(view.buffer, at + ENTRY_SIZE, name)), {
      method: view.getUint16(at + 10, true),
      size: view.getUint32(at + 20, true),
      offset: view.getUint32(at + 42, true),
    })
    at += ENTRY_SIZE + name + view.getUint16(at + 30, true) + view.getUint16(at + 32, true)
  }
  return entries
}

export type Zip = { text: (path: string) => Promise<string | null> }

export const openZip = (buffer: ArrayBuffer): Zip => {
  const view = new DataView(buffer)
  const entries = directory(view)
  return {
    text: async (path) => {
      const entry = entries.get(path)
      if (!entry) return null
      if (entry.method !== STORED && entry.method !== DEFLATED) throw new Error(`Unsupported compression in ${path}`)
      const start = entry.offset + LOCAL_SIZE + view.getUint16(entry.offset + 26, true) + view.getUint16(entry.offset + 28, true)
      const bytes = new Uint8Array(buffer, start, entry.size)
      return new TextDecoder().decode(entry.method === DEFLATED ? await inflate(bytes) : bytes)
    },
  }
}
