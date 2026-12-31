import type { Rows } from '../src/export/workbook'

const DAY = 86_400_000

export type Options = {
  from?: string
  days?: number
  impressions?: (index: number) => number
  engagements?: (index: number) => number
  followers?: ((index: number) => number) | null
  total?: number
  reached?: number
  posts?: number
  places?: [string, string][]
  date?: (at: Date) => string
  kinds?: { location: string; role: string }
}

export const american = (at: Date) => `${at.getUTCMonth() + 1}/${at.getUTCDate()}/${at.getUTCFullYear()}`
export const european = (at: Date) => `${at.getUTCDate()}/${at.getUTCMonth() + 1}/${at.getUTCFullYear()}`
export const serial = (at: Date) => String(Math.round((at.getTime() - Date.UTC(1899, 11, 30)) / DAY))

export const FILE = 'AggregateAnalytics_Ana María Ruiz_2026-01-01_2026-12-30.xlsx'

export const sheetsOf = ({
  from = '2026-01-01',
  days = 364,
  impressions = (index) => 100 + index,
  engagements = (index) => index % 9,
  followers = (index) => index % 5,
  total = 5000,
  reached = 12_345,
  posts = 6,
  places = [['Bogotá D.C. Metropolitan Area', '16%'], ['Lima Metropolitan Area', '7%'], ['Greater Madrid Metropolitan Area', '< 1%']],
  date = american,
  kinds = { location: 'Location', role: 'Job title' },
}: Options = {}): Rows[] => {
  const start = Date.parse(`${from}T00:00:00Z`)
  const dates = Array.from({ length: days }, (_, index) => date(new Date(start + index * DAY)))
  const post = (index: number) => `https://www.linkedin.com/posts/ana_una-publicaci%C3%B3n-sobre-el-tema-${index}-share-74000000000000000${index}-abCd`
  const demographics: Rows = [['Top Demographics', 'Value', 'Percentage'], ...places.map(([name, share]) => [kinds.location, name, share]), [kinds.role, 'Founder', '9%']]
  return [
    [['Overall Performance', `${dates[0]} - ${dates.at(-1)}`], ['Impressions', '1'], ['Members reached', String(reached)]],
    [['Date', 'Impressions', 'Engagements'], ...dates.map((day, index) => [day, String(impressions(index)), String(engagements(index))])],
    [['Post URL', 'Post Publish Date', 'Post type', ...Array.from({ length: 16 }, (_, index) => `Extra ${index}`)], [post(9), dates[0] ?? '', 'Image', ...Array.from({ length: 16 }, () => '1')]],
    [
      ['Maximum of 50 posts available to include in this list'],
      [],
      ['Post URL', 'Post Publish Date', 'Engagements', '', 'Post URL', 'Post Publish Date', 'Impressions'],
      ...Array.from({ length: posts }, (_, index) => [post(index), dates[index] ?? '', '5', '', post(index), dates[index] ?? '', String(9000 - index * 700)]),
    ],
    ...(followers ? [[['Total followers on 12/30/2026', String(total)], [], ['Date', 'New followers'], ...dates.map((day, index) => [day, String(followers(index))])]] : []),
    ...(places.length > 0 ? [demographics, demographics] : []),
  ]
}
