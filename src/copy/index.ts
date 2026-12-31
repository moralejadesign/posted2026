import type { Locale } from '../story/locale.js'
import { en } from './en.js'
import { es } from './es.js'
import { pt } from './pt.js'
import type { Copy } from './types.js'

export const COPY: Record<Locale, Copy> = { es, en, pt }
