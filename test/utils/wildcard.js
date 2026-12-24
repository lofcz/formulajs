import { describe, expect, it } from '@rstest/core'

import { createWildcardMatcher } from '../../src/utils/wildcard.js'

describe('createWildcardMatcher', () => {
  const test = (pattern, text) => createWildcardMatcher(pattern).test(text)
  const search = (pattern, text, from) => createWildcardMatcher(pattern).search(text, from)

  it('matches the whole text, ignoring case', () => {
    expect(test('a*c', 'ABBC')).to.equal(true)
    expect(test('a*c', 'abcd')).to.equal(false)
    expect(test('a?c', 'abc')).to.equal(true)
    expect(test('a?c', 'ac')).to.equal(false)
    expect(test('ab*ba', 'aba')).to.equal(false)
    expect(test('*', '')).to.equal(true)
    expect(test('ÉTÉ*', 'été 2020\n')).to.equal(true)
  })

  it('takes escaped wildcards literally', () => {
    expect(test('~*~?~~', '*?~')).to.equal(true)
    expect(test('~*', 'a')).to.equal(false)
    expect(test('a~b~', 'ab~')).to.equal(true)
  })

  it('finds the first match at or after an index', () => {
    expect(search('n*e', 'The one')).to.equal(5)
    expect(search('b', 'abab', 2)).to.equal(3)
    expect(search('', 'abc', 3)).to.equal(3)
    expect(search('a*z', 'abc')).to.equal(-1)
  })

  it('ends on a pattern of many asterisks', () => {
    expect(test('*a'.repeat(200) + 'b', 'a'.repeat(30000))).to.equal(false)
  })
})
