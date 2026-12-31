import type { Locale } from '../story/locale'
import { parseStory, type Network, type Story } from '../story/schema'
import data from './story.json'
import dataX from './x.json'

const WORDS_X: Record<Locale, string[]> = {
  es: ['Cómo elijo una tipografía en cinco minutos', 'Tres ideas para un logo sencillo', 'Notas de mi cuaderno de bocetos', 'Cinco paletas para empezar', 'El espacio en blanco también diseña'],
  en: ['How I choose a typeface in five minutes', 'Three ideas for a simple logo', 'Notes from my sketchbook', 'Five palettes to start with', 'White space is design too'],
  pt: ['Como eu escolho uma tipografia em cinco minutos', 'Três ideias para um logo simples', 'Notas do meu caderno de esboços', 'Cinco paletas para começar', 'O espaço em branco também é design'],
}

const WORDS: Record<Locale, { headline: string; posts: string[] }> = {
  es: { headline: 'Fundadora de Moraleja', posts: ['Cómo elijo una tipografía', 'Tres ideas para un logo sencillo', 'Notas de mi cuaderno de bocetos', 'Cinco paletas para empezar', 'El espacio en blanco también diseña'] },
  en: { headline: 'Founder of Moraleja', posts: ['How I choose a typeface', 'Three ideas for a simple logo', 'Notes from my sketchbook', 'Five palettes to start with', 'White space is design too'] },
  pt: { headline: 'Fundadora da Moraleja', posts: ['Como eu escolho uma tipografia', 'Três ideias para um logo simples', 'Notas do meu caderno de esboços', 'Cinco paletas para começar', 'O espaço em branco também é design'] },
}

const SAMPLES = { linkedin: parseStory(data), x: parseStory(dataX) }

export const SAMPLE_PHOTO = '/sample/alejandra.jpg'

const titled = <T extends { title: string }>(posts: T[], titles: string[]) => posts.map((post, index) => ({ ...post, title: titles[index] ?? post.title }))

export const sampleStory = (network: Network, locale: Locale, region: string): Story | null => {
  const sample = SAMPLES[network]
  if (!sample) return null
  if (sample.network === 'x') return { ...sample, locale, region, wrapped: { ...sample.wrapped, posts: titled(sample.wrapped.posts, WORDS_X[locale]) } }
  const { headline, posts } = WORDS[locale]
  return { ...sample, locale, region, person: { ...sample.person, headline }, wrapped: { ...sample.wrapped, posts: titled(sample.wrapped.posts, posts) } }
}
