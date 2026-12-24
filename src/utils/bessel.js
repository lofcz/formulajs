// Bessel functions of integer order. Every one of them starts from the orders 0 and 1: series for small arguments,
// Hankel's expansion or the trapezoidal rule for large ones. The recurrence between the orders is run in the
// direction in which it does not lose digits.
//
// Formulas: NIST Digital Library of Mathematical Functions, chapter 10 (https://dlmf.nist.gov/10).

const EULER = 0.5772156649015329

// The recurrences take a step per order. Where neither the expansion for large arguments nor an underflow or an
// overflow decides a function of a higher order, it is not computed.
const MAX_ORDER = 1e6

const LARGEST_EXPONENT = 709.78
const SMALLEST_EXPONENT = -745.2

// Hankel's expansion (DLMF 10.17) of J and Y for an argument that is large compared with the square of the order
function hankel(order, x) {
  const mu = 4 * order * order
  let term = 1
  let p = 1
  let q = 0

  for (let k = 1; k < 200; k++) {
    const next = (term * (mu - (2 * k - 1) ** 2)) / (k * 8 * x)

    if (Math.abs(next) >= Math.abs(term) && k > order) {
      break
    }

    term = next

    if (k % 2 === 1) {
      q += k % 4 === 1 ? term : -term
    } else {
      p += k % 4 === 0 ? term : -term
    }

    if (Math.abs(term) < 1e-17) {
      break
    }
  }

  // The phase is x - order * pi / 2 - pi / 4: whole quarters of the circle are exact
  const sin = Math.sin(x)
  const cos = Math.cos(x)
  const [cosPhase, sinPhase] = [
    [cos + sin, sin - cos],
    [sin - cos, -cos - sin],
    [-cos - sin, cos - sin],
    [cos - sin, cos + sin]
  ][order % 4]
  const scale = 1 / Math.sqrt(Math.PI * x)

  return { j: scale * (p * cosPhase - q * sinPhase), y: scale * (p * sinPhase + q * cosPhase) }
}

function isHankelRange(order, x) {
  return x > 25 && x > order * order
}

// J of the orders 0 to `order`, downwards from an order at which it vanishes, normalised by J0 + 2 J2 + 2 J4 + ... = 1.
// `visit` gets the values before they are normalised.
function backwardJ(order, x, visit) {
  const start = 2 * Math.ceil((Math.max(order, x) + 20 + 6 * Math.cbrt(Math.max(order, x)) * 3) / 2)
  let above = 0
  let current = 1e-300
  let sum = 0
  let result = 0

  for (let k = start; k >= 0; k--) {
    if (k === order) {
      result = current
    }

    visit?.(k, current)

    if (k % 2 === 0) {
      sum += k === 0 ? current : 2 * current
    }

    if (k > 0) {
      const below = ((2 * k) / x) * current - above
      above = current
      current = below

      if (Math.abs(current) > 1e250) {
        above *= 1e-250
        current *= 1e-250
        sum *= 1e-250
        result *= 1e-250
        visit?.(-1, 1e-250)
      }
    }
  }

  return { result: result / sum, sum }
}

// Exponent of the size of J, for an argument below the order: Debye's expansion (DLMF 10.19)
function decayExponent(order, x) {
  const root = Math.sqrt((order - x) * (order + x))

  return root - order * Math.log((order + root) / x) - Math.log(2 * Math.PI * Math.max(root, 1)) / 2
}

// J and Y of the orders 0 and 1
function firstOrders(x) {
  if (x > 25) {
    const zero = hankel(0, x)
    const one = hankel(1, x)

    return { j0: zero.j, j1: one.j, y0: zero.y, y1: one.y }
  }

  let j0 = 0
  let j1 = 0
  let sum0 = 0
  let sum1 = 0

  // Neumann's series (Abramowitz and Stegun 9.1.88)
  const { sum } = backwardJ(1, x, (k, value) => {
    if (k === -1) {
      j0 *= value
      j1 *= value
      sum0 *= value
      sum1 *= value
    } else if (k === 0) {
      j0 = value
    } else if (k === 1) {
      j1 = value
    } else if (k % 2 === 0) {
      sum0 += (k % 4 === 0 ? value : -value) / (k / 2)
    } else {
      const m = (k - 1) / 2
      sum1 += ((m % 2 === 0 ? value : -value) * k) / (2 * m * (m + 1))
    }
  })

  j0 /= sum
  j1 /= sum

  const logarithm = Math.log(x / 2) + EULER

  return {
    j0,
    j1,
    y0: (2 / Math.PI) * (logarithm * j0 - (2 * sum0) / sum),
    y1: (2 / Math.PI) * (-j0 / x + (logarithm - 1) * j1 - (2 * sum1) / sum)
  }
}

/** J of a whole order, at least 0; undefined for an order beyond the reach of the recurrence. */
export function besselJ(order, x) {
  if (x < 0) {
    const value = besselJ(order, -x)

    return order % 2 === 1 && value !== undefined ? -value : value
  }

  if (x === 0) {
    return order === 0 ? 1 : 0
  }

  if (isHankelRange(order, x)) {
    return hankel(order, x).j
  }

  if (order > x && decayExponent(order, x) < SMALLEST_EXPONENT) {
    return 0
  }

  if (order > MAX_ORDER) {
    return undefined
  }

  if (order >= x) {
    return backwardJ(order, x).result
  }

  const { j0, j1 } = firstOrders(x)
  let previous = j0
  let current = j1

  for (let k = 1; k < order; k++) {
    ;[previous, current] = [current, ((2 * k) / x) * current - previous]
  }

  return order === 0 ? j0 : current
}

/** Y of a whole order, at least 0, and a positive argument; -Infinity when it overflows. */
export function besselY(order, x) {
  if (isHankelRange(order, x)) {
    return hankel(order, x).y
  }

  if (order > x && decayExponent(order, x) < -LARGEST_EXPONENT - 50) {
    return -Infinity
  }

  if (order > MAX_ORDER) {
    return undefined
  }

  const { y0, y1 } = firstOrders(x)
  let previous = y0
  let current = y1

  for (let k = 1; k < order && current !== -Infinity; k++) {
    ;[previous, current] = [current, ((2 * k) / x) * current - previous]
  }

  return order === 0 ? y0 : current
}

// Exponent of the size of I: the leading term of the uniform expansion (DLMF 10.41)
function growthExponent(order, x) {
  const root = Math.hypot(order, x)

  return root - order * Math.asinh(order / x) - Math.log(2 * Math.PI * root) / 2
}

/** I of a whole order, at least 0; Infinity when it overflows. */
export function besselI(order, x) {
  if (x < 0) {
    const value = besselI(order, -x)

    return order % 2 === 1 && value !== undefined ? -value : value
  }

  if (x === 0) {
    return order === 0 ? 1 : 0
  }

  const exponent = growthExponent(order, x)

  if (exponent > LARGEST_EXPONENT + 5) {
    return Infinity
  }

  if (exponent < SMALLEST_EXPONENT - 5) {
    return 0
  }

  if (order > MAX_ORDER) {
    return undefined
  }

  // The power series has positive terms only. Its first term may underflow although the sum does not, so the powers
  // of two are kept apart.
  const half = x / 2
  let term = 1
  let scale = 0

  for (let k = 1; k <= order; k++) {
    term *= half / k

    if (term < 1e-200) {
      term *= 2 ** 600
      scale -= 600
    } else if (term > 1e200) {
      term *= 2 ** -600
      scale += 600
    }
  }

  let sum = term

  for (let k = 1; term > sum * 1e-17; k++) {
    term *= (half / k) * (half / (order + k))
    sum += term

    if (sum > 1e200) {
      term *= 2 ** -600
      sum *= 2 ** -600
      scale += 600
    }
  }

  // In two steps, as the power alone may overflow
  return sum * 2 ** Math.trunc(scale / 2) * 2 ** (scale - Math.trunc(scale / 2))
}

// K of the orders 0 and 1
function firstOrdersK(x) {
  if (x <= 2) {
    // DLMF 10.31, and K1 from the Wronskian
    const quarter = (x * x) / 4
    let term = 1
    let harmonic = 0
    let sum = 0

    for (let k = 1; term > 1e-18; k++) {
      term *= quarter / (k * k)
      harmonic += 1 / k
      sum += term * harmonic
    }

    const i0 = besselI(0, x)
    const k0 = sum - (Math.log(x / 2) + EULER) * i0

    return [k0, (1 / x - besselI(1, x) * k0) / i0]
  }

  // The integral of exp(-x cosh t) cosh(n t) (DLMF 10.32): the trapezoidal rule converges exponentially
  const step = Math.min(0.2, 0.5 / Math.sqrt(x))
  let sum0 = 0.5
  let sum1 = 0.5

  for (let i = 1; ; i++) {
    const t = i * step
    const value = Math.exp(-2 * x * Math.sinh(t / 2) ** 2)

    if (value < 1e-20) {
      break
    }

    sum0 += value
    sum1 += value * Math.cosh(t)
  }

  const scale = step * Math.exp(-x)

  return [sum0 * scale, sum1 * scale]
}

/** K of a whole order, at least 0, and a positive argument; Infinity when it overflows. */
export function besselK(order, x) {
  const exponent = -growthExponent(order, x) - Math.log(2 * Math.hypot(order, x))

  if (exponent > LARGEST_EXPONENT + 5) {
    return Infinity
  }

  if (exponent < SMALLEST_EXPONENT - 5) {
    return 0
  }

  if (order > MAX_ORDER) {
    return undefined
  }

  const [k0, k1] = firstOrdersK(x)
  let previous = k0
  let current = k1

  for (let k = 1; k < order && current !== Infinity; k++) {
    ;[previous, current] = [current, ((2 * k) / x) * current + previous]
  }

  return order === 0 ? k0 : current
}
