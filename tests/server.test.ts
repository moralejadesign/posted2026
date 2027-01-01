import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { deviceOf } from '../server/device'
import { idFrom, jpegFrom, readBody, sameOrigin } from '../server/http'
import { stampOf } from '../src/keep/link'
import { settle } from '../src/keep/photo'
import { parseTrouble, reasonOf } from '../src/make/trouble'
import { STORY_ID } from '../src/project'
import sample from '../src/sample/story.json'
import { figuresOf, parseFigures, parseStory } from '../src/story/schema'
import { slugOf } from '../src/story/slug'

const portrait = readFileSync(new URL('../public/sample/alejandra.jpg', import.meta.url)).toString('base64')
const ask = (url: string, headers: Record<string, string> = {}, body?: string) => new Request(url, { headers, ...(body === undefined ? {} : { method: 'POST', body }) })

describe('requests', () => {
  it('only accepts real story ids', () => {
    expect(idFrom(ask('https://x.co/api/story?id=ana-perez-abcdefghij'))).toBe('ana-perez-abcdefghij')
    for (const id of ['', 'ana', '../etc/passwd', 'ana--perez-abcdefghij', `${'a'.repeat(60)}-abcdefghij`, 'ana-abcdefghi%27']) expect(idFrom(ask(`https://x.co/api/story?id=${id}`))).toBeNull()
  })

  it('rejects writes from other sites', () => {
    expect(sameOrigin(ask('https://x.co/api/story', { host: 'x.co', origin: 'https://x.co' }))).toBe(true)
    expect(sameOrigin(ask('https://x.co/api/story', { host: 'x.co', origin: 'https://evil.co' }))).toBe(false)
    expect(sameOrigin(ask('https://x.co/api/story', { host: 'x.co', origin: 'null' }))).toBe(false)
  })

  it('takes a small jpeg, no photo, and nothing else', () => {
    expect(jpegFrom(portrait)).toBe(portrait)
    expect(jpegFrom(null)).toBeNull()
    for (const value of ['', 'bm90IGEganBlZw==', 42, `${portrait.slice(0, 400)}`, '<svg/>', 'A'.repeat(400_000)]) expect(jpegFrom(value)).toBe('invalid')
  })

  it('ignores bodies that are too large or not an object', async () => {
    expect(await readBody(ask('https://x.co', {}, '{"a":1}'))).toEqual({ a: 1 })
    for (const body of ['', '[1]', 'null', '{', JSON.stringify({ a: 'x'.repeat(400_001) })]) expect(await readBody(ask('https://x.co', {}, body))).toBeNull()
  })
})

describe('links', () => {
  it('makes a readable slug from any name', () => {
    expect(slugOf('Ñandú  Pérez-Gómez')).toBe('nandu-perez-gomez')
    expect(slugOf('李 小龙')).toBe('')
    for (const name of ['Maximiliano Fernández-Etxeberria de la Fuente', 'a', '--x--', 'Ana 🎉']) expect(`${slugOf(name) || 'story'}-abcdefghij`).toMatch(STORY_ID)
  })

  it('knows when a shared link is out of date', () => {
    const story = parseStory(sample)
    if (!story) throw new Error('Invalid sample')
    const renamed = { ...story, person: { ...story.person, name: 'Other' } }
    expect(stampOf({ story, photo: null })).toBe(stampOf({ story: structuredClone(story), photo: null }))
    expect(stampOf({ story, photo: null })).not.toBe(stampOf({ story: renamed, photo: null }))
    expect(stampOf({ story, photo: null })).not.toBe(stampOf({ story, photo: 'x' }))
  })
})

describe('figures', () => {
  const story = parseStory(sample)
  if (story?.network !== 'linkedin') throw new Error('Invalid sample')
  const figures = figuresOf(story)

  it('never carries who you are or what you wrote', () => {
    expect(Object.keys(figures).sort()).toEqual(['followers', 'gained', 'impressions', 'places', 'roles', 'weekday', 'year'])
    const text = JSON.stringify(figures)
    for (const secret of [story.person.name, story.person.headline, ...story.wrapped.posts.map((post) => post.title)]) if (secret) expect(text).not.toContain(secret)
  })

  it('keeps only known fields and refuses anything odd', () => {
    expect(parseFigures(JSON.parse(JSON.stringify(figures)))).toEqual(figures)
    expect(parseFigures({ ...figures, name: 'Ana', photo: 'x' })).toEqual(figures)
    for (const odd of [null, [], {}, { ...figures, year: 1999 }, { ...figures, impressions: 0 }, { ...figures, weekday: 7 }, { ...figures, gained: -1 }, { ...figures, followers: '9' }, { ...figures, places: Array(9).fill({ name: 'x', share: 0.1 }) }, { ...figures, roles: [{ name: 'x', share: 2 }] }])
      expect(parseFigures(odd)).toBeNull()
  })
})

describe('videos that fail', () => {
  const trouble = { network: 'x', step: 'video', percent: 42, reason: 'EncodingError: lost' }

  it('keeps only what helps to find the cause', () => {
    expect(parseTrouble({ ...trouble, name: 'Ana', photo: 'x' })).toEqual(trouble)
    expect(parseTrouble({ ...trouble, reason: `one\ntwo ${'x'.repeat(900)}` })?.reason).toMatch(/^one two x{1,152}$/)
    expect(reasonOf(new TypeError('no'))).toBe('TypeError: no')
  })

  it('refuses anything else', () => {
    for (const odd of [null, {}, { ...trouble, network: 'other' }, { ...trouble, step: 'x' }, { ...trouble, percent: 101 }, { ...trouble, percent: '4' }, { ...trouble, reason: 4 }]) expect(parseTrouble(odd)).toBeNull()
  })

  it('names the device without the whole browser string', () => {
    const on = (rest: string) => deviceOf(`Mozilla/5.0 (${rest}`)
    expect(on('iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1')).toBe('iPhone Safari 27.2')
    expect(on('iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/159.0 Mobile/15E148 Safari/604.1')).toBe('iPhone Chrome 159')
    expect(on('iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22H [LinkedInApp]/9.31')).toBe('iPhone LinkedIn app')
    expect(on('Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0')).toBe('Windows Edge 158')
    expect(deviceOf(null)).toBe('other other')
  })
})

describe('photo crop', () => {
  it('always stays inside the picture', () => {
    for (const [width, height] of [[4000, 3000], [300, 4000], [2, 2]] as const)
      for (const zoom of [0, 1, 2, 9])
        for (const at of [-5, 0, 0.5, 1, 5]) {
          const { side, x, y } = settle({ width, height }, { zoom, x: at, y: at })
          expect(x * width - side / 2).toBeGreaterThanOrEqual(-1e-6)
          expect(y * height - side / 2).toBeGreaterThanOrEqual(-1e-6)
          expect(x * width + side / 2).toBeLessThanOrEqual(width + 1e-6)
          expect(y * height + side / 2).toBeLessThanOrEqual(height + 1e-6)
        }
  })
})
