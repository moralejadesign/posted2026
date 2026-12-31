import { ARCHETYPES, type ArchetypeId, type Traits } from './types.js'

const CEILING = 3

const SCORES: Record<ArchetypeId, (traits: Traits) => number> = {
  hit: (traits) => traits.topShare / 0.12,
  steady: (traits) => traits.floor / 0.7,
  climber: (traits) => traits.climb / 3,
  talker: (traits) => traits.rate / 0.03,
  magnet: (traits) => traits.growth / 0.8,
}

export const archetypeOf = (traits: Traits): ArchetypeId => {
  const score = (id: ArchetypeId) => Math.min(CEILING, SCORES[id](traits))
  return ARCHETYPES.reduce((best, candidate) => (score(candidate) > score(best) ? candidate : best))
}
