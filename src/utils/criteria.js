import { parseValueText, serialFromLocalDate } from './convert.js'
import { createWildcardMatcher } from './wildcard.js'

// Criteria of COUNTIF, SUMIF, the other functions of that kind and the database functions

const ERRORS = /^#(NULL!|DIV\/0!|VALUE!|REF!|NAME\?|NUM!|N\/A|CALC!|SPILL!|GETTING_DATA)$/i

const isBlank = (value) => value === null || value === undefined

function toPrecision15(number) {
  return number === 0 || !Number.isFinite(number) ? number : Number(number.toPrecision(15))
}

function cellNumber(v) {
  if (typeof v === 'number') {
    return v
  }
  if (v instanceof Date) {
    return serialFromLocalDate(v)
  }
  return typeof v === 'string' ? parseValueText(v) : undefined
}

/** Order of two numbers by their first 15 significant digits. */
function compareNumbers(a, b) {
  if (a === b || toPrecision15(a) === toPrecision15(b)) {
    return 0
  }
  return a < b ? -1 : 1
}

function compare(a, b, op) {
  switch (op) {
    case '<':
      return a < b
    case '>':
      return a > b
    case '<=':
      return a <= b
    case '>=':
      return a >= b
    case '<>':
      return a !== b
    default:
      return a === b
  }
}

function equalsNumber(cell, number) {
  if (typeof cell === 'boolean') {
    return false
  }
  const n = cellNumber(cell)
  return n !== undefined && compareNumbers(n, number) === 0
}

/** Build a predicate for an Excel criteria value. */
export function makeCriteria(criteria) {
  let c = [criteria].flat(Infinity)[0]
  if (c instanceof Date) {
    c = serialFromLocalDate(c)
  }
  if (isBlank(c)) {
    c = 0 // empty criteria cell acts as 0
  }
  if (typeof c === 'number') {
    return (v) => equalsNumber(v, c)
  }
  if (typeof c === 'boolean') {
    return (v) => v === c
  }
  if (c instanceof Error) {
    const { message } = c
    return (v) => v instanceof Error && v.message === message
  }
  const str = String(c)
  const m = /^(<=|>=|<>|<|>|=)?([\s\S]*)$/.exec(str)
  const op = m[1] || '='
  const rhs = m[2]

  if (rhs === '') {
    if (!m[1]) {
      return (v) => isBlank(v) || v === ''
    }
    if (op === '=') {
      return (v) => isBlank(v)
    }
    if (op === '<>') {
      return (v) => !isBlank(v)
    }
    return () => false
  }
  if (ERRORS.test(rhs)) {
    const message = rhs.toUpperCase()
    const eq = (v) => v instanceof Error && v.message === message
    if (op === '=') {
      return eq
    }
    if (op === '<>') {
      return (v) => !eq(v)
    }
    return () => false
  }
  const num = parseValueText(rhs)
  if (num !== undefined) {
    if (op === '=') {
      return (v) => equalsNumber(v, num)
    }
    if (op === '<>') {
      return (v) => !equalsNumber(v, num)
    }
    return (v) => (typeof v === 'number' || v instanceof Date) && compare(compareNumbers(cellNumber(v), num), 0, op)
  }
  const upper = rhs.toUpperCase()
  if (upper === 'TRUE' || upper === 'FALSE') {
    const b = upper === 'TRUE'
    if (op === '=') {
      return (v) => v === b
    }
    if (op === '<>') {
      return (v) => v !== b
    }
    return (v) => typeof v === 'boolean' && compare(+v, +b, op)
  }
  if (op === '=' || op === '<>') {
    // Without a wildcard a tilde stands for itself.
    const matcher = createWildcardMatcher(/[*?]/.test(rhs) ? rhs : rhs.replace(/~/g, '~~'))
    const eq = (v) => typeof v === 'string' && matcher.test(v)
    return op === '=' ? eq : (v) => !eq(v)
  }
  const lower = rhs.toLowerCase()
  return (v) => typeof v === 'string' && compare(v.toLowerCase(), lower, op)
}

/** Build a predicate for a cell of the criteria of a database, or null for an empty one. */
export function databaseCriterion(value) {
  if (typeof value === 'string') {
    const text = value
    if (text === '') {
      return null
    }
    const hasOperator = /^(<=|>=|<>|<|>|=)/.test(text)
    if (!hasOperator && parseValueText(text) === undefined) {
      const upper = text.trim().toUpperCase()
      if (upper !== 'TRUE' && upper !== 'FALSE') {
        // Plain text: "begins with".
        return makeCriteria(`${text}*`)
      }
    }
    return makeCriteria(text)
  }
  return makeCriteria(value)
}
