import * as error from './error.js'
import * as evalExpression from './criteria-eval.js'
import { toNumber } from './convert.js'
import { serialToDate } from './date.js'

// Arrays
export function argsToArray(args) {
  const result = []

  arrayEach(args, (value) => {
    result.push(value)
  })

  return result
}

export function arrayEach(array, iteratee) {
  let index = -1
  const length = array.length

  while (++index < length) {
    if (iteratee(array[index], index, array) === false) {
      break
    }
  }

  return array
}

export function arrayValuesToNumbers(arr) {
  let n = arr.length
  let el

  while (n--) {
    el = arr[n]

    if (typeof el === 'number') {
      continue
    }

    if (el === true) {
      arr[n] = 1
      continue
    }

    if (el === false) {
      arr[n] = 0
      continue
    }

    if (typeof el === 'string') {
      const number = parseNumber(el)

      arr[n] = number instanceof Error ? 0 : number
    }
  }

  return arr
}

/**
 * @param {any[][]} array Matrix input as 2-dim array
 * @returns {[ number, number ]} Returns matrix size as [ rowCount, columnCount ]
 */
export function getMatrixSize(array) {
  const rowSize = array.length
  const columnSize = array.reduce((maxColSize, row) => {
    return Math.max(maxColSize, row.length)
  }, 0)
  return [rowSize, columnSize]
}

/**
 * Create new 2-dim array filled with undefined values
 * @param {Number} rowSize
 * @param {Number} columnSize
 * @returns {undefined[][]}
 */
export function createMatrix(rowSize, columnSize) {
  const sizeArgs = [rowSize, columnSize]
  if (sizeArgs.some((size) => !isDefined(size))) return error.na
  if (sizeArgs.some((size) => size <= 0)) return error.value

  return Array.from({ length: rowSize }, () => Array.from({ length: columnSize }, () => undefined))
}

export function fillMatrix(matrix, fill_value) {
  if (!matrix) {
    return error.value
  }

  if (!matrix.every((el) => Array.isArray(el)) || matrix.length === 0) {
    matrix = [[...matrix]]
  }

  matrix.map((arr, i) => {
    arr.map((a, j) => {
      if (!a) {
        matrix[i][j] = 0
      }
    })
  })

  const longestArrayIndex = matrix.reduce((acc, arr, i) => (arr.length > matrix[acc].length ? i : acc), 0)
  const longestArrayLength = matrix[longestArrayIndex].length

  return matrix.map((el) => [...el, ...Array(longestArrayLength - el.length).fill(fill_value ? fill_value : 0)])
}

export function flatten() {
  let result

  if (arguments.length === 1) {
    const argument = arguments[0]
    result = isArrayLike(argument) ? argsToArray.apply(null, arguments) : [argument]
  } else {
    result = Array.from(arguments)
  }

  while (!isFlat(result)) {
    result = flattenShallow(result)
  }

  return result
}

export function flattenShallow(array) {
  if (!array || !array.reduce) {
    return [array]
  }

  // One element or none: like a reduce without an initial value, the element itself or a TypeError
  if (array.length < 2) {
    return array.reduce((a) => a)
  }

  // A loop, not a reduce that concatenates onto its accumulator: that copies the accumulator per element,
  // which is quadratic in the number of rows of a range
  const result = []

  for (let i = 0; i < array.length; ++i) {
    const value = array[i]

    if (Array.isArray(value)) {
      for (let j = 0; j < value.length; ++j) {
        result.push(value[j])
      }
    } else {
      result.push(value)
    }
  }

  return result
}

export function initial(array, idx) {
  idx = idx || 1

  if (!array || typeof array.slice !== 'function') {
    return array
  }

  return array.slice(0, array.length - idx)
}

export function isArrayLike(a) {
  return a != null && typeof a.length === 'number' && typeof a !== 'string'
}

export function isFlat(array) {
  if (!array) {
    return false
  }

  for (let i = 0; i < array.length; ++i) {
    if (Array.isArray(array[i])) {
      return false
    }
  }

  return true
}

export function rest(array, idx) {
  idx = idx || 1

  if (!array || typeof array.slice !== 'function') {
    return array
  }

  return array.slice(idx)
}

export function transpose(matrix) {
  if (!matrix) {
    return error.value
  }

  return matrix[0].map((col, i) => matrix.map((row) => row[i]))
}

// Databases
export function findField(database, title) {
  let index = null

  arrayEach(database, (value, i) => {
    if (value[0] === title) {
      index = i

      return false
    }
  })

  // Return error if the input field title is incorrect
  if (index == null) {
    return error.value
  }

  return index
}

// Errors
export function anyError() {
  for (let n = 0; n < arguments.length; n++) {
    if (arguments[n] instanceof Error) {
      return arguments[n]
    }
  }

  return undefined
}

export function anyIsError() {
  let n = arguments.length

  while (n--) {
    if (arguments[n] instanceof Error) {
      return true
    }
  }

  return false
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

// Numbers
export function cleanFloat(number) {
  const power = 1e14

  return Math.round(number * power) / power
}

export function numbers() {
  const possibleNumbers = flatten.apply(null, arguments)

  return possibleNumbers.filter((el) => typeof el === 'number')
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

// Parsers
export function parseBool(bool) {
  if (typeof bool === 'boolean') {
    return bool
  }

  if (bool instanceof Error) {
    return bool
  }

  if (typeof bool === 'number') {
    return bool !== 0
  }

  if (typeof bool === 'string') {
    const up = bool.toUpperCase()

    if (up === 'TRUE') {
      return true
    }

    if (up === 'FALSE') {
      return false
    }
  }

  if (bool instanceof Date && !isNaN(bool)) {
    return true
  }

  return error.value
}

export function parseDate(date) {
  if (!isNaN(date)) {
    if (date instanceof Date) {
      return new Date(date)
    }

    const d = parseFloat(date)

    if (d < 0 || d >= 2958466) {
      return error.num
    }

    return serialToDate(d)
  }

  if (typeof date === 'string') {
    date = /(\d{4})-(\d\d?)-(\d\d?)$/.test(date) ? new Date(date + 'T00:00:00.000') : new Date(date)

    if (!isNaN(date)) {
      return date
    }
  }

  return error.value
}

export function parseDateArray(arr) {
  let len = arr.length
  let parsed

  while (len--) {
    parsed = parseDate(arr[len])

    if (parsed === error.value) {
      return parsed
    }

    arr[len] = parsed
  }

  return arr
}

export function parseMatrix(matrix) {
  if (!matrix || (matrix.length && matrix.length === 0)) {
    return error.value
  }

  let pnarr

  for (let i = 0; i < matrix.length; i++) {
    pnarr = parseNumberArray(matrix[i])
    matrix[i] = pnarr

    if (pnarr instanceof Error) {
      return pnarr
    }
  }

  return matrix
}

export function parseNumber(value) {
  if (value === undefined || value === null) {
    return 0
  }

  // A number that is none is no valid argument, whereas one without bounds is left to the caller
  if (typeof value === 'number') {
    return Number.isNaN(value) ? error.value : value
  }

  return Array.isArray(value) && value.length === 1 ? parseNumber(value[0]) : toNumber(value)
}

export function parseNumberArray(arr) {
  let len

  if (!arr || (len = arr.length) === 0) {
    return error.value
  }

  let parsed

  while (len--) {
    if (arr[len] instanceof Error) {
      return arr[len]
    }

    parsed = parseNumber(arr[len])

    if (parsed instanceof Error) {
      return parsed
    }

    arr[len] = parsed
  }

  return arr
}

export function parseString(string) {
  if (string instanceof Error) {
    return string
  }

  if (string === undefined || string === null) {
    return ''
  }

  return string.toString()
}

// Strings
export function anyIsString() {
  let n = arguments.length

  while (n--) {
    if (typeof arguments[n] === 'string') {
      return true
    }
  }

  return false
}

// Misc
//Filters values from a given range based on multiple criteria.
//Returns an array containing the values that satisfy all the specified criteria.
export function applyCriteria() {
  const args = argsToArray(arguments)
  const range = parseNumberArray(flatten(args.shift()))
  if (range instanceof Error) {
    return range
  }

  const criterias = args
  const criteriaLength = criterias.length / 2

  for (let i = 0; i < criteriaLength; i++) {
    criterias[i * 2] = flatten(criterias[i * 2])
  }

  let values = []

  for (let i = 0; i < range.length; i++) {
    let isMetCondition = false

    for (let j = 0; j < criteriaLength; j++) {
      const valueToTest = criterias[j * 2][i]
      const criteria = criterias[j * 2 + 1]
      const isWildcard = criteria === void 0 || criteria === '*'
      let computedResult = false

      if (isWildcard) {
        computedResult = true
      } else {
        const tokenizedCriteria = evalExpression.parse(criteria + '')
        const tokens = [evalExpression.createToken(valueToTest, evalExpression.TOKEN_TYPE_LITERAL)].concat(
          tokenizedCriteria
        )

        computedResult = evalExpression.compute(tokens)
      }

      // Criterias are calculated as AND so any `false` breaks the loop as unmeet condition
      if (!computedResult) {
        isMetCondition = false
        break
      }

      isMetCondition = true
    }

    if (isMetCondition) {
      values.push(range[i])
    }
  }
  return values
}

// Empty cells (null or undefined) inside a range are ignored, as Excel ignores empty cells in range arguments
export function withoutEmpty(arr) {
  return Array.isArray(arr) ? arr.filter(isDefined) : arr
}

// For two paired ranges, a pair is ignored when either of its cells is empty
export function withoutEmptyPairs(arr1, arr2) {
  if (!Array.isArray(arr1) || !Array.isArray(arr2) || arr1.length !== arr2.length) {
    return [arr1, arr2]
  }

  // Preserve error propagation even when the other cell in that pair is empty.
  if (arr1.some((v) => v instanceof Error) || arr2.some((v) => v instanceof Error)) {
    return [arr1, arr2]
  }

  const a = []
  const b = []

  for (let i = 0; i < arr1.length; i++) {
    if (isDefined(arr1[i]) && isDefined(arr2[i])) {
      a.push(arr1[i])
      b.push(arr2[i])
    }
  }

  return [a, b]
}

export function isDefined(arg) {
  return arg !== undefined && arg !== null
}
