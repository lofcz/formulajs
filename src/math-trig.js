import * as error from './utils/error.js'
import * as evalExpression from './utils/criteria-eval.js'
import * as utils from './utils/common.js'
import {
  aggregate,
  calculateByNumber,
  collectNumbers,
  numberOf,
  product,
  rangeNumbers,
  sum,
  sumCancelled
} from './utils/aggregate.js'
import { toNumber, toStrictNumber, toText } from './utils/convert.js'
import { roundDecimals, roundToMultiple } from './utils/rounding.js'

const MAX_CELLS = 10000000

const ROMAN_CHARACTERS = 'MDCLXVI'
const ROMAN_VALUES = [1000, 500, 100, 50, 10, 5, 1]

/**
 * Returns the absolute value of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The real number of which you want the absolute value.
 * @returns
 */
export function ABS(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  const result = Math.abs(number)

  return result
}

/**
 * Returns the arccosine of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The cosine of the angle you want and must be from -1 to 1.
 * @returns
 */
export function ACOS(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  let result = Math.acos(number)

  if (isNaN(result)) {
    result = error.num
  }

  return result
}

/**
 * Returns the inverse hyperbolic cosine of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number Any real number equal to or greater than 1.
 * @returns
 */
export function ACOSH(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  let result = Math.log(number + Math.sqrt(number * number - 1))

  if (isNaN(result)) {
    result = error.num
  }

  return result
}

/**
 * Returns the arccotangent of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number Number is the cotangent of the angle you want. This must be a real number.
 * @returns
 */
export function ACOT(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  const result = Math.atan(1 / number)

  return result
}

/**
 * Returns the hyperbolic arccotangent of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The absolute value of Number must be greater than 1.
 * @returns
 */
export function ACOTH(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  let result = 0.5 * Math.log((number + 1) / (number - 1))

  if (isNaN(result)) {
    result = error.num
  }

  return result
}

// TODO: use options
/**
 * Returns an aggregate in a list or database.
 *
 * Category: Math and trigonometry
 *
 * @param {*} function_num A number 1 to 19 that specifies which function to use.
 * @param {*} options A numerical value that determines which values to ignore in the evaluation range for the function. Note: The function will not ignore hidden rows, nested subtotals or nested aggregates if the array argument includes a calculation, for example: =AGGREGATE(14,3,A1:A100*(A1:A100>0),1)
 * @param {*} ref1 The first numeric argument for functions that take multiple numeric arguments for which you want the aggregate value.
 * @param {*} [ref2] Optional. Numeric arguments 2 to 253 for which you want the aggregate value. For functions that take an array, ref1 is an array, an array formula, or a reference to a range of values for which you want the aggregate value. Ref2 is a second argument that is required for certain functions.
 * @returns
 */
export function AGGREGATE(function_num, options, ref1, ...refs) {
  return aggregate(() => {
    const option = Math.trunc(numberOf(options))
    const functionNumber = Math.trunc(numberOf(function_num))

    if (option < 0 || option > 7) {
      return error.value
    }

    return calculateByNumber(functionNumber, [ref1, ...refs], { ignoreErrors: [2, 3, 6, 7].includes(option) })
  })
}

/**
 * Converts a Roman number to Arabic, as a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} text A string enclosed in quotation marks, an empty string (""), or a reference to a value containing text.
 * @returns
 */
export function ARABIC(text) {
  text = toText(text)

  if (text instanceof Error) {
    return text
  }

  const numeral = text.trim().toUpperCase()

  if (numeral.length > 255 || !/^-?[MDCLXVI]*$/.test(numeral)) {
    return error.value
  }

  const values = Array.from(numeral.replace('-', ''), (char) => ROMAN_VALUES[ROMAN_CHARACTERS.indexOf(char)])
  // a smaller character before a larger one is subtracted
  const total = values.reduce((sum, value, i) => sum + (value < values[i + 1] ? -value : value), 0)

  return numeral.startsWith('-') && total !== 0 ? -total : total
}

/**
 * Returns the arcsine of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The sine of the angle you want and must be from -1 to 1.
 * @returns
 */
export function ASIN(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  let result = Math.asin(number)

  if (isNaN(result)) {
    result = error.num
  }

  return result
}

/**
 * Returns the inverse hyperbolic sine of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number Any real number.
 * @returns
 */
export function ASINH(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  return Math.log(number + Math.sqrt(number * number + 1))
}

/**
 * Returns the arctangent of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The tangent of the angle you want.
 * @returns
 */
export function ATAN(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  return Math.atan(number)
}

/**
 * Returns the arctangent from x- and y-coordinates.
 *
 * Category: Math and trigonometry
 *
 * @param {*} x_num The x-coordinate of the point.
 * @param {*} y_num The y-coordinate of the point.
 * @returns
 */
export function ATAN2(x_num, y_num) {
  x_num = utils.parseNumber(x_num)
  y_num = utils.parseNumber(y_num)
  const anyError = utils.anyError(x_num, y_num)

  if (anyError) {
    return anyError
  }

  if (x_num === 0 && y_num === 0) {
    return error.div0
  }

  return Math.atan2(y_num, x_num)
}

/**
 * Returns the inverse hyperbolic tangent of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number Any real number between 1 and -1.
 * @returns
 */
export function ATANH(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  let result = Math.log((1 + number) / (1 - number)) / 2

  if (isNaN(result)) {
    result = error.num
  }

  return result
}

/**
 * Converts a number into a text representation with the given radix (base).
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The number that you want to convert. Must be an integer greater than or equal to 0 and less than 2^53.
 * @param {*} radix The base radix that you want to convert the number into. Must be an integer greater than or equal to 2 and less than or equal to 36.
 * @param {*} [min_length] Optional. The minimum length of the returned string. Must be an integer greater than or equal to 0.
 * @returns
 */
export function BASE(number, radix, min_length) {
  number = utils.parseNumber(number)
  radix = utils.parseNumber(radix)
  min_length = utils.parseNumber(min_length)
  const anyError = utils.anyError(number, radix, min_length)

  if (anyError) {
    return anyError
  }

  if (radix === 0) {
    return error.num
  }

  const result = number.toString(radix).toUpperCase()

  return new Array(Math.max(min_length + 1 - result.length, 0)).join('0') + result
}

/**
 * Rounds a number to the nearest integer or to the nearest multiple of significance.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The value you want to round.
 * @param {*} significance The multiple to which you want to round.
 * @param {*} [mode] Optional. For negative numbers, controls whether Number is rounded toward or away from zero.
 * @returns
 */
export function CEILING(number, significance) {
  number = toNumber(number)
  significance = toNumber(significance)

  const someError = utils.anyError(number, significance)

  if (someError) {
    return someError
  }

  if (number > 0 && significance < 0) {
    return error.num
  }

  // two negative numbers round away from zero
  return significance < 0
    ? 0 - roundToMultiple(-number, -significance, Math.ceil)
    : roundToMultiple(number, significance, Math.ceil)
}

/**
 * Rounds a number up, to the nearest integer or to the nearest multiple of significance.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The value you want to round.
 * @param {*} [significance] Optional. This is the number of significant digits after the decimal point to which number is to be rounded.
 * @param {*} [mode] Optional. For negative numbers, controls whether Number is rounded toward or away from zero.
 * @returns
 */
CEILING.MATH = (number, significance = 1, mode = 0) => {
  number = toNumber(number)
  significance = toNumber(significance)
  mode = toNumber(mode)

  const someError = utils.anyError(number, significance, mode)

  if (someError) {
    return someError
  }

  // with a mode a negative number rounds away from zero
  return number < 0 && mode !== 0
    ? 0 - roundToMultiple(-number, Math.abs(significance), Math.ceil)
    : roundToMultiple(number, Math.abs(significance), Math.ceil)
}

/**
 * Rounds a number up, to the nearest integer or to the nearest multiple of significance.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The value you want to round.
 * @param {*} [significance] Optional. This is the number of significant digits after the decimal point to which number is to be rounded.
 * @returns
 */
CEILING.PRECISE = (number, significance) => {
  return CEILING.MATH(number, significance)
}

// Every step is a number of combinations itself and so a whole number
function countCombinations(number, chosen) {
  const count = Math.min(chosen, number - chosen)
  let result = 1

  for (let i = 1; i <= count && result !== Infinity; i++) {
    const factor = number - count + i
    const next = (result * factor) / i

    result = Number.isFinite(next) ? next : result * (factor / i)
  }

  return result
}

/**
 * Returns the number of combinations for a given number of objects.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The number of items.
 * @param {*} number_chosen The number of items in each combination.
 * @returns
 */
export function COMBIN(number, number_chosen) {
  number = utils.truncate(toNumber(number))
  number_chosen = utils.truncate(toNumber(number_chosen))

  const someError = utils.anyError(number, number_chosen)

  if (someError) {
    return someError
  }

  if (number_chosen < 0 || number < number_chosen) {
    return error.num
  }

  const result = countCombinations(number, number_chosen)

  return Number.isFinite(result) ? result : error.num
}

/**
 * Returns the number of combinations with repetitions for a given number of items.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number Must be greater than or equal to 0, and greater than or equal to Number_chosen. Non-integer values are truncated.
 * @param {*} number_chosen Must be greater than or equal to 0. Non-integer values are truncated.
 * @returns
 */
export function COMBINA(number, number_chosen) {
  number = utils.truncate(toNumber(number))
  number_chosen = utils.truncate(toNumber(number_chosen))

  const someError = utils.anyError(number, number_chosen)

  if (someError) {
    return someError
  }

  if (number_chosen < 0 || number < number_chosen) {
    return error.num
  }

  return number === 0 ? 1 : COMBIN(number + number_chosen - 1, number - 1)
}

/**
 * Returns the cosine of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The angle in radians for which you want the cosine.
 * @returns
 */
export function COS(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  return Math.cos(number)
}

/**
 * Returns the hyperbolic cosine of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number Any real number for which you want to find the hyperbolic cosine.
 * @returns
 */
export function COSH(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  return (Math.exp(number) + Math.exp(-number)) / 2
}

/**
 * Returns the hyperbolic cosine of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The angle in radians for which you want the cotangent.
 * @returns
 */
export function COT(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  if (number === 0) {
    return error.div0
  }

  return 1 / Math.tan(number)
}

/**
 * Returns the cotangent of an angle.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number
 * @returns
 */
export function COTH(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  if (number === 0) {
    return error.div0
  }

  const e2 = Math.exp(2 * number)

  return (e2 + 1) / (e2 - 1)
}

/**
 * Returns the cosecant of an angle.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number
 * @returns
 */
export function CSC(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  if (number === 0) {
    return error.div0
  }

  return 1 / Math.sin(number)
}

/**
 * Returns the hyperbolic cosecant of an angle.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number
 * @returns
 */
export function CSCH(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  if (number === 0) {
    return error.div0
  }

  return 2 / (Math.exp(number) - Math.exp(-number))
}

/**
 * Converts a text representation of a number in a given base into a decimal number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} text
 * @param {*} radix Radix must be an integer.
 * @returns
 */
export function DECIMAL(text, radix) {
  if (arguments.length < 2) {
    return error.na
  }

  text = text || '0'
  radix = utils.parseNumber(radix)
  const anyError = utils.anyError(text, radix)

  if (anyError) {
    return anyError
  }

  if (radix === 0) {
    return error.num
  }

  const result = parseInt(text, radix)

  if (isNaN(result)) {
    return error.num
  }

  return result
}

/**
 * Converts radians to degrees.
 *
 * Category: Math and trigonometry
 *
 * @param {*} angle The angle in radians that you want to convert.
 * @returns
 */
export function DEGREES(angle) {
  angle = utils.parseNumber(angle)

  if (angle instanceof Error) {
    return angle
  }

  return (angle * 180) / Math.PI
}

/**
 * Rounds a number up to the nearest even integer.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The value to round.
 * @returns
 */
export function EVEN(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  return CEILING.MATH(number, -2, -1)
}

/**
 * Returns e raised to the power of a given number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The exponent applied to the base e.
 * @returns
 */
export function EXP(number) {
  if (arguments.length < 1) {
    return error.na
  }

  if (arguments.length > 1) {
    return error.error
  }

  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  number = Math.exp(number)

  return number
}

/**
 * Returns the factorial of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The nonnegative number for which you want the factorial. If number is not an integer, it is truncated.
 * @returns
 */
export function FACT(number) {
  number = toNumber(number)

  if (number instanceof Error) {
    return number
  }

  const n = Math.trunc(number)

  if (number < 0 || n > 170) {
    return error.num
  }

  let result = 1

  for (let i = 2; i <= n; i++) {
    result *= i
  }

  return result
}

/**
 * Returns the double factorial of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The value for which to return the double factorial. If number is not an integer, it is truncated.
 * @returns
 */
export function FACTDOUBLE(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  const n = Math.floor(number)

  return n <= 0 ? 1 : n * FACTDOUBLE(n - 2)
}

/**
 * Rounds a number down, toward zero.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The numeric value you want to round.
 * @param {*} significance The multiple to which you want to round.
 * @returns
 */
export function FLOOR(number, significance) {
  number = toNumber(number)
  significance = toNumber(significance)

  const someError = utils.anyError(number, significance)

  if (someError) {
    return someError
  }

  if (significance === 0) {
    return error.div0
  }

  if (number > 0 && significance < 0) {
    return error.num
  }

  // two negative numbers round toward zero
  return significance < 0
    ? 0 - roundToMultiple(-number, -significance, Math.floor)
    : roundToMultiple(number, significance, Math.floor)
}

// TODO: Verify

/**
 * Rounds a number down, to the nearest integer or to the nearest multiple of significance.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The number to be rounded down.
 * @param {*} [significance] Optional. The multiple to which you want to round.
 * @param {*} [mode] Optional. The direction (toward or away from 0) to round negative numbers.
 * @returns
 */
FLOOR.MATH = (number, significance = 1, mode = 0) => {
  number = toNumber(number)
  significance = toNumber(significance)
  mode = toNumber(mode)

  const someError = utils.anyError(number, significance, mode)

  if (someError) {
    return someError
  }

  // with a mode a negative number rounds toward zero
  return number < 0 && mode !== 0
    ? 0 - roundToMultiple(-number, Math.abs(significance), Math.floor)
    : roundToMultiple(number, Math.abs(significance), Math.floor)
}

// Deprecated

/**
 * Rounds a number the nearest integer or to the nearest multiple of significance. Regardless of the sign of the number, the number is rounded up.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The value to be rounded.
 * @param {*} [significance] Optional. The multiple to which number is to be rounded. If significance is omitted, its default value is 1.
 * @returns
 */
FLOOR.PRECISE = (number, significance) => {
  return FLOOR.MATH(number, significance)
}

// adapted http://rosettacode.org/wiki/Greatest_common_divisor#JavaScript
/**
 * Returns the greatest common divisor.
 *
 * Category: Math and trigonometry
 *
 * @param {*} args number1, number2, ... Number1 is required, subsequent numbers are optional. 1 to 255 values. If any value is not an integer, it is truncated.
 * @returns
 */
export function GCD() {
  const range = utils.parseNumberArray(utils.flatten(arguments))

  if (range instanceof Error) {
    return range
  }

  const n = range.length
  const r0 = range[0]
  let x = r0 < 0 ? -r0 : r0

  for (let i = 1; i < n; i++) {
    const ri = range[i]
    let y = ri < 0 ? -ri : ri

    while (x && y) {
      if (x > y) {
        x %= y
      } else {
        y %= x
      }
    }

    x += y
  }

  return x
}

/**
 * Rounds a number down to the nearest integer.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The real number you want to round down to an integer.
 * @returns
 */
export function INT(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  return Math.floor(number)
}

export const ISO = {
  CEILING: CEILING.PRECISE
}

/**
 * Returns the least common multiple.
 *
 * Category: Math and trigonometry
 *
 * @param {*} args number1, number2,... Number1 is required, subsequent numbers are optional. 1 to 255 values for which you want the least common multiple. If value is not an integer, it is truncated.
 * @returns
 */
export function LCM() {
  // Credits: Jonas Raoni Soares Silva
  const o = utils.parseNumberArray(utils.flatten(arguments))

  if (o instanceof Error) {
    return o
  }

  for (var i, j, n, d, r = 1; (n = o.pop()) !== undefined;) {
    if (n === 0) {
      return 0
    }

    while (n > 1) {
      if (n % 2) {
        for (i = 3, j = Math.floor(Math.sqrt(n)); i <= j && n % i; i += 2) {
          // empty
        }

        d = i <= j ? i : n
      } else {
        d = 2
      }

      for (n /= d, r *= d, i = o.length; i; o[--i] % d === 0 && (o[i] /= d) === 1 && o.splice(i, 1)) {
        // empty
      }
    }
  }

  return r
}

/**
 * Returns the natural logarithm of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The positive real number for which you want the natural logarithm.
 * @returns
 */
export function LN(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  if (number === 0) {
    return error.num
  }

  return Math.log(number)
}

/**
 * Returns the logarithm of a number to a specified base.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The positive real number for which you want the logarithm.
 * @param {*} [base] Optional. The base of the logarithm. If base is omitted, it is assumed to be 10.
 * @returns
 */
export function LOG(number, base) {
  number = utils.parseNumber(number)
  base = base ? utils.parseNumber(base) : 10
  const anyError = utils.anyError(number, base)
  if (anyError) {
    return anyError
  }

  if (number === 0 || base === 0) {
    return error.num
  }

  return Math.log(number) / Math.log(base)
}

/**
 * Returns the base-10 logarithm of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The positive real number for which you want the base-10 logarithm.
 * @returns
 */
export function LOG10(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  if (number === 0) {
    return error.num
  }

  return Math.log(number) / Math.log(10)
}

// Rows of a matrix argument; throws #VALUE! unless every cell is a number
function numericMatrix(array) {
  const rows = utils.toRows(array)
  const invalid = rows.flat().find((value) => typeof value !== 'number')

  if (invalid instanceof Error) {
    throw invalid
  }

  if (
    rows[0].length === 0 ||
    rows.some((row) => row.length !== rows[0].length || row.some((value) => typeof value !== 'number'))
  ) {
    throw error.value
  }

  return rows
}

function squareMatrix(array) {
  const rows = numericMatrix(array)

  if (rows.length !== rows[0].length) {
    throw error.value
  }

  return rows.map((row) => [...row])
}

// Moves the row with the largest value in a column to the diagonal; returns whether two rows changed places
function pivot(rows, column) {
  let best = column

  for (let row = column + 1; row < rows.length; row++) {
    if (Math.abs(rows[row][column]) > Math.abs(rows[best][column])) {
      best = row
    }
  }

  const moved = rows[best]
  rows[best] = rows[column]
  rows[column] = moved

  return best !== column
}

/**
 * Returns the matrix determinant of an array.
 *
 * Category: Math and trigonometry
 *
 * @param {*} array A numeric array with an equal number of rows and columns.
 * @returns
 */
export function MDETERM(array) {
  return aggregate(() => {
    const rows = squareMatrix(array)
    let determinant = 1

    for (let column = 0; column < rows.length; column++) {
      if (pivot(rows, column)) {
        determinant = -determinant
      }

      const diagonal = rows[column][column]

      if (diagonal === 0) {
        return 0
      }

      determinant *= diagonal

      for (let row = column + 1; row < rows.length; row++) {
        const factor = rows[row][column] / diagonal

        for (let k = column; k < rows.length; k++) {
          rows[row][k] -= factor * rows[column][k]
        }
      }
    }

    return determinant
  })
}

/**
 * Returns the inverse matrix of an array.
 *
 * Category: Math and trigonometry
 *
 * @param {*} array A numeric array with an equal number of rows and columns.
 * @returns
 */
export function MINVERSE(array) {
  return utils.catchError(() => {
    const rows = squareMatrix(array)
    const size = rows.length

    if (size * size > MAX_CELLS) {
      return error.num
    }

    const largest = rows.flat().reduce((max, value) => Math.max(max, Math.abs(value)), 0)

    // the unit matrix on the right becomes the inverse
    rows.forEach((row, i) => row.push(...Array.from({ length: size }, (_, column) => (i === column ? 1 : 0))))

    for (let column = 0; column < size; column++) {
      pivot(rows, column)

      const diagonal = rows[column][column]

      if (Math.abs(diagonal) <= largest * 1e-15) {
        return error.num
      }

      rows[column] = rows[column].map((value) => value / diagonal)

      for (let row = 0; row < size; row++) {
        const factor = rows[row][column]

        if (row !== column && factor !== 0) {
          for (let k = 0; k < 2 * size; k++) {
            rows[row][k] -= factor * rows[column][k]
          }
        }
      }
    }

    return rows.map((row) => row.slice(size).map((value) => (Math.abs(value) < 1e-15 ? 0 : value)))
  })
}

/**
 * Returns the matrix product of two arrays. The result is an array with the same number of rows as array1 and the same number of columns as array2.
 *
 * Category: Math and trigonometry
 *
 * @param {*} array1 Required. 1st array you want to multiply.
 * @param {*} array2 Required. 2nd array you want to multiply.
 * @returns
 */
export function MMULT(array1, array2) {
  return utils.catchError(() => {
    const rows = numericMatrix(array1)
    const factors = numericMatrix(array2)

    if (rows[0].length !== factors.length) {
      return error.value
    }

    if (rows.length * factors[0].length > MAX_CELLS) {
      return error.num
    }

    return rows.map((row) => factors[0].map((_, column) => sum(row.map((value, k) => value * factors[k][column]))))
  })
}

/**
 * Returns the remainder from division.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The number for which you want to find the remainder.
 * @param {*} divisor The number by which you want to divide number.
 * @returns
 */
export function MOD(number, divisor) {
  number = toNumber(number)
  divisor = toNumber(divisor)

  const someError = utils.anyError(number, divisor)

  if (someError) {
    return someError
  }

  if (divisor === 0) {
    return error.div0
  }

  // the largest quotient Excel accepts
  if (Math.abs(number / divisor) >= 1.1259e12) {
    return error.num
  }

  // The native remainder is exact and has the sign of the number, that of Excel the sign of the divisor
  const remainder = number % divisor

  if (remainder === 0) {
    return 0
  }

  const result = remainder < 0 === divisor < 0 ? remainder : remainder + divisor

  return result === divisor ? 0 : result
}

/**
 * Returns a number rounded to the desired multiple.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The value to round.
 * @param {*} multiple The multiple to which you want to round number.
 * @returns
 */
export function MROUND(number, multiple) {
  number = toStrictNumber(number)
  multiple = toStrictNumber(multiple)

  const someError = utils.anyError(number, multiple)

  if (someError) {
    return someError
  }

  if (number * multiple < 0) {
    return error.num
  }

  return Math.sign(number) * roundToMultiple(Math.abs(number), Math.abs(multiple), Math.round) + 0
}

/**
 * Returns the multinomial of a set of numbers.
 *
 * Category: Math and trigonometry
 *
 * @param {*} args number1, number2, ... Number1 is required, subsequent numbers are optional. 1 to 255 values for which you want the multinomial.
 * @returns
 */
export function MULTINOMIAL(...args) {
  // the first argument is needed, later ones may be left empty
  const numbers = [args[0], ...args.slice(1).filter((arg) => arg !== undefined)]
    .flat(Infinity)
    .map((value) => utils.truncate(toStrictNumber(value)))
  const someError = numbers.find((number) => number instanceof Error)

  if (someError) {
    return someError
  }

  if (numbers.some((number) => number < 0)) {
    return error.num
  }

  let sum = 0
  let result = 1

  for (const number of numbers) {
    sum += number
    result *= countCombinations(sum, number)
  }

  return Number.isFinite(result) ? result : error.num
}

/**
 * Returns the unit matrix for the specified dimension.
 *
 * Category: Math and trigonometry
 *
 * @param {*} dimension Required. Dimension is an integer specifying the dimension of the unit matrix that you want to return. It returns an array. The dimension has to be greater than zero.
 * @returns
 */
export function MUNIT(dimension) {
  if (arguments.length > 1) {
    return error.na
  }

  const number = toNumber(dimension)

  if (number instanceof Error) {
    return number
  }

  const size = Math.trunc(number)

  if (size < 1) {
    return error.value
  }

  if (size * size > MAX_CELLS) {
    return error.num
  }

  return Array.from({ length: size }, (_, row) => Array.from({ length: size }, (_, column) => (row === column ? 1 : 0)))
}

/**
 * Rounds a number up to the nearest odd integer.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number: The value to round.
 * @returns
 */
export function ODD(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  let temp = Math.ceil(Math.abs(number))
  temp = temp & 1 ? temp : temp + 1

  return number >= 0 ? temp : -temp
}

/**
 * Returns the share of a subset in the sum of all values.
 *
 * Category: Math and trigonometry
 *
 * @param {*} data_subset The values whose share you want.
 * @param {*} data_all The values that make up the whole.
 * @returns
 */
export function PERCENTOF(data_subset, data_all) {
  return aggregate(() => {
    const part = sum(rangeNumbers(data_subset))
    const total = sum(rangeNumbers(data_all))

    return total === 0 ? error.div0 : part / total
  })
}

/**
 * Returns the value of pi.
 *
 * Category: Math and trigonometry
 *
 * @returns
 */
export function PI() {
  return Math.PI
}

/**
 * Returns the result of a number raised to a power.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The base number. It can be any real number.
 * @param {*} power The exponent to which the base number is raised.
 * @returns
 */
export function POWER(number, power) {
  number = utils.parseNumber(number)
  power = utils.parseNumber(power)
  const anyError = utils.anyError(number, power)

  if (anyError) {
    return anyError
  }

  if (number === 0 && power === 0) {
    return error.num
  }

  const result = Math.pow(number, power)

  if (isNaN(result)) {
    return error.num
  }

  return result
}

/**
 * Multiplies its arguments.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number1 The first number or range that you want to multiply.
 * @param {*} args number2, ... Optional. Additional numbers or ranges that you want to multiply, up to a maximum of 255 arguments.
 * @returns
 */
export function PRODUCT(...args) {
  return aggregate(() => product(collectNumbers(args)))
}

/**
 * Returns the integer portion of a division.
 *
 * Category: Math and trigonometry
 *
 * @param {*} numerator The dividend.
 * @param {*} denominator The divisor.
 * @returns
 */
export function QUOTIENT(numerator, denominator) {
  numerator = utils.parseNumber(numerator)
  denominator = utils.parseNumber(denominator)
  const anyError = utils.anyError(numerator, denominator)

  if (anyError) {
    return anyError
  }

  if (denominator === 0) {
    return error.div0
  }

  return Math.trunc(numerator / denominator)
}

/**
 * Converts degrees to radians.
 *
 * Category: Math and trigonometry
 *
 * @param {*} angle An angle in degrees that you want to convert.
 * @returns
 */
export function RADIANS(angle) {
  angle = utils.parseNumber(angle)

  if (angle instanceof Error) {
    return angle
  }

  return (angle * Math.PI) / 180
}

/**
 * Returns a random number between 0 and 1.
 *
 * Category: Math and trigonometry
 *
 * @returns
 */
export function RAND() {
  return Math.random()
}

/**
 * Returns a random number between the numbers you specify.
 *
 * Category: Math and trigonometry
 *
 * @param {*} bottom The smallest integer RANDBETWEEN will return.
 * @param {*} top The largest integer RANDBETWEEN will return.
 * @returns
 */
export function RANDBETWEEN(bottom, top) {
  bottom = utils.parseNumber(bottom)
  top = utils.parseNumber(top)
  const anyError = utils.anyError(bottom, top)

  if (anyError) {
    return anyError
  }
  // Creative Commons Attribution 3.0 License
  // Copyright (c) 2012 eqcode

  return bottom + Math.ceil((top - bottom + 1) * Math.random()) - 1
}

// TODO
/**
 * Converts an arabic numeral to roman, as text.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The Arabic numeral you want converted.
 * @param {*} [form] Optional. How concise the numeral is, from 0 (default, the classic form) to 4.
 * @returns
 */
export function ROMAN(number, form = 0) {
  number = toNumber(number)

  // TRUE is the classic form, FALSE the most concise one
  const mode = typeof form === 'boolean' ? (form ? 0 : 4) : toNumber(form)
  const someError = utils.anyError(number, mode)

  if (someError) {
    return someError
  }

  let value = Math.floor(number)
  let roman = ''

  if (mode < 0 || mode >= 5 || value < 0 || value > 3999) {
    return error.value
  }

  const last = ROMAN_VALUES.length - 1

  for (let i = 0; i <= last; i += 2) {
    const digit = Math.floor(value / ROMAN_VALUES[i])

    if (digit % 5 === 4) {
      const larger = digit === 4 ? i - 1 : i - 2
      let smaller = i

      // a more concise form subtracts a smaller character where the rest allows it
      for (
        let step = 0;
        step < Math.floor(mode) && smaller < last && ROMAN_VALUES[larger] - ROMAN_VALUES[smaller + 1] <= value;
        step++
      ) {
        smaller++
      }

      roman += ROMAN_CHARACTERS[smaller] + ROMAN_CHARACTERS[larger]
      value += ROMAN_VALUES[smaller] - ROMAN_VALUES[larger]
    } else {
      roman += (digit > 4 ? ROMAN_CHARACTERS[i - 1] : '') + ROMAN_CHARACTERS[i].repeat(digit % 5)
      value %= ROMAN_VALUES[i]
    }
  }

  return roman
}

// Shared implementation of ROUND, ROUNDDOWN, ROUNDUP and TRUNC
function roundNumber(number, num_digits, round) {
  number = toNumber(number)
  num_digits = toNumber(num_digits)

  const someError = utils.anyError(number, num_digits)

  if (someError) {
    return someError
  }

  const rounded = roundDecimals(number, num_digits, round)

  return Number.isFinite(rounded) ? rounded : error.num
}

/**
 * Rounds a number to a specified number of digits.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The number that you want to round.
 * @param {*} num_digits The number of digits to which you want to round the number argument.
 * @returns
 */
export function ROUND(number, num_digits) {
  return roundNumber(number, num_digits, Math.round)
}

/**
 * Rounds a number down, toward zero.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number Any real number that you want rounded down.
 * @param {*} num_digits The number of digits to which you want to round number.
 * @returns
 */
export function ROUNDDOWN(number, num_digits) {
  return roundNumber(number, num_digits, Math.floor)
}

/**
 * Rounds a number up, away from zero.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number Any real number that you want rounded up.
 * @param {*} num_digits The number of digits to which you want to round number.
 * @returns
 */
export function ROUNDUP(number, num_digits) {
  return roundNumber(number, num_digits, Math.ceil)
}

/**
 * Returns the secant of an angle.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The angle in radians for which you want the secant.
 * @returns
 */
export function SEC(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  return 1 / Math.cos(number)
}

/**
 * Returns the hyperbolic secant of an angle.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The angle in radians for which you want the hyperbolic secant.
 * @returns
 */
export function SECH(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  return 2 / (Math.exp(number) + Math.exp(-number))
}

/**
 * Returns the sum of a power series based on the formula.
 *
 * Category: Math and trigonometry
 *
 * @param {*} x The input value to the power series.
 * @param {*} n The initial power to which you want to raise x.
 * @param {*} m The step by which to increase n for each term in the series.
 * @param {*} coefficients A set of coefficients by which each successive power of x is multiplied. The number of values in coefficients determines the number of terms in the power series. For example, if there are three values in coefficients, then there will be three terms in the power series.
 * @returns
 */
export function SERIESSUM(x, n, m, coefficients) {
  x = toStrictNumber(x)
  n = toStrictNumber(n)
  m = toStrictNumber(m)

  const list = [coefficients].flat(Infinity)
  const someError = utils.anyError(x, n, m) || (coefficients === undefined ? error.na : undefined)

  if (someError) {
    return someError
  }

  let result = 0

  for (let i = 0; i < list.length; i++) {
    if (typeof list[i] !== 'number') {
      return list[i] instanceof Error ? list[i] : error.value
    }

    result += list[i] * x ** (n + i * m)
  }

  return result
}

/**
 * Returns the sign of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number Any real number.
 * @returns
 */
export function SIGN(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  if (number < 0) {
    return -1
  } else if (number === 0) {
    return 0
  } else {
    return 1
  }
}

/**
 * Returns the sine of the given angle.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The angle in radians for which you want the sine.
 * @returns
 */
export function SIN(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  return Math.sin(number)
}

/**
 * Returns the hyperbolic sine of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number Any real number.
 * @returns
 */
export function SINH(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  return (Math.exp(number) - Math.exp(-number)) / 2
}

/**
 * Returns a positive square root.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The number for which you want the square root.
 * @returns
 */
export function SQRT(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  if (number < 0) {
    return error.num
  }

  return Math.sqrt(number)
}

/**
 * Returns the square root of (number * pi).
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The number by which pi is multiplied.
 * @returns
 */
export function SQRTPI(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  return Math.sqrt(number * Math.PI)
}

/**
 * Returns a subtotal in a list or database.
 *
 * Category: Math and trigonometry
 *
 * @param {*} function_num The number 1-11 or 101-111 that specifies the function to use for the subtotal. 1-11 includes manually-hidden rows, while 101-111 excludes them; filtered-out values are always excluded.
 * @param {*} ref1 The first named range or reference for which you want the subtotal.
 * @returns
 */
export function SUBTOTAL(function_num, ...refs) {
  return aggregate(() => {
    const functionNumber = Math.trunc(numberOf(function_num))
    // the numbers from 101 leave out hidden rows, of which nothing is known here
    const calculation = functionNumber > 100 ? functionNumber - 100 : functionNumber

    return calculation > 11 ? error.value : calculateByNumber(calculation, refs)
  })
}

/**
 * Adds its arguments.
 *
 * Category: Math and trigonometry
 *
 * @returns
 */
export function SUM(...args) {
  return aggregate(() => sumCancelled(collectNumbers(args)))
}

/**
 * Adds the values specified by a given criteria.
 *
 * Category: Math and trigonometry
 *
 * @param {*} range The range of values that you want evaluated by criteria. Cells in each range must be numbers or names, arrays, or references that contain numbers. Blank and text values are ignored.
 * @param {*} criteria The criteria in the form of a number, expression, a value reference, text, or a function that defines which values will be added.
 * @param {*} [sum_range] Optional. The actual values to add, if you want to add values other than those specified in the range argument. If the sum_range argument is omitted, Excel adds the values that are specified in the range argument (the same values to which the criteria is applied). Sum_range should be the same size and shape as range. If it isn't, performance may suffer, and the formula will sum a range of values that starts with the first value in sum_range but has the same dimensions as range.
 * @returns
 */
export function SUMIF(range, criteria, sum_range) {
  range = utils.flatten(range)

  sum_range = sum_range ? utils.flatten(sum_range) : range

  if (range instanceof Error) {
    return range
  }

  if (criteria === undefined || criteria === null || criteria instanceof Error) {
    return 0
  }

  let result = 0
  const isWildcard = criteria === '*'
  const tokenizedCriteria = isWildcard ? null : evalExpression.parse(criteria + '')

  for (let i = 0; i < range.length; i++) {
    const value = range[i]
    const sumValue = sum_range[i]

    if (isWildcard) {
      result += value
    } else {
      const tokens = [evalExpression.createToken(value, evalExpression.TOKEN_TYPE_LITERAL)].concat(tokenizedCriteria)

      result += evalExpression.compute(tokens) ? sumValue : 0
    }
  }

  return result
}

/**
 * Adds the values in a range that meet multiple criteria.
 *
 * Category: Math and trigonometry
 *
 * @returns
 */
export function SUMIFS() {
  const args = utils.argsToArray(arguments)
  args[0] = utils.arrayValuesToNumbers(utils.flatten(args[0]))

  const values = utils.applyCriteria(...args)
  return SUM(values)
}

/**
 * Returns the sum of the products of corresponding array components.
 *
 * Category: Math and trigonometry
 *
 * @returns
 */
export function SUMPRODUCT(...arrays) {
  return aggregate(() => {
    if (arrays.length === 0) {
      return error.value
    }

    const grids = arrays.map(utils.toRows)
    const [first] = grids

    if (grids.some((grid) => grid.length !== first.length || grid.some((row) => row.length !== first[0].length))) {
      return error.value
    }

    let total = 0

    for (let row = 0; row < first.length; row++) {
      for (let column = 0; column < first[0].length; column++) {
        let factor = 1

        for (const grid of grids) {
          const value = grid[row][column]

          if (value instanceof Error) {
            return value
          }

          // anything but a number counts as 0
          factor *= typeof value === 'number' ? value : 0
        }

        total += factor
      }
    }

    return total
  })
}

/**
 * Returns the sum of the squares of the arguments.
 *
 * Category: Math and trigonometry
 *
 * @param {*} args number1, number2, ... Number1 is required, subsequent numbers are optional. 1 to 255 arguments for which you want the sum of the squares. You can also use a single array or a reference to an array instead of arguments separated by commas.
 * @returns
 */
export function SUMSQ(...args) {
  return aggregate(() => sum(collectNumbers(args).map((number) => number * number)))
}

/**
 * Returns the sum of the difference of squares of corresponding values in two arrays.
 *
 * Category: Math and trigonometry
 *
 * @param {*} array_x The first array or range of values.
 * @param {*} array_y The second array or range of values.
 * @returns
 */
export function SUMX2MY2(array_x, array_y) {
  array_x = utils.parseNumberArray(utils.flatten(array_x))
  array_y = utils.parseNumberArray(utils.flatten(array_y))

  if (utils.anyIsError(array_x, array_y)) {
    return error.value
  }

  let result = 0

  for (let i = 0; i < array_x.length; i++) {
    result += array_x[i] * array_x[i] - array_y[i] * array_y[i]
  }

  return result
}

/**
 * Returns the sum of the sum of squares of corresponding values in two arrays.
 *
 * Category: Math and trigonometry
 *
 * @param {*} array_x The first array or range of values.
 * @param {*} array_y The second array or range of values.
 * @returns
 */
export function SUMX2PY2(array_x, array_y) {
  array_x = utils.parseNumberArray(utils.flatten(array_x))
  array_y = utils.parseNumberArray(utils.flatten(array_y))

  if (utils.anyIsError(array_x, array_y)) {
    return error.value
  }

  let result = 0
  array_x = utils.parseNumberArray(utils.flatten(array_x))
  array_y = utils.parseNumberArray(utils.flatten(array_y))

  for (let i = 0; i < array_x.length; i++) {
    result += array_x[i] * array_x[i] + array_y[i] * array_y[i]
  }

  return result
}

/**
 * Returns the sum of squares of differences of corresponding values in two arrays.
 *
 * Category: Math and trigonometry
 *
 * @param {*} array_x The first array or range of values.
 * @param {*} array_y The second array or range of values.
 * @returns
 */
export function SUMXMY2(array_x, array_y) {
  array_x = utils.parseNumberArray(utils.flatten(array_x))
  array_y = utils.parseNumberArray(utils.flatten(array_y))

  if (utils.anyIsError(array_x, array_y)) {
    return error.value
  }

  let result = 0
  array_x = utils.flatten(array_x)
  array_y = utils.flatten(array_y)

  for (let i = 0; i < array_x.length; i++) {
    result += Math.pow(array_x[i] - array_y[i], 2)
  }

  return result
}

/**
 * Returns the tangent of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The angle in radians for which you want the tangent.
 * @returns
 */
export function TAN(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  return Math.tan(number)
}

/**
 * Returns the hyperbolic tangent of a number.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number Any real number.
 * @returns
 */
export function TANH(number) {
  number = utils.parseNumber(number)

  if (number instanceof Error) {
    return number
  }

  const e2 = Math.exp(2 * number)

  return (e2 - 1) / (e2 + 1)
}

/**
 * Truncates a number to an integer.
 *
 * Category: Math and trigonometry
 *
 * @param {*} number The number you want to truncate.
 * @param {*} [num_digits] Optional. A number specifying the precision of the truncation. The default value for num_digits is 0 (zero).
 * @returns
 */
export function TRUNC(number, num_digits) {
  return roundNumber(number, num_digits, Math.floor)
}
