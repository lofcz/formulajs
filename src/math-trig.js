import * as error from './utils/error.js'
import * as utils from './utils/common.js'
import {
  aggregate,
  calculateByNumber,
  collectNumbers,
  isEmptyCell,
  numberOf,
  product,
  rangeNumbers,
  sum,
  sumCancelled
} from './utils/aggregate.js'
import { MAX_CELLS } from './utils/arrays.js'
import { selectByCriteria, selectByCriterion } from './utils/conditional.js'
import { finite, readNumber, readStrictNumber } from './utils/arguments.js'
import { toNumber, toStrictNumber, toText } from './utils/convert.js'
import { determinant, inverse } from './utils/matrix.js'
import { squarePairs } from './utils/pairs.js'
import { MIN_NORMAL, roundDecimals, roundToMultiple } from './utils/rounding.js'

// Angles beyond this are #NUM! in Excel
const MAX_ANGLE = 2 ** 27

function withinCircle(angle) {
  if (Math.abs(angle) >= MAX_ANGLE) {
    throw error.num
  }

  return angle
}

function nonZero(number) {
  if (number === 0) {
    throw error.div0
  }

  return number
}

/** A product or quotient below the smallest number with all digits is 0 in Excel. */
function withoutSubnormal(number) {
  return Math.abs(number) < MIN_NORMAL ? 0 : number
}

function calculate(number, fn) {
  return utils.catchError(() => finite(fn(readNumber(number))))
}

const MAX_DIGITS = 255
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
  return calculate(number, Math.acos)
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
  return calculate(number, Math.acosh)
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
  return calculate(number, (value) => Math.atan2(1, value))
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
  return calculate(number, (value) => Math.atanh(1 / value))
}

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
  return calculate(number, Math.asin)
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
  return calculate(number, Math.asinh)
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
  return calculate(number, Math.atan)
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
  return utils.catchError(() => {
    x_num = readNumber(x_num)
    y_num = readNumber(y_num)

    return x_num === 0 && y_num === 0 ? error.div0 : withoutSubnormal(Math.atan2(y_num, x_num))
  })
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
  return calculate(number, Math.atanh)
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
  return utils.catchError(() => {
    number = Math.trunc(readNumber(number))
    radix = Math.trunc(readNumber(radix))
    min_length = Math.trunc(readNumber(min_length))

    if (
      number < 0 ||
      number > Number.MAX_SAFE_INTEGER ||
      radix < 2 ||
      radix > 36 ||
      min_length < 0 ||
      min_length > MAX_DIGITS
    ) {
      return error.num
    }

    return number.toString(radix).toUpperCase().padStart(min_length, '0')
  })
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

  return utils.finiteOrNum(result)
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
  return calculate(number, (value) => Math.cos(withinCircle(value)))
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
  return calculate(number, Math.cosh)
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
  return calculate(number, (value) => 1 / nonZero(Math.tan(withinCircle(value))))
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
  return calculate(number, (value) => 1 / Math.tanh(nonZero(value)))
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
  return calculate(number, (value) => 1 / nonZero(Math.sin(withinCircle(value))))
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
  return calculate(number, (value) => 1 / Math.sinh(nonZero(value)))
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

  return utils.catchError(() => {
    const digits = toText(text)

    if (digits instanceof Error) {
      return digits
    }

    radix = Math.trunc(readNumber(radix))

    if (radix < 2 || radix > 36) {
      return error.num
    }

    if (digits.length > MAX_DIGITS) {
      return error.value
    }

    let result = 0

    for (const digit of digits.trim()) {
      const value = /^[0-9a-z]$/i.test(digit) ? parseInt(digit, 36) : radix

      if (value >= radix) {
        return error.num
      }

      result = result * radix + value
    }

    return finite(result)
  })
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
  return calculate(angle, (value) => (value / Math.PI) * 180)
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
  return calculate(number, (value) => Math.sign(value) * Math.ceil(Math.abs(value) / 2) * 2 + 0)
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

  return calculate(number, Math.exp)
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
  return utils.catchError(() => {
    const n = Math.trunc(readStrictNumber(number))

    if (n < -1) {
      return error.num
    }

    let result = 1

    for (let factor = n; factor > 1 && result !== Infinity; factor -= 2) {
      result *= factor
    }

    return finite(result)
  })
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

// Numbers of GCD and LCM. The first argument is needed, later ones may be left empty. Empty cells do not count, but one
// number has to be there.
function divisorNumbers(args) {
  if (args[0] === undefined) {
    throw error.na
  }

  const numbers = args
    .filter((arg) => arg !== undefined)
    .flat(Infinity)
    .filter((value) => value !== null && value !== undefined)
    .map((value) => Math.trunc(readStrictNumber(value)))

  if (numbers.length === 0) {
    throw error.value
  }

  if (numbers.some((number) => number < 0 || number > Number.MAX_SAFE_INTEGER)) {
    throw error.num
  }

  return numbers
}

function greatestDivisor(a, b) {
  while (b !== 0) {
    ;[a, b] = [b, a % b]
  }

  return a
}

/**
 * Returns the greatest common divisor.
 *
 * Category: Math and trigonometry
 *
 * @param {*} args number1, number2, ... Number1 is required, subsequent numbers are optional. 1 to 255 values. If any value is not an integer, it is truncated.
 * @returns
 */
export function GCD(...args) {
  return utils.catchError(() => divisorNumbers(args).reduce(greatestDivisor))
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
export function LCM(...args) {
  return utils.catchError(() => {
    const numbers = divisorNumbers(args)

    if (numbers.includes(0)) {
      return 0
    }

    let result = 1

    for (const number of numbers) {
      result = (result / greatestDivisor(result, number)) * number

      // the next step needs an exact whole number
      if (result > Number.MAX_SAFE_INTEGER) {
        return error.num
      }
    }

    return result
  })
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
  return calculate(number, Math.log)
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
  return utils.catchError(() => {
    number = readNumber(number)
    base = base === undefined ? 10 : readNumber(base)

    if (number <= 0 || base <= 0) {
      return error.num
    }

    if (base === 10) {
      return Math.log10(number)
    }

    return base === 2 ? Math.log2(number) : Math.log(number) / nonZero(Math.log(base))
  })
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
  return calculate(number, Math.log10)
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

/**
 * Returns the matrix determinant of an array.
 *
 * Category: Math and trigonometry
 *
 * @param {*} array A numeric array with an equal number of rows and columns.
 * @returns
 */
export function MDETERM(array) {
  return aggregate(() => determinant(squareMatrix(array)))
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
    const rows = inverse(squareMatrix(array))

    return rows.map((row) => row.map(finite))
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

    const columns = factors[0].map((_, column) => factors.map((row) => row[column]))
    const products = rows.map((row) =>
      columns.map((column) => row.reduce((total, value, k) => total + withoutSubnormal(value * column[k]), 0))
    )

    return products.flat().every(Number.isFinite) ? products : error.num
  })
}

/**
 * MOD for a remainder below the smallest normal number whose sign is not that of the divisor. Excel multiplies the
 * quotient by the divisor in two halves of their digits. It gives up where a half of the divisor is subnormal itself or
 * the quotient has two halves, and it loses the sign of the smallest remainders.
 */
function addSubnormal(remainder, quotient, divisor) {
  const exponent = Math.floor(Math.log2(Math.abs(divisor)))
  const lowHalf = Math.abs(divisor) % 2 ** Math.max(exponent - 25, -1074)

  if (quotient !== 0 && ((lowHalf !== 0 && lowHalf < MIN_NORMAL) || Math.abs(quotient) >= 2 ** 26)) {
    return error.num
  }

  const size = Math.abs(remainder)
  const result = Math.abs(divisor) + (size <= 2 ** -1027 ? size : -size)

  return result === Math.abs(divisor) ? 0 : result * Math.sign(divisor)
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

  const isSubnormal = Math.abs(remainder) < MIN_NORMAL

  if (remainder < 0 === divisor < 0) {
    return isSubnormal ? error.num : remainder
  }

  if (isSubnormal) {
    return addSubnormal(remainder, Math.trunc(number / divisor), divisor)
  }

  const result = remainder + divisor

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
  return utils.catchError(() => {
    number = readStrictNumber(number)
    multiple = readStrictNumber(multiple)

    if (number * multiple < 0) {
      return error.num
    }

    return Math.sign(number) * roundToMultiple(Math.abs(number), Math.abs(multiple), Math.round) + 0
  })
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

  return utils.finiteOrNum(result)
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

  return utils.catchError(() => {
    // Of an array the first element counts
    const size = Math.trunc(readNumber([dimension].flat(Infinity)[0]))

    if (size < 1) {
      return error.value
    }

    if (size * size > MAX_CELLS) {
      return error.num
    }

    return Array.from({ length: size }, (_, row) => {
      const line = new Array(size).fill(0)
      line[row] = 1

      return line
    })
  })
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
  return calculate(number, (value) => (value < 0 ? -1 : 1) * Math.max(1, Math.ceil((Math.abs(value) - 1) / 2) * 2 + 1))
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
  return utils.catchError(() => {
    number = readNumber(number)
    power = readNumber(power)

    if (number === 0 && power === 0) {
      return error.num
    }

    // x^-n is 1/x^n: #DIV/0! when x^n is 0 or as good as 0
    if (power < 0 && Math.pow(Math.abs(number), -power) < MIN_NORMAL) {
      return error.div0
    }

    // An odd root of a negative number is real
    if (number < 0 && !Number.isInteger(power)) {
      const degree = Math.round(1 / power)

      if (degree % 2 !== 0 && 1 / degree === power) {
        return finite(-Math.pow(-number, power))
      }
    }

    return finite(Math.pow(number, power))
  })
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
  return utils.catchError(() => {
    numerator = readStrictNumber(numerator)
    denominator = readStrictNumber(denominator)

    return finite(Math.trunc(numerator / nonZero(denominator))) + 0
  })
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
  return calculate(angle, (value) => value * (Math.PI / 180))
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
  return utils.catchError(() => {
    const smallest = Math.ceil(readStrictNumber(bottom))
    const largest = Math.floor(readStrictNumber(top))

    if (smallest > largest) {
      return error.num
    }

    const random = Math.random()

    // The width of the range may be beyond the range of numbers
    return Number.isFinite(largest - smallest)
      ? smallest + Math.floor(random * (largest - smallest + 1))
      : Math.floor(random * largest + (1 - random) * smallest)
  })
}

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

  return utils.finiteOrNum(rounded)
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
  return calculate(number, (value) => 1 / Math.cos(withinCircle(value)))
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
  return calculate(number, (value) => 1 / Math.cosh(value))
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

  return utils.finiteOrNum(result)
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
  return calculate(number, (value) => Math.sin(withinCircle(value)))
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
  return calculate(number, Math.sinh)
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
  return calculate(number, Math.sqrt)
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
  return utils.catchError(() => finite(Math.sqrt(readStrictNumber(number) * Math.PI)))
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
  return aggregate(() => sum(rangeNumbers(selectByCriterion(range, criteria, sum_range))))
}

/**
 * Adds the values in a range that meet multiple criteria.
 *
 * Category: Math and trigonometry
 *
 * @returns
 */
export function SUMIFS(sum_range, ...criteria) {
  return aggregate(() => sum(rangeNumbers(selectByCriteria(sum_range, criteria), { isLogical: true })))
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
    // an empty cell on its own is no array
    if (arrays.length === 0 || (arrays.length === 1 && isEmptyCell(arrays[0]))) {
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

function sumPairs(array_x, array_y, calculate) {
  if (array_x === undefined || array_y === undefined) {
    return error.na
  }

  return aggregate(() => {
    const pairs = squarePairs(array_x, array_y)

    if (pairs.length === 0) {
      throw error.div0
    }

    return sum(pairs.map(([x, y]) => calculate(x, y)))
  })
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
  return sumPairs(array_x, array_y, (x, y) => x * x - y * y)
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
  return sumPairs(array_x, array_y, (x, y) => x * x + y * y)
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
  return sumPairs(array_x, array_y, (x, y) => (x - y) ** 2)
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
  return calculate(number, (value) => Math.tan(withinCircle(value)))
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
  return calculate(number, Math.tanh)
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
