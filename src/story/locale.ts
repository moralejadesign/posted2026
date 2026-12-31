export const LOCALES = ['es', 'en', 'pt'] as const

export type Locale = (typeof LOCALES)[number]

export const LOCALE_NAMES: Record<Locale, string> = { es: 'Español', en: 'English', pt: 'Português' }

const REGION: Record<Locale, string> = { en: 'en-US', es: 'es', pt: 'pt-BR' }
const TAG = /^[a-z]{2}(?:-[A-Za-z0-9]{2,8}){0,2}$/

export const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale)

const base = (tag: string) => tag.toLowerCase().split('-')[0]

export const localeFrom = (asked: string | null | undefined, tags: readonly string[]): Locale => {
  const wanted = asked?.toLowerCase()
  if (isLocale(wanted)) return wanted
  return tags.map(base).find(isLocale) ?? 'en'
}

export const regionFrom = (locale: Locale, tags: readonly string[]): string =>
  tags.find((tag) => base(tag) === locale && tag.includes('-') && TAG.test(tag)) ?? REGION[locale]

export const safeRegion = (locale: Locale, region: unknown): string =>
  typeof region === 'string' && TAG.test(region) && base(region) === locale ? region : REGION[locale]
