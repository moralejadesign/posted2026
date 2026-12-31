import { useEffect, useEffectEvent, useState } from 'react'
import type { Network } from '../story/schema'

const TYPES = { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] }
const ACCEPT: Record<Network, string> = { linkedin: `.xlsx,.xls,.csv,${Object.keys(TYPES).join()}`, x: '.csv,text/csv' }

type Picker = (options: object) => Promise<{ getFile: () => Promise<File> }[]>

const holdsFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') === true

export const useBring = (take: (files: File[]) => void) => {
  const [over, setOver] = useState(false)
  const bring = useEffectEvent(take)
  useEffect(() => {
    let depth = 0
    const set = (value: number) => {
      depth = Math.max(0, value)
      setOver(depth > 0)
    }
    const enter = (event: DragEvent) => holdsFiles(event) && set(depth + 1)
    const leave = (event: DragEvent) => holdsFiles(event) && set(event.relatedTarget === null ? 0 : depth - 1)
    const hover = (event: DragEvent) => holdsFiles(event) && event.preventDefault()
    const drop = (event: DragEvent) => {
      if (!holdsFiles(event)) return
      event.preventDefault()
      set(0)
      const files = [...(event.dataTransfer?.files ?? [])]
      if (files.length > 0) bring(files)
    }
    const paste = (event: ClipboardEvent) => {
      const files = [...(event.clipboardData?.files ?? [])]
      if (files.length === 0) return
      event.preventDefault()
      bring(files)
    }
    window.addEventListener('dragenter', enter)
    window.addEventListener('dragleave', leave)
    window.addEventListener('dragover', hover)
    window.addEventListener('drop', drop)
    window.addEventListener('paste', paste)
    return () => {
      window.removeEventListener('dragenter', enter)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('dragover', hover)
      window.removeEventListener('drop', drop)
      window.removeEventListener('paste', paste)
    }
  }, [])
  return over
}

const throughInput = (accept: string, multiple = false) =>
  new Promise<File[]>((resolve) => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept, multiple, hidden: true })
    const done = (files: File[]) => {
      input.remove()
      resolve(files)
    }
    input.addEventListener('change', () => done([...(input.files ?? [])]))
    input.addEventListener('cancel', () => done([]))
    document.body.append(input)
    input.click()
  })

export const pickExport = async (network: Network): Promise<File[]> => {
  const both = network === 'x'
  const picker = (window as { showOpenFilePicker?: Picker }).showOpenFilePicker
  if (!picker) return throughInput(ACCEPT[network], both)
  try {
    const accept = both ? { 'text/csv': ['.csv'] } : { ...TYPES, 'text/csv': ['.csv'] }
    const handles = await picker.call(window, { id: `${network}-export`, startIn: 'downloads', multiple: both, types: [{ description: both ? 'X' : 'LinkedIn', accept }] })
    return await Promise.all(handles.map((handle) => handle.getFile()))
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return []
    return throughInput(ACCEPT[network], both)
  }
}

export const pickPhoto = async () => (await throughInput('image/*'))[0] ?? null
