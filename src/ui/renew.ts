const RENEWED = 'posted2026:renewed'
const UNFINISHED = 'posted2026:unfinished'
const PATIENCE = 60_000

// Every update replaces the files of the site. A page opened before it asks for files that are gone, and only a reload brings the new ones.
const isOld = async (): Promise<boolean> => {
  const entry = document.querySelector('script[type="module"][src]')?.getAttribute('src')
  const page = await fetch('/', { cache: 'no-store' }).then(
    (response) => (response.ok ? response.text() : ''),
    () => '',
  )
  return Boolean(entry) && page.includes('id="root"') && !page.includes(`src="${entry}"`)
}

export const renew = async (wanted: () => boolean): Promise<boolean> => {
  if (!(await isOld()) || !wanted()) return false
  try {
    if (Date.now() - Number(sessionStorage.getItem(RENEWED)) < PATIENCE) return false
    sessionStorage.setItem(RENEWED, String(Date.now()))
    sessionStorage.setItem(UNFINISHED, 'yes')
  } catch {
    return false
  }
  location.reload()
  return true
}

export const takeUnfinished = (): boolean => {
  try {
    const unfinished = sessionStorage.getItem(UNFINISHED) !== null
    sessionStorage.removeItem(UNFINISHED)
    return unfinished
  } catch {
    return false
  }
}
