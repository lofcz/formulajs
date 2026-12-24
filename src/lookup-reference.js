import * as error from './utils/error.js'
import * as utils from './utils/common.js'
import {
  arraysOf,
  blankTo0,
  bool,
  checkSize,
  expandedSize,
  flatten,
  int,
  isBlank,
  lift,
  lookupResult,
  newSize,
  num,
  searched,
  searchedOrValue,
  single,
  to2D,
  transpose,
  vectorOf
} from './utils/arrays.js'
import { toNumber } from './utils/convert.js'
import { sortCompare, vectorIn } from './utils/lookup-vector.js'
import { derive } from './utils/shared.js'

/** The rows of an array that is only read. */
const rowsOf = (array) => derive(array, 'rows', to2D)
const searchedRows = (array) => derive(array, 'searched rows', searched)

/** Normalise a lookup value: errors propagate, blank looks up "". */
function lookupValueOf(v) {
  const s = single(v)
  if (s instanceof Error) {
    throw s
  }
  return isBlank(s) ? '' : s
}

/** For XLOOKUP and XMATCH a value written empty stands for an empty cell. */
function searchValueOf(v) {
  return v === undefined ? null : lookupValueOf(v)
}

/** Mode argument: rounded down; an empty cell is 0, only omission is `def`. */
function modeArg(v, def) {
  return v === undefined ? def : Math.floor(num(v))
}

function parseMatchMode(v) {
  const mm = modeArg(v, 0)
  if (![0, -1, 1, 2, 3].includes(mm)) {
    throw error.value
  }
  return mm
}

function parseSearchMode(v, matchMode) {
  const sm = modeArg(v, 1)
  if (sm !== 1 && sm !== -1 && sm !== 2 && sm !== -2) {
    throw error.value
  }
  if (matchMode >= 2 && (sm === 2 || sm === -2)) {
    throw error.value
  }
  return sm
}

function tableLookup(lookupValue, table, index, rangeLookup, horizontal) {
  const t = searchedRows(table)
  const size = horizontal ? t.length : t[0].length
  const vector = horizontal
    ? vectorIn(table, 'first row', () => t[0], lookupValue)
    : vectorIn(table, 'first column', () => t.map((r) => r[0]), lookupValue)
  return lift([lookupValue, index, rangeLookup], (v, i, range) => {
    const approx = bool(range, true)
    const n = int(i)
    if (n < 1) {
      throw error.value
    }
    const value = lookupValueOf(v)
    const idx = approx ? vector.approx(value, 1) : vector.exact(value, true)
    if (idx < 0) {
      return error.na
    }
    if (n > size) {
      throw error.ref
    }
    return blankTo0(horizontal ? t[n - 1][idx] : t[idx][n - 1])
  })
}

function includeFlag(v) {
  if (v instanceof Error) {
    throw v
  }
  if (isBlank(v)) {
    return false
  }
  if (typeof v === 'boolean') {
    return v
  }
  if (typeof v === 'number') {
    return v !== 0
  }
  throw error.value
}

function parseOrder(v) {
  const o = Math.floor(num(v, 1))
  if (o !== 1 && o !== -1) {
    throw error.value
  }
  return o
}

function stableSort(items, compare) {
  return items
    .map((item, i) => ({ item, i }))
    .sort((x, y) => compare(x.item, y.item) || x.i - y.i)
    .map((x) => x.item)
}

function uniqueKey(line) {
  return line
    .map((v) => {
      if (isBlank(v)) {
        return 'e:'
      }
      if (v instanceof Error) {
        return `x:${v.message}`
      }
      if (typeof v === 'number') {
        return `n:${v}`
      }
      if (typeof v === 'boolean') {
        return `b:${v}`
      }
      const text = String(v).toLowerCase()
      return `s${text.length}:${text}`
    })
    .join('\u0000')
}

/** [start, end) of the slice kept by TAKE (count > 0 from the start). */
function takeSpan(count, size) {
  if (count === 0) {
    throw error.calc
  }
  const n = Math.min(Math.abs(count), size)
  return count > 0 ? [0, n] : [size - n, size]
}

function dropSpan(count, size) {
  const n = Math.min(Math.abs(count), size)
  const span = count >= 0 ? [n, size] : [0, size - n]
  if (span[0] >= span[1]) {
    throw error.calc
  }
  return span
}

function slice2D(a, [r0, r1], [c0, c1]) {
  return a.slice(r0, r1).map((row) => row.slice(c0, c1))
}

function toVector(array, ignore, scanByColumn) {
  const a = arraysOf([array])[0]
  const mode = int(ignore, 0)
  if (mode < 0 || mode > 3) {
    throw error.value
  }
  const byCol = bool(scanByColumn, false)
  const values = flatten(a, byCol).filter((v) => {
    if ((mode === 1 || mode === 3) && isBlank(v)) {
      return false
    }
    if ((mode === 2 || mode === 3) && v instanceof Error) {
      return false
    }
    return true
  })
  if (values.length === 0) {
    throw error.calc
  }
  checkSize(values.length, 1)
  return values
}

function wrap(vector, wrapCount, padWith, byCol) {
  if (vector instanceof Error) {
    throw vector
  }
  const vec = vectorOf(to2D(vector))
  // one empty cell is no vector, unlike a missing element of an array
  if (!vec || vector === undefined || (vec.length === 1 && vec[0] === null)) {
    throw error.value
  }
  const count = int(wrapCount)
  if (count < 1 || count > 2147483647) {
    throw error.num
  }
  if (count >= vec.length) {
    return byCol ? vec.map((v) => [v]) : [vec.slice()]
  }
  const pad = padWith === undefined ? error.na : single(padWith)
  const lines = Math.ceil(vec.length / count)
  const out = []
  for (let i = 0; i < lines; i += 1) {
    const line = []
    for (let j = 0; j < count; j += 1) {
      const k = i * count + j
      line.push(k < vec.length ? vec[k] : pad)
    }
    out.push(line)
  }
  return byCol ? transpose(out) : out
}

function chosenIndices(args, size) {
  if (args.length === 0) {
    throw error.value
  }
  const out = []
  args.forEach((arg) => {
    flatten(to2D(arg)).forEach((v) => {
      const n = int(isBlank(v) ? 0 : v)
      if (n === 0 || Math.abs(n) > size) {
        throw error.value
      }
      out.push(n > 0 ? n - 1 : size + n)
    })
  })
  return out
}

/**
 * Chooses a value from a list of values.
 *
 * Category: Lookup and reference
 *
 * @param {*} index_num Specifies which value argument is selected. Index_num must be a number between 1 and 254, or a formula or reference to a value containing a number between 1 and 254. If index_num is 1, CHOOSE returns value1; if it is 2, CHOOSE returns value2; and so on. If index_num is less than 1 or greater than the number of the last value in the list, CHOOSE returns the #VALUE! error value. If index_num is a fraction, it is truncated to the lowest integer before being used.
 - If index_num is 1, CHOOSE returns value1; if it is 2, CHOOSE returns value2; and so on.
 - If index_num is less than 1 or greater than the number of the last value in the list, CHOOSE returns the #VALUE! error value.
 - If index_num is a fraction, it is truncated to the lowest integer before being used.
 * @param {*} args value1, value2, ... Value 1 is required, subsequent values are optional. 1 to 254 value arguments from which CHOOSE selects a value or an action to perform based on index_num. The arguments can be numbers, value references, defined names, formulas, functions, or text.
 * @returns
 */
export function CHOOSE(index_num, ...values) {
  if (values.length === 0) {
    return error.na
  }

  const index = toNumber(index_num)

  if (index instanceof Error) {
    return index
  }

  const position = Math.trunc(index)

  // a value that is empty or missing is 0
  return position < 1 || position > values.length ? error.value : (values[position - 1] ?? 0)
}

/**
 * Returns the specified columns from an array.
 *
 * Category: Lookup and reference
 *
 * @param {*} array range of values or an array constant.
 * @param {*} col_num1 required column index
 * @param {*} col_nums additionnal column indexes
 * @returns
 */
export function CHOOSECOLS(array, ...col_nums) {
  return utils.catchError(() => {
    const a = to2D(array)
    const idx = chosenIndices(col_nums, a[0].length)
    return a.map((row) => idx.map((c) => row[c]))
  })
}

/**
 * Returns the specified rows from an array.
 *
 * Category: Lookup and reference
 *
 * @param {*} array array range of values or an array constant.
 * @param {*} row_num1 required row index
 * @param {*} row_nums additionnal row indexes
 * @returns
 */
export function CHOOSEROWS(array, ...row_nums) {
  return utils.catchError(() => {
    const a = to2D(array)
    const idx = chosenIndices(row_nums, a.length)
    return idx.map((r) => a[r].slice())
  })
}

/**
 * Returns a column of an array. There are no references here: Excel's COLUMN gives the number of the column of one.
 *
 * Category: Lookup and reference
 *
 * @param {*} reference the value or range of values for which you want to return the column number.
 * @param {*} index The position of the column, from 0.
 * @returns
 */
export function COLUMN(reference, index) {
  if (arguments.length !== 2) {
    return error.na
  }

  if (index < 0) {
    return error.num
  }

  if (!(reference instanceof Array) || typeof index !== 'number') {
    return error.value
  }

  const rows = utils.toRows(reference)
  const column = Math.trunc(index)

  return column < rows[0].length ? rows.map((row) => [row[column]]) : error.ref
}

/**
 * Returns the number of columns in a reference.
 *
 * Category: Lookup and reference
 *
 * @param {*} array An array or array formula, or a reference to a range of values for which you want the number of columns.
 * @returns
 */
export function COLUMNS(array) {
  if (arguments.length !== 1) {
    return error.na
  }

  if (!(array instanceof Array)) {
    return error.value
  }

  if (array.length === 0) {
    return 0
  }

  return Array.isArray(array[0]) ? array[0].length : 1
}

/**
 * Excludes a specified number of rows or columns from the start or end of an array.
 *
 * Category: Lookup and reference
 *
 * @param {*} array The array from which to drop rows or columns.
 * @param {*} rows The number of rows to drop. A negative value drops from the end of the array. Optionnal when columns provided
 * @param {*} columns The number of columns to exclude. A negative value drops from the end of the array. Optionnal when rows provided
 * @returns
 */
export function DROP(array, rows, columns) {
  if (arguments.length < 2) {
    return error.na
  }

  return utils.catchError(() => {
    const a = to2D(array)
    const rs = rows === undefined ? [0, a.length] : dropSpan(int(rows), a.length)
    const cs = columns === undefined ? [0, a[0].length] : dropSpan(int(columns), a[0].length)
    return slice2D(a, rs, cs)
  })
}

/**
 * Expands or pads an array to specified row and column dimensions.
 *
 * Category: Lookup and reference
 *
 * @param {*} array The array to expand.
 * @param {*} rows The number of rows in the expanded array. If missing, rows will not be expanded.
 * @param {*} columns The number of columns in the expanded array. If missing, columns will not be expanded.
 * @param {*} pad_with The value with which to pad. If missing, #N/A will be used.
 */
export function EXPAND(array, rows, columns, pad_with) {
  if (arguments.length < 1) {
    return error.na
  }

  return utils.catchError(() => {
    const [a] = arraysOf([array])
    const r = expandedSize(rows, a.length)
    const c = expandedSize(columns, a[0].length)
    // an array is refused even when there is nothing to pad
    if (Array.isArray(pad_with)) {
      throw error.value
    }
    checkSize(r, c)
    if (r < a.length || c < a[0].length) {
      throw error.value
    }
    // written empty, it pads with empty cells
    const pad = arguments.length < 4 ? error.na : (pad_with ?? null)
    const out = new Array(r)
    for (let i = 0; i < r; i += 1) {
      const row = new Array(c)
      for (let j = 0; j < c; j += 1) {
        row[j] = i < a.length && j < a[0].length ? a[i][j] : pad
      }
      out[i] = row
    }
    return out
  })
}

/**
 * Filters a range or array by criteria.
 *
 * Category: Lookup and reference
 *
 * @param {*} array The array or range.
 * @param {*} include Logical values, one for each row or column of the array.
 * @param {*} [if_empty] Optional. What to return when nothing is left, #CALC! if omitted.
 * @returns
 */
export function FILTER(array, include, if_empty) {
  if (arguments.length < 2) {
    return error.na
  }

  return utils.catchError(() => {
    const a = to2D(array)
    const inc = to2D(include)
    const rows = a.length
    const cols = a[0].length
    let out
    if (inc[0].length === 1 && inc.length === rows) {
      out = a.filter((_, r) => includeFlag(inc[r][0]))
    } else if (inc.length === 1 && inc[0].length === cols) {
      const keep = inc[0].map(includeFlag)
      out = a.map((row) => row.filter((_, c) => keep[c]))
      if (out[0].length === 0) {
        out = []
      }
    } else {
      throw error.value
    }
    if (out.length === 0) {
      if (!isBlank(if_empty)) {
        return if_empty
      }
      throw error.calc
    }
    return out
  })
}

/**
 * Looks in the top row of an array and returns the value of the indicated value.
 *
 * Category: Lookup and reference
 *
 * @param {*} lookup_value The value to be found in the first row of the table. Lookup_value can be a value, a reference, or a text string.
 * @param {*} table_array A table of information in which data is looked up. Use a reference to a range or a range name.
 * @param {*} row_index_num The row number in table_array from which the matching value will be returned. A row_index_num of 1 returns the first row value in table_array, a row_index_num of 2 returns the second row value in table_array, and so on. If row_index_num is less than 1, HLOOKUP returns the #VALUE! error value; if row_index_num is greater than the number of rows on table_array, HLOOKUP returns the #REF! error value.
 * @param {*} [range_lookup] Optional. A logical value that specifies whether you want HLOOKUP to find an exact match or an approximate match. If TRUE or omitted, an approximate match is returned. In other words, if an exact match is not found, the next largest value that is less than lookup_value is returned. If FALSE, HLOOKUP will find an exact match. If one is not found, the error value #N/A is returned.
 * @returns
 */
export function HLOOKUP(lookup_value, table_array, row_index_num, range_lookup) {
  if (arguments.length < 3) {
    return error.na
  }

  // left out it is TRUE, but written empty it is FALSE
  const isRange = arguments.length < 4 ? true : (range_lookup ?? null)

  return utils.catchError(() => tableLookup(lookup_value, table_array, row_index_num, isRange, true))
}

/**
 * Appends arrays horizontally and in sequence to return a larger array.
 *
 * Category: Lookup and reference
 *
 * @param {*} array
 * @param  {...*} otherArrays
 * @returns
 */
export function HSTACK(...arrays) {
  if (arrays.length === 0) {
    return error.na
  }

  return utils.catchError(() => {
    const parts = arraysOf(arrays)
    const rows = parts.reduce((max, p) => Math.max(max, p.length), 0)
    checkSize(
      rows,
      parts.reduce((sum, p) => sum + p[0].length, 0)
    )
    const out = []
    for (let r = 0; r < rows; r += 1) {
      const row = []
      parts.forEach((p) => {
        for (let c = 0; c < p[0].length; c += 1) {
          row.push(r < p.length ? p[r][c] : error.na)
        }
      })
      out.push(row)
    }
    return out
  })
}

/**
 * Uses an index to choose a value from a reference or array.
 *
 * Category: Lookup and reference
 *
 * @param {*} array A range of values or an array constant.
 - If array contains only one row or column, the corresponding row_num or column_num argument is optional.
 - If array has more than one row and more than one column, and only row_num or column_num is used, INDEX returns an array of the entire row or column in array.
 * @param {*} row_num Required, unless column_num is present. Selects the row in array from which to return a value. If row_num is omitted, column_num is required.
 * @param {*} [column_num] Optional. Selects the column in array from which to return a value. If column_num is omitted, row_num is required.
 * @param {*} [area_num] Optional. The area of a reference with several areas; only 1 is supported.
 * @returns
 */
export function INDEX(array, row_num, column_num, area_num) {
  if (arguments.length < 2) {
    return error.na
  }

  if (array === undefined || array instanceof Error) {
    return array || error.value
  }

  return utils.catchError(() => {
    if (area_num !== undefined) {
      const area = int(area_num)
      if (area < 1) {
        throw error.value
      }
      // An array has one area
      if (area !== 1) {
        throw error.ref
      }
    }
    const a = to2D(array)
    const rows = a.length
    const cols = a[0].length
    const colOmitted = isBlank(column_num)
    return lift([row_num, column_num], (r, c) => {
      let ri = isBlank(r) ? 0 : int(r)
      let ci = colOmitted || isBlank(c) ? 0 : int(c)
      if (ri < 0 || ci < 0) {
        throw error.value
      }
      if (colOmitted && rows === 1 && cols > 1) {
        // A single row with one index: the index selects the column.
        ci = ri
        ri = 0
      }
      if (ri > rows || ci > cols) {
        throw error.ref
      }
      let out
      if (ri === 0 && ci === 0) {
        out = a.map((row) => row.slice())
      } else if (ri === 0) {
        out = a.map((row) => [row[ci - 1]])
      } else if (ci === 0) {
        out = [a[ri - 1].slice()]
      } else {
        out = [[a[ri - 1][ci - 1]]]
      }
      return out.length === 1 && out[0].length === 1 ? out[0][0] : out
    })
  })
}

/**
 * Looks up values in a vector or array.
 *
 * Category: Lookup and reference
 *
 * @param {*} lookup_value A value that LOOKUP searches for in an array. The lookup_value argument can be a number, text, a logical value, or a name or reference that refers to a value.
 - If LOOKUP can't find the value of lookup_value, it uses the largest value in the array that is less than or equal to lookup_value.
 - If the value of lookup_value is smaller than the smallest value in the first row or column (depending on the array dimensions), LOOKUP returns the #N/A error value.
 * @param {*} array A range of values that contains text, numbers, or logical values that you want to compare with lookup_value. The array form of LOOKUP is very similar to the HLOOKUP and VLOOKUP functions. The difference is that HLOOKUP searches for the value of lookup_value in the first row, VLOOKUP searches in the first column, and LOOKUP searches according to the dimensions of array.
* @param {*} [result_array] Optional. A range that contains only one row or column. The result_array argument must be the same size as lookup_value. It has to be the same size.
 * @returns
 */
export function LOOKUP(lookup_value, lookup_vector, result_vector) {
  if (arguments.length < 2) {
    return error.na
  }

  return utils.catchError(() => {
    const lv = derive(lookup_vector, 'searched rows', searchedOrValue)
    let vector
    let size
    let resultAt
    if (result_vector === undefined && arguments.length < 3) {
      // Array form: search the first row/column along the longer dimension,
      // return from the last row/column.
      if (lv[0].length > lv.length) {
        vector = vectorIn(lookup_vector, 'first row', () => lv[0], lookup_value)
        size = lv[0].length
        resultAt = (i) => lv[lv.length - 1][i]
      } else {
        vector = vectorIn(lookup_vector, 'first column', () => lv.map((r) => r[0]), lookup_value)
        size = lv.length
        resultAt = (i) => lv[i][lv[i].length - 1]
      }
    } else {
      const results = derive(result_vector, 'vector', (array) => vectorOf(searchedOrValue(array)))
      if ((lv.length > 1 && lv[0].length > 1) || !results) {
        throw error.na
      }
      vector = vectorIn(lookup_vector, 'vector', () => vectorOf(lv), lookup_value)
      size = results.length
      resultAt = (i) => results[i]
    }
    return lift([lookup_value], (v) => {
      const idx = vector.approx(lookupValueOf(v), 1)
      if (idx < 0 || idx >= size) {
        return error.na
      }
      return blankTo0(resultAt(idx))
    })
  })
}

/**
 * Looks up values in a reference or array.
 *
 * Category: Lookup and reference
 *
 * @param {*} lookup_value The value that you want to match in lookup_array. For example, when you look up someone's number in a telephone book, you are using the person's name as the lookup value, but the telephone number is the value you want.The lookup_value argument can be a value (number, text, or logical value) or a value reference to a number, text, or logical value.
 * @param {*} lookup_array The range of values being searched.
 * @param {*} [match_type] Optional. The number -1, 0, or 1. The match_type argument specifies how Excel matches lookup_value with values in lookup_array. The default value for this argument is 1.
 * @returns
 */
export function MATCH(lookup_value, lookup_array, match_type) {
  if (arguments.length < 2) {
    return error.na
  }

  return utils.catchError(() => {
    const rows = searchedRows(lookup_array)
    if (rows.length > 1 && rows[0].length > 1) {
      throw error.na
    }
    // left out it is 1, but written empty it is 0
    const mt = arguments.length < 3 ? 1 : Math.sign(int(match_type ?? null))
    const vector = vectorIn(lookup_array, 'vector', () => vectorOf(rows), lookup_value)
    return lift([lookup_value], (v) => {
      const value = lookupValueOf(v)
      const idx = mt === 0 ? vector.exact(value, true) : vector.approx(value, mt)
      return idx < 0 ? error.na : idx + 1
    })
  })
}

/**
 * Returns an array of random numbers.
 *
 * Category: Lookup and reference
 *
 * @param {*} [rows] Optional. The number of rows, 1 if omitted.
 * @param {*} [columns] Optional. The number of columns, 1 if omitted.
 * @param {*} [min] Optional. The smallest number, 0 if omitted.
 * @param {*} [max] Optional. The largest number, 1 if omitted.
 * @param {*} [whole_number] Optional. TRUE for whole numbers.
 * @returns
 */
export function RANDARRAY(rows, columns, min, max, whole_number) {
  return utils.catchError(() => {
    const [r, c, lo, hi] = newSize(rows, columns, [min, 0], [max, 1])
    const whole = bool(whole_number, false)
    if (lo > hi) {
      throw error.value
    }
    const ilo = Math.ceil(lo)
    const ihi = Math.floor(hi)
    if (whole && ilo > ihi) {
      throw error.value
    }
    const out = new Array(r)
    for (let i = 0; i < r; i += 1) {
      const row = new Array(c)
      for (let j = 0; j < c; j += 1) {
        row[j] = whole ? ilo + Math.floor(Math.random() * (ihi - ilo + 1)) : lo + Math.random() * (hi - lo)
      }
      out[i] = row
    }
    return out
  })
}

/**
 * Returns a row of an array. There are no references here: Excel's ROW gives the number of the row of one.
 *
 * Category: Lookup and reference
 *
 * @param {*} reference the value or range of values for which you want the row number.
 * @param {*} index The position of the row, from 0.
 * @returns
 */
export function ROW(reference, index) {
  if (arguments.length !== 2) {
    return error.na
  }

  if (index < 0) {
    return error.num
  }

  if (!(reference instanceof Array) || typeof index !== 'number') {
    return error.value
  }

  return reference[Math.trunc(index)] ?? error.ref
}

/**
 * Returns the number of rows in a reference.
 *
 * Category: Lookup and reference
 *
 * @param {*} array An array, an array formula, or a reference to a range of values for which you want the number of rows.
 * @returns
 */
export function ROWS(array) {
  if (arguments.length !== 1) {
    return error.na
  }

  if (!(array instanceof Array)) {
    return error.value
  }

  if (array.length === 0) {
    return 0
  }

  return array.length
}

/**
 * Returns a list of sequential numbers in an array.
 *
 * Category: Lookup and reference
 *
 * @param {*} rows The number of rows.
 * @param {*} [columns] Optional. The number of columns, 1 if omitted.
 * @param {*} [start] Optional. The first number, 1 if omitted.
 * @param {*} [step] Optional. The step between the numbers, 1 if omitted.
 * @returns
 */
export function SEQUENCE(rows, columns, start, step) {
  return utils.catchError(() => {
    const [r, c, s, st] = newSize(rows, columns, [start, 1], [step, 1])
    const out = new Array(r)
    for (let i = 0; i < r; i += 1) {
      const row = new Array(c)
      for (let j = 0; j < c; j += 1) {
        row[j] = utils.finiteOrNum(s + st * (i * c + j))
      }
      out[i] = row
    }
    return out
  })
}

/**
 * Returns a sorted array of the elements in an array. The returned array is the same shape as the provided array argument.
 *
 * Category: Lookup and reference
 *
 * @param {*} array Array to sort
 * @param {*} [sort_index] Optional. A number indicating the row or column to sort by
 * @param {*} [sort_order] Optional. A number indicating the desired sort order; 1 for ascending order (default), -1 for descending order
 * @param {*} [by_col] Optional. A logical value indicating the desired sort direction; FALSE to sort by row (default), TRUE to sort by column
 * @returns
 */
export function SORT(array, sort_index, sort_order, by_col) {
  if (arguments.length < 1) {
    return error.na
  }

  return utils.catchError(() => {
    const byColumn = bool(by_col, false)
    const a = byColumn ? transpose(to2D(array)) : to2D(array)
    const width = a[0].length
    const indices = isBlank(sort_index) ? [1] : flatten(to2D(sort_index)).map((v) => int(v))
    let orders = isBlank(sort_order) ? [1] : flatten(to2D(sort_order)).map(parseOrder)
    indices.forEach((i) => {
      if (i < 1 || i > width) {
        throw error.value
      }
    })
    if (orders.length !== indices.length) {
      if (orders.length === 1) {
        orders = indices.map(() => orders[0])
      } else {
        throw error.value
      }
    }
    const sorted = stableSort(a, (x, y) => {
      for (let k = 0; k < indices.length; k += 1) {
        const c = sortCompare(x[indices[k] - 1], y[indices[k] - 1], orders[k])
        if (c !== 0) {
          return c
        }
      }
      return 0
    })
    return byColumn ? transpose(sorted) : sorted
  })
}

/**
 * Sorts a range or array by the values of other ranges or arrays.
 *
 * Category: Lookup and reference
 *
 * @param {*} array The array or range.
 * @param {*} args by_array1, sort_order1, by_array2, sort_order2, ... The rows or columns to sort by, each with 1 for ascending order, the default, or -1 for descending order.
 * @returns
 */
export function SORTBY(array, ...rest) {
  if (rest.length < 1) {
    return error.na
  }

  return utils.catchError(() => {
    const a = to2D(array)
    const rows = a.length
    const cols = a[0].length
    const keys = []
    let byRows = null
    for (let i = 0; i < rest.length; i += 2) {
      const b = to2D(rest[i])
      const order = parseOrder(rest[i + 1])
      let vertical
      if (b[0].length === 1 && b.length === rows) {
        vertical = true
      } else if (b.length === 1 && b[0].length === cols) {
        vertical = false
      } else {
        throw error.value
      }
      if (byRows === null) {
        byRows = vertical
      } else if (byRows !== vertical) {
        throw error.value
      }
      keys.push({ values: vertical ? b.map((r) => r[0]) : b[0], order })
    }
    const positions = []
    const count = byRows ? rows : cols
    for (let i = 0; i < count; i += 1) {
      positions.push(i)
    }
    const order = stableSort(positions, (x, y) => {
      for (let k = 0; k < keys.length; k += 1) {
        const c = sortCompare(keys[k].values[x], keys[k].values[y], keys[k].order)
        if (c !== 0) {
          return c
        }
      }
      return 0
    })
    if (byRows) {
      return order.map((r) => a[r].slice())
    }
    return a.map((row) => order.map((c) => row[c]))
  })
}

/**
 * Returns a specified number of contiguous rows or columns from the start or end of an array.
 *
 * Category: Lookup and reference
 *
 * @param {*} array The array from which to take rows or columns.
 * @param {*} rows The number of rows to take. A positive value takes from the start, a negative value takes from the end.
 * @param {*} columns The number of columns to take. A positive value takes from the start, a negative value takes from the end.
 * @returns
 */
export function TAKE(array, rows, columns) {
  if (arguments.length < 2) {
    return error.na
  }

  return utils.catchError(() => {
    const a = to2D(array)
    const rs = rows === undefined ? [0, a.length] : takeSpan(int(rows), a.length)
    const cs = columns === undefined ? [0, a[0].length] : takeSpan(int(columns), a[0].length)
    return slice2D(a, rs, cs)
  })
}

/**
 * Returns an array as a single column.
 *
 * Category: Lookup and reference
 *
 * @param {*} array The array or range.
 * @param {*} [ignore] Optional. 0 to keep all values, 1 to ignore blanks, 2 to ignore errors, 3 to ignore both.
 * @param {*} [scan_by_column] Optional. TRUE to read the array by column instead of by row.
 * @returns
 */
export function TOCOL(array, ignore, scan_by_column) {
  if (arguments.length < 1) {
    return error.na
  }

  return utils.catchError(() => {
    return toVector(array, ignore, scan_by_column).map((v) => [v])
  })
}

/**
 * Returns an array as a single row.
 *
 * Category: Lookup and reference
 *
 * @param {*} array The array or range.
 * @param {*} [ignore] Optional. 0 to keep all values, 1 to ignore blanks, 2 to ignore errors, 3 to ignore both.
 * @param {*} [scan_by_column] Optional. TRUE to read the array by column instead of by row.
 * @returns
 */
export function TOROW(array, ignore, scan_by_column) {
  if (arguments.length < 1) {
    return error.na
  }

  return utils.catchError(() => {
    return [toVector(array, ignore, scan_by_column)]
  })
}

/**
 * Returns the transpose of an array.
 *
 * Category: Lookup and reference
 *
 * @param {*} array An array or range of values on a worksheet that you want to transpose. The transpose of an array is created by using the first row of the array as the first column of the new array, the second row of the array as the second column of the new array, and so on. If you're not sure of how to enter an array formula, see Create an array formula.
 * @returns
 */
export function TRANSPOSE(array) {
  if (arguments.length < 1) {
    return error.na
  }

  if (array instanceof Error) {
    return array
  }

  if (Array.isArray(array) && array.length === 0) {
    return []
  }

  const matrix = to2D(array)

  // an empty cell on its own becomes 0; the elements of an array stay empty
  if (array === undefined || (matrix.length === 1 && matrix[0].length === 1 && matrix[0][0] === null)) {
    return [[0]]
  }

  return transpose(matrix)
}

/**
 * Leaves out the empty rows and columns at the edges of a range.
 *
 * Category: Lookup and reference
 *
 * @param {*} range The range to trim.
 * @param {*} [trim_rows] Optional. 0 for none, 1 for leading, 2 for trailing, 3 for both, the default.
 * @param {*} [trim_cols] Optional. The same for columns.
 * @returns
 */
export function TRIMRANGE(range, trim_rows, trim_cols) {
  if (arguments.length < 1) {
    return error.na
  }

  return utils.catchError(() => {
    const tr = int(trim_rows, 3)
    const tc = int(trim_cols, 3)
    if (tr < 0 || tr > 3 || tc < 0 || tc > 3) {
      throw error.value
    }
    const a = to2D(range)
    const rows = a.length
    const cols = a[0].length
    let r0 = rows
    let r1 = -1
    let c0 = cols
    let c1 = -1
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (!isBlank(a[r][c])) {
          if (r < r0) {
            r0 = r
          }
          if (r > r1) {
            r1 = r
          }
          if (c < c0) {
            c0 = c
          }
          if (c > c1) {
            c1 = c
          }
        }
      }
    }
    if (r1 < 0) {
      throw error.ref
    }
    const rs = [tr & 1 ? r0 : 0, tr & 2 ? r1 + 1 : rows]
    const cs = [tc & 1 ? c0 : 0, tc & 2 ? c1 + 1 : cols]
    return slice2D(a, rs, cs)
  })
}

/**
 * Returns a list of unique values in a list or range.
 *
 * Category: Lookup and reference
 *
 * @param {*} array The array or range.
 * @param {*} [by_col] Optional. TRUE to compare columns instead of rows.
 * @param {*} [exactly_once] Optional. TRUE to return only what occurs once.
 * @returns
 */
export function UNIQUE(array, by_col, exactly_once) {
  if (arguments.length < 1) {
    return error.na
  }

  return utils.catchError(() => {
    const byColumn = bool(by_col, false)
    const once = bool(exactly_once, false)
    const a = to2D(array)
    const lines = byColumn ? transpose(a) : a
    const counts = new Map()
    const keys = lines.map((line) => {
      const key = uniqueKey(line)
      counts.set(key, (counts.get(key) || 0) + 1)
      return key
    })
    const seen = new Set()
    const out = []
    lines.forEach((line, i) => {
      const key = keys[i]
      if (once) {
        if (counts.get(key) === 1) {
          out.push(line.slice())
        }
      } else if (!seen.has(key)) {
        seen.add(key)
        out.push(line.slice())
      }
    })
    if (out.length === 0) {
      throw error.calc
    }
    return byColumn ? transpose(out) : out
  })
}

/**
 * Looks in the first column of an array and moves across the row to return the value of a value.
 *
 * Category: Lookup and reference
 *
 * @param {*} lookup_value The value to be found in the first row of the table. Lookup_value can be a value, a reference, or a text string.
 * @param {*} table_array A table of information in which data is looked up. Use a reference to a range or a range name.
 * @param {*} col_index_num The row number in table_array from which the matching value will be returned. A row_index_num of 1 returns the first row value in table_array, a row_index_num of 2 returns the second row value in table_array, and so on. If row_index_num is less than 1, HLOOKUP returns the #VALUE! error value; if row_index_num is greater than the number of rows on table_array, HLOOKUP returns the #REF! error value.
 * @param {*} [range_lookup] Optional. A logical value that specifies whether you want HLOOKUP to find an exact match or an approximate match. If TRUE or omitted, an approximate match is returned. In other words, if an exact match is not found, the next largest value that is less than lookup_value is returned. If FALSE, HLOOKUP will find an exact match. If one is not found, the error value #N/A is returned.
 * @returns
 */
export function VLOOKUP(lookup_value, table_array, col_index_num, range_lookup) {
  if (arguments.length < 3) {
    return error.na
  }

  // left out it is TRUE, but written empty it is FALSE
  const isRange = arguments.length < 4 ? true : (range_lookup ?? null)

  return utils.catchError(() => tableLookup(lookup_value, table_array, col_index_num, isRange, false))
}

/**
 * Appends arrays vertically and in sequence to return a larger array.
 *
 * Category: Lookup and reference
 *
 * @param {*} array
 * @param  {...*} otherArrays
 * @returns
 */
export function VSTACK(...arrays) {
  if (arrays.length === 0) {
    return error.na
  }

  return utils.catchError(() => {
    const parts = arraysOf(arrays)
    const cols = parts.reduce((max, p) => Math.max(max, p[0].length), 0)
    checkSize(
      parts.reduce((sum, p) => sum + p.length, 0),
      cols
    )
    const out = []
    parts.forEach((p) => {
      p.forEach((line) => {
        const row = line.slice()
        while (row.length < cols) {
          row.push(error.na)
        }
        out.push(row)
      })
    })
    return out
  })
}

/**
 * Wraps a row or column of values by columns.
 *
 * Category: Lookup and reference
 *
 * @param {*} vector The row or column to wrap.
 * @param {*} wrap_count The number of values per line.
 * @param {*} [pad_with] Optional. The value for the missing cells, #N/A if omitted.
 * @returns
 */
export function WRAPCOLS(vector, wrap_count, pad_with) {
  if (arguments.length < 2) {
    return error.na
  }

  return utils.catchError(() => {
    return wrap(vector, wrap_count, pad_with, true)
  })
}

/**
 * Wraps a row or column of values by rows.
 *
 * Category: Lookup and reference
 *
 * @param {*} vector The row or column to wrap.
 * @param {*} wrap_count The number of values per line.
 * @param {*} [pad_with] Optional. The value for the missing cells, #N/A if omitted.
 * @returns
 */
export function WRAPROWS(vector, wrap_count, pad_with) {
  if (arguments.length < 2) {
    return error.na
  }

  return utils.catchError(() => {
    return wrap(vector, wrap_count, pad_with, false)
  })
}

/**
 * Searches a range or an array and returns the item corresponding to the first match it finds.
 *
 * Category: Lookup and reference
 *
 * @param {*} lookup_value The value to search for.
 * @param {*} lookup_array The row or column to search.
 * @param {*} return_array The array or range to return from.
 * @param {*} [if_not_found] Optional. What to return when nothing matches, #N/A if omitted.
 * @param {*} [match_mode] Optional. 0 for an exact match, -1 for it or the next smaller item, 1 for it or the next larger item, 2 for wildcards, 3 for a regular expression.
 * @param {*} [search_mode] Optional. 1 to search from the first item, -1 from the last, 2 and -2 for a binary search of ascending or descending data.
 * @returns
 */
export function XLOOKUP(lookup_value, lookup_array, return_array, if_not_found, match_mode, search_mode) {
  if (arguments.length < 3) {
    return error.na
  }

  return utils.catchError(() => {
    const mm = parseMatchMode(match_mode)
    const sm = parseSearchMode(search_mode, mm)
    const la = rowsOf(lookup_array)
    const ra = rowsOf(return_array)
    let vertical
    if (la.length === 1 && la[0].length === 1) {
      if (ra.length === 1) {
        vertical = true
      } else if (ra[0].length === 1) {
        vertical = false
      } else {
        throw error.value
      }
    } else if (la[0].length === 1) {
      vertical = true
      if (ra.length !== la.length) {
        throw error.value
      }
    } else if (la.length === 1) {
      vertical = false
      if (ra[0].length !== la[0].length) {
        throw error.value
      }
    } else {
      throw error.value
    }
    const vector = vectorIn(lookup_array, 'vector', () => vectorOf(la), lookup_value)

    return lift([lookup_value], (v) => {
      const idx = vector.search(searchValueOf(v), mm, sm)
      if (idx < 0) {
        if (!isBlank(if_not_found)) {
          return if_not_found
        }
        return error.na
      }
      return lookupResult(vertical ? [ra[idx].slice()] : ra.map((r) => [r[idx]]))
    })
  })
}

/**
 * Returns the relative position of an item in an array or range.
 *
 * Category: Lookup and reference
 *
 * @param {*} lookup_value The value to search for.
 * @param {*} lookup_array The row or column to search.
 * @param {*} [match_mode] Optional. 0 for an exact match, -1 for it or the next smaller item, 1 for it or the next larger item, 2 for wildcards, 3 for a regular expression.
 * @param {*} [search_mode] Optional. 1 to search from the first item, -1 from the last, 2 and -2 for a binary search of ascending or descending data.
 * @returns
 */
export function XMATCH(lookup_value, lookup_array, match_mode, search_mode) {
  if (arguments.length < 2) {
    return error.na
  }

  return utils.catchError(() => {
    const mm = parseMatchMode(match_mode)
    const sm = parseSearchMode(search_mode, mm)
    const rows = rowsOf(lookup_array)
    if (rows.length > 1 && rows[0].length > 1) {
      throw error.value
    }
    const vector = vectorIn(lookup_array, 'vector', () => vectorOf(rows), lookup_value)
    return lift([lookup_value], (v) => {
      const idx = vector.search(searchValueOf(v), mm, sm)
      return idx < 0 ? error.na : idx + 1
    })
  })
}
