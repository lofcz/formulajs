import * as error from './error.js'
import { catchError, parseBool } from './common.js'
import { toNumber } from './convert.js'

// Arrays and scalar arguments of the lookup and dynamic array functions. Arrays are rows of cells, a flat array is a
// single row, and an argument that is null or undefined counts as left out. The functions throw the error objects of
// a formula; catchError at the exported functions returns them.

const MAX_ROWS = 1048576
const MAX_COLUMNS = 16384
// Larger arrays are not built, although a sheet would hold them
export const MAX_CELLS = 2 ** 25

export function isBlank(v) {
  return v === null || v === undefined
}

/** Normalise any value into a rectangular 2D array (ragged rows padded). */
export function to2D(v) {
  if (!Array.isArray(v)) {
    return [[v]]
  }
  if (v.length === 0) {
    return [[null]]
  }
  let nested = false
  for (let i = 0; i < v.length; i += 1) {
    if (Array.isArray(v[i])) {
      nested = true
      break
    }
  }
  if (!nested) {
    return [v.slice()]
  }
  let width = 0
  for (let i = 0; i < v.length; i += 1) {
    const len = Array.isArray(v[i]) ? v[i].length : 1
    if (len > width) {
      width = len
    }
  }
  if (width === 0) {
    return [[null]]
  }
  return v.map((r) => {
    const row = Array.isArray(r) ? r.slice() : [r]
    while (row.length < width) {
      row.push(null)
    }
    return row
  })
}

export function transpose(a) {
  const rows = a.length
  const cols = a[0].length
  const out = new Array(cols)
  for (let c = 0; c < cols; c += 1) {
    const row = new Array(rows)
    for (let r = 0; r < rows; r += 1) {
      row[r] = a[r][c]
    }
    out[c] = row
  }
  return out
}

export function flatten(a, byCol = false) {
  const out = []
  if (byCol) {
    for (let c = 0; c < a[0].length; c += 1) {
      for (let r = 0; r < a.length; r += 1) {
        out.push(a[r][c])
      }
    }
  } else {
    for (let r = 0; r < a.length; r += 1) {
      for (let c = 0; c < a[r].length; c += 1) {
        out.push(a[r][c])
      }
    }
  }
  return out
}

/** Single value of a (possibly 1x1 array) argument; bigger arrays are #VALUE!. */
export function single(v) {
  if (Array.isArray(v)) {
    const a = to2D(v)
    if (a.length === 1 && a[0].length === 1) {
      return a[0][0]
    }
    throw error.value
  }
  return v
}

/** Like single(), but error values propagate. */
function scalarArg(v) {
  const s = single(v)
  if (s instanceof Error) {
    throw s
  }
  return s
}

export function num(v, def = 0) {
  if (isBlank(v)) {
    return def
  }
  const number = toNumber(scalarArg(v))
  if (number instanceof Error) {
    throw number
  }
  return number
}

export function int(v, def = 0) {
  if (isBlank(v)) {
    return def
  }
  return Math.trunc(num(v))
}

export function bool(v, def) {
  if (isBlank(v)) {
    return def
  }
  // Unlike elsewhere a number in a text is no logical value here
  const logical = parseBool(scalarArg(v) ?? false)
  if (logical instanceof Error) {
    throw logical
  }
  return logical
}

export function blankTo0(v) {
  return isBlank(v) ? 0 : v
}

/**
 * Result of a lookup: a 2D array, or its only element when it is 1x1. A single
 * blank cell reads as 0, the way Excel displays a lookup that lands on one.
 */
export function lookupResult(a) {
  if (a.length === 1 && a[0].length === 1) {
    return blankTo0(a[0][0])
  }
  return a
}

/** First cell of an array result, which is all that fits into one cell of a lifted call. */
function firstCell(v) {
  return Array.isArray(v) ? to2D(v)[0][0] : v
}

function isMulti(v) {
  if (!Array.isArray(v)) {
    return false
  }
  const a = to2D(v)
  return a.length > 1 || a[0].length > 1
}

/**
 * Excel "lifting": when any of `values` is a multi-cell array, evaluate `fn`
 * element-wise with broadcasting (1-wide dimensions stretch, out-of-range
 * positions become #N/A) and return the array of results.
 */
export function lift(values, fn) {
  if (!values.some(isMulti)) {
    return fn(...values.map(single))
  }
  const grids = values.map((v) => (Array.isArray(v) ? to2D(v) : [[v]]))
  let rows = 1
  let cols = 1
  grids.forEach((g) => {
    rows = Math.max(rows, g.length)
    cols = Math.max(cols, g[0].length)
  })
  const out = []
  for (let r = 0; r < rows; r += 1) {
    const row = []
    for (let c = 0; c < cols; c += 1) {
      const args = []
      let outOfRange = false
      grids.forEach((g) => {
        const rr = g.length === 1 ? 0 : r
        const cc = g[0].length === 1 ? 0 : c
        if (rr >= g.length || cc >= g[0].length) {
          outOfRange = true
        } else {
          args.push(g[rr][cc])
        }
      })
      row.push(outOfRange ? error.na : firstCell(catchError(() => fn(...args))))
    }
    out.push(row)
  }
  return out
}

/** Row or column vector of a 2D array; null when it is 2D. */
export function vectorOf(a) {
  if (a.length === 1) {
    return a[0]
  }
  if (a[0].length === 1) {
    return a.map((r) => r[0])
  }
  return null
}

export function checkSize(rows, cols) {
  if (rows > MAX_ROWS || cols > MAX_COLUMNS) {
    throw error.value
  }
  if (rows * cols > MAX_CELLS) {
    throw error.num
  }
}

export function padValue(v) {
  if (isBlank(v)) {
    return error.na
  }
  return single(v)
}
