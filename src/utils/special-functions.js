// Special functions behind the distribution functions: the error function, log-gamma, the regularized incomplete
// gamma and beta functions with both tails, their inverses, and the normal distribution. They take numbers and
// return NaN where they have no value.
//
// Two rules keep the tails accurate:
//   - functions return the lower and the upper tail together, each computed
//     without subtracting the other one from 1 where it is the small one;
//   - densities and the factors in front of the series use Loader's saddle
//     point form (C. Loader, "Fast and Accurate Computation of Binomial
//     Probabilities", 2000), which does not subtract large logarithms.

/** Error function: Maclaurin series for small arguments, the complement for others. */
export function erf(x) {
  if (x < 0) return -erf(-x)
  if (x === 0) return 0
  if (!(x < 2.5)) return 1 - erfc(x)
  let term = x
  let sum = x
  for (let n = 1; n < 200; n++) {
    term *= (-x * x) / n
    const add = term / (2 * n + 1)
    sum += add
    if (Math.abs(add) < 1e-17 * Math.abs(sum)) break
  }
  return (2 / Math.sqrt(Math.PI)) * sum
}

/** Complementary error function: from 1.5 on, where 1 - erf would lose digits, by a continued fraction (Lentz). */
export function erfc(x) {
  if (x < 0) return 2 - erfc(-x)
  if (x < 1.5) return 1 - erf(x)
  if (x > 27) return 0
  const tiny = 1e-300
  let fraction = x
  let c = x
  let d = 0
  for (let n = 1; n < 500; n++) {
    d = x + (n / 2) * d
    d = Math.abs(d) < tiny ? 1 / tiny : 1 / d
    c = x + n / 2 / c
    if (Math.abs(c) < tiny) c = tiny
    const delta = c * d
    fraction *= delta
    if (Math.abs(delta - 1) < 1e-16) break
  }
  return Math.exp(-x * x) / (fraction * Math.sqrt(Math.PI))
}

const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
  12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7
]
const LOG_SQRT_2PI = Math.log(2 * Math.PI) / 2
const SQRT_2PI = Math.sqrt(2 * Math.PI)

// The continued fractions need about sqrt(parameter) steps; beyond this the
// parameters are too large to evaluate.
const MAX_STEPS = 2000000

/** ln Γ(x + 1) - Stirling's approximation, for x > 0. */
function stirlingError(x) {
  if (x <= 15) {
    return logGamma(x + 1) - (x + 0.5) * Math.log(x) + x - LOG_SQRT_2PI
  }
  const y = 1 / (x * x)
  return (1 / 12 - (1 / 360 - (1 / 1260 - (1 / 1680 - (1 / 1188 - (691 / 360360) * y) * y) * y) * y) * y) / x
}

/** ln |Γ(x)|. */
export function logGamma(x) {
  if (x === 1 || x === 2) {
    return 0
  }

  // the product below would leave the range of numbers
  if (x > 0 && x < 1e-300) {
    return -Math.log(x)
  }
  if (x < 0.5) {
    return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - logGamma(1 - x)
  }
  if (x > 16) {
    const n = x - 1
    return (n + 0.5) * Math.log(n) - n + LOG_SQRT_2PI + stirlingError(n)
  }
  const z = x - 1
  let a = LANCZOS[0]
  const t = z + 7.5
  for (let i = 1; i < 9; i++) a += LANCZOS[i] / (z + i)
  return LOG_SQRT_2PI + (z + 0.5) * Math.log(t) - t + Math.log(a)
}

/** Γ(x); NaN at its poles. */
export function gammaFunction(x) {
  if (Number.isInteger(x)) {
    if (x <= 0) return NaN
    if (x > 171) return Infinity
    let product = 1
    for (let i = 2; i < x; i++) product *= i
    return product
  }
  if (x < 0.5) {
    const r = x % 2
    return Math.PI / (Math.sin(Math.PI * r) * gammaFunction(1 - x))
  }
  return Math.exp(logGamma(x))
}

/** Deviance term x·ln(x/m) + m - x, accurate when x is close to m. */
function deviance(x, m) {
  if (Math.abs(x - m) < 0.1 * (x + m)) {
    const v = (x - m) / (x + m)
    let sum = (x - m) * v
    let term = 2 * x * v
    for (let j = 1; j < 1000; j++) {
      term *= v * v
      const next = sum + term / (2 * j + 1)
      if (next === sum) return next
      sum = next
    }
    return sum
  }
  return x * Math.log(x / m) + m - x
}

/** mean^x · e^-mean / Γ(x + 1), for real x >= 0. */
export function poissonDensity(x, mean) {
  if (mean === 0) return x === 0 ? 1 : 0
  if (x === 0) return Math.exp(-mean)
  if (x < 1e-290) return Math.exp(-mean + x * Math.log(mean))
  return Math.exp(-stirlingError(x) - deviance(x, mean)) / Math.sqrt(2 * Math.PI * x)
}

/** Γ(n+1) / (Γ(x+1)·Γ(n-x+1)) · p^x · q^(n-x), for real 0 <= x <= n, q = 1-p. */
export function binomialDensity(x, n, p, q) {
  return binomialTerm(x, n - x, p, q)
}

// The same from the numbers of successes and of failures, as a failure may be lost in the sum of both
function binomialTerm(x, y, p, q) {
  if (x < 0 || y < 0) return 0
  if (p === 0) return x === 0 ? 1 : 0
  if (q === 0) return y === 0 ? 1 : 0
  const n = x + y
  if (x === 0) {
    return n === 0 ? 1 : Math.exp(p < 0.1 ? -deviance(n, n * q) - n * p : n * Math.log(q))
  }
  if (y === 0) {
    return Math.exp(q < 0.1 ? -deviance(n, n * p) - n * q : n * Math.log(p))
  }
  return (
    Math.exp(stirlingError(n) - stirlingError(x) - stirlingError(y) - deviance(x, n * p) - deviance(y, n * q)) *
    Math.sqrt(n / (2 * Math.PI * x * y))
  )
}

// Temme's uniform expansion of the incomplete gamma function for large a
// (DLMF 8.12.3 and 8.12.4, first term).
function largeGammaTails(a, x) {
  const half = deviance(a, x)
  const eta = Math.sign(x - a) * Math.sqrt((2 * half) / a)
  const c0 =
    Math.abs(eta) < 0.01
      ? -1 / 3 + eta * (1 / 12 + eta * (-2 / 135 + eta * (1 / 864 + eta / 2835)))
      : a / (x - a) - 1 / eta
  const rest = (Math.exp(-half) / Math.sqrt(2 * Math.PI * a)) * c0
  const z = Math.sign(eta) * Math.sqrt(half)
  return {
    lower: erfc(-z) / 2 - rest,
    upper: erfc(z) / 2 + rest
  }
}

/** Regularized incomplete gamma functions P(a, x) and Q(a, x). */
export function gammaTails(a, x) {
  if (x <= 0) return { lower: 0, upper: 1 }
  if (x === Infinity) return { lower: 1, upper: 0 }
  if (a > 1e8) return largeGammaTails(a, x)
  const front = poissonDensity(a, x)
  if (x < a + 1) {
    let sum = 1
    let term = 1
    for (let n = 1; n < MAX_STEPS; n++) {
      term *= x / (a + n)
      sum += term
      if (term < sum * 1e-17) break
    }
    const lower = Math.min(1, front * sum)
    return { lower, upper: 1 - lower }
  }
  const tiny = 1e-300
  let b = x + 1 - a
  let c = 1 / tiny
  let d = 1 / b
  let h = d
  for (let i = 1; i < MAX_STEPS; i++) {
    const an = -i * (i - a)
    b += 2
    d = an * d + b
    if (Math.abs(d) < tiny) d = tiny
    c = b + an / c
    if (Math.abs(c) < tiny) c = tiny
    d = 1 / d
    const delta = d * c
    h *= delta
    if (Math.abs(delta - 1) < 1e-15) break
  }
  const upper = Math.min(1, front * a * h)
  return { lower: 1 - upper, upper }
}

/** Density of the beta distribution on [0, 1]; y = 1 - x. */
export function betaDensity(x, y, a, b) {
  if ((x === 0 && a < 1) || (y === 0 && b < 1)) return Infinity
  if (a < 1 && b < 1) {
    return (binomialTerm(a, b, x, y) * a * b) / ((a + b) * x * y)
  }
  if (a < 1) return (a / x) * binomialTerm(a, b - 1, x, y)
  if (b < 1) return (b / y) * binomialTerm(a - 1, b, x, y)
  return (a + b - 1) * binomialTerm(a - 1, b - 1, x, y)
}

// Continued fraction for the incomplete beta (modified Lentz).
function betaFraction(x, a, b) {
  if (Math.max(a, b) > 1e15) {
    return NaN
  }
  const tiny = 1e-300
  let c = 1
  let d = 1 - ((a + b) * x) / (a + 1)
  if (Math.abs(d) < tiny) d = tiny
  d = 1 / d
  let h = d
  for (let m = 1; m <= MAX_STEPS; m++) {
    const m2 = 2 * m
    let aa = (m * (b - m) * x) / ((a + m2 - 1) * (a + m2))
    d = 1 + aa * d
    if (Math.abs(d) < tiny) d = tiny
    c = 1 + aa / c
    if (Math.abs(c) < tiny) c = tiny
    d = 1 / d
    h *= d * c
    aa = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + m2 + 1))
    d = 1 + aa * d
    if (Math.abs(d) < tiny) d = tiny
    c = 1 + aa / c
    if (Math.abs(c) < tiny) c = tiny
    d = 1 / d
    const delta = d * c
    h *= delta
    if (Math.abs(delta - 1) < 1e-15) return h
  }
  return NaN
}

/**
 * Regularized incomplete beta I_x(a, b) and its complement; `y` is 1 - x,
 * passed separately so that x close to 1 keeps its digits.
 */
export function betaTails(x, y, a, b) {
  if (x <= 0) return { lower: 0, upper: 1 }
  if (y <= 0) return { lower: 1, upper: 0 }
  const front = (binomialTerm(a, b, x, y) * a * b) / (a + b)
  if (x < (a + 1) / (a + b + 2)) {
    const lower = Math.min(1, (front * betaFraction(x, a, b)) / a)
    return { lower, upper: 1 - lower }
  }
  const upper = Math.min(1, (front * betaFraction(y, b, a)) / b)
  return { lower: 1 - upper, upper }
}

/**
 * x > 0 with tail(x) = p. The tail is monotone; Newton steps on ln(tail) are
 * kept inside the bracket found so far.
 */
function solveTail(tail, density, start, p, decreasing) {
  let lo = 0
  let hi = Infinity
  let x = start
  for (let i = 0; i < 500; i++) {
    const value = tail(x)
    if (Number.isNaN(value)) return value
    if (value === p) return x
    if (value > p === decreasing) lo = x
    else hi = x
    const step = (Math.log(value / p) * value) / density(x)
    let next = decreasing ? x + step : x - step
    if (!(next > lo && next < hi)) {
      if (hi === Infinity) next = lo * 8
      else if (lo === 0) next = hi / 1000
      else next = hi > 4 * lo ? Math.sqrt(lo) * Math.sqrt(hi) : (lo + hi) / 2
    }
    if (next === 0 || next === Infinity) return next
    if (Math.abs(next - x) <= 2.3e-16 * next) return next
    x = next
  }
  return x
}

/** x with P(a, x) = p, or with Q(a, x) = p when `upper` is set. */
export function gammaQuantile(p, a, upper) {
  if (p === 0) return upper ? Infinity : 0
  if (p === 1) return upper ? 0 : Infinity
  const flip = p > 0.5
  const target = flip ? 1 - p : p
  const useUpper = flip ? !upper : upper
  return solveTail(
    (x) => gammaTails(a, x)[useUpper ? 'upper' : 'lower'],
    (x) => (poissonDensity(a, x) * a) / x,
    a,
    target,
    useUpper
  )
}

function betaDensityRaw(x, y, a, b) {
  return (binomialTerm(a, b, x, y) * a * b) / ((a + b) * x * y)
}

/**
 * { x, y = 1 - x } with I_x(a, b) = p, or with the complement equal to p when
 * `upper` is set.
 */
export function betaQuantile(p, a, b, upper) {
  if (p === 0) return upper ? { x: 1, y: 0 } : { x: 0, y: 1 }
  if (p === 1) return upper ? { x: 0, y: 1 } : { x: 1, y: 0 }
  const flip = p > 0.5
  const target = flip ? 1 - p : p
  const side = (flip ? !upper : upper) ? 'upper' : 'lower'
  const middle = betaTails(0.5, 0.5, a, b)[side]
  if (middle === target) return { x: 0.5, y: 0.5 }
  const mean = a / (a + b)
  if (middle > target === (side === 'lower')) {
    const x = solveTail(
      (v) => (v >= 1 ? +(side === 'lower') : betaTails(v, 1 - v, a, b)[side]),
      (v) => betaDensityRaw(v, 1 - v, a, b),
      Math.min(mean, 0.5),
      target,
      side === 'upper'
    )
    return { x, y: 1 - x }
  }
  const y = solveTail(
    (v) => (v >= 1 ? +(side === 'upper') : betaTails(1 - v, v, a, b)[side]),
    (v) => betaDensityRaw(1 - v, v, a, b),
    Math.min(1 - mean, 0.5) || 0.5,
    target,
    side === 'lower'
  )
  return { x: 1 - y, y }
}

/** Standard normal distribution function; the upper tail is normalCdf(-z). */
export function normalCdf(z) {
  return erfc(-z / Math.SQRT2) / 2
}

export function normalDensity(z) {
  return Math.exp((-z * z) / 2) / SQRT_2PI
}

/** z with normalCdf(z) = p, 0 < p < 1. */
export function normalQuantile(p) {
  if (p === 0.5) return 0
  if (p > 0.5) return -normalQuantile(1 - p)
  return -solveTail((z) => normalCdf(-z), normalDensity, Math.sqrt(-2 * Math.log(p)) / 2 + 0.1, p, true)
}

// Student's t distribution

/** P(T > t) for t >= 0. */
function tTail(t, df) {
  const t2 = t * t
  if (t2 === Infinity) return 0
  // from here on the difference to the normal distribution is below the last digit
  if (df > 1e15) return normalCdf(-t)
  return betaTails(df / (df + t2), t2 / (df + t2), df / 2, 0.5).lower / 2
}

/** Upper tail of Student's t: P(T > t). */
export function tUpper(t, df) {
  return t >= 0 ? tTail(t, df) : 1 - tTail(-t, df)
}

/** Γ(h + 1/2) / Γ(h). */
function halfStepRatio(h) {
  if (h < 50) return gammaFunction(h + 0.5) / gammaFunction(h)
  const r = 1 / h
  const series = 1 + r * (-1 / 8 + r * (1 / 128 + r * (5 / 1024 + r * (-21 / 32768 + (r * -399) / 262144))))
  return Math.sqrt(h) * series
}

export function tDensity(t, df) {
  return (halfStepRatio(df / 2) / Math.sqrt(df * Math.PI)) * Math.exp((-(df + 1) / 2) * Math.log1p((t * t) / df))
}

/** t such that P(T > t) = p (0 < p < 1). */
export function tUpperInverse(p, df) {
  if (p > 0.5) return -tUpperInverse(1 - p, df)
  const { x, y } = betaQuantile(2 * p, df / 2, 0.5, false)
  return Math.sqrt((df * y) / x)
}
