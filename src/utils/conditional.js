import * as error from './error.js'
import { toRows } from './common.js'
import { makeCriteria } from './criteria.js'

// the arguments are ranges, where nothing is missing, only empty
const cellValue = (value) => value ?? null

/** Cells of the form SUMIF takes: one range, one criterion and values that lie from the same corner on. */
export function selectByCriterion(range, criterion, values) {
  const cells = toRows(range)
  const targets = values === undefined ? cells : toRows(values)
  const matches = makeCriteria(criterion)
  const selected = []

  cells.forEach((row, i) =>
    row.forEach((cell, j) => {
      if (matches(cell)) {
        selected.push(targets[i]?.[j])
      }
    })
  )

  return selected.map(cellValue)
}

/** Cells of the form SUMIFS takes: any number of ranges of the shape of the values, each with its criterion. */
export function selectByCriteria(values, pairs) {
  const targets = toRows(values)

  if (pairs.length === 0 || pairs.length % 2 === 1) {
    throw error.value
  }

  const conditions = []

  for (let i = 0; i < pairs.length; i += 2) {
    const cells = toRows(pairs[i])

    if (cells.length !== targets.length || cells[0].length !== targets[0].length) {
      throw error.value
    }

    conditions.push({ cells, matches: makeCriteria(pairs[i + 1]) })
  }

  return targets
    .flatMap((row, i) => row.filter((_, j) => conditions.every(({ cells, matches }) => matches(cells[i][j]))))
    .map(cellValue)
}
