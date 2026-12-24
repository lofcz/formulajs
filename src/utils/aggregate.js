import * as error from './error.js'
import { catchError, toRows } from './common.js'
import { serialFromLocalDate, toNumber } from './convert.js'
import { to15Digits } from './rounding.js'

// Calculations on lists of numbers, shared by the aggregate functions, SUBTOTAL and AGGREGATE. They throw the error
// object; the exported functions return it by means of `aggregate`.

/** The smallest number with all its digits; Excel takes most results below it for 0. */
export const MIN_NORMAL = 2 ** -1022

/** Result of a calculation, or the error it throws; a result beyond the range of numbers is #NUM!. */
export function aggregate(calculate) {
  const result = catchError(calculate)

  return typeof result === 'number' && !Number.isFinite(result) ? error.num : result
}

function valid(value) {
  if (value instanceof Error) {
    throw value
  }

  return value
}

export function numberOf(value) {
  return valid(toNumber(value))
}

function numberInRange(value, isA, isLogical) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined
  }

  if (value instanceof Date) {
    return serialFromLocalDate(value)
  }

  if ((isA || isLogical) && typeof value === 'boolean') {
    return value ? 1 : 0
  }

  return isA && typeof value === 'string' ? 0 : undefined
}

/** An empty cell given on its own, for the functions that refuse it. */
export function isEmptyCell(value) {
  const cells = Array.isArray(value) ? value.flat() : [value]

  return cells.length === 1 && cells[0] === null
}

/**
 * Numbers of a list of arguments. An array stands for a range, of which only the numbers count; a value given directly
 * is converted, and #VALUE! when it is no number. Omitted arguments are left out. An element missing from a calculated
 * array, undefined, is #N/A even where errors are ignored, unless `ignoreMissing`.
 *
 * @param {Array} args
 * @param {{ignoreErrors?: Boolean, ignoreMissing?: Boolean, isA?: Boolean, isLogical?: Boolean}} [options] `isLogical`: logical values in a range count as
 *   1 and 0. `isA`: logical values and texts in a range count as well,
 *   texts as 0, as in the functions whose name ends in A.
 */
export function collectNumbers(
  args,
  { ignoreErrors = false, ignoreMissing = false, isA = false, isLogical = false } = {}
) {
  const numbers = []

  const add = (value, isInRange) => {
    if (value === undefined) {
      if (!ignoreMissing) {
        throw error.na
      }

      return
    }

    if (value instanceof Error) {
      if (!ignoreErrors) {
        throw value
      }

      return
    }

    const number = isInRange ? numberInRange(value, isA, isLogical) : numberOf(value)

    if (number !== undefined) {
      numbers.push(number)
    }
  }

  for (const arg of args) {
    if (Array.isArray(arg)) {
      // not flat(), which skips the holes of an array
      for (const row of arg) {
        for (const value of Array.isArray(row) ? row : [row]) {
          add(value, true)
        }
      }
    } else if (arg !== undefined && arg !== null) {
      add(arg, false)
    }
  }

  return numbers
}

/** Numbers of the first argument of LARGE, PERCENTILE and the like: a range, or a single value given directly. */
export function rangeNumbers(range, options) {
  return collectNumbers([range], options)
}

export function countNumbers(args) {
  let count = 0

  for (const arg of args) {
    if (Array.isArray(arg)) {
      count += arg.flat(Infinity).filter((value) => numberInRange(value) !== undefined).length
    } else if (arg !== undefined && arg !== null && !(toNumber(arg) instanceof Error)) {
      count++
    }
  }

  return count
}

/** Number of values that are not empty; an element missing from a calculated array counts. */
export function countValues(args, { ignoreErrors = false, ignoreMissing = false } = {}) {
  let count = 0

  for (const arg of args) {
    for (const value of Array.isArray(arg) ? arg.flat(Infinity) : [arg ?? null]) {
      if (value !== null && !(ignoreMissing && value === undefined) && !(ignoreErrors && value instanceof Error)) {
        count++
      }
    }
  }

  return count
}

export function sum(numbers) {
  let total = 0

  for (const number of numbers) {
    total += number
  }

  return total
}

function binaryExponent(number) {
  return (new DataView(new Float64Array([number]).buffer).getUint32(4, true) >>> 20) & 0x7ff
}

/**
 * Sum of SUM and AVERAGE: when the last addition cancels all but the final bits of what was there before, the result is
 * 0. The conditional sums keep what is left.
 */
export function sumCancelled(numbers) {
  let previous = 0
  let total = 0

  for (const number of numbers) {
    previous = total
    total += number
  }

  return binaryExponent(previous) - binaryExponent(total) >= 50 ? 0 : total
}

export function average(numbers, add = sumCancelled) {
  if (numbers.length === 0) {
    throw error.div0
  }

  return add(numbers) / numbers.length
}

export function max(numbers) {
  return numbers.length === 0 ? 0 : numbers.reduce((a, b) => (b > a ? b : a))
}

export function min(numbers) {
  return numbers.length === 0 ? 0 : numbers.reduce((a, b) => (b < a ? b : a))
}

export function product(numbers) {
  return numbers.length === 0 ? 0 : numbers.reduce((a, b) => a * b, 1)
}

export function variance(numbers, isSample) {
  const count = isSample ? numbers.length - 1 : numbers.length

  if (count < 1) {
    throw error.div0
  }

  const mean = sum(numbers) / numbers.length

  return numbers.reduce((total, number) => total + (number - mean) ** 2, 0) / count
}

function sorted(numbers) {
  return [...numbers].sort((a, b) => a - b)
}

export function median(numbers) {
  if (numbers.length === 0) {
    throw error.num
  }

  const list = sorted(numbers)
  const middle = list.length >> 1

  if (list.length % 2 === 1) {
    return list[middle]
  }

  const mean = (list[middle - 1] + list[middle]) / 2

  // a mean below the smallest normal number is 0
  if (Math.abs(mean) < MIN_NORMAL) {
    return 0
  }

  return Number.isFinite(mean) ? mean : list[middle - 1] / 2 + list[middle] / 2
}

/** The numbers that occur most often, in the order of their first occurrence. */
export function modes(numbers) {
  const counts = new Map()

  for (const number of numbers) {
    counts.set(number, (counts.get(number) || 0) + 1)
  }

  const highest = max([...counts.values()])

  if (highest < 2) {
    throw error.na
  }

  return [...counts.keys()].filter((number) => counts.get(number) === highest)
}

export function largest(numbers, k) {
  const position = Math.ceil(to15Digits(numberOf(k)))

  if (position < 1 || position > numbers.length) {
    throw error.num
  }

  return sorted(numbers)[numbers.length - position]
}

export function smallest(numbers, k) {
  const position = Math.trunc(to15Digits(numberOf(k)))

  if (position < 1 || position > numbers.length) {
    throw error.num
  }

  return sorted(numbers)[position - 1]
}

/** Value at a position between the sorted numbers, counted from 0. */
function interpolate(numbers, position) {
  const list = sorted(numbers)
  const index = Math.floor(position)

  return index + 1 < list.length
    ? list[index] + (position - index) * (list[index + 1] - list[index])
    : list[list.length - 1]
}

export function percentileInclusive(numbers, k) {
  const rank = numberOf(k)

  if (numbers.length === 0 || rank < 0 || rank > 1) {
    throw error.num
  }

  return interpolate(numbers, (numbers.length - 1) * rank)
}

export function percentileExclusive(numbers, k) {
  const position = to15Digits((numbers.length + 1) * numberOf(k))

  if (numbers.length === 0 || position < 1 || position > numbers.length) {
    throw error.num
  }

  return interpolate(numbers, position - 1)
}

export function quartileInclusive(numbers, quart) {
  return percentileInclusive(numbers, Math.trunc(numberOf(quart)) / 4)
}

export function quartileExclusive(numbers, quart) {
  return percentileExclusive(numbers, Math.trunc(numberOf(quart)) / 4)
}

// The calculations by the function_num of SUBTOTAL and AGGREGATE
const RANGE_CALCULATIONS = {
  1: (args, options) => average(collectNumbers(args, options)),
  2: (args) => countNumbers(args),
  3: (args, options) => countValues(args, options),
  4: (args, options) => max(collectNumbers(args, options)),
  5: (args, options) => min(collectNumbers(args, options)),
  6: (args, options) => product(collectNumbers(args, options)),
  7: (args, options) => Math.sqrt(variance(collectNumbers(args, options), true)),
  8: (args, options) => Math.sqrt(variance(collectNumbers(args, options), false)),
  9: (args, options) => sumCancelled(collectNumbers(args, options)),
  10: (args, options) => variance(collectNumbers(args, options), true),
  11: (args, options) => variance(collectNumbers(args, options), false),
  12: (args, options) => median(collectNumbers(args, options)),
  13: (args, options) => modes(collectNumbers(args, options))[0]
}
const RANK_CALCULATIONS = {
  14: largest,
  15: smallest,
  16: percentileInclusive,
  17: quartileInclusive,
  18: percentileExclusive,
  19: quartileExclusive
}

export function calculateByNumber(functionNumber, args, options) {
  if (RANGE_CALCULATIONS[functionNumber] && args.length > 0) {
    // these take ranges only, where nothing is missing; the caller leaves out hidden rows as undefined
    return RANGE_CALCULATIONS[functionNumber](args, { ...options, ignoreMissing: true })
  }

  if (RANK_CALCULATIONS[functionNumber] && args.length > 1) {
    const numbers = rangeNumbers(args[0], options)
    const calculate = RANK_CALCULATIONS[functionNumber]

    // several positions give a result each
    return Array.isArray(args[1])
      ? toRows(args[1]).map((row) => row.map((k) => aggregate(() => calculate(numbers, k))))
      : calculate(numbers, args[1])
  }

  throw error.value
}
