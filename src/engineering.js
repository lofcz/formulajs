import bessel from 'bessel'

import * as error from './utils/error.js'
import * as utils from './utils/common.js'
import { toStrictNumber, toText } from './utils/convert.js'
import { erf, erfc } from './utils/special-functions.js'
import { convertUnit, resolveUnit } from './utils/units.js'

// Digits of the bases and the numbers that fit into ten of them in two's complement; binary results have at most
// ten digits as well, whatever they are converted from
const BASES = {
  2: { digits: /^[01]{0,10}$/, min: -512, max: 511 },
  8: { digits: /^[0-7]{0,10}$/, min: -536870912, max: 536870911 },
  16: { digits: /^[0-9A-Fa-f]{0,10}$/, min: -549755813888, max: 549755813887 }
}

function parseBase(number, base) {
  if (number === undefined) {
    return error.na
  }

  if (typeof number === 'boolean') {
    return error.value
  }

  const digits = number === null ? '0' : typeof number === 'number' ? String(number) : toText(number)

  if (digits instanceof Error) {
    return digits
  }

  if (!BASES[base].digits.test(digits)) {
    return error.num
  }

  const value = digits === '' ? 0 : parseInt(digits, base)
  const limit = Math.pow(base, 10)

  return value >= limit / 2 ? value - limit : value
}

// Excel checks places before the number
function formatBase(number, base, places) {
  if (places !== undefined) {
    places = utils.truncate(toStrictNumber(places))

    if (places instanceof Error) {
      return places
    }

    if (places < 1 || places > 10) {
      return error.num
    }
  }

  if (number instanceof Error) {
    return number
  }

  const { min, max } = BASES[base]

  if (number < min || number > max) {
    return error.num
  }

  // Negative numbers take ten digits, however many places there are
  if (number < 0) {
    return (Math.pow(base, 10) + number).toString(base).toUpperCase()
  }

  const digits = number.toString(base).toUpperCase()

  return places < digits.length ? error.num : digits.padStart(places ?? 0, '0')
}

// { group, factor, name, scale } of a unit of CONVERT
function parseUnit(unit) {
  if (unit === undefined || unit instanceof Error) {
    return unit || error.na
  }

  if (typeof unit === 'boolean') {
    return error.value
  }

  return (typeof unit === 'string' && resolveUnit(unit)) || error.na
}

/**
 * Returns the modified Bessel function In(x).
 *
 * Category: Engineering
 *
 * @param {*} x The value at which to evaluate the function.
 * @param {*} n The order of the Bessel function. If n is not an integer, it is truncated.
 * @returns
 */
export function BESSELI(x, n) {
  x = utils.parseNumber(x)
  n = utils.parseNumber(n)

  if (utils.anyIsError(x, n)) {
    return error.value
  }

  return bessel.besseli(x, n)
}

/**
 * Returns the Bessel function Jn(x).
 *
 * Category: Engineering
 *
 * @param {*} x The value at which to evaluate the function.
 * @param {*} n The order of the Bessel function. If n is not an integer, it is truncated.
 * @returns
 */
export function BESSELJ(x, n) {
  x = utils.parseNumber(x)
  n = utils.parseNumber(n)

  if (utils.anyIsError(x, n)) {
    return error.value
  }

  return bessel.besselj(x, n)
}

/**
 * Returns the modified Bessel function Kn(x).
 *
 * Category: Engineering
 *
 * @param {*} x The value at which to evaluate the function.
 * @param {*} n The order of the function. If n is not an integer, it is truncated.
 * @returns
 */
export function BESSELK(x, n) {
  x = utils.parseNumber(x)
  n = utils.parseNumber(n)

  if (utils.anyIsError(x, n)) {
    return error.value
  }

  return bessel.besselk(x, n)
}

/**
 * Returns the Bessel function Yn(x).
 *
 * Category: Engineering
 *
 * @param {*} x The value at which to evaluate the function.
 * @param {*} n The order of the function. If n is not an integer, it is truncated.
 * @returns
 */
export function BESSELY(x, n) {
  x = utils.parseNumber(x)
  n = utils.parseNumber(n)

  if (utils.anyIsError(x, n)) {
    return error.value
  }

  return bessel.bessely(x, n)
}

/**
 * Converts a binary number to decimal.
 *
 * Category: Engineering
 *
 * @param {*} number The binary number you want to convert. Number cannot contain more than 10 characters (10 bits). The most significant bit of number is the sign bit. The remaining 9 bits are magnitude bits. Negative numbers are represented using two's-complement notation.
 * @returns
 */
export function BIN2DEC(number) {
  return parseBase(number, 2)
}

/**
 * Converts a binary number to hexadecimal.
 *
 * Category: Engineering
 *
 * @param {*} number The binary number you want to convert. Number cannot contain more than 10 characters (10 bits). The most significant bit of number is the sign bit. The remaining 9 bits are magnitude bits. Negative numbers are represented using two's-complement notation.
 * @param {*} [places] Optional. The number of characters to use. If places is omitted, BIN2HEX uses the minimum number of characters necessary. Places is useful for padding the return value with leading 0s (zeros).
 * @returns
 */
export function BIN2HEX(number, places) {
  return formatBase(parseBase(number, 2), 16, places)
}

/**
 * Converts a binary number to octal.
 *
 * Category: Engineering
 *
 * @param {*} number The binary number you want to convert. Number cannot contain more than 10 characters (10 bits). The most significant bit of number is the sign bit. The remaining 9 bits are magnitude bits. Negative numbers are represented using two's-complement notation.
 * @param {*} [places] Optional. The number of characters to use. If places is omitted, BIN2OCT uses the minimum number of characters necessary. Places is useful for padding the return value with leading 0s (zeros).
 * @returns
 */
export function BIN2OCT(number, places) {
  return formatBase(parseBase(number, 2), 8, places)
}

/**
 * Returns a 'Bitwise And' of two numbers.
 *
 * Category: Engineering
 *
 * @param {*} number1 Must be in decimal form and greater than or equal to 0.
 * @param {*} number2 Must be in decimal form and greater than or equal to 0.
 * @returns
 */
export function BITAND(number1, number2) {
  // Return error if either number is a non-numeric value
  number1 = utils.parseNumber(number1)
  number2 = utils.parseNumber(number2)

  if (utils.anyIsError(number1, number2)) {
    return error.value
  }

  // Return error if either number is less than 0
  if (number1 < 0 || number2 < 0) {
    return error.num
  }

  // Return error if either number is a non-integer
  if (Math.floor(number1) !== number1 || Math.floor(number2) !== number2) {
    return error.num
  }

  // Return error if either number is greater than (2^48)-1
  if (number1 > 281474976710655 || number2 > 281474976710655) {
    return error.num
  }

  // Return bitwise AND of two numbers
  return number1 & number2
}

/**
 * Returns a value number shifted left by shift_amount bits.
 *
 * Category: Engineering
 *
 * @param {*} number Number must be an integer greater than or equal to 0.
 * @param {*} shift_amount Shift_amount must be an integer.
 * @returns
 */
export function BITLSHIFT(number, shift_amount) {
  number = utils.parseNumber(number)
  shift_amount = utils.parseNumber(shift_amount)

  if (utils.anyIsError(number, shift_amount)) {
    return error.value
  }

  // Return error if number is less than 0
  if (number < 0) {
    return error.num
  }

  // Return error if number is a non-integer
  if (Math.floor(number) !== number) {
    return error.num
  }

  // Return error if number is greater than (2^48)-1
  if (number > 281474976710655) {
    return error.num
  }

  // Return error if the absolute value of shift is greater than 53
  if (Math.abs(shift_amount) > 53) {
    return error.num
  }

  // Return number shifted by shift bits to the left or to the right if shift is negative
  return shift_amount >= 0 ? number << shift_amount : number >> -shift_amount
}

/**
 * Returns a bitwise OR of 2 numbers.
 *
 * Category: Engineering
 *
 * @param {*} number1 Must be in decimal form and greater than or equal to 0.
 * @param {*} number2 Must be in decimal form and greater than or equal to 0.
 * @returns
 */
export function BITOR(number1, number2) {
  number1 = utils.parseNumber(number1)
  number2 = utils.parseNumber(number2)

  if (utils.anyIsError(number1, number2)) {
    return error.value
  }

  // Return error if either number is less than 0
  if (number1 < 0 || number2 < 0) {
    return error.num
  }

  // Return error if either number is a non-integer
  if (Math.floor(number1) !== number1 || Math.floor(number2) !== number2) {
    return error.num
  }

  // Return error if either number is greater than (2^48)-1
  if (number1 > 281474976710655 || number2 > 281474976710655) {
    return error.num
  }

  // Return bitwise OR of two numbers
  return number1 | number2
}

/**
 * Returns a value number shifted right by shift_amount bits.
 *
 * Category: Engineering
 *
 * @param {*} number Must be an integer greater than or equal to 0.
 * @param {*} shift_amount Must be an integer.
 * @returns
 */
export function BITRSHIFT(number, shift_amount) {
  number = utils.parseNumber(number)
  shift_amount = utils.parseNumber(shift_amount)

  if (utils.anyIsError(number, shift_amount)) {
    return error.value
  }

  // Return error if number is less than 0
  if (number < 0) {
    return error.num
  }

  // Return error if number is a non-integer
  if (Math.floor(number) !== number) {
    return error.num
  }

  // Return error if number is greater than (2^48)-1
  if (number > 281474976710655) {
    return error.num
  }

  // Return error if the absolute value of shift is greater than 53
  if (Math.abs(shift_amount) > 53) {
    return error.num
  }

  // Return number shifted by shift bits to the right or to the left if shift is negative
  return shift_amount >= 0 ? number >> shift_amount : number << -shift_amount
}

/**
 * Returns a bitwise 'Exclusive Or' of two numbers.
 *
 * Category: Engineering
 *
 * @param {*} number1 Must be greater than or equal to 0.
 * @param {*} number2 Must be greater than or equal to 0.
 * @returns
 */
export function BITXOR(number1, number2) {
  number1 = utils.parseNumber(number1)
  number2 = utils.parseNumber(number2)

  if (utils.anyIsError(number1, number2)) {
    return error.value
  }

  // Return error if either number is less than 0
  if (number1 < 0 || number2 < 0) {
    return error.num
  }

  // Return error if either number is a non-integer
  if (Math.floor(number1) !== number1 || Math.floor(number2) !== number2) {
    return error.num
  }

  // Return error if either number is greater than (2^48)-1
  if (number1 > 281474976710655 || number2 > 281474976710655) {
    return error.num
  }

  // Return bitwise XOR of two numbers
  return number1 ^ number2
}

/**
 * Converts real and imaginary coefficients into a complex number.
 *
 * Category: Engineering
 *
 * @param {*} real_num The real coefficient of the complex number.
 * @param {*} i_num The imaginary coefficient of the complex number.
 * @param {*} [suffix] Optional. The suffix for the imaginary component of the complex number. If omitted, suffix is assumed to be "i".
 * @returns
 */
export function COMPLEX(real_num, i_num, suffix) {
  real_num = utils.parseNumber(real_num)
  i_num = utils.parseNumber(i_num)

  if (utils.anyIsError(real_num, i_num)) {
    return real_num
  }

  // Set suffix
  suffix = suffix === undefined ? 'i' : suffix

  // Return error if suffix is neither "i" nor "j"
  if (suffix !== 'i' && suffix !== 'j') {
    return error.value
  }

  const imaginary = i_num === 1 ? suffix : i_num === -1 ? '-' + suffix : i_num.toString() + suffix

  // Return complex number
  if (real_num === 0 && i_num === 0) {
    return 0
  } else if (real_num === 0) {
    return imaginary
  } else if (i_num === 0) {
    return real_num.toString()
  } else {
    const sign = i_num > 0 ? '+' : ''
    return real_num.toString() + sign + imaginary
  }
}

/**
 * Converts a number from one measurement system to another.
 *
 * Category: Engineering
 *
 * @param {*} number is the value in from_units to convert.
 * @param {*} from_unit is the units for number.
 * @param {*} to_unit is the units for the result. CONVERT accepts the following text values (in quotation marks) for from_unit and to_unit.
 * @returns
 */
export function CONVERT(number, from_unit, to_unit) {
  number = toStrictNumber(number)
  from_unit = parseUnit(from_unit)
  to_unit = parseUnit(to_unit)

  const invalid = utils.anyError(number, from_unit, to_unit)
  if (invalid) {
    return invalid
  }

  // Return error if units represent different quantities
  if (from_unit.group !== to_unit.group) {
    return error.na
  }

  const result = convertUnit(number, from_unit, to_unit)

  // Excel returns 15 significant digits
  return Number.isFinite(result) ? Number(result.toPrecision(15)) + 0 : error.num
}

/**
 * Converts a decimal number to binary.
 *
 * Category: Engineering
 *
 * @param {*} number The decimal integer you want to convert. If number is negative, valid place values are ignored and DEC2BIN returns a 10-character (10-bit) binary number in which the most significant bit is the sign bit. The remaining 9 bits are magnitude bits. Negative numbers are represented using two's-complement notation.
 * @param {*} [places] Optional. The number of characters to use. If places is omitted, DEC2BIN uses the minimum number of characters necessary. Places is useful for padding the return value with leading 0s (zeros).
 * @returns
 */
export function DEC2BIN(number, places) {
  return formatBase(utils.truncate(toStrictNumber(number)), 2, places)
}

/**
 * Converts a decimal number to hexadecimal.
 *
 * Category: Engineering
 *
 * @param {*} number The decimal integer you want to convert. If number is negative, places is ignored and DEC2HEX returns a 10-character (40-bit) hexadecimal number in which the most significant bit is the sign bit. The remaining 39 bits are magnitude bits. Negative numbers are represented using two's-complement notation.
 * @param {*} [places] Optional. The number of characters to use. If places is omitted, DEC2HEX uses the minimum number of characters necessary. Places is useful for padding the return value with leading 0s (zeros).
 * @returns
 */
export function DEC2HEX(number, places) {
  return formatBase(utils.truncate(toStrictNumber(number)), 16, places)
}

/**
 * Converts a decimal number to octal.
 *
 * Category: Engineering
 *
 * @param {*} number The decimal integer you want to convert. If number is negative, places is ignored and DEC2OCT returns a 10-character (30-bit) octal number in which the most significant bit is the sign bit. The remaining 29 bits are magnitude bits. Negative numbers are represented using two's-complement notation.
 * @param {*} [places] Optional. The number of characters to use. If places is omitted, DEC2OCT uses the minimum number of characters necessary. Places is useful for padding the return value with leading 0s (zeros).
 * @returns
 */
export function DEC2OCT(number, places) {
  return formatBase(utils.truncate(toStrictNumber(number)), 8, places)
}

/**
 * Tests whether two values are equal.
 *
 * Category: Engineering
 *
 * @param {*} number1 The first number.
 * @param {*} [number2] Optional. The second number. If omitted, number2 is assumed to be zero.
 * @returns
 */
export function DELTA(number1, number2) {
  // Set number2 to zero if undefined
  number2 = number2 === undefined ? 0 : number2
  number1 = utils.parseNumber(number1)
  number2 = utils.parseNumber(number2)

  if (utils.anyIsError(number1, number2)) {
    return error.value
  }

  // Return delta
  return number1 === number2 ? 1 : 0
}

/**
 * Returns the error function.
 *
 * Category: Engineering
 *
 * @param {*} lower_limit The lower bound for integrating ERF.
 * @param {*} [upper_limit] Optional. The upper bound for integrating ERF. If omitted, ERF integrates between zero and lower_limit.
 * @returns
 */
export function ERF(lower_limit, upper_limit) {
  lower_limit = toStrictNumber(lower_limit)
  upper_limit = upper_limit === undefined ? upper_limit : toStrictNumber(upper_limit)

  const invalid = utils.anyError(lower_limit, upper_limit)
  if (invalid) {
    return invalid
  }

  if (upper_limit === undefined) {
    return erf(lower_limit)
  }

  // Between two limits on the same side the difference of the complements keeps the digits
  if (lower_limit > 1 && upper_limit > 1) {
    return erfc(lower_limit) - erfc(upper_limit)
  }

  if (lower_limit < -1 && upper_limit < -1) {
    return erfc(-upper_limit) - erfc(-lower_limit)
  }

  return erf(upper_limit) - erf(lower_limit)
}

/**
 * Returns the error function integrated between 0 and x.
 *
 * Category: Engineering
 *
 * @param {*} x The upper bound of the integral.
 * @returns
 */
ERF.PRECISE = function (x) {
  return ERF(x)
}

/**
 * Returns the complementary error function.
 *
 * Category: Engineering
 *
 * @param {*} x The lower bound for integrating ERFC.
 * @returns
 */
export function ERFC(x) {
  x = toStrictNumber(x)

  return x instanceof Error ? x : erfc(x)
}

/**
 * Returns the complementary error function integrated between x and infinity.
 *
 * Category: Engineering
 *
 * @param {*} x The lower bound of the integral.
 * @returns
 */
ERFC.PRECISE = function (x) {
  return ERFC(x)
}

/**
 * Tests whether a number is greater than a threshold value.
 *
 * Category: Engineering
 *
 * @param {*} number The value to test against step.
 * @param {*} [step] Optional. The threshold value. If you omit a value for step, GESTEP uses zero.
 * @returns
 */
export function GESTEP(number, step) {
  step = step || 0
  number = utils.parseNumber(number)

  if (utils.anyIsError(step, number)) {
    return number
  }

  // Return delta
  return number >= step ? 1 : 0
}

/**
 * Converts a hexadecimal number to binary.
 *
 * Category: Engineering
 *
 * @param {*} number The hexadecimal number you want to convert. Number cannot contain more than 10 characters. The most significant bit of number is the sign bit (40th bit from the right). The remaining 9 bits are magnitude bits. Negative numbers are represented using two's-complement notation.
 * @param {*} [places] Optional. The number of characters to use. If places is omitted, HEX2BIN uses the minimum number of characters necessary. Places is useful for padding the return value with leading 0s (zeros).
 * @returns
 */
export function HEX2BIN(number, places) {
  return formatBase(parseBase(number, 16), 2, places)
}

/**
 * Converts a hexadecimal number to decimal.
 *
 * Category: Engineering
 *
 * @param {*} number The hexadecimal number you want to convert. Number cannot contain more than 10 characters (40 bits). The most significant bit of number is the sign bit. The remaining 39 bits are magnitude bits. Negative numbers are represented using two's-complement notation.
 * @returns
 */
export function HEX2DEC(number) {
  return parseBase(number, 16)
}

/**
 * Converts a hexadecimal number to octal.
 *
 * Category: Engineering
 *
 * @param {*} number The hexadecimal number you want to convert. Number cannot contain more than 10 characters. The most significant bit of number is the sign bit. The remaining 39 bits are magnitude bits. Negative numbers are represented using two's-complement notation.
 * @param {*} [places] Optional. The number of characters to use. If places is omitted, HEX2OCT uses the minimum number of characters necessary. Places is useful for padding the return value with leading 0s (zeros).
 * @returns
 */
export function HEX2OCT(number, places) {
  return formatBase(parseBase(number, 16), 8, places)
}

/**
 * Returns the absolute value (modulus) of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the absolute value.
 * @returns
 */
export function IMABS(inumber) {
  // Lookup real and imaginary coefficients using exports.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  // Return error if either coefficient is not a number
  if (utils.anyIsError(x, y)) {
    return error.value
  }

  // Return absolute value of complex number
  return Math.sqrt(Math.pow(x, 2) + Math.pow(y, 2))
}

// Index of the sign between the real and imaginary parts (not a leading sign, nor an exponent's)
function complexSignIndex(inumber, sign) {
  let index = inumber.indexOf(sign, 1)

  while (index > 0 && (inumber.charAt(index - 1) === 'e' || inumber.charAt(index - 1) === 'E')) {
    index = inumber.indexOf(sign, index + 1)
  }

  return index
}

/**
 * Returns the imaginary coefficient of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the imaginary coefficient.
 * @returns
 */
export function IMAGINARY(inumber) {
  if (inumber === undefined || inumber === true || inumber === false) {
    return error.value
  }

  // Return 0 if inumber is equal to 0
  if (inumber === 0 || inumber === '0') {
    return 0
  }

  // Handle special cases
  if (['i', 'j'].indexOf(inumber) >= 0) {
    return 1
  }

  // Force string type
  inumber = inumber + ''

  // Normalize imaginary coefficient
  inumber = inumber.replace('+i', '+1i').replace('-i', '-1i').replace('+j', '+1j').replace('-j', '-1j')

  // Lookup sign
  const plus = complexSignIndex(inumber, '+')
  const minus = complexSignIndex(inumber, '-')

  // Lookup imaginary unit
  const last = inumber.substring(inumber.length - 1, inumber.length)
  const unit = last === 'i' || last === 'j'

  if (plus >= 0 || minus >= 0) {
    // Return error if imaginary unit is neither i nor j
    if (!unit) {
      return error.num
    }

    // Return imaginary coefficient of complex number
    if (plus >= 0) {
      return isNaN(inumber.substring(0, plus)) || isNaN(inumber.substring(plus + 1, inumber.length - 1))
        ? error.num
        : Number(inumber.substring(plus + 1, inumber.length - 1))
    } else {
      return isNaN(inumber.substring(0, minus)) || isNaN(inumber.substring(minus + 1, inumber.length - 1))
        ? error.num
        : -Number(inumber.substring(minus + 1, inumber.length - 1))
    }
  } else {
    if (unit) {
      return isNaN(inumber.substring(0, inumber.length - 1)) ? error.num : inumber.substring(0, inumber.length - 1)
    } else {
      return isNaN(inumber) ? error.num : 0
    }
  }
}

/**
 * Returns the argument theta, an angle expressed in radians.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the argument .
 * @returns
 */
export function IMARGUMENT(inumber) {
  // Lookup real and imaginary coefficients using exports.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  // Return error if either coefficient is not a number
  if (utils.anyIsError(x, y)) {
    return error.value
  }

  // Return error if inumber is equal to zero
  if (x === 0 && y === 0) {
    return error.div0
  }

  // Return PI/2 if x is equal to zero and y is positive
  if (x === 0 && y > 0) {
    return Math.PI / 2
  }

  // Return -PI/2 if x is equal to zero and y is negative
  if (x === 0 && y < 0) {
    return -Math.PI / 2
  }

  // Return zero if x is negative and y is equal to zero
  if (y === 0 && x > 0) {
    return 0
  }

  // Return PI if x is negative and y is equal to zero
  if (y === 0 && x < 0) {
    return Math.PI
  }

  // Return argument of complex number
  if (x > 0) {
    return Math.atan(y / x)
  } else if (x < 0 && y >= 0) {
    return Math.atan(y / x) + Math.PI
  } else {
    return Math.atan(y / x) - Math.PI
  }
}

/**
 * Returns the complex conjugate of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the conjugate.
 * @returns
 */
export function IMCONJUGATE(inumber) {
  // Lookup real and imaginary coefficients using exports.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  if (utils.anyIsError(x, y)) {
    return error.value
  }

  // Lookup imaginary unit
  let unit = inumber.substring(inumber.length - 1)
  unit = unit === 'i' || unit === 'j' ? unit : 'i'

  // Return conjugate of complex number
  return y !== 0 ? COMPLEX(x, -y, unit) : inumber
}

/**
 * Returns the cosine of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the cosine.
 * @returns
 */
export function IMCOS(inumber) {
  // Lookup real and imaginary coefficients using exports.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  if (utils.anyIsError(x, y)) {
    return error.value
  }

  // Lookup imaginary unit
  let unit = inumber.substring(inumber.length - 1)
  unit = unit === 'i' || unit === 'j' ? unit : 'i'

  // Return cosine of complex number
  return COMPLEX(
    (Math.cos(x) * (Math.exp(y) + Math.exp(-y))) / 2,
    (-Math.sin(x) * (Math.exp(y) - Math.exp(-y))) / 2,
    unit
  )
}

/**
 * Returns the hyperbolic cosine of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the hyperbolic cosine.
 * @returns
 */
export function IMCOSH(inumber) {
  // Lookup real and imaginary coefficients using exports.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  if (utils.anyIsError(x, y)) {
    return error.value
  }

  // Lookup imaginary unit
  let unit = inumber.substring(inumber.length - 1)
  unit = unit === 'i' || unit === 'j' ? unit : 'i'

  // Return hyperbolic cosine of complex number
  return COMPLEX(
    (Math.cos(y) * (Math.exp(x) + Math.exp(-x))) / 2,
    (Math.sin(y) * (Math.exp(x) - Math.exp(-x))) / 2,
    unit
  )
}

/**
 * Returns the cotangent of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the cotangent.
 * @returns
 */
export function IMCOT(inumber) {
  // Lookup real and imaginary coefficients using Formula.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  if (utils.anyIsError(x, y)) {
    return error.value
  }

  // Return cotangent of complex number
  return IMDIV(IMCOS(inumber), IMSIN(inumber))
}

/**
 * Returns the quotient of two complex numbers.
 *
 * Category: Engineering
 *
 * @param {*} inumber1 The complex numerator or dividend.
 * @param {*} inumber2 The complex denominator or divisor.
 * @returns
 */
export function IMDIV(inumber1, inumber2) {
  // Lookup real and imaginary coefficients using Formula.js [http://formulajs.org]
  const a = IMREAL(inumber1)
  const b = IMAGINARY(inumber1)
  const c = IMREAL(inumber2)
  const d = IMAGINARY(inumber2)

  if (utils.anyIsError(a, b, c, d)) {
    return error.value
  }

  // Lookup imaginary unit
  const unit1 = inumber1.substring(inumber1.length - 1)
  const unit2 = inumber2.substring(inumber2.length - 1)
  let unit = 'i'

  if (unit1 === 'j') {
    unit = 'j'
  } else if (unit2 === 'j') {
    unit = 'j'
  }

  // Return error if inumber2 is null
  if (c === 0 && d === 0) {
    return error.num
  }

  // Return exponential of complex number
  const den = c * c + d * d
  return COMPLEX((a * c + b * d) / den, (b * c - a * d) / den, unit)
}

/**
 * Returns the exponential of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the exponential.
 * @returns
 */
export function IMEXP(inumber) {
  // Lookup real and imaginary coefficients using Formula.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  if (utils.anyIsError(x, y)) {
    return error.value
  }

  // Lookup imaginary unit
  let unit = inumber.substring(inumber.length - 1)
  unit = unit === 'i' || unit === 'j' ? unit : 'i'

  // Return exponential of complex number
  const e = Math.exp(x)
  return COMPLEX(e * Math.cos(y), e * Math.sin(y), unit)
}

/**
 * Returns the natural logarithm of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the natural logarithm.
 * @returns
 */
export function IMLN(inumber) {
  // Lookup real and imaginary coefficients using Formula.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  if (utils.anyIsError(x, y)) {
    return error.value
  }

  // Lookup imaginary unit
  let unit = inumber.substring(inumber.length - 1)
  unit = unit === 'i' || unit === 'j' ? unit : 'i'

  // Return exponential of complex number
  return COMPLEX(Math.log(Math.sqrt(x * x + y * y)), Math.atan2(y, x), unit)
}

/**
 * Returns the base-10 logarithm of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the common logarithm.
 * @returns
 */
export function IMLOG10(inumber) {
  // Lookup real and imaginary coefficients using Formula.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  if (utils.anyIsError(x, y)) {
    return error.value
  }

  // Lookup imaginary unit
  let unit = inumber.substring(inumber.length - 1)
  unit = unit === 'i' || unit === 'j' ? unit : 'i'

  // Return exponential of complex number
  return COMPLEX(Math.log(Math.sqrt(x * x + y * y)) / Math.log(10), Math.atan2(y, x) / Math.log(10), unit)
}

/**
 * Returns the base-2 logarithm of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the base-2 logarithm.
 * @returns
 */
export function IMLOG2(inumber) {
  // Lookup real and imaginary coefficients using Formula.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  if (utils.anyIsError(x, y)) {
    return error.value
  }

  // Lookup imaginary unit
  let unit = inumber.substring(inumber.length - 1)
  unit = unit === 'i' || unit === 'j' ? unit : 'i'

  // Return exponential of complex number
  return COMPLEX(Math.log(Math.sqrt(x * x + y * y)) / Math.log(2), Math.atan2(y, x) / Math.log(2), unit)
}

/**
 * Returns a complex number raised to an integer power.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number you want to raise to a power.
 * @param {*} number The power to which you want to raise the complex number.
 * @returns
 */
export function IMPOWER(inumber, number) {
  number = utils.parseNumber(number)
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  if (utils.anyIsError(number, x, y)) {
    return error.value
  }

  // Lookup imaginary unit
  let unit = inumber.substring(inumber.length - 1)
  unit = unit === 'i' || unit === 'j' ? unit : 'i'

  // Calculate power of modulus
  const p = Math.pow(IMABS(inumber), number)

  // Calculate argument
  const t = IMARGUMENT(inumber)

  // Return exponential of complex number
  return COMPLEX(p * Math.cos(number * t), p * Math.sin(number * t), unit)
}

/**
 * Returns the product of complex numbers.
 *
 * Category: Engineering
 *
 * @param {*} args inumber1, [inumber2], … Inumber1 is required, subsequent inumbers are not. 1 to 255 complex numbers to multiply.
 * @returns
 */
export function IMPRODUCT() {
  // Initialize result
  let result = arguments[0]

  if (!arguments.length) {
    return error.value
  }

  // Loop on all numbers
  for (let i = 1; i < arguments.length; i++) {
    // Lookup coefficients of two complex numbers
    const a = IMREAL(result)
    const b = IMAGINARY(result)
    const c = IMREAL(arguments[i])
    const d = IMAGINARY(arguments[i])

    if (utils.anyIsError(a, b, c, d)) {
      return error.value
    }

    // Complute product of two complex numbers
    result = COMPLEX(a * c - b * d, a * d + b * c)
  }

  // Return product of complex numbers
  return result
}

/**
 * Returns the real coefficient of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the real coefficient.
 * @returns
 */
export function IMREAL(inumber) {
  if (inumber === undefined || inumber === true || inumber === false) {
    return error.value
  }

  // Return 0 if inumber is equal to 0
  if (inumber === 0 || inumber === '0') {
    return 0
  }

  // Handle special cases
  if (['i', '+i', '1i', '+1i', '-i', '-1i', 'j', '+j', '1j', '+1j', '-j', '-1j'].indexOf(inumber) >= 0) {
    return 0
  }

  // Force String type
  inumber = inumber + ''

  // Lookup sign
  const plus = complexSignIndex(inumber, '+')
  const minus = complexSignIndex(inumber, '-')

  // Lookup imaginary unit
  const last = inumber.substring(inumber.length - 1, inumber.length)
  const unit = last === 'i' || last === 'j'

  if (plus >= 0 || minus >= 0) {
    // Return error if imaginary unit is neither i nor j
    if (!unit) {
      return error.num
    }

    // Return real coefficient of complex number
    if (plus >= 0) {
      return isNaN(inumber.substring(0, plus)) || isNaN(inumber.substring(plus + 1, inumber.length - 1))
        ? error.num
        : Number(inumber.substring(0, plus))
    } else {
      return isNaN(inumber.substring(0, minus)) || isNaN(inumber.substring(minus + 1, inumber.length - 1))
        ? error.num
        : Number(inumber.substring(0, minus))
    }
  } else {
    if (unit) {
      return isNaN(inumber.substring(0, inumber.length - 1)) ? error.num : 0
    } else {
      return isNaN(inumber) ? error.num : inumber
    }
  }
}

/**
 * Returns the secant of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the secant.
 * @returns
 */
export function IMSEC(inumber) {
  // Return error if inumber is a logical value
  if (inumber === true || inumber === false) {
    return error.value
  }

  // Lookup real and imaginary coefficients using Formula.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  if (utils.anyIsError(x, y)) {
    return error.value
  }

  // Return secant of complex number
  return IMDIV('1', IMCOS(inumber))
}

/**
 * Returns the hyperbolic secant of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the hyperbolic secant.
 * @returns
 */
export function IMSECH(inumber) {
  // Lookup real and imaginary coefficients using Formula.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  if (utils.anyIsError(x, y)) {
    return error.value
  }

  // Return hyperbolic secant of complex number
  return IMDIV('1', IMCOSH(inumber))
}

/**
 * Returns the sine of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the sine.
 * @returns
 */
export function IMSIN(inumber) {
  // Lookup real and imaginary coefficients using Formula.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  if (utils.anyIsError(x, y)) {
    return error.value
  }

  // Lookup imaginary unit
  let unit = inumber.substring(inumber.length - 1)
  unit = unit === 'i' || unit === 'j' ? unit : 'i'

  // Return sine of complex number
  return COMPLEX(
    (Math.sin(x) * (Math.exp(y) + Math.exp(-y))) / 2,
    (Math.cos(x) * (Math.exp(y) - Math.exp(-y))) / 2,
    unit
  )
}

/**
 * Returns the hyperbolic sine of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the hyperbolic sine.
 * @returns
 */
export function IMSINH(inumber) {
  // Lookup real and imaginary coefficients using Formula.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  if (utils.anyIsError(x, y)) {
    return error.value
  }

  // Lookup imaginary unit
  let unit = inumber.substring(inumber.length - 1)
  unit = unit === 'i' || unit === 'j' ? unit : 'i'

  // Return hyperbolic sine of complex number
  return COMPLEX(
    (Math.cos(y) * (Math.exp(x) - Math.exp(-x))) / 2,
    (Math.sin(y) * (Math.exp(x) + Math.exp(-x))) / 2,
    unit
  )
}

/**
 * Returns the square root of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the square root.
 * @returns
 */
export function IMSQRT(inumber) {
  // Lookup real and imaginary coefficients using Formula.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  if (utils.anyIsError(x, y)) {
    return error.value
  }

  // Lookup imaginary unit
  let unit = inumber.substring(inumber.length - 1)
  unit = unit === 'i' || unit === 'j' ? unit : 'i'

  // Calculate power of modulus
  const s = Math.sqrt(IMABS(inumber))

  // Calculate argument
  const t = IMARGUMENT(inumber)

  // Return exponential of complex number
  return COMPLEX(s * Math.cos(t / 2), s * Math.sin(t / 2), unit)
}

/**
 * Returns the cosecant of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the cosecant.
 * @returns
 */
export function IMCSC(inumber) {
  // Return error if inumber is a logical value
  if (inumber === true || inumber === false) {
    return error.value
  }

  // Lookup real and imaginary coefficients using Formula.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  // Return error if either coefficient is not a number
  if (utils.anyIsError(x, y)) {
    return error.num
  }

  // Return cosecant of complex number
  return IMDIV('1', IMSIN(inumber))
}

/**
 * Returns the hyperbolic cosecant of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the hyperbolic cosecant.
 * @returns
 */
export function IMCSCH(inumber) {
  // Return error if inumber is a logical value
  if (inumber === true || inumber === false) {
    return error.value
  }

  // Lookup real and imaginary coefficients using Formula.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  // Return error if either coefficient is not a number
  if (utils.anyIsError(x, y)) {
    return error.num
  }

  // Return hyperbolic cosecant of complex number
  return IMDIV('1', IMSINH(inumber))
}

/**
 * Returns the difference between two complex numbers.
 *
 * Category: Engineering
 *
 * @param {*} inumber1 The complex number from which to subtract inumber2.
 * @param {*} inumber2 The complex number to subtract from inumber1.
 * @returns
 */
export function IMSUB(inumber1, inumber2) {
  // Lookup real and imaginary coefficients using Formula.js [http://formulajs.org]
  const a = IMREAL(inumber1)
  const b = IMAGINARY(inumber1)
  const c = IMREAL(inumber2)
  const d = IMAGINARY(inumber2)

  if (utils.anyIsError(a, b, c, d)) {
    return error.value
  }

  // Lookup imaginary unit
  const unit1 = inumber1.substring(inumber1.length - 1)
  const unit2 = inumber2.substring(inumber2.length - 1)
  let unit = 'i'

  if (unit1 === 'j') {
    unit = 'j'
  } else if (unit2 === 'j') {
    unit = 'j'
  }

  // Return _ of two complex numbers
  return COMPLEX(a - c, b - d, unit)
}

/**
 * Returns the sum of complex numbers.
 *
 * Category: Engineering
 *
 * @param {*} args inumber1, [inumber2], ... Inumber1 is required, subsequent numbers are not. 1 to 255 complex numbers to add.
 * @returns
 */
export function IMSUM() {
  if (!arguments.length) {
    return error.value
  }

  const args = utils.flatten(arguments)

  let numberSum = 0
  let imaginarySum = 0
  for (const arg of args) {
    const realPart = +IMREAL(arg)
    const imaginaryPart = +IMAGINARY(arg)
    if (utils.anyIsError(realPart, imaginaryPart)) {
      return error.value
    }
    numberSum += realPart
    imaginarySum += imaginaryPart
  }

  return COMPLEX(numberSum, imaginarySum, 'i')
}

/**
 * Returns the tangent of a complex number.
 *
 * Category: Engineering
 *
 * @param {*} inumber A complex number for which you want the tangent.
 * @returns
 */
export function IMTAN(inumber) {
  // Return error if inumber is a logical value
  if (inumber === true || inumber === false) {
    return error.value
  }

  // Lookup real and imaginary coefficients using Formula.js [http://formulajs.org]
  const x = IMREAL(inumber)
  const y = IMAGINARY(inumber)

  if (utils.anyIsError(x, y)) {
    return error.value
  }

  // Return tangent of complex number
  return IMDIV(IMSIN(inumber), IMCOS(inumber))
}

/**
 * Converts an octal number to binary.
 *
 * Category: Engineering
 *
 * @param {*} number The octal number you want to convert. Number may not contain more than 10 characters. The most significant bit of number is the sign bit. The remaining 29 bits are magnitude bits. Negative numbers are represented using two's-complement notation.
 * @param {*} [places] Optional. The number of characters to use. If places is omitted, OCT2BIN uses the minimum number of characters necessary. Places is useful for padding the return value with leading 0s (zeros).
 * @returns
 */
export function OCT2BIN(number, places) {
  return formatBase(parseBase(number, 8), 2, places)
}

/**
 * Converts an octal number to decimal.
 *
 * Category: Engineering
 *
 * @param {*} number The octal number you want to convert. Number may not contain more than 10 octal characters (30 bits). The most significant bit of number is the sign bit. The remaining 29 bits are magnitude bits. Negative numbers are represented using two's-complement notation.
 * @returns
 */
export function OCT2DEC(number) {
  return parseBase(number, 8)
}

/**
 * Converts an octal number to hexadecimal.
 *
 * Category: Engineering
 *
 * @param {*} number The octal number you want to convert. Number may not contain more than 10 octal characters (30 bits). The most significant bit of number is the sign bit. The remaining 29 bits are magnitude bits. Negative numbers are represented using two's-complement notation.
 * @param {*} [places] Optional. The number of characters to use. If places is omitted, OCT2HEX uses the minimum number of characters necessary. Places is useful for padding the return value with leading 0s (zeros).
 * @returns
 */
export function OCT2HEX(number, places) {
  return formatBase(parseBase(number, 8), 16, places)
}
