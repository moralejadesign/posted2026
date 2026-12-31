import type { Copy } from '../copy/types'
import type { Format } from '../story/format'
import type { Story } from '../story/schema'
import { buildReel } from './build'
import { buildDots } from './dots/build'
import type { DotsFilm } from './dots/film'
import type { LinesFilm } from './film'

export type Told = Omit<LinesFilm, 'portrait'> | Omit<DotsFilm, 'portrait'>

export const tell = (story: Story, copy: Copy, format: Format): Told =>
  story.network === 'x' ? { network: 'x', reel: buildDots(story, copy, format) } : { network: 'linkedin', reel: buildReel(story, copy.film, format) }
