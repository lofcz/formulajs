import { describe, expect, it } from '@rstest/core'

import * as error from '../src/utils/error.js'
import * as logical from '../src/logical.js'

describe('Logical', () => {
  it('AND', () => {
    expect(logical.AND(null, null)).to.equal(error.value)
    expect(logical.AND('', null)).to.equal(error.value)
    expect(logical.AND('text', null)).to.equal(error.value)
    expect(logical.AND(null, true)).to.equal(true)
    expect(logical.AND(true, null)).to.equal(true)
    expect(logical.AND(null, false)).to.equal(false)
    expect(logical.AND(false, null)).to.equal(false)
    expect(logical.AND(error.na, true)).to.equal(error.na)
    expect(logical.AND(true, true)).to.equal(true)
    expect(logical.AND(true, false)).to.equal(false)
    expect(logical.AND(false, true)).to.equal(false)
    expect(logical.AND(42, true)).to.equal(true)
    expect(logical.AND(0, true)).to.equal(false)
  })

  it('FALSE', () => {
    expect(logical.FALSE()).to.equal(false)
  })

  it('IF', () => {
    expect(logical.IF(undefined, undefined, undefined)).to.equal(0)
    expect(logical.IF(undefined, 1, 2)).to.equal(2)
    expect(logical.IF(error.na, undefined)).to.equal(error.na)
    expect(logical.IF(true, error.na)).to.equal(error.na)

    expect(logical.IF(true, 1, 2)).to.equal(1)
    expect(logical.IF(false, 1, 2)).to.equal(2)
    expect(logical.IF(true)).to.equal(true)
    expect(logical.IF(false)).to.equal(false)
    expect(logical.IF(true, 1)).to.equal(1)
    expect(logical.IF(false, 1)).to.equal(false)
  })

  it('IFS', () => {
    expect(logical.IFS(true, 1)).to.equal(1)
    expect(logical.IFS(false, 1, true, 2)).to.equal(2)
    expect(logical.IFS(false, 1, false, 2)).to.equal(error.na)
    expect(logical.IFS(0, 1, true, 2)).to.equal(2)
  })

  it('IFERROR', () => {
    expect(logical.IFERROR(1, 2)).to.equal(1)
    expect(logical.IFERROR(error.value, 2)).to.equal(2)
  })

  it('IFNA', () => {
    expect(logical.IFNA(1, 2)).to.equal(1)
    expect(logical.IFNA(error.na, 2)).to.equal(2)
  })

  it('NOT', () => {
    expect(logical.NOT(true)).to.equal(false)
    expect(logical.NOT(false)).to.equal(true)
    expect(logical.NOT('text')).to.equal(error.value)
    expect(logical.NOT(error.na)).to.equal(error.na)
  })

  it('OR', () => {
    expect(logical.OR(null, null)).to.equal(error.value)
    expect(logical.OR('', null)).to.equal(error.value)
    expect(logical.OR('text', null)).to.equal(error.value)
    expect(logical.OR(null, false)).to.equal(false)
    expect(logical.OR(false, null)).to.equal(false)
    expect(logical.OR(null, true)).to.equal(true)
    expect(logical.OR(true, null)).to.equal(true)
    expect(logical.OR(error.na, false)).to.equal(error.na)
    expect(logical.OR(true)).to.equal(true)
    expect(logical.OR(false)).to.equal(false)
    expect(logical.OR(true, false)).to.equal(true)
    expect(logical.OR(1)).to.equal(true)
    expect(logical.OR(0, false)).to.equal(false)
  })

  it('TRUE', () => {
    expect(logical.TRUE()).to.equal(true)
  })

  it('XOR', () => {
    expect(logical.XOR(null, null)).to.equal(error.value)
    expect(logical.XOR('', null)).to.equal(error.value)
    expect(logical.XOR('text', null)).to.equal(error.value)
    expect(logical.XOR(null, false)).to.equal(false)
    expect(logical.XOR(false, null)).to.equal(false)
    expect(logical.XOR(null, true)).to.equal(true)
    expect(logical.XOR(true, null)).to.equal(true)
    expect(logical.XOR(error.na, false)).to.equal(error.na)
    expect(logical.XOR(true)).to.equal(true)
    expect(logical.XOR(false)).to.equal(false)
    expect(logical.XOR(false, false)).to.equal(false)
    expect(logical.XOR(false, true)).to.equal(true)
    expect(logical.XOR(true, false)).to.equal(true)
    expect(logical.XOR(true, true)).to.equal(false)
    expect(logical.XOR(1)).to.equal(true)
    expect(logical.XOR(0, false)).to.equal(false)
    expect(logical.XOR(2, false)).to.equal(true)
  })

  it('SWITCH', () => {
    expect(logical.SWITCH()).to.equal(error.value)
    expect(logical.SWITCH(7)).to.equal(error.na)
    expect(logical.SWITCH(7, 'Default Expression')).to.equal('Default Expression')
    expect(logical.SWITCH(7, 9, 'Nine', 7, 'Seven')).to.equal('Seven')
    expect(logical.SWITCH(8, 9, 'Nine', 7, 'Seven', 'Eight')).to.equal('Eight')
    expect(logical.SWITCH(10, 9, 'Nine', 7, 'Seven', 8, 'Eight')).to.equal(error.na)
    expect(logical.SWITCH(7, 9, 'Nine')).to.equal(error.na)
  })

  // recorded in Excel
  it('conditions given as a text or written empty', () => {
    expect(logical.XOR('TRUE')).to.equal(true)
    expect(logical.XOR('FALSE', true)).to.equal(true)
    expect(logical.XOR('1')).to.equal(error.value)
    expect(logical.XOR([['TRUE']])).to.equal(error.value)
    expect(logical.XOR([[1, 'a', true]])).to.equal(false)
    expect(logical.OR(false, '5')).to.equal(false)
    expect(logical.OR(error.na, error.div0)).to.equal(error.na)
    // AND(TRUE,) has an argument that is FALSE, an empty cell is left out
    expect(logical.AND(true, undefined)).to.equal(false)
    expect(logical.AND(true, null)).to.equal(true)
    expect(logical.NOT('5')).to.equal(error.value)
    expect(logical.NOT(null)).to.equal(true)
    expect(logical.IF('x', 1, 2)).to.equal(error.value)
    expect(logical.IF('false', 1, 2)).to.equal(2)
    expect(logical.IFS('x', 1, true, 2)).to.equal(error.value)
    expect(logical.IFS(error.na, 1, true, 2)).to.equal(error.na)
  })

  // recorded in Excel
  it('a value that is written empty is 0', () => {
    expect(logical.IFS(true, undefined)).to.equal(0)
    expect(logical.SWITCH(1, 1, undefined)).to.equal(0)
    expect(logical.SWITCH(2, 1, 5, undefined)).to.equal(0)
    expect(logical.IFERROR(error.div0, undefined)).to.equal(0)
    expect(logical.IFNA(undefined, 'na')).to.equal(0)
  })

  // recorded in Excel
  it('SWITCH compares like the operator =', () => {
    expect(logical.SWITCH(1, 1.0000000000000038, 'eq', 'ne')).to.equal('eq')
    expect(logical.SWITCH('A', 'a', 1, 2)).to.equal(1)
    expect(logical.SWITCH(1, '1', 1, 2)).to.equal(2)
    expect(logical.SWITCH(1, error.div0, 2, 1, 3)).to.equal(error.div0)
    expect(logical.SWITCH(1, 1, 3, error.div0, 2)).to.equal(3)
    expect(logical.SWITCH(error.na, 1, 3, 4)).to.equal(error.na)
  })
})
