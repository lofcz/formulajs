import { describe, expect, it } from '@rstest/core'

import * as formulajs from '../../src/index.js'
import * as error from '../../src/utils/error.js'
import { withLocale } from '../../src/utils/locale.js'
import { derive, isShared, shareRange } from '../../src/utils/shared.js'

// a small generator, the same numbers in every run
function random(seed) {
  let state = seed

  return (below) => {
    state = (state * 1103515245 + 12345) % 2147483648

    return Math.floor((state / 2147483648) * below)
  }
}

const VALUES = [
  ...[1, 2, 3, 3, 5, -1, 0, 0.1 + 0.2, 0.3, 1e15 + 1, '5', '3', '1/2/2024', '50%', '', 'apple', 'Apple', 'APPLE'],
  ...[new Date(2024, 0, 1), 'a*b', 'a~b', 'Straße', 'TRUE', true, false, null, null, 'b', 'pear']
]
const CRITERIA = [
  ...VALUES,
  ...['=3', '<>3', '>2', '<=3', '=apple', '<>apple', 'a*', 'a~*b', '=', '<>', '#N/A', '=TRUE', '0.30000000000000004'],
  ...[45293, 0.5, '=50%']
]

describe('shareRange', () => {
  it('keeps what is derived from an array for as long as the array', () => {
    const array = [[1], [2]]
    let calls = 0
    const first = (rows) => {
      calls += 1

      return rows[0][0]
    }

    expect([derive(array, 'first', first), derive(array, 'first', first), calls]).to.deep.equal([1, 1, 2])
    expect(shareRange(array)).to.equal(array)
    expect(isShared(array)).to.equal(true)
    expect([derive(array, 'first', first), derive(array, 'first', first), calls]).to.deep.equal([1, 1, 3])
    expect(derive(5, 'first', String)).to.equal('5')
  })

  it('changes no result', () => {
    const next = random(7)
    const pick = (values) => values[next(values.length)]
    const calls = {
      COUNTIF: (r, c) => [r, c],
      SUMIF: (r, c, s) => [r, c, s],
      AVERAGEIF: (r, c, s) => [r, c, s],
      COUNTIFS: (r, c, s, d) => [r, c, s, d],
      SUMIFS: (r, c, s, d) => [s, r, c, s, d],
      MAXIFS: (r, c, s) => [s, r, c],
      MATCH: (r, c) => [c, r, pick([0, 1, -1])],
      XMATCH: (r, c) => [c, r, pick([0, 1, -1, 2]), pick([1, -1])],
      XLOOKUP: (r, c, s) => [c, r, s, 'none', pick([0, 1, -1, 2]), pick([1, -1])],
      VLOOKUP: (r, c, s, d, table) => [c, table, 2, pick([true, false])],
      LOOKUP: (r, c, s) => [c, r, s],
      'RANK.EQ': (r, c, s, d, t, numbers) => [pick([1, 2, 3, 9]), numbers, pick([0, 1])],
      'RANK.AVG': (r, c, s, d, t, numbers) => [pick([1, 2, 3, 9]), numbers, pick([0, 1])]
    }

    for (let round = 0; round < 40; round++) {
      const table = Array.from({ length: 1 + next(25) }, () => [pick(VALUES), pick(VALUES)])
      const column = (i) => table.map((row) => [row[i]])
      const ranges = [column(0), column(1), table, table.map(() => [pick([1, 2, 3, 4, 'x'])])]
      const shared = ranges.map((rows) => shareRange(rows.map((row) => row.slice())))

      for (const [name, argumentsOf] of Object.entries(calls)) {
        const fn = name.split('.').reduce((scope, key) => scope[key], formulajs)

        for (let i = 0; i < 8; i++) {
          const [criterion, other] = [pick(CRITERIA), pick(CRITERIA)]
          const [first, second, both, numbers] = ranges
          const plain = argumentsOf(first, criterion, second, other, both, numbers)
          const kept = plain.map((arg) => (ranges.includes(arg) ? shared[ranges.indexOf(arg)] : arg))

          expect([name, criterion, fn(...kept)]).to.deep.equal([name, criterion, fn(...plain)])
        }
      }
    }
  })

  it('reads the texts of an array by the settings of the call', () => {
    const range = shareRange([['1,5'], [1.5], ['1.5']])
    const czech = {
      separators: { decimal: ',', group: ' ' },
      locale: 'cs-CZ',
      readText: (text) =>
        /^\d+,\d+$/.test(text) ? { type: 'number', value: Number(text.replace(',', '.')) } : undefined
    }

    expect(formulajs.COUNTIF(range, 1.5)).to.equal(2)
    expect(withLocale(czech, () => formulajs.COUNTIF(range, '1,5'))).to.equal(2)
    expect(formulajs.COUNTIF(range, '1,5')).to.equal(1)
  })

  it('gives the first error of a range every time', () => {
    const range = shareRange([[1], [error.div0], [2]])

    expect(formulajs.RANK.EQ(1, range)).to.equal(error.div0)
    expect(formulajs.RANK.EQ(1, range)).to.equal(error.div0)
    expect(formulajs.VLOOKUP(2, range, 1, false)).to.equal(2)
  })
})
