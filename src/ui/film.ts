import { useEffect, useMemo, useState } from 'react'
import { COPY } from '../copy'
import { buildReel, initialsOf } from '../film/build'
import type { Film } from '../film/film'
import { fontsReady } from '../film/fonts'
import { monogram, type Portrait } from '../film/scenes/intro'
import { createFormat } from '../story/format'
import type { Story } from '../story/schema'

const useFonts = () => {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let live = true
    fontsReady()
      .catch((error: unknown) => console.error(error))
      .finally(() => live && setReady(true))
    return () => void (live = false)
  }, [])
  return ready
}

type Loaded = { url: string; portrait: Portrait | null }

const useFace = (url: string | null): Loaded | null => {
  const [face, setFace] = useState<Loaded | null>(null)
  useEffect(() => {
    if (!url) return
    let live = true
    const image = new Image()
    image.src = url
    image
      .decode()
      .then(() => live && setFace({ url, portrait: { image, size: Math.min(image.naturalWidth, image.naturalHeight) } }))
      .catch(() => live && setFace({ url, portrait: null }))
    return () => void (live = false)
  }, [url])
  return face
}

export const useFilm = (story: Story | null, photo: string | null): Film | null => {
  const ready = useFonts()
  const face = useFace(photo)
  const name = story?.person.name ?? ''
  const initials = useMemo(() => (ready ? monogram(initialsOf(name)) : null), [ready, name])
  const reel = useMemo(() => (ready && story ? buildReel(story, COPY[story.locale].film, createFormat(story.region)) : null), [ready, story])
  const waiting = photo !== null && face === null
  const portrait = (photo ? face?.portrait : null) ?? initials
  return useMemo(() => (reel && portrait && !waiting ? { reel, portrait } : null), [reel, portrait, waiting])
}
