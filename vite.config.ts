import { Readable } from 'node:stream'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { STORY_ID } from './src/project.ts'

const POLICY = [
  "default-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  "connect-src 'self' https://unavatar.io",
  "form-action 'none'",
  "base-uri 'none'",
  "object-src 'none'",
].join('; ')

const sealed: Plugin = {
  name: 'sealed',
  apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: POLICY }, injectTo: 'head-prepend' }],
}

const SITE = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'posted2026.vercel.app'}`

const addressed: Plugin = {
  name: 'addressed',
  transformIndexHtml: (html) => html.replaceAll('https://posted2026.example', SITE),
}

type Handlers = Record<string, ((request: Request) => Promise<Response>) | undefined>

const api: Plugin = {
  name: 'api',
  apply: 'serve',
  configureServer(server) {
    Object.assign(process.env, loadEnv('development', process.cwd(), ''))
    server.middlewares.use(async (incoming, outgoing, next) => {
      const url = new URL(incoming.url ?? '/', `http://${incoming.headers.host}`)
      const id = url.pathname.slice(1)
      if (STORY_ID.test(id)) url.href = new URL(`/api/page?id=${id}`, url).href
      const name = /^\/api\/([a-z]+)$/.exec(url.pathname)?.[1]
      if (!name) return next()
      try {
        const handlers = (await server.ssrLoadModule(`/api/${name}.ts`)) as Handlers
        const method = incoming.method ?? 'GET'
        const handler = handlers[method]
        if (!handler) return void outgoing.writeHead(405).end()
        const hasBody = method !== 'GET' && method !== 'HEAD'
        const headers = new Headers(Object.entries(incoming.headers).map(([key, value]): [string, string] => [key, String(value)]))
        const response = await handler(new Request(url, { method, headers, ...(hasBody ? { body: Readable.toWeb(incoming) as ReadableStream, duplex: 'half' } : {}) } as RequestInit))
        outgoing.writeHead(response.status, Object.fromEntries(response.headers))
        outgoing.end(Buffer.from(await response.arrayBuffer()))
      } catch (error) {
        next(error)
      }
    })
  },
}

export default defineConfig({ plugins: [react(), addressed, sealed, api], worker: { format: 'es' } })
