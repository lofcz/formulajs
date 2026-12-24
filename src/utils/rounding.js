/** The smallest number with all its digits; Excel takes most results below it for 0. */
export const MIN_NORMAL = 2 ** -1022

/** Drops floating-point noise the way Excel does, by rounding to 15 significant digits. */
export function to15Digits(number) {
  return number === 0 || !Number.isFinite(number) ? number : Number(number.toPrecision(15))
}

/** Multiplies by a power of ten without the error of a multiplication: 1.005 becomes 100.5, not 100.499999. */
function shiftDecimal(number, exponent) {
  const [mantissa, numberExponent = 0] = String(number).split('e')

  return Number(mantissa + 'e' + (Number(numberExponent) + exponent))
}

/** Number of decimals in the shortest decimal form of a number. */
function countDecimals(number) {
  const [mantissa, exponent = 0] = String(number).split('e')
  const point = mantissa.indexOf('.')

  return (point < 0 ? 0 : mantissa.length - point - 1) - Number(exponent)
}

/**
 * Rounds a number to decimals, or to tens, hundreds, ... when negative. The sign is left out of it: Math.floor rounds
 * toward zero and Math.ceil away from it.
 */
export function roundDecimals(number, decimals, round) {
  decimals = Math.max(Math.trunc(decimals), -400)

  if (number === 0 || countDecimals(number) <= decimals) {
    return number + 0
  }

  const scaled = shiftDecimal(to15Digits(Math.abs(number)), decimals)
  const rounded = shiftDecimal(round(round === Math.round ? scaled : to15Digits(scaled)), -decimals)

  return number < 0 && rounded !== 0 ? -rounded : rounded
}

/**
 * Rounds a number to a multiple of a positive significance with Math.floor or Math.ceil. A significance too small for the
 * number leaves it as it is.
 */
export function roundToMultiple(number, significance, round) {
  if (significance === 0 || number === 0) {
    return 0
  }

  // the quotient of whole numbers beyond 15 digits must not be rounded
  if (Number.isInteger(number) && Number.isInteger(significance) && number % significance === 0) {
    return number
  }

  const quotient = to15Digits(number / significance)

  return Number.isFinite(quotient) ? to15Digits(round(quotient) * significance) + 0 : number
}
