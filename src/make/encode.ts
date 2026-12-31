import { ALL_FORMATS, BlobSource, BufferTarget, CanvasSource, EncodedAudioPacketSource, EncodedPacketSink, getFirstEncodableVideoCodec, Input, Mp4OutputFormat, Output, Quality, type VideoCodec } from 'mediabunny'
import { paintCover } from '../film/cover'
import { paintFilm, type Film } from '../film/film'
import { contextOf, S, surface, type Surface } from '../film/pen'
import { DURATION, FPS } from '../film/time'
import { Unsupported } from './unsupported'

export type Progress = (done: number) => void

const CODECS: VideoCodec[] = ['avc', 'hevc', 'vp9', 'av1']
const QUALITY = new Quality({ bitrate: 8_000_000 })
const SHUTTER = 0.5
const BLUR = 8
const BLUR_SLOW = 3
const TRIAL = [300, 700, 1300]
const TRIAL_LIMIT = 12
const TELL_EVERY = 12

export const encodableCodec = async (): Promise<VideoCodec | null> => {
  if (typeof VideoEncoder === 'undefined') return null
  return getFirstEncodableVideoCodec(CODECS, { width: S, height: S, quality: QUALITY })
}

const copyAudio = async (track: EncodedAudioPacketSource, soundtrack: Blob) => {
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(soundtrack) })
  const audio = await input.getPrimaryAudioTrack()
  const decoderConfig = await audio?.getDecoderConfig()
  if (!audio || !decoderConfig) throw new Error('Unreadable soundtrack')
  let first = true
  for await (const packet of new EncodedPacketSink(audio).packets()) {
    if (packet.timestamp >= DURATION / FPS) break
    await track.add(packet, first ? { decoderConfig } : undefined)
    first = false
  }
  track.close()
}

// Chrome's hardware encoder reports full range for standard-range frames; without this the container contradicts the stream and players show the video too dark.
export const trustStream = (_: unknown, meta: EncodedVideoChunkMetadata | undefined) => {
  if (meta?.decoderConfig) delete meta.decoderConfig.colorSpace
}

const samplesFor = (film: Film, moment: Surface): number => {
  const ctx = contextOf(moment)
  const from = performance.now()
  for (const t of TRIAL) paintFilm(ctx, film, t, 1)
  ctx.getImageData(0, 0, 1, 1)
  return (performance.now() - from) / TRIAL.length > TRIAL_LIMIT ? BLUR_SLOW : BLUR
}

export const encodeFilm = async (film: Film, soundtrack: Blob, tell: Progress, signal: AbortSignal): Promise<ArrayBuffer> => {
  const codec = await encodableCodec()
  if (!codec) throw new Unsupported()
  const canvas = surface(S, S)
  const canvasContext = contextOf(canvas)
  const moment = surface(S, S)
  const momentContext = contextOf(moment)
  const samples = samplesFor(film, moment)
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() })
  const video = new CanvasSource(canvas, { codec, quality: QUALITY, latencyMode: 'quality', onEncodedPacket: trustStream })
  const audio = new EncodedAudioPacketSource('aac')
  output.addVideoTrack(video, { frameRate: FPS })
  output.addAudioTrack(audio)
  try {
    await output.start()
    await copyAudio(audio, soundtrack)
    for (let frame = 0; frame < DURATION; frame++) {
      signal.throwIfAborted()
      canvasContext.globalAlpha = 1
      // Feeds and galleries often use the first frame as the thumbnail, and the film itself opens on black. The key frame after it leaves no trace of the cover.
      if (frame === 0) paintCover(canvasContext, film, 1)
      else
        for (let sample = 0; sample < samples; sample++) {
          paintFilm(momentContext, film, frame + (sample / samples) * SHUTTER, 1)
          canvasContext.globalAlpha = 1 / (sample + 1)
          canvasContext.drawImage(moment, 0, 0)
        }
      await video.add(frame / FPS, 1 / FPS, frame === 1 ? { keyFrame: true } : undefined)
      if (frame % TELL_EVERY === 0) tell(frame / DURATION)
    }
    video.close()
    await output.finalize()
  } catch (error) {
    if (output.state !== 'finalized' && output.state !== 'canceled') await output.cancel().catch(() => undefined)
    throw error
  }
  const { buffer } = output.target
  if (!buffer) throw new Error('Empty video')
  tell(1)
  return buffer
}
