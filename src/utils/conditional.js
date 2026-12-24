import * as error from './error.js'
import { toRows } from './common.js'
import { equalityKey, equalityOf, makeCriteria } from './criteria.js'
import { getLocale } from './locale.js'
import { derive, isShared } from './shared.js'

// the arguments are ranges, where nothing is missing, only empty
const cellValue = (value) => value ?? null

/** Positions [row, column] of the cells of every equalityKey, in reading order. */
function indexCells(rows) {
  const index = new Map()

  rows.forEach((row, i) =>
    row.forEach((cell, j) => {
      const key = equalityKey(cell)
      const positions = index.get(key)

      if (positions) {
        positions.push([i, j])
      } else {
        index.set(key, [[i, j]])
      }
    })
  )

  return index
}

/**
 * Positions of the cells that meet a criterion, looked up in the index of a shared range; undefined when the range has to
 * be read. Which texts are numbers, and so the index, depends on the regional settings.
 */
function indexedPositions(rows, criterion) {
  const key = isShared(rows) ? equalityOf(criterion) : undefined

  return key === undefined ? undefined : (derive(rows, getLocale(), indexCells).get(key) ?? [])
}

/** Cells of the form SUMIF takes: one range, one criterion and values that lie from the same corner on. */
export function selectByCriterion(range, criterion, values) {
  const cells = toRows(range)
  const targets = values === undefined ? cells : toRows(values)
  const positions = indexedPositions(cells, criterion)

  if (positions) {
    return positions.map(([i, j]) => cellValue(targets[i]?.[j]))
  }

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

    conditions.push({
      cells,
      matches: makeCriteria(pairs[i + 1]),
      positions: indexedPositions(cells, pairs[i + 1])
    })
  }

  const indexed = conditions.filter(({ positions }) => positions)

  if (indexed.length > 0) {
    // the cells of the condition that fewest meet, by the other ones
    const fewest = indexed.reduce((a, b) => (b.positions.length < a.positions.length ? b : a))
    const others = conditions.filter((condition) => condition !== fewest)

    return fewest.positions
      .filter(([i, j]) => others.every(({ cells, matches }) => matches(cells[i][j])))
      .map(([i, j]) => cellValue(targets[i][j]))
  }

  return targets
    .flatMap((row, i) => row.filter((_, j) => conditions.every(({ cells, matches }) => matches(cells[i][j]))))
    .map(cellValue)
}
