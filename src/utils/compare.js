import { serialFromLocalDate } from './convert.js'
import { to15Digits } from './rounding.js'

// Order of values in Excel: numbers come before texts, texts before logical values

const NUMBER = 0
const TEXT = 1
const LOGICAL = 2
const ERROR = 3
export const EMPTY = 4

const collator = typeof Intl !== 'undefined' && Intl.Collator ? new Intl.Collator('en', { numeric: false }) : null

/** Rank of the type of a value; errors follow the logical values and empty cells come last. */
export function typeRank(value) {
  if (value === null || value === undefined) {
    return EMPTY
  }

  if (value instanceof Error) {
    return ERROR
  }

  if (typeof value === 'number' || value instanceof Date) {
    return NUMBER
  }

  return typeof value === 'boolean' ? LOGICAL : TEXT
}

/** Order of two texts, which ignores case. */
export function compareTexts(a, b) {
  const first = a.toLowerCase()
  const second = b.toLowerCase()

  if (first === second) {
    return 0
  }

  const order = collator ? collator.compare(first, second) : 0

  return Math.sign(order) || (first < second ? -1 : 1)
}

/** Order of two numbers by their first 15 significant digits. */
export function compareNumbers(a, b) {
  // numbers further apart cannot round to the same one, and rounding is slow
  const isClose = Math.abs(a - b) <= 1e-13 * Math.max(Math.abs(a), Math.abs(b))

  if (a === b || (isClose && to15Digits(a) === to15Digits(b))) {
    return 0
  }

  return a < b ? -1 : 1
}

/** Order of two values of the same type to the last bit, as sorting and the lookups see it. */
export function compareExactly(a, b) {
  if (typeof a === 'string') {
    return compareTexts(a, String(b))
  }

  const first = Number(a)
  const second = Number(b)

  if (first === second) {
    return 0
  }

  return first < second ? -1 : 1
}

function operand(value, other) {
  if (value instanceof Date) {
    return serialFromLocalDate(value)
  }

  if (value !== null && value !== undefined) {
    return value
  }

  // an empty cell is the 0, the empty text or the FALSE of the other side
  return { [TEXT]: '', [LOGICAL]: false }[typeRank(other)] ?? 0
}

/** Order of two values as the operators =, < and > see it. Neither may be an error. */
export function compareValues(a, b) {
  const first = operand(a, b)
  const second = operand(b, a)
  const order = typeRank(first) - typeRank(second)

  if (order !== 0) {
    return Math.sign(order)
  }

  return typeof first === 'number' ? compareNumbers(first, second) : compareExactly(first, second)
}
