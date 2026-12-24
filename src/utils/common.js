import * as error from './error.js'
import { MIN_NORMAL } from './rounding.js'
import { toNumber } from './convert.js'

/** The first error among the values, if there is one. */
export function anyError(...values) {
  return values.find((value) => value instanceof Error)
}

/** Returns the result of a calculation, or the error object of a formula that it throws. */
export function catchError(calculate) {
  try {
    return calculate()
  } catch (thrown) {
    if (Object.values(error).includes(thrown)) {
      return thrown
    }

    throw thrown
  }
}

/**
 * Numbers of an array argument in their order, as Excel reads references: texts, logical values and empty cells are
 * left out.
 *
 * @param {*} values
 * @returns {number[]|Error} The first error among the values, if there is one.
 */
export function numbersIn(values) {
  const flat = [values].flat(Infinity)
  const invalid = flat.find((value) => value instanceof Error)

  return invalid || flat.filter((value) => typeof value === 'number' && !Number.isNaN(value))
}

/** Whole part of a parsed number, which may be an error. */
export function truncate(number) {
  return number instanceof Error ? number : Math.trunc(number)
}

/** A value as an array of rows: a single value is one cell, a flat array one row. */
export function toRows(values) {
  if (!Array.isArray(values)) {
    return [[values]]
  }

  return values.length > 0 && Array.isArray(values[0]) ? values : [values]
}

/**
 * A condition, as IF, AND and most functions read it: a logical value, a number, or one of the texts "TRUE" and "FALSE".
 * An empty one is FALSE.
 */
export function parseBool(value) {
  if (typeof value === 'boolean' || value instanceof Error) {
    return value
  }

  if (value === undefined || value === null) {
    return false
  }

  if (typeof value === 'number') {
    return value !== 0
  }

  const text = typeof value === 'string' ? value.toUpperCase() : ''

  if (text === 'TRUE' || text === 'FALSE') {
    return text === 'TRUE'
  }

  return value instanceof Date && !isNaN(value) ? true : error.value
}

/** A number, also from an array of one element. An infinite one is left to the caller. */
export function parseNumber(value) {
  if (value === undefined || value === null) {
    return 0
  }

  if (typeof value === 'number') {
    return Number.isNaN(value) ? error.value : value
  }

  return Array.isArray(value) && value.length === 1 ? parseNumber(value[0]) : toNumber(value)
}

/** A result as a cell shows it: one beyond the range of numbers is #NUM!. */
export function finiteOrNum(number) {
  if (!Number.isFinite(number)) {
    return error.num
  }

  // Excel has no subnormal numbers, a result that small is 0
  return Math.abs(number) < MIN_NORMAL ? 0 : number
}
