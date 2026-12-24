import { describe, expect, it } from '@rstest/core'

import * as error from '../../src/utils/error.js'
import { databaseCriterion, makeCriteria } from '../../src/utils/criteria.js'

const CELLS = [null, '', 0, 5, '5', 5.0000000000000009, 12, 'apple', 'Apple pie', 'a~b', true, false, error.na]

function matching(criteria) {
  const test = makeCriteria(criteria)

  return CELLS.map((cell, i) => (test(cell) ? i : -1)).filter((i) => i >= 0)
}

describe('makeCriteria', () => {
  it('compares numbers by 15 digits and reads numbers in texts', () => {
    expect(matching(5)).to.deep.equal([3, 4, 5])
    expect(matching('=5')).to.deep.equal([3, 4, 5])
    expect(matching('>5')).to.deep.equal([6])
    expect(matching('<=5')).to.deep.equal([2, 3, 5])
    expect(matching('<>5')).to.deep.equal([0, 1, 2, 6, 7, 8, 9, 10, 11, 12])
    expect(matching(null)).to.deep.equal([2])
  })

  it('matches texts in any case and with wildcards', () => {
    expect(matching('APPLE')).to.deep.equal([7])
    expect(matching('apple*')).to.deep.equal([7, 8])
    expect(matching('a~b')).to.deep.equal([9])
    expect(matching('a?b')).to.deep.equal([9])
    expect(matching('<b')).to.deep.equal([1, 4, 7, 8, 9])
  })

  it('matches empty cells, logical values and errors', () => {
    expect(matching('')).to.deep.equal([0, 1])
    expect(matching('=')).to.deep.equal([0])
    expect(matching('<>')).to.deep.equal([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect(matching(true)).to.deep.equal([10])
    expect(matching('false')).to.deep.equal([11])
    expect(matching('#N/A')).to.deep.equal([12])
    expect(matching(error.na)).to.deep.equal([12])
  })
})

describe('databaseCriterion', () => {
  it('matches the texts that begin with a text without an operator', () => {
    expect(['Apple', 'apple pie', 'An apple', null].map(databaseCriterion('Apple'))).to.deep.equal([
      true,
      true,
      false,
      false
    ])
    expect(['Apple', 'apple pie'].map(databaseCriterion('=Apple'))).to.deep.equal([true, false])
    expect([5, 50, '5'].map(databaseCriterion('5'))).to.deep.equal([true, false, true])
    expect([true, 'true story'].map(databaseCriterion('TRUE'))).to.deep.equal([true, false])
  })

  it('is null for an empty condition', () => {
    expect(databaseCriterion('')).to.equal(null)
  })
})
