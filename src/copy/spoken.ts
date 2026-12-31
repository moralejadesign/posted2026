import type { Network } from '../story/schema.js'
import type { Copy } from './types.js'

// Both networks share the same screens; only the words that name the network change.
export const wordsFor = ({ ui, x }: Copy, network: Network): Copy['ui'] =>
  network === 'linkedin'
    ? ui
    : {
        ...ui,
        headline: x.headline,
        haveFile: x.haveFile,
        phone: { ...ui.phone, body: x.phone.body, app: '' },
        problems: { ...ui.problems, ...x.problems },
        short: x.short,
        studio: { ...ui.studio, ...x.studio },
        share: { ...ui.share, consent: x.consent },
        visitor: { ...ui.visitor, title: (name, year) => (name ? ui.visitor.title(name, year) : x.visitor) },
        faq: { ...ui.faq, items: x.faq },
      }

export const metaFor = ({ meta, x }: Copy, network: Network): Copy['meta'] => (network === 'linkedin' ? meta : x.meta)
