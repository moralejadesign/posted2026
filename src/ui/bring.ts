import { useEffect, useEffectEvent, useState } from 'react'

const TYPES = { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] }
export const ACCEPT = `.xlsx,.xls,.csv,${Object.keys(TYPES).join()}`

type Picker = (options: object) => Promise<{ getFile: () => Promise<File> }[]>

const holdsFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') === true

export const useBring = (take: (file: File) => void) => {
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
      const file = event.dataTransfer?.files[0]
      if (file) bring(file)
    }
    const paste = (event: ClipboardEvent) => {
      const file = event.clipboardData?.files[0]
      if (!file) return
      event.preventDefault()
      bring(file)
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

const throughInput = (accept: string) =>
  new Promise<File | null>((resolve) => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept, hidden: true })
    const done = (file: File | null) => {
      input.remove()
      resolve(file)
    }
    input.addEventListener('change', () => done(input.files?.[0] ?? null))
    input.addEventListener('cancel', () => done(null))
    document.body.append(input)
    input.click()
  })

export const pickExport = async (): Promise<File | null> => {
  const picker = (window as { showOpenFilePicker?: Picker }).showOpenFilePicker
  if (!picker) return throughInput(ACCEPT)
  try {
    const [handle] = await picker.call(window, { id: 'linkedin-export', startIn: 'downloads', types: [{ description: 'LinkedIn', accept: { ...TYPES, 'text/csv': ['.csv'] } }] })
    return handle ? await handle.getFile() : null
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return null
    return throughInput(ACCEPT)
  }
}

export const pickPhoto = () => throughInput('image/*')
