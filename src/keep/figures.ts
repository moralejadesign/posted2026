import { figuresOf, type LinkedInStory } from '../story/schema'
import { read, write } from './store'

const CHOICE = 'posted2026:figures'
const SENT = 'posted2026:figures-sent'
const NO = 'no'

export const savesFigures = () => read(CHOICE) !== NO

export const chooseFigures = (yes: boolean) => write(CHOICE, yes ? null : NO)

export const sendFigures = async (story: LinkedInStory): Promise<void> => {
  const body = JSON.stringify(figuresOf(story))
  if (read(SENT) === body) return
  const response = await fetch('/api/figures', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => null)
  if (response?.ok) write(SENT, body)
}
