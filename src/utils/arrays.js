import * as error from './error.js'
import { catchError, parseBool } from './common.js'
import { toNumber } from './convert.js'

// Arrays and scalar arguments of the lookup and dynamic array functions. Arrays are rows of cells, a flat array is a
// single row. An argument that is undefined was left out and gets its default; null is an empty cell, which reads as 0.
// The functions throw the error objects of a formula; catchError at the exported functions returns them.

// Excel lets an array have as many columns as rows, more than a sheet has
const MAX_LENGTH = 1048576
const MAX_INTEGER = 2147483647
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
  if (v === undefined) {
    return def
  }
  const number = toNumber(scalarArg(v))
  if (number instanceof Error) {
    throw number
  }
  return number
}

export function int(v, def = 0) {
  if (v === undefined) {
    return def
  }
  return Math.trunc(num(v))
}

export function bool(v, def) {
  if (v === undefined) {
    return def
  }
  // Unlike elsewhere a number in a text is no logical value here
  const logical = parseBool(scalarArg(v))
  if (logical instanceof Error) {
    throw logical
  }
  return logical
}

/** The value of a cell a lookup lands on: an empty one reads as 0, a missing element of an array stays missing. */
export function blankTo0(v) {
  return v === null ? 0 : v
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

/** Refuse an array that is longer than Excel allows, or that would take too much memory. */
export function checkSize(rows, cols) {
  if (rows > MAX_LENGTH || cols > MAX_LENGTH || rows * cols > MAX_CELLS) {
    throw error.num
  }
}

/** The numbers of rows and columns of a new array; an error in the others comes before a wrong size. */
export function newSize(rows, columns, ...others) {
  const sizes = [num(rows, 1), num(columns, 1)]
  const values = others.map(([value, def]) => num(value, def))
  const [r, c] = sizes.map(Math.trunc)

  if (sizes.some((size) => size < 0) || r > MAX_LENGTH || c > MAX_LENGTH) {
    throw error.value
  }
  if (r === 0 || c === 0) {
    throw error.calc
  }
  checkSize(r, c)

  return [r, c, ...values]
}

/** A number of rows or columns to expand to. */
export function expandedSize(v, size) {
  const n = int(v, size)
  if (n > MAX_INTEGER) {
    throw error.value
  }
  return n
}

/** The arrays given to a function that puts them together; an error in place of one is the result. */
export function arraysOf(values) {
  const failed = values.find((v) => v instanceof Error)
  if (failed) {
    throw failed
  }
  return values.map(to2D)
}

/** An array to search for LOOKUP, which also takes a single value for one. */
export function searchedOrValue(v) {
  if (v instanceof Error || v === undefined) {
    throw v ?? error.value
  }
  return to2D(v)
}

/** An array to search for VLOOKUP, HLOOKUP and MATCH: nothing is found in a number, and a text is #VALUE!. */
export function searched(v) {
  if (Array.isArray(v)) {
    return to2D(v)
  }
  const number = v === undefined ? error.value : toNumber(v)
  if (number instanceof Error) {
    throw number
  }
  return [[null]]
}
