import * as error from './error.js'

// Elimination in double-double arithmetic: every element is the unevaluated sum of two numbers, which gives about 32
// digits, so that the results keep the digits of a number even for badly conditioned matrices.
//
// Dekker, "A floating-point technique for extending the available precision", Numerische Mathematik 18 (1971).

// Below this, a pivot of the scaled matrix is what rounding leaves of 0
const SINGULAR = 1e-27

function split(a) {
  const c = 134217729 * a
  const high = c - (c - a)

  return [high, a - high]
}

/** Row of numbers as two arrays, of the leading and of the trailing parts. */
function toRow(values) {
  return { high: Float64Array.from(values), low: new Float64Array(values.length) }
}

/** target -= factor * source, from a column on. */
function subtractMultiple(target, source, factorHigh, factorLow, from) {
  const [f1, f2] = split(factorHigh)

  for (let k = from; k < target.high.length; k++) {
    const a = source.high[k]

    if (a === 0) {
      continue
    }

    // product = factor * source
    const [a1, a2] = split(a)
    const p = factorHigh * a
    const pLow = f1 * a1 - p + f1 * a2 + f2 * a1 + f2 * a2 + (factorHigh * source.low[k] + factorLow * a)
    // sum = target - product
    const t = target.high[k]
    const s = t - p
    const b = s - t
    const sLow = t - (s - b) - (p + b) + (target.low[k] - pLow)

    target.high[k] = s + sLow
    target.low[k] = s - target.high[k] + sLow
  }
}

/** Quotient of two double-double numbers. */
function divide(aHigh, aLow, bHigh, bLow) {
  const q = aHigh / bHigh
  const [q1, q2] = split(q)
  const [b1, b2] = split(bHigh)
  const p = q * bHigh
  const pLow = q1 * b1 - p + q1 * b2 + q2 * b1 + q2 * b2
  const rest = (aHigh - p - pLow + aLow - q * bLow) / bHigh

  return [q + rest, q - (q + rest) + rest]
}

function powerOfTwo(number) {
  return number === 0 ? 1 : 2 ** -Math.floor(Math.log2(number))
}

/** Scales rows and columns by powers of two, which is exact, so that their largest elements are near 1. */
function balance(rows) {
  const rowScales = rows.map((row) => powerOfTwo(row.reduce((max, value) => Math.max(max, Math.abs(value)), 0)))
  const scaled = rows.map((row, i) => row.map((value) => value * rowScales[i]))
  const columnScales = rows[0].map((_, j) =>
    powerOfTwo(scaled.reduce((max, row) => Math.max(max, Math.abs(row[j])), 0))
  )

  return { rowScales, columnScales, scaled: scaled.map((row) => row.map((value, j) => value * columnScales[j])) }
}

/** Moves the row with the largest element in a column to the diagonal; returns whether two rows changed places. */
function pivot(rows, column) {
  let best = column

  for (let row = column + 1; row < rows.length; row++) {
    if (Math.abs(rows[row].high[column]) > Math.abs(rows[best].high[column])) {
      best = row
    }
  }

  ;[rows[best], rows[column]] = [rows[column], rows[best]]

  return best !== column
}

export function determinant(matrix) {
  const size = matrix.length
  const { rowScales, columnScales, scaled } = balance(matrix)
  const rows = scaled.map(toRow)
  let result = 1

  for (let column = 0; column < size; column++) {
    if (pivot(rows, column)) {
      result = -result
    }

    const diagonal = rows[column]

    if (Math.abs(diagonal.high[column]) < SINGULAR) {
      return 0
    }

    for (let row = column + 1; row < size; row++) {
      const [high, low] = divide(
        rows[row].high[column],
        rows[row].low[column],
        diagonal.high[column],
        diagonal.low[column]
      )

      subtractMultiple(rows[row], diagonal, high, low, column)
    }
  }

  // The product in double-double numbers, scaled back factor by factor so that it does not overflow on the way
  let low = 0

  for (let i = 0; i < size; i++) {
    const factor = rows[i].high[i]
    const factorLow = rows[i].low[i]
    const [r1, r2] = split(result)
    const [f1, f2] = split(factor)
    const p = result * factor
    const pLow = r1 * f1 - p + r1 * f2 + r2 * f1 + r2 * f2 + result * factorLow + low * factor

    result = p + pLow
    low = p - result + pLow
  }

  return [...rowScales, ...columnScales].sort((a, b) => a - b).reduce((value, scale) => value / scale, result)
}

export function inverse(matrix) {
  const size = matrix.length
  const { rowScales, columnScales, scaled } = balance(matrix)
  // The unit matrix on the right becomes the inverse
  const rows = scaled.map((row, i) => toRow([...row, ...row.map((_, column) => (column === i ? 1 : 0))]))

  for (let column = 0; column < size; column++) {
    pivot(rows, column)

    const { high, low } = rows[column]
    const diagonal = high[column]
    const diagonalLow = low[column]

    if (Math.abs(diagonal) < SINGULAR) {
      throw error.num
    }

    for (let k = column; k < 2 * size; k++) {
      ;[high[k], low[k]] = divide(high[k], low[k], diagonal, diagonalLow)
    }

    for (let row = 0; row < size; row++) {
      if (row !== column && rows[row].high[column] !== 0) {
        subtractMultiple(rows[row], rows[column], rows[row].high[column], rows[row].low[column], column)
      }
    }
  }

  return rows.map(({ high }, i) => {
    const row = Array.from(high.subarray(size))
    const largest = row.reduce((max, value) => Math.max(max, Math.abs(value)), 0)

    // What rounding leaves of 0 is 0
    return row.map((value, j) => (Math.abs(value) < largest * SINGULAR ? 0 : value * columnScales[i] * rowScales[j]))
  })
}
