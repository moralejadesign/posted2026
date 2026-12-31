const DAY = 86_400_000
const MONDAY = Date.UTC(2024, 0, 1)

export type Format = ReturnType<typeof createFormat>

export const capitalised = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1)

export const createFormat = (region: string) => {
  const dates = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(region, { timeZone: 'UTC', ...options })
  const day = dates({ month: 'long', day: 'numeric' })
  const shortDay = dates({ month: 'short', day: 'numeric' })
  const month = dates({ month: 'long' })
  const weekday = dates({ weekday: 'long' })
  const number = new Intl.NumberFormat(region, { useGrouping: 'always', maximumFractionDigits: 0 } as Intl.NumberFormatOptions)
  const decimal = new Intl.NumberFormat(region, { maximumFractionDigits: 1 })

  return {
    day: (at: number) => day.format(new Date(at)),
    dayOfYear: (year: number, index: number) => day.format(new Date(Date.UTC(year, 0, 1) + index * DAY)),
    shortDayOfYear: (year: number, index: number) => shortDay.format(new Date(Date.UTC(year, 0, 1) + index * DAY)),
    month: (index: number) => capitalised(month.format(new Date(Date.UTC(2024, index, 1)))),
    weekday: (index: number) => capitalised(weekday.format(new Date(MONDAY + index * DAY)).replace(/-feira$/, '')),
    count: (value: number) => number.format(Math.round(value)),
    share: (value: number) => (value > 0 && value < 0.005 ? '<1%' : `${Math.round(value * 100)}%`),
    rate: (value: number) => `${decimal.format(value * 100)}%`,
    ratio: (value: number) => decimal.format(value),
  }
}
