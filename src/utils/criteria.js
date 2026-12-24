import { compareNumbers, compareTexts } from './compare.js'
import { parseValueText, serialFromLocalDate } from './convert.js'
import { foldCase } from './letter-case.js'
import { to15Digits } from './rounding.js'
import { createWildcardMatcher } from './wildcard.js'

// Criteria of COUNTIF, SUMIF, the other functions of that kind and the database functions

const ERRORS = /^#(NULL!|DIV\/0!|VALUE!|REF!|NAME\?|NUM!|N\/A|CALC!|SPILL!|GETTING_DATA)$/i

const isBlank = (value) => value === null || value === undefined

function cellNumber(v) {
  if (typeof v === 'number') {
    return v
  }
  if (v instanceof Date) {
    return serialFromLocalDate(v)
  }
  return typeof v === 'string' ? parseValueText(v) : undefined
}

/** Whether an order, below, at or above 0, satisfies an operator. */
function satisfies(order, op) {
  return (order < 0 && op[0] === '<') || (order > 0 && op.includes('>')) || (order === 0 && op.endsWith('='))
}

function equalsNumber(cell, number) {
  if (typeof cell === 'boolean') {
    return false
  }
  const n = cellNumber(cell)
  return n !== undefined && compareNumbers(n, number) === 0
}

/** The value of a criterion: of an array the first, of a date its serial number. */
function criterionValue(criteria) {
  const c = [criteria].flat(Infinity)[0]
  if (c instanceof Date) {
    return serialFromLocalDate(c)
  }
  return isBlank(c) ? 0 : c // empty criteria cell acts as 0
}

function splitCriterion(text) {
  const [, op, rhs] = /^(<=|>=|<>|<|>|=)?([\s\S]*)$/.exec(text)
  return { op, rhs }
}

/** Key under which the cells that equal the same criterion coincide: a number by its 15 digits, a text in any case. */
export function equalityKey(value) {
  const number = cellNumber(value)
  if (number !== undefined) {
    return to15Digits(number)
  }
  return typeof value === 'string' ? `=${foldCase(value)}` : value
}

/**
 * The equalityKey of the cells a criterion takes, or undefined for one that asks for more than that they equal a number,
 * a logical value or a text without wildcards.
 */
export function equalityOf(criteria) {
  const c = criterionValue(criteria)
  if (typeof c !== 'string') {
    return c instanceof Error ? undefined : equalityKey(c)
  }
  const { op = '=', rhs } = splitCriterion(c)
  if (op !== '=' || rhs === '' || ERRORS.test(rhs)) {
    return undefined
  }
  if (parseValueText(rhs) === undefined) {
    const upper = rhs.toUpperCase()
    if (upper === 'TRUE' || upper === 'FALSE') {
      return upper === 'TRUE'
    }
    if (/[*?]/.test(rhs)) {
      return undefined
    }
  }
  return equalityKey(rhs)
}

/** Build a predicate for an Excel criteria value. */
export function makeCriteria(criteria) {
  const c = criterionValue(criteria)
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
  const { op: operator, rhs } = splitCriterion(String(c))
  const op = operator || '='

  if (rhs === '') {
    if (!operator) {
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
    return (v) => (typeof v === 'number' || v instanceof Date) && satisfies(compareNumbers(cellNumber(v), num), op)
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
    return (v) => typeof v === 'boolean' && satisfies(v - b, op)
  }
  if (op === '=' || op === '<>') {
    // Without a wildcard a tilde stands for itself.
    const matcher = createWildcardMatcher(/[*?]/.test(rhs) ? rhs : rhs.replace(/~/g, '~~'))
    const eq = (v) => typeof v === 'string' && matcher.test(v)
    return op === '=' ? eq : (v) => !eq(v)
  }
  return (v) => typeof v === 'string' && satisfies(compareTexts(v, rhs), op)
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
