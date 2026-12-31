export type Crop = { zoom: number; x: number; y: number }
export type Source = { image: ImageBitmap; width: number; height: number }

export const START: Crop = { zoom: 1, x: 0.5, y: 0.38 }
export const MOST_ZOOM = 3

const SIDE = 480
const LARGEST = 180_000
const QUALITIES = [0.86, 0.75, 0.6]

const clamp = (value: number, least: number, most: number) => Math.min(most, Math.max(least, value))

export const openPhoto = async (file: Blob): Promise<Source> => {
  const image = await createImageBitmap(file)
  if (image.width < 2 || image.height < 2) throw new Error('Empty photo')
  return { image, width: image.width, height: image.height }
}

export const settle = ({ width, height }: Pick<Source, 'width' | 'height'>, crop: Crop): Crop & { side: number } => {
  const zoom = clamp(crop.zoom, 1, MOST_ZOOM)
  const side = Math.min(width, height) / zoom
  const [halfX, halfY] = [side / 2 / width, side / 2 / height]
  return { zoom, side, x: clamp(crop.x, halfX, 1 - halfX), y: clamp(crop.y, halfY, 1 - halfY) }
}

const toGray = (ctx: CanvasRenderingContext2D) => {
  const picture = ctx.getImageData(0, 0, SIDE, SIDE)
  const { data } = picture
  for (let at = 0; at < data.length; at += 4) {
    const light = 0.2126 * (data[at] ?? 0) + 0.7152 * (data[at + 1] ?? 0) + 0.0722 * (data[at + 2] ?? 0)
    data[at] = data[at + 1] = data[at + 2] = clamp((light - 128) * 1.08 + 128, 0, 255)
  }
  ctx.putImageData(picture, 0, 0)
}

export const cropPhoto = (source: Source, crop: Crop, color: boolean): string => {
  const canvas = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE })
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('No 2d context')
  const { side, x, y } = settle(source, crop)
  ctx.fillStyle = '#ECE9E1'
  ctx.fillRect(0, 0, SIDE, SIDE)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source.image, x * source.width - side / 2, y * source.height - side / 2, side, side, 0, 0, SIDE, SIDE)
  if (!color) toGray(ctx)
  for (const quality of QUALITIES) {
    const url = canvas.toDataURL('image/jpeg', quality)
    if (url.length * 0.75 < LARGEST) return url
  }
  throw new Error('Photo too large')
}
