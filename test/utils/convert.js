import { describe, expect, it } from '@rstest/core'

import { numberToText, toLogical, toNumber, toStrictNumber, toText } from '../../src/utils/convert.js'
import * as error from '../../src/utils/error.js'

describe('Conversion of arguments', () => {
  it('writes up to 20 characters in plain form', () => {
    expect(numberToText(1e15)).to.equal('1000000000000000')
    expect(numberToText(123456789012345680)).to.equal('123456789012346000')
    expect(numberToText(1e20)).to.equal('1E+20')
    expect(numberToText(0.000001)).to.equal('0.000001')
    expect(numberToText(1.5e-20)).to.equal('1.5E-20')
    expect(numberToText(-42)).to.equal('-42')
  })

  it('writes numbers at the ends of the range', () => {
    expect(numberToText(1.23456789012341e100)).to.equal('1.2345678901234E+100')
    expect(numberToText(1e-310)).to.equal('0')
    expect(numberToText(-0)).to.equal('0')
    expect(numberToText(Infinity)).to.equal(error.num)
  })

  it('reads numbers, dates and times', () => {
    expect(toNumber('$ - 5')).to.equal(-5)
    expect(toNumber('- - 5')).to.equal(error.value)
    expect(toNumber('1.5E3')).to.equal(1500)
    expect(toNumber('')).to.equal(error.value)
    expect(toNumber('2/29/1900')).to.equal(60)
    expect(toNumber('2/30/2024')).to.equal(error.value)
    expect(toNumber('12/31/99')).to.equal(36525)
    expect(toNumber('Jan 15 2024')).to.equal(45306)
    expect(toNumber('100:00')).to.approximately(100 / 24, 1e-12)
    expect(toNumber('10:30 am')).to.equal(0.4375)
    expect(toNumber('10:30am')).to.equal(error.value)
    expect(toNumber('13:00 PM')).to.equal(error.value)
    expect(toNumber('12:60')).to.equal(error.value)
  })

  it('refuses a long run of blanks', () => {
    expect(toNumber('-' + '\t'.repeat(20000) + 'x')).to.equal(error.value)
    expect(toNumber('-$' + '\t'.repeat(20000) + 'x')).to.equal(error.value)
  })

  it('converts values of other types', () => {
    expect(toNumber(null)).to.equal(0)
    expect(toNumber(true)).to.equal(1)
    expect(toNumber(new Date(2024, 0, 15, 6))).to.equal(45306.25)
    expect(toNumber([[1]])).to.equal(error.value)
    expect(toStrictNumber(undefined)).to.equal(error.na)
    expect(toStrictNumber(true)).to.equal(error.value)
    expect(toStrictNumber(null)).to.equal(0)
    expect(toText(false)).to.equal('FALSE')
    expect(toText(null)).to.equal('')
    expect(toText(error.ref)).to.equal(error.ref)
    expect(toLogical(' true ')).to.equal(true)
    expect(toLogical('0')).to.equal(false)
    expect(toLogical('x')).to.equal(error.value)
  })
})
