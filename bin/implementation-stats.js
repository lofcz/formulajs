import { writeFileSync } from 'fs'
import * as formulajs from './../src/index.js'

const FILE_NAME = 'IMPLEMENTATION_STATS'
const URL_BASE = 'https://support.microsoft.com/en-us/excel'
const URL = `${URL_BASE}/excel-functions-alphabetical`

/**
 * Generates a Markdown table from the stats array.
 */
function generateMarkdownTable(stats) {
  const total = stats.length
  const implemented = stats.filter((stat) => stat.implemented).length
  const notImplemented = total - implemented
  const pageTitle = `## Excel functions implemented in Formula.js\nAs of ${new Date().toUTCString()} \n\n`
  const tableStats = `Total: ${total} functions | Implemented: ${implemented} | Not Implemented: ${notImplemented}\n\n`
  const tableHeader = `| Function Name | Category | Description | Implemented |\n| :--- | :--- | :--- | :--- |\n`
  const tableRows = stats
    .map(
      (stat) =>
        `| [${stat.name}](${stat.url}) | ${stat.category} | ${stat.description} | ${stat.implemented ? '✅' : '❌'} |`
    )
    .join('\n')

  return pageTitle + tableStats + tableHeader + tableRows
}

/**
 * Generates a YML table from the stats array.
 */
function generateYMLTable(stats) {
  const groupedStats = stats.reduce((acc, stat) => {
    acc[stat.category] = acc[stat.category] || []
    acc[stat.category].push(stat)
    return acc
  }, {})

  return Object.entries(groupedStats)
    .sort()
    .map(([category, funcs]) => {
      return `- category: ${category}\n  functions:\n${funcs
        .map(
          (f) =>
            `    - title: ${f.name}\n      description: ${f.description}\n      implemented: ${f.implemented}\n      url: ${f.url}`
        )
        .join('\n')}`
    })
    .join('\n')
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: '\u00a0', times: '×' }

/**
 * Returns the text of an HTML fragment.
 */
function toText(html) {
  return html.replace(/<[^>]*>/g, '').replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (entity, hex, decimal, name) => {
    if (name) return ENTITIES[name] ?? entity
    return String.fromCodePoint(hex ? parseInt(hex, 16) : parseInt(decimal, 10))
  })
}

/**
 * Returns the cells (HTML) of every row in the function table of the page.
 */
function readTableRows(html) {
  const table = html.match(/class="learnArticleContent"[\s\S]*?<table[^>]*>([\s\S]*?)<\/table>/)?.[1] ?? ''

  return [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)]
    .map(([, row]) => [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(([, cell]) => cell))
    .filter((cells) => cells.length >= 2)
}

/**
 * Fetches data from the specified URL, processes it, and generates Markdown and YML files with implementation stats.
 */
async function fetchAndProcessData() {
  const stats = []

  try {
    const response = await fetch(URL)
    const data = await response.text()
    const rows = readTableRows(data)

    if (!rows.length) {
      throw new Error('No rows found in the table. The webpage structure might have changed.')
    }

    const fnDocUrlPathRegex = /href="(?<docUrlPath>.*?)"/
    rows.forEach((cells) => {
      const name = toText(cells[0])
        .trim()
        .split(' ')[0]
        .replace(/[a-z]|,|\n+/g, '')
        .toUpperCase()
      const category = toText(cells[1]).trim().split(/:/)[0]
      const desc = toText(cells[1]).trim().split(/:/)
      desc.shift()
      let description = desc.join(':').replace(/\n+/, '. ').replace(/\s+/g, ' ').replace(/#/g, '').trim()
      description = description.endsWith('.') ? description : description + '.'

      let docUrlPath = cells[0].match(fnDocUrlPathRegex)?.groups?.docUrlPath ?? null
      if (docUrlPath) docUrlPath = `${URL_BASE}/${docUrlPath}`

      const implemented = typeof name.split('.').reduce((o, k) => o?.[k], formulajs) === 'function'

      stats.push({ name, category, description, implemented, url: docUrlPath })
    })

    writeFileSync(FILE_NAME + '.md', generateMarkdownTable(stats))
    console.log(`${FILE_NAME}.md has been successfully generated.`)

    writeFileSync(FILE_NAME + '.yml', generateYMLTable(stats))
    console.log(`${FILE_NAME}.yml has been successfully generated.`)
  } catch (err) {
    console.error(`Failed to fetch or process data: ${err.message}`)
  }
}

fetchAndProcessData()
