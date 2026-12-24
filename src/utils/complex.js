import * as error from './error.js'
import { numberToText } from './convert.js'

// Complex numbers as { re, im, suffix }. The suffix is undefined for a real number, which goes with "i" and "j".
// The functions throw the error objects of a formula; catchError at the entry points returns them.

const NUMBER = '(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][+-]?\\d+)?'
const REAL = new RegExp(`^[+-]?${NUMBER}$`)
const COMPLEX = new RegExp(`^([+-]?${NUMBER}(?=[+-]))?([+-]?(?:${NUMBER})?)([ij])$`)

function inRange(number) {
  if (!Number.isFinite(number.re) || !Number.isFinite(number.im)) {
    throw error.num
  }

  return number
}

export function parseComplex(value) {
  if (value instanceof Error) {
    throw value
  }

  if (value === undefined) {
    throw error.na
  }

  if (value === null) {
    return { re: 0, im: 0 }
  }

  if (typeof value === 'number') {
    return { re: value, im: 0 }
  }

  if (typeof value !== 'string') {
    throw error.value
  }

  if (REAL.test(value)) {
    return inRange({ re: Number(value), im: 0 })
  }

  const match = COMPLEX.exec(value)

  if (!match) {
    throw error.num
  }

  const [, re, im, suffix] = match

  return inRange({ re: Number(re ?? 0), im: Number(/\d/.test(im) ? im : im + '1'), suffix })
}

/** The text of a complex number, with 15 significant digits. */
export function formatComplex({ re, im, suffix = 'i' }) {
  if (!Number.isFinite(re) || !Number.isFinite(im)) {
    throw error.num
  }

  if (im === 0) {
    return numberToText(re, '.')
  }

  const imaginary = numberToText(im, '.').replace(/^(-?)1$/, '$1') + suffix

  return re === 0 ? imaginary : numberToText(re, '.') + (im > 0 ? '+' : '') + imaginary
}

/** The suffix of a result; numbers with "i" and with "j" do not mix. */
export function commonSuffix(a, b) {
  if (a.suffix && b.suffix && a.suffix !== b.suffix) {
    throw error.value
  }

  return a.suffix ?? b.suffix
}

export function add(a, b) {
  return { re: a.re + b.re, im: a.im + b.im, suffix: commonSuffix(a, b) }
}

export function subtract(a, b) {
  return { re: a.re - b.re, im: a.im - b.im, suffix: commonSuffix(a, b) }
}

export function multiply(a, b) {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re, suffix: commonSuffix(a, b) }
}

export function divide(a, b) {
  const suffix = commonSuffix(a, b)

  if (b.re === 0 && b.im === 0) {
    throw error.num
  }

  // Scaled by the larger part, so that squares neither overflow nor vanish
  if (Math.abs(b.re) >= Math.abs(b.im)) {
    const ratio = b.im / b.re
    const scale = b.re + b.im * ratio

    return { re: (a.re + a.im * ratio) / scale, im: (a.im - a.re * ratio) / scale, suffix }
  }

  const ratio = b.re / b.im
  const scale = b.re * ratio + b.im

  return { re: (a.re * ratio + a.im) / scale, im: (a.im * ratio - a.re) / scale, suffix }
}

export function exp({ re, im, suffix }) {
  return { re: Math.exp(re) * Math.cos(im), im: im === 0 ? 0 : Math.exp(re) * Math.sin(im), suffix }
}

/** Logarithm to a base whose natural logarithm is `scale`. */
export function log({ re, im, suffix }, scale) {
  if (re === 0 && im === 0) {
    throw error.num
  }

  const small = Math.min(Math.abs(re), Math.abs(im))
  const large = Math.max(Math.abs(re), Math.abs(im))
  // Near the unit circle the logarithm of the size would lose its digits
  const size =
    large > 0.5 && large < 2
      ? Math.log1p((large - 1) * (large + 1) + small * small) / 2
      : Math.log(large) + Math.log1p((small / large) ** 2) / 2

  return { re: size / scale, im: Math.atan2(im, re) / scale, suffix }
}

export function sqrt({ re, im, suffix }) {
  if (re === 0 && im === 0) {
    return { re: 0, im: 0, suffix }
  }

  const root = Math.sqrt((Math.abs(re) + Math.hypot(re, im)) / 2)
  const other = im / (2 * root)

  return re >= 0 ? { re: root, im: other, suffix } : { re: Math.abs(other), im: im < 0 ? -root : root, suffix }
}

export function power(base, exponent) {
  const { re, im, suffix } = base

  if (re === 0 && im === 0) {
    if (exponent <= 0) {
      throw error.num
    }

    return { re: 0, im: 0, suffix }
  }

  // Whole powers by multiplication are exact where the parts are small whole numbers
  if (Number.isInteger(exponent) && Math.abs(exponent) <= 1024) {
    let result = { re: 1, im: 0, suffix }
    let square = base

    for (let rest = Math.abs(exponent); rest > 0; rest = Math.floor(rest / 2)) {
      if (rest % 2 === 1) {
        result = multiply(result, square)
      }

      square = multiply(square, square)
    }

    if (Number.isFinite(result.re) && Number.isFinite(result.im) && (result.re !== 0 || result.im !== 0)) {
      return exponent < 0 ? divide({ re: 1, im: 0 }, result) : result
    }
  }

  const size = Math.pow(Math.hypot(re, im), exponent)
  const angle = Math.atan2(im, re) * exponent

  return { re: size * Math.cos(angle), im: angle === 0 ? 0 : size * Math.sin(angle), suffix }
}

export function sin({ re, im, suffix }) {
  return { re: Math.sin(re) * Math.cosh(im), im: Math.cos(re) * Math.sinh(im), suffix }
}

export function cos({ re, im, suffix }) {
  return { re: Math.cos(re) * Math.cosh(im), im: -Math.sin(re) * Math.sinh(im), suffix }
}

export function sinh({ re, im, suffix }) {
  return { re: Math.sinh(re) * Math.cos(im), im: Math.cosh(re) * Math.sin(im), suffix }
}

export function cosh({ re, im, suffix }) {
  return { re: Math.cosh(re) * Math.cos(im), im: Math.sinh(re) * Math.sin(im), suffix }
}

/** Tangent without the sine and cosine, which overflow while their quotient does not. */
export function tan({ re, im, suffix }) {
  const t = Math.tan(re)
  const th = Math.tanh(im)
  const scale = 1 + (t * th) ** 2

  return { re: t / Math.cosh(im) ** 2 / scale, im: (th * (1 + t * t)) / scale, suffix }
}

export const ONE = { re: 1, im: 0 }
