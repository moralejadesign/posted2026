const SYSTEMS = ['iPhone', 'iPad', 'Android', 'Windows', 'Macintosh', 'Linux']
const BROWSERS: [string, RegExp][] = [
  ['LinkedIn app', /LinkedInApp/],
  ['Instagram app', /Instagram/],
  ['Facebook app', /FBA[NV]/],
  ['X app', /Twitter/],
  ['Edge', /Edg(?:e|A|iOS)?\/(\d+)/],
  ['Opera', /OPR\/(\d+)/],
  ['Samsung', /SamsungBrowser\/(\d+)/],
  ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/],
  ['Chrome', /(?:Chrome|CriOS)\/(\d+)/],
  ['Safari', /Version\/(\d+(?:\.\d+)?).*Safari/],
]

export const deviceOf = (agent: string | null): string => {
  const system = SYSTEMS.find((name) => agent?.includes(name)) ?? 'other'
  const [browser, version] = BROWSERS.flatMap(([name, shape]) => {
    const found = shape.exec(agent ?? '')
    return found ? [[name, found[1]] as const] : []
  })[0] ?? ['other']
  return [system, browser, version].filter(Boolean).join(' ')
}
