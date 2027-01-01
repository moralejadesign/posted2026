import { cleanText, NETWORKS, type Network } from '../story/schema.js'

export const STEPS = ['page', 'worker', 'quiet', 'video', 'unsupported'] as const

export type Step = (typeof STEPS)[number]
export type Trouble = { network: Network; step: Step; percent: number; reason: string }

const REASON = 160

export const reasonOf = (error: unknown) => (error instanceof Error ? `${error.name}: ${error.message}` : String(error ?? '')).slice(0, REASON)

export const parseTrouble = (value: Record<string, unknown> | null): Trouble | null => {
  const network = NETWORKS.find((one) => one === value?.network)
  const step = STEPS.find((one) => one === value?.step)
  const { percent, reason } = value ?? {}
  if (!network || !step || typeof percent !== 'number' || !Number.isInteger(percent) || percent < 0 || percent > 100 || typeof reason !== 'string') return null
  return { network, step, percent, reason: cleanText(reason, REASON) }
}
