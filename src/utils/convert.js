import * as error from './error.js'
import { parseDateTimeText } from './date-text.js'
import { getLocale } from './locale.js'
import { MIN_NORMAL } from './rounding.js'
import { serialFromDate } from './serial.js'

// How Excel converts a scalar argument. Every conversion returns an error object when it fails and passes a
// received one on; undefined is an omitted argument, null an empty cell.

const MAX_PLAIN_LENGTH = 20

/**
 * The text Excel makes of a number in a formula: 15 significant digits in plain decimal form, or in scientific
 * form when the plain one, without its sign, is longer than 20 characters.
 */
export function numberToText(number, decimal = getLocale().separators.decimal) {
  if (!Number.isFinite(number)) {
    return Number.isNaN(number) ? error.value : error.num
  }

  const size = Math.abs(number)

  if (size < MIN_NORMAL) {
    return '0'
  }

  const sign = number < 0 ? '-' : ''
  const exponent = Number(size.toExponential(14).split('e')[1])
  // an exponent of three digits takes the place of a significant one
  const precision = Math.abs(exponent) >= 99 ? 13 : 14
  const digits = size.toExponential(precision).split('e')[0].replace('.', '').replace(/0+$/, '')
  const plainLength = exponent < 0 ? 1 - exponent + digits.length : exponent + 1

  if (plainLength > MAX_PLAIN_LENGTH) {
    const mantissa = digits.length > 1 ? digits[0] + decimal + digits.slice(1) : digits

    return sign + mantissa + (exponent < 0 ? 'E-' : 'E+') + String(Math.abs(exponent)).padStart(2, '0')
  }

  if (exponent < 0) {
    return sign + '0' + decimal + '0'.repeat(-exponent - 1) + digits
  }

  const whole = exponent + 1

  return (
    sign + (digits.length > whole ? digits.slice(0, whole) + decimal + digits.slice(whole) : digits.padEnd(whole, '0'))
  )
}

/**
 * Reads a number with sign, "$", thousands separators, exponent, percent signs, parentheses for a negative one or
 * a fraction ("1 1/2"). Returns undefined when the text is not such a number.
 */
export function parseNumericText(text) {
  text = text.trim()

  let sign = 1

  if (text.length > 2 && text.startsWith('(') && text.endsWith(')')) {
    sign = -1
    text = text.slice(1, -1).trim()
  }

  const isNegated = sign < 0
  let percents = 0

  if (text.startsWith('%')) {
    percents++
    text = text.slice(1).trim()
  }

  while (text.endsWith('%')) {
    percents++
    text = text.slice(0, -1).trim()
  }

  let value
  let signs
  const fraction = /^([+-]?)\s*(\d+) +(\d+)\/(\d+)$/.exec(text)

  if (fraction) {
    signs = fraction[1]
    value = Number(fraction[2]) + Number(fraction[3]) / Number(fraction[4])
  } else {
    // the blanks belong to the "$" or the sign before them, so that a run of them can be read in one way only
    const match = /^([+-]?)\s*(?:\$\s*)?(?:([+-])\s*)?((?:\d{1,3}(?:,\d{3})+|\d*)(?:\.\d*)?)(?:[eE]([+-]?\d+))?$/.exec(
      text
    )

    if (!match || !/\d/.test(match[3])) {
      return undefined
    }

    signs = match[1] + (match[2] || '')
    value = Number(match[3].replace(/,/g, '') + 'e' + (match[4] || 0))
  }

  if (signs.length + (isNegated ? 1 : 0) > 1) {
    return undefined
  }

  if (signs === '-') {
    sign = -1
  }

  value = (sign * value) / 100 ** percents

  return Number.isFinite(value) ? value : undefined
}

/** Reads a number, a date or a time, or returns undefined. */
export function parseValueText(text) {
  const { readText } = getLocale()

  if (readText) {
    return readText(text)?.value
  }

  const number = parseNumericText(text)

  if (number !== undefined) {
    return number
  }

  const parts = parseDateTimeText(text)

  return parts && parts[0] + parts[1]
}

/** Serial number of a Date by its local calendar and clock. */
export function serialFromLocalDate(date) {
  const seconds = date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds() + date.getMilliseconds() / 1000

  return serialFromDate(date.getFullYear(), date.getMonth() + 1, date.getDate()) + seconds / 86400
}

export function toNumber(value) {
  if (value instanceof Error) {
    return value
  }

  if (value === undefined || value === null) {
    return 0
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : error.num
  }

  if (typeof value === 'boolean') {
    return value ? 1 : 0
  }

  if (value instanceof Date) {
    return isNaN(value) ? error.value : serialFromLocalDate(value)
  }

  return (typeof value === 'string' ? parseValueText(value) : undefined) ?? error.value
}

/**
 * A number for the functions that came with the Analysis ToolPak: unlike the others they answer an argument left
 * empty with #N/A and take no logical values.
 */
export function toStrictNumber(value) {
  if (value === undefined) {
    return error.na
  }

  return typeof value === 'boolean' ? error.value : toNumber(value)
}

export function toText(value) {
  if (value instanceof Error) {
    return value
  }

  if (value === undefined || value === null) {
    return ''
  }

  if (typeof value === 'boolean') {
    return value ? 'TRUE' : 'FALSE'
  }

  if (typeof value === 'number') {
    return numberToText(value)
  }

  if (value instanceof Date) {
    return isNaN(value) ? error.value : numberToText(serialFromLocalDate(value))
  }

  return Array.isArray(value) ? error.value : String(value)
}

/** A logical value of a text function: a number in a text counts, too, unlike for parseBool. */
export function toLogical(value) {
  if (typeof value === 'boolean') {
    return value
  }

  if (typeof value === 'string') {
    const text = value.trim().toUpperCase()

    if (text === 'TRUE' || text === 'FALSE') {
      return text === 'TRUE'
    }
  }

  const number = toNumber(value)

  return number instanceof Error ? number : number !== 0
}
