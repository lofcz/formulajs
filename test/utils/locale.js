import { describe, expect, it } from '@rstest/core'

import * as formulajs from '../../src/index.js'

const { DATEVALUE, DOLLAR, FIXED, LEFT, LEN, NUMBERVALUE, SUM, TEXT, TIMEVALUE, VALUE, COMPLEX } = formulajs
const { convert, errors, locale, numberFormat } = formulajs.utils

/** A reader of the texts below, in place of the full one of a host. */
function readCzech(text) {
  const date = /^(\d+)\.(\d+)\.(\d{4})$/.exec(text)

  if (date) {
    const [day, month, year] = date.slice(1).map(Number)

    return { type: 'date', value: Date.UTC(year, month - 1, day) / 86400000 + 25569 }
  }

  const number = Number(text.replace(/\s/g, '').replace(',', '.'))

  return Number.isNaN(number) ? undefined : { type: 'number', value: number }
}

const CZECH = { separators: { decimal: ',', group: '\u00a0' }, locale: 'cs-CZ', readText: readCzech }

// Excel takes the separators, the names and the order of dates from the regional settings of Windows
describe('regional settings', () => {
  const inCzech = (fn) => locale.withLocale(CZECH, fn)

  // "The name of the function (and the symbol that it uses) depends upon your language settings", Microsoft Support
  it('give DOLLAR its currency', () => {
    const dollar = (tag, value) => locale.withLocale({ locale: tag }, () => DOLLAR(value))

    expect(dollar('en-US', -5.5)).to.equal('($5.50)')
    expect(dollar('en-GB', -5.5)).to.equal('-£5.50')
    expect(dollar('cs', 5.5)).to.equal('5.50 Kč')
    expect(dollar('sk-SK', 5.5)).to.equal('5.50 €')
    expect(dollar('pl-PL', 5.5)).to.equal('5.50 zł')
    expect(dollar('de-DE', 5.5)).to.equal('5.50 €')
    expect(dollar('de-CH', 5.5)).to.equal('CHF 5.50')
    expect(dollar('not a tag', 5.5)).to.equal('$5.50')
  })

  it('write numbers', () => {
    inCzech(() => {
      expect(TEXT(1234.5, '#,##0.00')).to.equal('1\u00a0234,50')
      expect(TEXT(46380, 'dddd d. mmmm yyyy')).to.equal('čtvrtek 24. prosinec 2026')
      expect(FIXED(1234.567, 1)).to.equal('1\u00a0234,6')
      expect(FIXED(1234.567, 1, true)).to.equal('1234,6')
      expect(DOLLAR(-1234.5)).to.equal('-1\u00a0234,50 Kč')
      expect(LEFT(1.25, 3)).to.equal('1,2')
      expect(LEN(1e-7)).to.equal(9)
      expect(numberFormat.formatGeneral(1.5)).to.equal('1,5')
      expect(convert.numberToText(1.5e30)).to.equal('1,5E+30')
    })
  })

  it('read texts', () => {
    inCzech(() => {
      expect(VALUE('1 234,5')).to.equal(1234.5)
      expect(DATEVALUE('24.12.2026')).to.equal(46380)
      expect(DATEVALUE('1,5')).to.equal(errors.value)
      expect(TIMEVALUE('24.12.2026')).to.equal(0)
      expect(TEXT('24.12.2026', 'yyyy-mm-dd')).to.equal('2026-12-24')
      expect(NUMBERVALUE('1 234,5')).to.equal(1234.5)
      expect(NUMBERVALUE('1.234,5', ',', '.')).to.equal(1234.5)
      expect(VALUE(LEFT(1.25, 3))).to.equal(1.2)
    })
  })

  it('leave numbers, complex numbers and options as they are', () => {
    inCzech(() => {
      expect(SUM(1.5, 2)).to.equal(3.5)
      expect(COMPLEX(1.5, 2)).to.equal('1.5+2i')
      expect(numberFormat.formatNumber('0.0', 1.5, { separators: { decimal: '.', group: ',' } })).to.equal('1.5')
    })
  })

  it('names of the host stand for those of its own locale only', () => {
    locale.withLocale({ days: Array(7).fill(['x', 'y']) }, () => {
      expect(TEXT(1, 'dddd')).to.equal('y')
      expect(TEXT(1, '[$-405]dddd')).to.equal('neděle')
      expect(numberFormat.formatNumber('dddd', 1, { locale: 'de-DE' })).to.equal('Sonntag')
    })
  })

  it('hold for one call, also a nested one and one that throws', () => {
    const half = () => TEXT(0.5, '0.0')

    expect(inCzech(() => [half(), locale.withLocale(undefined, half), half()])).to.deep.equal(['0,5', '0.5', '0,5'])
    expect(half()).to.equal('0.5')
    expect(() =>
      inCzech(() => {
        expect(() => locale.withLocale(null, () => JSON.parse('{'))).to.throw(SyntaxError)
        expect(half()).to.equal('0,5')
        throw new RangeError()
      })
    ).to.throw(RangeError)
    expect(half()).to.equal('0.5')
    expect(VALUE('1,234.5')).to.equal(1234.5)
    expect(DATEVALUE('12/24/2026')).to.equal(46380)
  })

  it('can not be set for good', () => {
    expect(Object.keys(locale).toSorted()).to.deep.equal(['getLocale', 'withLocale'])
  })
})
