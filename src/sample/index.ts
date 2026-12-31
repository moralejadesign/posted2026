import type { Locale } from '../story/locale'
import { parseStory, type Story } from '../story/schema'
import data from './story.json'

const WORDS: Record<Locale, { headline: string; posts: string[] }> = {
  es: { headline: 'Fundadora de Moraleja', posts: ['Cómo elijo una tipografía', 'Tres ideas para un logo sencillo', 'Notas de mi cuaderno de bocetos', 'Cinco paletas para empezar', 'El espacio en blanco también diseña'] },
  en: { headline: 'Founder of Moraleja', posts: ['How I choose a typeface', 'Three ideas for a simple logo', 'Notes from my sketchbook', 'Five palettes to start with', 'White space is design too'] },
  pt: { headline: 'Fundadora da Moraleja', posts: ['Como eu escolho uma tipografia', 'Três ideias para um logo simples', 'Notas do meu caderno de esboços', 'Cinco paletas para começar', 'O espaço em branco também é design'] },
}

const SAMPLE = parseStory(data)

export const SAMPLE_PHOTO = '/sample/alejandra.jpg'

export const sampleStory = (locale: Locale, region: string): Story | null => {
  if (!SAMPLE) return null
  const { headline, posts } = WORDS[locale]
  return {
    ...SAMPLE,
    locale,
    region,
    person: { ...SAMPLE.person, headline },
    wrapped: { ...SAMPLE.wrapped, posts: SAMPLE.wrapped.posts.map((post, index) => ({ ...post, title: posts[index] ?? post.title })) },
  }
}
