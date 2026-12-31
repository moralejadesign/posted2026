import { openZip, type Zip } from './zip.js'

export type Rows = string[][]

const BOOK = 'xl/workbook.xml'
const LINKS = 'xl/_rels/workbook.xml.rels'
const STRINGS = 'xl/sharedStrings.xml'
const ABOUT = 'docProps/core.xml'

const parse = (xml: string) => new DOMParser().parseFromString(xml, 'application/xml')

const textOf = (node: Element) => [...node.getElementsByTagName('t')].map((part) => part.textContent ?? '').join('')

const columnOf = (reference: string) =>
  [...reference.replace(/\d+/g, '')].reduce((index, letter) => index * 26 + letter.charCodeAt(0) - 64, 0) - 1

const valueOf = (cell: Element, shared: string[]) => {
  const type = cell.getAttribute('t')
  if (type === 'inlineStr') return textOf(cell)
  const value = cell.getElementsByTagName('v')[0]?.textContent ?? ''
  return type === 's' ? (shared[Number(value)] ?? '') : value
}

const rowsOf = (xml: string, shared: string[]): Rows =>
  [...parse(xml).getElementsByTagName('row')].map((row) => {
    const cells: string[] = []
    for (const cell of row.getElementsByTagName('c')) {
      const reference = cell.getAttribute('r')
      cells[reference ? columnOf(reference) : cells.length] = valueOf(cell, shared).trim()
    }
    return Array.from(cells, (cell) => cell ?? '')
  })

const required = async (zip: Zip, path: string) => {
  const text = await zip.text(path)
  if (text === null) throw new Error(`Missing ${path}`)
  return text
}

const pathOf = (target: string) => (target.startsWith('/') ? target.slice(1) : `xl/${target}`)

export type Workbook = { title: string; sheets: Rows[] }

export const readWorkbook = async (buffer: ArrayBuffer): Promise<Workbook> => {
  const zip = openZip(buffer)
  const [book, links, strings, about] = await Promise.all([required(zip, BOOK), required(zip, LINKS), zip.text(STRINGS), zip.text(ABOUT).catch(() => null)])
  const shared = strings ? [...parse(strings).getElementsByTagName('si')].map(textOf) : []
  const targets = new Map(
    [...parse(links).getElementsByTagName('Relationship')].map((link) => [link.getAttribute('Id') ?? '', link.getAttribute('Target') ?? '']),
  )
  const paths = [...parse(book).getElementsByTagName('sheet')].map((sheet) => pathOf(targets.get(sheet.getAttribute('r:id') ?? '') ?? ''))
  const title = about ? (parse(about).getElementsByTagName('dc:title')[0]?.textContent ?? '') : ''
  return { title, sheets: await Promise.all(paths.map(async (path) => rowsOf(await required(zip, path), shared))) }
}
