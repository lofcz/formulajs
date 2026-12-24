import { getLocale } from './locale.js'
import { MAX_SERIAL, dateFromSerial, serialFromDate } from './serial.js'

const MONTH_NAMES = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december'
]

function monthFromName(word) {
  const name = word.toLowerCase().replace(/\.$/, '')

  if (name === 'sept') {
    return 9
  }

  return name.length < 3 ? 0 : MONTH_NAMES.findIndex((month) => month.startsWith(name)) + 1
}

/** A year of one or two digits is in 1930-2029, as in Excel. */
function parseYear(text) {
  const year = Number(text)

  if (text.length > 2) {
    return year
  }

  return year < 30 ? 2000 + year : 1900 + year
}

function serialOf(year, month, day) {
  if (year < 1900 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) {
    return undefined
  }

  const serial = serialFromDate(year, month, day)

  // a day that rolled over into the next month does not exist
  return serial <= MAX_SERIAL && dateFromSerial(serial)[2] === day ? serial : undefined
}

function parseDate(text) {
  const thisYear = () => new Date().getFullYear()
  let match = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(text)

  if (match) {
    return serialOf(Number(match[1]), Number(match[2]), Number(match[3]))
  }

  // month/day/year
  match = /^(\d{1,2})[-/](\d{1,2})[-/](\d{1,2}|\d{4})$/.exec(text)

  if (match) {
    return serialOf(parseYear(match[3]), Number(match[1]), Number(match[2]))
  }

  // month/day or month/year
  match = /^(\d{1,2})[-/](\d{1,2}|\d{4})$/.exec(text)

  if (match) {
    return match[2].length === 4
      ? serialOf(Number(match[2]), Number(match[1]), 1)
      : serialOf(thisYear(), Number(match[1]), Number(match[2]))
  }

  // day month-name [year]
  match = /^(\d{1,2})[-\s/]+([a-z]+\.?)(?:[-\s/,]+(\d{2}|\d{4}))?$/i.exec(text)

  if (match) {
    return serialOf(match[3] ? parseYear(match[3]) : thisYear(), monthFromName(match[2]), Number(match[1]))
  }

  // month-name day [year] or month-name year
  match = /^([a-z]+\.?)[-\s/]+(\d{1,2}|\d{4})(?:(?:\s*,\s*|[-\s/]+)(\d{2}|\d{4}))?$/i.exec(text)

  if (!match) {
    return undefined
  }

  const month = monthFromName(match[1])
  const number = Number(match[2])

  if (match[3]) {
    return match[2].length > 2 ? undefined : serialOf(parseYear(match[3]), month, number)
  }

  return match[2].length <= 2 && number >= 1 && number <= 31
    ? serialOf(thisYear(), month, number)
    : serialOf(parseYear(match[2]), month, 1)
}

function parseTime(text) {
  const match = /^(\d{1,4})(?::(\d{1,2}))?(?::(\d{1,2}(?:\.\d+)?))?(?:\s+(am|pm|a|p))?$/i.exec(text)

  if (!match || (match[2] === undefined && match[4] === undefined)) {
    return undefined
  }

  let hours = Number(match[1])
  const minutes = Number(match[2] || 0)
  const seconds = Number(match[3] || 0)

  if (minutes >= 60 || seconds >= 60 || (match[4] && hours > 12)) {
    return undefined
  }

  if (match[4]) {
    hours = (hours % 12) + (match[4][0].toLowerCase() === 'p' ? 12 : 0)
  }

  return (hours * 3600 + minutes * 60 + seconds) / 86400
}

/**
 * Reads a date, a time or both ("2020-03-15", "3/15/2020 1:30 PM", "15-Mar-2020", "March 15, 2020", "13:30") as
 * [serial number of the day, fraction of the day]. Returns undefined when the text is neither.
 */
export function parseDateTimeText(text) {
  const { readText } = getLocale()

  if (readText) {
    const read = readText(text)
    const day = Math.floor(read?.value)

    return read?.type === 'date' ? [day, read.value - day] : undefined
  }

  text = text
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/(\d)T(\d)/, '$1 $2')
    .replace(/(\d)Z$/i, '$1')

  const time = parseTime(text)

  if (time !== undefined) {
    return [0, time]
  }

  const date = parseDate(text)

  if (date !== undefined) {
    return [date, 0]
  }

  const match = /^(.*?\S) (\d{1,2}(?::\d{1,2}){0,2}(?:\.\d+)?(?: (?:am|pm|a|p))?)$/i.exec(text)

  if (!match) {
    return undefined
  }

  const datePart = parseDate(match[1])
  const timePart = parseTime(match[2])

  return datePart === undefined || timePart === undefined ? undefined : [datePart, timePart]
}
