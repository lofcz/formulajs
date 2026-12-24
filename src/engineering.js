import * as complex from './utils/complex.js'
import * as error from './utils/error.js'
import * as utils from './utils/common.js'
import { besselI, besselJ, besselK, besselY } from './utils/bessel.js'
import { toNumber, toStrictNumber, toText } from './utils/convert.js'
import { to15Digits } from './utils/rounding.js'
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

function readNumber(value) {
  const number = toStrictNumber(value)

  if (number instanceof Error) {
    throw number
  }

  return number
}

function readUnit(unit) {
  if (unit === undefined || unit instanceof Error) {
    throw unit || error.na
  }

  if (typeof unit === 'boolean' || Array.isArray(unit)) {
    throw error.value
  }

  return String(unit)
}

function bessel(calculate, x, n, isPositive) {
  return utils.catchError(() => {
    x = readNumber(x)
    n = Math.trunc(readNumber(n))

    if (n < 0 || (isPositive && x <= 0)) {
      return error.num
    }

    const result = calculate(n, x)

    return Number.isFinite(result) ? result : error.num
  })
}

const MAX_BITS_NUMBER = 2 ** 48 - 1

// The functions on bits take whole numbers of up to 48 bits
function readBits(value) {
  const number = toNumber(value)

  if (number instanceof Error) {
    throw number
  }

  if (number < 0 || number > MAX_BITS_NUMBER || !Number.isInteger(number)) {
    throw error.num
  }

  return number
}

function combineBits(number1, number2, combine) {
  return utils.catchError(() => Number(combine(BigInt(readBits(number1)), BigInt(readBits(number2)))))
}

function shiftBits(number, shift_amount, direction) {
  return utils.catchError(() => {
    number = readBits(number)
    shift_amount = toNumber(shift_amount)

    if (shift_amount instanceof Error) {
      return shift_amount
    }

    shift_amount = Math.trunc(shift_amount)

    if (Math.abs(shift_amount) > 53) {
      return error.num
    }

    const result = Math.floor(number * 2 ** (direction * shift_amount))

    return result > MAX_BITS_NUMBER ? error.num : result
  })
}

function complexText(calculate) {
  return utils.catchError(() => complex.formatComplex(calculate()))
}

// The first of the numbers of IMSUM and IMPRODUCT may not be left out. The others may, and an empty cell is 0.
function complexNumbers(args) {
  if (args[0] === undefined) {
    throw args.length === 0 ? error.value : error.na
  }

  const numbers = args
    .filter((arg) => arg !== undefined)
    .flatMap((arg) => (Array.isArray(arg) ? arg.flat(Infinity).map((value) => value ?? null) : [arg]))
    .map(complex.parseComplex)

  if (numbers.length === 0) {
    throw error.value
  }

  return numbers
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
  return bessel(besselI, x, n)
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
  return bessel(besselJ, x, n)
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
  return bessel(besselK, x, n, true)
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
  return bessel(besselY, x, n, true)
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
  return combineBits(number1, number2, (a, b) => a & b)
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
  return shiftBits(number, shift_amount, 1)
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
  return combineBits(number1, number2, (a, b) => a | b)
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
  return shiftBits(number, shift_amount, -1)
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
  return combineBits(number1, number2, (a, b) => a ^ b)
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
  return complexText(() => {
    // Excel reads the suffix first
    if (suffix instanceof Error) {
      throw suffix
    }

    if (![undefined, null, '', 'i', 'j'].includes(suffix)) {
      throw error.value
    }

    return { re: readNumber(real_num), im: readNumber(i_num), suffix: suffix || 'i' }
  })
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
  return utils.catchError(() => {
    number = readNumber(number)
    from_unit = readUnit(from_unit)
    to_unit = readUnit(to_unit)

    const from = resolveUnit(from_unit)
    const to = resolveUnit(to_unit)

    if (!from || !to || from.group !== to.group) {
      return error.na
    }

    const result = convertUnit(number, from, to)

    // Excel returns 15 significant digits
    return Number.isFinite(result) ? to15Digits(result) + 0 : error.num
  })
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
  return utils.catchError(() => {
    // Excel reads the second number first
    number2 = number2 === undefined ? 0 : readNumber(number2)

    return readNumber(number1) === number2 ? 1 : 0
  })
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
  return utils.catchError(() => {
    lower_limit = readNumber(lower_limit)

    if (arguments.length < 2) {
      return erf(lower_limit)
    }

    upper_limit = readNumber(upper_limit)

    // Between two limits on the same side the difference of the complements keeps the digits
    if (lower_limit > 1 && upper_limit > 1) {
      return erfc(lower_limit) - erfc(upper_limit)
    }

    if (lower_limit < -1 && upper_limit < -1) {
      return erfc(-upper_limit) - erfc(-lower_limit)
    }

    return erf(upper_limit) - erf(lower_limit)
  })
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
  return utils.catchError(() => {
    // Excel reads the step first
    step = step === undefined ? 0 : readNumber(step)

    return readNumber(number) >= step ? 1 : 0
  })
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
  return utils.catchError(() => {
    const { re, im } = complex.parseComplex(inumber)
    const size = Math.hypot(re, im)

    return Number.isFinite(size) ? size : error.num
  })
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
  return utils.catchError(() => complex.parseComplex(inumber).im)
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
  return utils.catchError(() => {
    const { re, im } = complex.parseComplex(inumber)

    return re === 0 && im === 0 ? error.div0 : Math.atan2(im, re)
  })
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
  return complexText(() => {
    const { re, im, suffix } = complex.parseComplex(inumber)

    return { re, im: -im, suffix }
  })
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
  return complexText(() => complex.cos(complex.parseComplex(inumber)))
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
  return complexText(() => complex.cosh(complex.parseComplex(inumber)))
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
  return complexText(() => complex.divide(complex.ONE, complex.tan(complex.parseComplex(inumber))))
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
  return complexText(() => complex.divide(complex.parseComplex(inumber1), complex.parseComplex(inumber2)))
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
  return complexText(() => complex.exp(complex.parseComplex(inumber)))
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
  return complexText(() => complex.log(complex.parseComplex(inumber), 1))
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
  return complexText(() => complex.log(complex.parseComplex(inumber), Math.LN10))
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
  return complexText(() => complex.log(complex.parseComplex(inumber), Math.LN2))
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
  return complexText(() => complex.power(complex.parseComplex(inumber), readNumber(number)))
}

/**
 * Returns the product of complex numbers.
 *
 * Category: Engineering
 *
 * @param {*} args inumber1, [inumber2], … Inumber1 is required, subsequent inumbers are not. 1 to 255 complex numbers to multiply.
 * @returns
 */
export function IMPRODUCT(...args) {
  return complexText(() => complexNumbers(args).reduce(complex.multiply))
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
  return utils.catchError(() => complex.parseComplex(inumber).re)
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
  return complexText(() => complex.divide(complex.ONE, complex.cos(complex.parseComplex(inumber))))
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
  return complexText(() => complex.divide(complex.ONE, complex.cosh(complex.parseComplex(inumber))))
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
  return complexText(() => complex.sin(complex.parseComplex(inumber)))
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
  return complexText(() => complex.sinh(complex.parseComplex(inumber)))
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
  return complexText(() => complex.sqrt(complex.parseComplex(inumber)))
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
  return complexText(() => complex.divide(complex.ONE, complex.sin(complex.parseComplex(inumber))))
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
  return complexText(() => complex.divide(complex.ONE, complex.sinh(complex.parseComplex(inumber))))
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
  return complexText(() => complex.subtract(complex.parseComplex(inumber1), complex.parseComplex(inumber2)))
}

/**
 * Returns the sum of complex numbers.
 *
 * Category: Engineering
 *
 * @param {*} args inumber1, [inumber2], ... Inumber1 is required, subsequent numbers are not. 1 to 255 complex numbers to add.
 * @returns
 */
export function IMSUM(...args) {
  return complexText(() => complexNumbers(args).reduce(complex.add))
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
  return complexText(() => complex.tan(complex.parseComplex(inumber)))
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
