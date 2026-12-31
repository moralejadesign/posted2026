import { idFrom } from '../server/http.js'
import { readStory, type Stored } from '../server/stories.js'
import { COPY } from '../src/copy/index.js'
import { metaFor } from '../src/copy/spoken.js'
import { NAME } from '../src/project.js'

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

const escaped = (text: string) => text.replace(/[&<>"']/g, (character) => ENTITIES[character] ?? character)

const withContent = (html: string, selector: string, value: string) =>
  html.replace(new RegExp(`(<meta (?:property|name)="${selector}" content=")[^"]*(")`), (_, before: string, after: string) => `${before}${escaped(value)}${after}`)

const personalised = (html: string, origin: string, id: string, { story, version }: Stored): string => {
  const meta = metaFor(COPY[story.locale], story.network)
  const title = meta.title(story.person.name, story.wrapped.year)
  const image = `${origin}/api/og?id=${id}&v=${version}`
  const tags: [string, string][] = [
    ['og:title', title],
    ['og:description', meta.description],
    ['description', meta.description],
    ['og:url', `${origin}/${id}`],
    ['og:image', image],
    ['og:image:alt', title],
    ['twitter:image', image],
  ]
  return tags
    .reduce((page, [selector, value]) => withContent(page, selector, value), html)
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escaped(`${title} · ${NAME}`)}</title>`)
    .replace(/<html lang="[^"]*"/, `<html lang="${story.locale}"`)
}

export async function GET(request: Request): Promise<Response> {
  const { origin } = new URL(request.url)
  const shell = await (await fetch(new URL('/index.html', origin))).text()
  const id = idFrom(request)
  const stored = id ? await readStory(id).catch(() => null) : null
  const html = stored && id ? personalised(shell, origin, id, stored) : shell
  return new Response(html.replace('</head>', '<meta name="robots" content="noindex" /></head>'), {
    status: stored ? 200 : 404,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': stored ? 'public, max-age=0, s-maxage=60' : 'no-store' },
  })
}
