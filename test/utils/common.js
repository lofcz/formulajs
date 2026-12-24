import { describe, expect, it } from '@rstest/core'

import * as error from '../../src/utils/error.js'
import * as utils from '../../src/utils/common.js'

describe('Utils => Common', () => {
  it('anyError', () => {
    expect(utils.anyError()).to.be.undefined
    expect(utils.anyError(undefined, null, 1, '', 'text')).to.be.undefined
    expect(utils.anyError(error.na)).to.be.equal(error.na)
    expect(utils.anyError(1, error.na)).to.be.equal(error.na)
    expect(utils.anyError(error.value, error.na)).to.be.equal(error.value)
  })

  it('parseBool', () => {
    expect(utils.parseBool(true)).to.equal(true)
    expect(utils.parseBool(0)).to.equal(false)
    expect(utils.parseBool(1)).to.equal(true)
    expect(utils.parseBool('TRUE')).to.equal(true)
    expect(utils.parseBool('FALSE')).to.equal(false)
    expect(utils.parseBool(new Date())).to.equal(true)
    expect(utils.parseBool(null)).to.equal(false)
    expect(utils.parseBool('1')).to.equal(error.value)
    const err = new Error()
    expect(utils.parseBool(err)).to.equal(err)
  })

  it('parseNumber', () => {
    expect(utils.parseNumber()).to.equal(0)
    expect(utils.parseNumber(null)).to.equal(0)
    expect(utils.parseNumber('')).to.equal(error.value)
    expect(utils.parseNumber(2)).to.equal(2)
    expect(utils.parseNumber(error.na)).to.equal(error.na)
    expect(utils.parseNumber('text')).to.equal(error.value)
    expect(utils.parseNumber(NaN)).to.equal(error.value)
    expect(utils.parseNumber('0x10')).to.equal(error.value)
    expect(utils.parseNumber(' ')).to.equal(error.value)
    expect(utils.parseNumber('5%')).to.equal(0.05)
    expect(utils.parseNumber('-1,000.5')).to.equal(-1000.5)
    expect(utils.parseNumber('2008-06-01')).to.equal(39600)
  })
})
