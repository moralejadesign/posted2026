import { describe, expect, it } from 'vitest'
import { parseSheets } from '../src/export/analytics'
import { handleFrom, nameFrom } from '../src/keep/linkedin'
import { isSame } from '../src/keep/store'
import { LOCALES } from '../src/story/locale'
import { parseStory } from '../src/story/schema'
import { sampleStory } from '../src/sample'
import { FILE, sheetsOf } from './fixtures'

describe('profile links', () => {
  it('finds the person in any way of writing the link', () => {
    for (const text of ['https://www.linkedin.com/in/jane-doe/', 'linkedin.com/in/jane-doe', ' https://co.linkedin.com/in/Jane-Doe?trk=public_profile ', 'https://www.linkedin.com/in/jane-doe/details/experience/', 'http://linkedin.com/mwlite/in/jane-doe#top', '@jane-doe', 'jane-doe'])
      expect(handleFrom(text)).toBe('jane-doe')
    expect(handleFrom('https://www.linkedin.com/in/jos%C3%A9-p%C3%A9rez/')).toBe('josé-pérez')
  })

  it('refuses anything that is not a person', () => {
    for (const text of ['', '   ', 'https://www.linkedin.com/company/acme/', 'https://www.linkedin.com/in/me/', 'https://www.linkedin.com/feed/', 'https://example.com/in/jane-doe', 'https://notlinkedin.com/in/jane-doe', 'https://www.linkedin.com/in/..%2F..%2Fx', 'Jane Doe', '%E0%A4%A'])
      expect(handleFrom(text), text).toBeNull()
  })

  it('only guesses a name when the link spells it out', () => {
    expect(nameFrom('jane-doe-1a2b3c')).toBe('Jane Doe')
    expect(nameFrom('josé-pérez')).toBe('José Pérez')
    expect(nameFrom('janedoe')).toBe('')
    expect(nameFrom('jane-1234')).toBe('')
  })
})

describe('sample', () => {
  it('is a valid fictional story in every language', () => {
    for (const locale of LOCALES) {
      const story = sampleStory('linkedin', locale, locale === 'en' ? 'en-US' : locale === 'pt' ? 'pt-BR' : 'es')
      expect(story?.person.name).toBe('Alejandra Morales')
      expect(parseStory(story)).toEqual(story)
      expect(new Set(story?.wrapped.posts.map(({ title }) => title)).size).toBe(5)
    }
  })
})

describe('the username in the file', () => {
  const linked = (...handles: string[]) => [...sheetsOf({ posts: 0 }).filter((_, index) => index < 2), handles.map((handle, index) => [`https://www.linkedin.com/posts/${handle}_hola-share-7400000000000000${index}-abCd`])]

  it('comes from the post links', () => {
    expect(parseSheets(sheetsOf(), FILE).handle).toBe('ana')
    expect(parseSheets(linked('jos%C3%A9-p%C3%A9rez'), FILE).handle).toBe('josé-pérez')
    expect(parseSheets(linked('jane-doe', 'someone-else', 'jane-doe'), FILE).handle).toBe('jane-doe')
    expect(parseSheets(linked(), FILE).handle).toBeNull()
  })

  it('tells people apart, even with the same name', () => {
    const kept = { source: 'Ana Ruiz', handle: 'ana-1' }
    expect(isSame(kept, { name: 'Ana R.', handle: 'ana-1' })).toBe(true)
    expect(isSame(kept, { name: 'Ana Ruiz', handle: 'ana-2' })).toBe(false)
    expect(isSame(kept, { name: 'Ana Ruiz', handle: null })).toBe(true)
    expect(isSame({ source: '', handle: null }, { name: '', handle: null })).toBe(false)
  })
})
