import * as error from './utils/error.js'
import * as utils from './utils/common.js'
import { parseValueText } from './utils/convert.js'
import { makeCriteria } from './utils/criteria.js'

// The database is a range whose first row holds the labels of the fields. The criteria are a range of labels above
// rows of conditions: the conditions of a row have to be met together, one of the rows is enough, and an empty row
// is met by every record. As in the advanced filter of Excel, a text without an operator matches the values that
// begin with it, and "=text" the values equal to it.
//
// A column of criteria without the label of a field holds the results of a formula. Excel evaluates it for every
// record; here it arrives as a value, which keeps all records or none.
//
// The helpers throw the error objects of a formula; catchError at the exported functions returns them.

function isBlank(v) {
  return v === null || v === undefined
}

function label(v) {
  if (isBlank(v)) {
    return ''
  }
  if (v instanceof Error) {
    return null
  }
  return String(v).trim().toUpperCase()
}

function asTable(database) {
  if (database instanceof Error) {
    throw database
  }
  const grid = utils.toRows(database)
  if (grid.length < 1 || !grid[0].length) {
    throw error.value
  }
  return grid
}

/** 0-based column index of `field` in the database header, or -1 if omitted. */
function fieldIndex(header, field, optional) {
  if (field === undefined || field === null) {
    if (optional) {
      return -1
    }
    throw error.value
  }
  const f = [field].flat(Infinity)[0]
  if (f instanceof Error) {
    throw f
  }
  if (typeof f === 'number' || typeof f === 'boolean') {
    const n = Math.trunc(Number(f))
    if (n < 1 || n > header.length) {
      throw error.value
    }
    return n - 1
  }
  const name = label(f)
  const index = header.findIndex((h) => label(h) === name)
  if (index < 0) {
    throw error.value
  }
  return index
}

/** Predicate for one cell of the criteria, or null for an empty one. */
function databaseCriterion(value) {
  if (typeof value === 'string') {
    const text = value
    if (text === '') {
      return null
    }
    const hasOperator = /^(<=|>=|<>|<|>|=)/.test(text)
    if (!hasOperator && parseValueText(text) === undefined) {
      const upper = text.trim().toUpperCase()
      if (upper !== 'TRUE' && upper !== 'FALSE') {
        // Plain text: "begins with".
        return makeCriteria(`${text}*`)
      }
    }
    return makeCriteria(text)
  }
  return makeCriteria(value)
}

function constantCriterion(value) {
  if (value instanceof Error) {
    throw value
  }
  if (typeof value === 'boolean') {
    return value
  }
  if (typeof value === 'number') {
    return value !== 0
  }
  return false
}

/** Build `(record) => boolean` from a criteria range. */
function compileCriteria(header, criteria) {
  if (criteria instanceof Error) {
    throw criteria
  }
  const grid = utils.toRows(criteria)
  if (grid.length < 2) {
    throw error.value
  }
  const labels = grid[0]
  const columns = labels.map((l) => {
    const name = label(l)
    if (name === null) {
      return -1
    }
    if (name === '') {
      return -1
    }
    return header.findIndex((h) => label(h) === name)
  })
  const rows = []
  for (let r = 1; r < grid.length; r++) {
    const tests = []
    let constant = true
    for (let c = 0; c < labels.length; c++) {
      const value = grid[r][c]
      if (isBlank(value) || value === '') {
        continue
      }
      const column = columns[c]
      if (column < 0) {
        constant = constant && constantCriterion(value)
        continue
      }
      const pred = databaseCriterion(value)
      if (pred) {
        tests.push([column, pred])
      }
    }
    rows.push({ constant, tests })
  }
  return (record) => rows.some((row) => row.constant && row.tests.every(([column, pred]) => pred(record[column])))
}

/**
 * Values of `field` for the records matching `criteria`. With an omitted
 * field (DCOUNT/DCOUNTA) the whole records are returned.
 */
function select(database, field, criteria, optionalField) {
  const table = asTable(database)
  const header = table[0]
  const index = fieldIndex(header, field, optionalField)
  const matches = compileCriteria(header, criteria)
  const out = []
  for (let r = 1; r < table.length; r++) {
    const record = table[r]
    if (matches(record)) {
      out.push(index < 0 ? record : record[index])
    }
  }
  return { values: out, whole: index < 0 }
}

function numbers(values) {
  const found = utils.numbersIn(values)
  if (found instanceof Error) {
    throw found
  }
  return found
}

function sum(nums) {
  let s = 0
  for (let i = 0; i < nums.length; i++) {
    s += nums[i]
  }
  return s
}

function variance(nums, sample) {
  const n = nums.length
  if (n === 0 || (sample && n === 1)) {
    throw error.div0
  }
  const mean = sum(nums) / n
  let ss = 0
  for (let i = 0; i < n; i++) {
    ss += (nums[i] - mean) ** 2
  }
  return ss / (sample ? n - 1 : n)
}

// Reduces the numbers of a field in the records that meet the criteria
function aggregate(database, field, criteria, reduce) {
  if (criteria === undefined) {
    return error.na
  }

  return utils.catchError(() => reduce(numbers(select(database, field, criteria, false).values)))
}

/**
 * Returns the average of selected database entries.
 *
 * Category: Database
 *
 * @param {*} database Range of values that makes up the list or database. A database is a list of related data in which rows of related information are records, and columns of data are fields. The first row of the list contains labels for each column.
 * @param {*} field Indicates which column is used in the function. Enter the column label enclosed between double quotation marks, such as "Age" or "Yield," or a number (without quotation marks) that represents the position of the column within the list: 1 for the first column, 2 for the second column, and so on.
 * @param {*} criteria Range of values that contains the conditions you specify. You can use any range for the criteria argument, as long as it includes at least one column label and at least one value below the column label in which you specify a condition for the column.
 * @returns
 */
export function DAVERAGE(database, field, criteria) {
  return aggregate(database, field, criteria, (values) =>
    values.length === 0 ? error.div0 : sum(values) / values.length
  )
}

/**
 * Counts the values that contain numbers in a database.
 *
 * Category: Database
 *
 * @param {*} database The range of values that makes up the list or database. A database is a list of related data in which rows of related information are records, and columns of data are fields. The first row of the list contains labels for each column.
 * @param {*} field Indicates which column is used in the function. Enter the column label enclosed between double quotation marks, such as "Age" or "Yield," or a number (without quotation marks) that represents the position of the column within the list: 1 for the first column, 2 for the second column, and so on.
 * @param {*} criteria The range of values that contains the conditions that you specify. You can use any range for the criteria argument, as long as the argument includes at least one column label and at least one value below the column label in which you specify a condition for the column.
 * @returns
 */
export function DCOUNT(database, field, criteria) {
  if (criteria === undefined) {
    return error.na
  }

  return utils.catchError(() => {
    const { values, whole } = select(database, field, criteria, true)

    // Without a field the records are counted
    return whole ? values.length : values.filter((value) => typeof value === 'number' && Number.isFinite(value)).length
  })
}

/**
 * Counts nonblank values in a database.
 *
 * Category: Database
 *
 * @param {*} database The range of values that makes up the list or database. A database is a list of related data in which rows of related information are records, and columns of data are fields. The first row of the list contains labels for each column.
 * @param {*} field Optional. Indicates which column is used in the function. Enter the column label enclosed between double quotation marks, such as "Age" or "Yield," or a number (without quotation marks) that represents the position of the column within the list: 1 for the first column, 2 for the second column, and so on.
 * @param {*} criteria The range of values that contains the conditions that you specify. You can use any range for the criteria argument, as long as it includes at least one column label and at least one value below the column label in which you specify a condition for the column.
 * @returns
 */
export function DCOUNTA(database, field, criteria) {
  if (criteria === undefined) {
    return error.na
  }

  return utils.catchError(() => {
    const { values, whole } = select(database, field, criteria, true)

    return whole ? values.length : values.filter((value) => !isBlank(value) && value !== '').length
  })
}

/**
 * Extracts from a database a single record that matches the specified criteria.
 *
 * Category: Database
 *
 * @param {*} database The range of values that makes up the list or database. A database is a list of related data in which rows of related information are records, and columns of data are fields. The first row of the list contains labels for each column.
 * @param {*} field Indicates which column is used in the function. Enter the column label enclosed between double quotation marks, such as "Age" or "Yield," or a number (without quotation marks) that represents the position of the column within the list: 1 for the first column, 2 for the second column, and so on.
 * @param {*} criteria The range of values that contains the conditions that you specify. You can use any range for the criteria argument, as long as it includes at least one column label and at least one value below the column label in which you specify a condition for the column.
 * @returns
 */
export function DGET(database, field, criteria) {
  if (criteria === undefined) {
    return error.na
  }

  return utils.catchError(() => {
    const { values } = select(database, field, criteria, false)

    if (values.length !== 1) {
      return values.length === 0 ? error.value : error.num
    }

    return values[0] ?? 0
  })
}

/**
 * Returns the maximum value from selected database entries.
 *
 * Category: Database
 *
 * @param {*} database The range of values that makes up the list or database. A database is a list of related data in which rows of related information are records, and columns of data are fields. The first row of the list contains labels for each column.
 * @param {*} field Indicates which column is used in the function. Enter the column label enclosed between double quotation marks, such as "Age" or "Yield," or a number (without quotation marks) that represents the position of the column within the list: 1 for the first column, 2 for the second column, and so on.
 * @param {*} criteria The range of values that contains the conditions that you specify. You can use any range for the criteria argument, as long as it includes at least one column label and at least one value below the column label in which you specify a condition for the column.
 * @returns
 */
export function DMAX(database, field, criteria) {
  return aggregate(database, field, criteria, (values) => values.reduce((a, b) => Math.max(a, b), values[0] ?? 0))
}

/**
 * Returns the minimum value from selected database entries.
 *
 * Category: Database
 *
 * @param {*} database The range of values that makes up the list or database. A database is a list of related data in which rows of related information are records, and columns of data are fields. The first row of the list contains labels for each column.
 * @param {*} field Indicates which column is used in the function. Enter the column label enclosed between double quotation marks, such as "Age" or "Yield," or a number (without quotation marks) that represents the position of the column within the list: 1 for the first column, 2 for the second column, and so on.
 * @param {*} criteria The range of values that contains the conditions that you specify. You can use any range for the criteria argument, as long as it includes at least one column label and at least one value below the column label in which you specify a condition for the column.
 * @returns
 */
export function DMIN(database, field, criteria) {
  return aggregate(database, field, criteria, (values) => values.reduce((a, b) => Math.min(a, b), values[0] ?? 0))
}

/**
 * Multiplies the values in a particular field of records that match the criteria in a database.
 *
 * Category: Database
 *
 * @param {*} database The range of values that makes up the list or database. A database is a list of related data in which rows of related information are records, and columns of data are fields. The first row of the list contains labels for each column.
 * @param {*} field Indicates which column is used in the function. Enter the column label enclosed between double quotation marks, such as "Age" or "Yield," or a number (without quotation marks) that represents the position of the column within the list: 1 for the first column, 2 for the second column, and so on.
 * @param {*} criteria The range of values that contains the conditions that you specify. You can use any range for the criteria argument, as long as it includes at least one column label and at least one value below the column label in which you specify a condition for the column.
 * @returns
 */
export function DPRODUCT(database, field, criteria) {
  return aggregate(database, field, criteria, (values) =>
    values.length === 0 ? 0 : values.reduce((product, value) => product * value, 1)
  )
}

/**
 * Estimates the standard deviation based on a sample of selected database entries.
 *
 * Category: Database
 *
 * @param {*} database The range of values that makes up the list or database. A database is a list of related data in which rows of related information are records, and columns of data are fields. The first row of the list contains labels for each column.
 * @param {*} field Indicates which column is used in the function. Enter the column label enclosed between double quotation marks, such as "Age" or "Yield," or a number (without quotation marks) that represents the position of the column within the list: 1 for the first column, 2 for the second column, and so on.
 * @param {*} criteria The range of values that contains the conditions that you specify. You can use any range for the criteria argument, as long as it includes at least one column label and at least one value below the column label in which you specify a condition for the column.
 * @returns
 */
export function DSTDEV(database, field, criteria) {
  return aggregate(database, field, criteria, (values) => Math.sqrt(variance(values, true)))
}

/**
 * Calculates the standard deviation based on the entire population of selected database entries.
 *
 * Category: Database
 *
 * @param {*} database The range of values that makes up the list or database. A database is a list of related data in which rows of related information are records, and columns of data are fields. The first row of the list contains labels for each column.
 * @param {*} field Indicates which column is used in the function. Enter the column label enclosed between double quotation marks, such as "Age" or "Yield," or a number (without quotation marks) that represents the position of the column within the list: 1 for the first column, 2 for the second column, and so on.
 * @param {*} criteria The range of values that contains the conditions that you specify. You can use any range for the criteria argument, as long as it includes at least one column label and at least one value below the column label in which you specify a condition for the column.
 * @returns
 */
export function DSTDEVP(database, field, criteria) {
  return aggregate(database, field, criteria, (values) => Math.sqrt(variance(values, false)))
}

/**
 * Adds the numbers in the field column of records in the database that match the criteria.
 *
 * Category: Database
 *
 * @param {*} database The range of values that makes up the list or database. A database is a list of related data in which rows of related information are records, and columns of data are fields. The first row of the list contains labels for each column.
 * @param {*} field Indicates which column is used in the function. Enter the column label enclosed between double quotation marks, such as "Age" or "Yield," or a number (without quotation marks) that represents the position of the column within the list: 1 for the first column, 2 for the second column, and so on.
 * @param {*} criteria Is the range of values that contains the conditions that you specify. You can use any range for the criteria argument, as long as it includes at least one column label and at least one value below the column label in which you specify a condition for the column.
 * @returns
 */
export function DSUM(database, field, criteria) {
  return aggregate(database, field, criteria, sum)
}

/**
 * Estimates variance based on a sample from selected database entries.
 *
 * Category: Database
 *
 * @param {*} database The range of values that makes up the list or database. A database is a list of related data in which rows of related information are records, and columns of data are fields. The first row of the list contains labels for each column.
 * @param {*} field Indicates which column is used in the function. Enter the column label enclosed between double quotation marks, such as "Age" or "Yield," or a number (without quotation marks) that represents the position of the column within the list: 1 for the first column, 2 for the second column, and so on.
 * @param {*} criteria The range of values that contains the conditions that you specify. You can use any range for the criteria argument, as long as it includes at least one column label and at least one value below the column label in which you specify a condition for the column.
 * @returns
 */
export function DVAR(database, field, criteria) {
  return aggregate(database, field, criteria, (values) => variance(values, true))
}

/**
 * Calculates variance based on the entire population of selected database entries.
 *
 * Category: Database
 *
 * @param {*} database The range of values that makes up the list or database. A database is a list of related data in which rows of related information are records, and columns of data are fields. The first row of the list contains labels for each column.
 * @param {*} field Indicates which column is used in the function. Enter the column label enclosed between double quotation marks, such as "Age" or "Yield," or a number (without quotation marks) that represents the position of the column within the list: 1 for the first column, 2 for the second column, and so on.
 * @param {*} criteria The range of values that contains the conditions that you specify. You can use any range for the criteria argument, as long as it includes at least one column label and at least one value below the column label in which you specify a condition for the column.
 * @returns
 */
export function DVARP(database, field, criteria) {
  return aggregate(database, field, criteria, (values) => variance(values, false))
}
