import * as error from './error.js'
import { finiteOrNum, parseBool, toRows } from './common.js'
import { toNumber } from './convert.js'

// Least squares for LINEST, LOGEST, TREND and GROWTH: a QR decomposition of the centred data that takes the longest
// remaining variable first. As in Excel, a variable that is collinear with the ones taken before it is dropped: its
// coefficient and standard error are 0 and it does not count towards the degrees of freedom.
//
// The functions throw the error objects of a formula; catchError at the entry points returns them.

function isOmitted(v) {
  return v === undefined || v === null
}

function numericGrid(v) {
  return toRows(v).map((row) =>
    row.map((x) => {
      if (x instanceof Error) {
        throw x
      }
      if (x instanceof Date) {
        return toNumber(x)
      }
      if (typeof x !== 'number' || !Number.isFinite(x)) {
        throw error.value
      }
      return x
    })
  )
}

/**
 * Normalise (known_y's, known_x's) into y (n) and X (n x k).
 * orientation: "col" (variables are columns), "row" (variables are rows) or
 * "flat" (single variable, any shape).
 */
function design(knownY, knownX) {
  const gy = numericGrid(knownY)
  const ry = gy.length
  const cy = gy[0].length
  const y = gy.flat()
  const n = y.length
  if (n === 0) {
    throw error.value
  }
  if (isOmitted(knownX)) {
    return {
      y,
      X: y.map((_, i) => [i + 1]),
      k: 1,
      orientation: 'flat',
      shapeY: [ry, cy]
    }
  }
  const gx = numericGrid(knownX)
  const rx = gx.length
  const cx = gx[0].length
  if (rx === ry && cx === cy) {
    return {
      y,
      X: gx.flat().map((x) => [x]),
      k: 1,
      orientation: 'flat',
      shapeY: [ry, cy]
    }
  }
  if (cy === 1 && rx === ry) {
    return { y, X: gx.map((row) => row.slice()), k: cx, orientation: 'col' }
  }
  if (ry === 1 && cx === cy) {
    const X = []
    for (let i = 0; i < cy; i++) {
      X.push(gx.map((row) => row[i]))
    }
    return { y, X, k: rx, orientation: 'row' }
  }
  if ((ry === 1 || cy === 1) && (rx === 1 || cx === 1) && rx * cx === n) {
    return {
      y,
      X: gx.flat().map((x) => [x]),
      k: 1,
      orientation: 'flat',
      shapeY: [ry, cy]
    }
  }
  throw error.ref
}

// A variable is collinear when the squared length left of it is at most this
// share of its own squared length. LINEST in Excel 16 drops a predictor whose
// share is 4.52E-13 and keeps one with 4.57E-13.
const COLLINEAR = 2 ** -41

function dot(u, v) {
  let sum = 0
  for (let i = 0; i < u.length; i++) {
    sum += u[i] * v[i]
  }
  return sum
}

function subtract(u, factor, v) {
  for (let i = 0; i < u.length; i++) {
    u[i] -= factor * v[i]
  }
}

/**
 * Sum of the squares that columns leave of y, by Householder reflections in the form of LAPACK. For an exact fit it
 * depends on the rounding of every step whether anything is left, and this order of steps finds a residual, and with it
 * an F, for the same data as Excel.
 */
function squaredResidual(columns, y) {
  const vectors = [...columns.map((column) => [...column]), [...y]]

  columns.forEach((_, p) => {
    const v = vectors[p]
    const tail = v.slice(p)
    const length = Math.sqrt(dot(tail, tail))
    const beta = v[p] < 0 ? length : -length
    const tau = (beta - v[p]) / beta
    const scale = 1 / (v[p] - beta)
    const reflector = v.map((value, i) => (i < p ? 0 : i === p ? 1 : value * scale))

    for (const vector of vectors.slice(p + 1)) {
      subtract(vector, tau * dot(reflector, vector), reflector)
    }
  })

  const left = vectors[columns.length].slice(columns.length)

  return dot(left, left)
}

/**
 * Least squares fit of y on the columns of X.
 * Returns coefficients m (k), intercept b, standard errors and statistics.
 */
export function leastSquares(y, X, useConst) {
  const n = y.length
  const k = X[0].length
  const average = (values) => values.reduce((a, v) => a + v, 0) / n
  const columns = []
  for (let j = 0; j < k; j++) {
    columns.push(X.map((row) => row[j]))
  }
  const meanX = columns.map((col) => (useConst ? average(col) : 0))
  const meanY = useConst ? average(y) : 0
  // What is left of each variable and of y after projecting out the basis.
  const rest = columns.map((col, j) => col.map((x) => x - meanX[j]))
  const residual = y.map((v) => v - meanY)
  const sstot = dot(residual, residual)

  const own = rest.map((col) => dot(col, col))
  const order = [] // variables in the order they enter the basis
  const R = [] // R[p][j]: component of variable j along basis vector p
  const effects = []
  const pending = new Set(columns.keys())
  while (pending.size && order.length < n) {
    let pivot = -1
    let longest = -1
    pending.forEach((j) => {
      const length = dot(rest[j], rest[j])
      if (length > longest) {
        longest = length
        pivot = j
      }
    })
    pending.delete(pivot)
    if (!(longest > COLLINEAR * own[pivot])) {
      continue
    }
    const row = new Array(k).fill(0)
    row[pivot] = Math.sqrt(longest)
    const q = rest[pivot].map((x) => x / row[pivot])
    // Projecting twice keeps the basis orthogonal to working precision.
    for (let pass = 0; pass < 2; pass++) {
      pending.forEach((j) => {
        const component = dot(q, rest[j])
        row[j] += component
        subtract(rest[j], component, q)
      })
    }
    let effect = 0
    for (let pass = 0; pass < 2; pass++) {
      const component = dot(q, residual)
      effect += component
      subtract(residual, component, q)
    }
    order.push(pivot)
    R.push(row)
    effects.push(effect)
  }

  // Inverse of the triangle R restricted to the variables in the basis.
  const kEff = order.length
  const inverse = order.map(() => new Array(kEff).fill(0))
  for (let c = 0; c < kEff; c++) {
    for (let r = c; r >= 0; r--) {
      let sum = r === c ? 1 : 0
      for (let i = r + 1; i <= c; i++) {
        sum -= R[r][order[i]] * inverse[i][c]
      }
      inverse[r][c] = sum / R[r][order[r]]
    }
  }
  const m = new Array(k).fill(0)
  order.forEach((j, r) => {
    m[j] = dot(inverse[r], effects)
  })
  let b = meanY
  for (let j = 0; j < k; j++) {
    b -= m[j] * meanX[j]
  }

  const df = n - kEff - (useConst ? 1 : 0)
  const basis = order.map((j) => columns[j])
  const ssresid = df > 0 ? squaredResidual(useConst ? [new Array(n).fill(1), ...basis] : basis, y) : 0
  const ssreg = dot(effects, effects)
  const sigma2 = df > 0 ? ssresid / df : 0
  const se = new Array(k).fill(0)
  order.forEach((j, r) => {
    se[j] = Math.sqrt(sigma2 * dot(inverse[r], inverse[r]))
  })
  let seB = NaN
  if (useConst) {
    let spread = 0
    for (let c = 0; c < kEff; c++) {
      let along = 0
      order.forEach((j, r) => {
        along += meanX[j] * inverse[r][c]
      })
      spread += along * along
    }
    seB = Math.sqrt(sigma2 * (1 / n + spread))
  }
  return {
    m,
    b,
    se,
    seB,
    r2: sstot === 0 ? 1 : ssreg / sstot,
    sey: Math.sqrt(sigma2),
    F: ssresid > 0 && kEff > 0 ? ssreg / kEff / sigma2 : NaN,
    df,
    ssreg,
    ssresid,
    k
  }
}

/** LINEST/LOGEST output table. `transform` maps coefficients (exp for LOGEST). */
function regressionTable(fit, useConst, stats, transform) {
  const { k } = fit
  const first = []
  for (let j = k - 1; j >= 0; j--) {
    first.push(transform(fit.m[j]))
  }
  first.push(useConst ? transform(fit.b) : transform(0))
  if (!stats) {
    return [first]
  }
  const width = k + 1
  const pad = (row) => {
    while (row.length < width) {
      row.push(error.na)
    }
    return row
  }
  const seRow = []
  for (let j = k - 1; j >= 0; j--) {
    seRow.push(finiteOrNum(fit.se[j]))
  }
  seRow.push(useConst ? finiteOrNum(fit.seB) : error.na)
  return [
    first,
    seRow,
    pad([finiteOrNum(fit.r2), finiteOrNum(fit.sey)]),
    pad([finiteOrNum(fit.F), fit.df]),
    pad([finiteOrNum(fit.ssreg), finiteOrNum(fit.ssresid)])
  ]
}

function flag(value, def) {
  if (value === undefined) {
    return def
  }
  const logical = parseBool([value].flat(Infinity)[0])
  if (logical instanceof Error) {
    throw logical
  }
  return logical
}

function logValues(y) {
  return y.map((v) => {
    if (!(v > 0)) {
      throw error.num
    }
    return Math.log(v)
  })
}

export function linest(knownY, knownX, constArg, statsArg, log) {
  const d = design(knownY, knownX)
  const useConst = flag(constArg, true)
  const stats = flag(statsArg, false)
  const y = log ? logValues(d.y) : d.y
  const fit = leastSquares(y, d.X, useConst)
  return regressionTable(fit, useConst, stats, log ? exponential : finiteOrNum)
}

/** A power of e as a cell of the result, #NUM! beyond the range of numbers. */
function exponential(x) {
  return finiteOrNum(Math.exp(x))
}

/** New x's for TREND/GROWTH as rows of variables plus the result shape. */
function newPoints(d, newX) {
  if (isOmitted(newX)) {
    if (d.orientation === 'flat') {
      return { points: d.X, shape: d.shapeY }
    }
    return { points: d.X, shape: d.orientation === 'col' ? [d.X.length, 1] : [1, d.X.length] }
  }
  const g = numericGrid(newX)
  if (d.k === 1) {
    return { points: g.flat().map((x) => [x]), shape: [g.length, g[0].length] }
  }
  if (d.orientation === 'col') {
    if (g[0].length !== d.k) {
      throw error.ref
    }
    return { points: g, shape: [g.length, 1] }
  }
  if (g.length !== d.k) {
    throw error.ref
  }
  const points = []
  for (let i = 0; i < g[0].length; i++) {
    points.push(g.map((row) => row[i]))
  }
  return { points, shape: [1, g[0].length] }
}

export function predict(knownY, knownX, newX, constArg, log) {
  const d = design(knownY, knownX)
  const useConst = flag(constArg, true)
  const y = log ? logValues(d.y) : d.y
  const fit = leastSquares(y, d.X, useConst)
  const { points, shape } = newPoints(d, newX)
  const values = points.map((p) => {
    let v = fit.b
    for (let j = 0; j < d.k; j++) {
      v += fit.m[j] * p[j]
    }
    return log ? exponential(v) : finiteOrNum(v)
  })
  const out = []
  for (let r = 0; r < shape[0]; r++) {
    out.push(values.slice(r * shape[1], (r + 1) * shape[1]))
  }
  return out
}
