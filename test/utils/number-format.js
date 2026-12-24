import { describe, expect, it } from '@rstest/core'

import * as formulajs from '../../src/index.js'
import {
  describeFormat,
  formatGeneral,
  formatNumber,
  formatParts,
  isValid,
  splitSections
} from '../../src/utils/number-format.js'
import { localeOfTag, localeOfWindowsId } from '../../src/utils/number-format-locale.js'
import recorded from './number-format-excel.json' with { type: 'json' }

const TUESDAY = 45300.65 // 9 January 2024, 15:36

describe('number formats', () => {
  it('show what Excel shows', () => {
    const differences = recorded
      .map(([code, value, text, date1904]) => ({
        code,
        value,
        text,
        shown: formatNumber(code, value, { date1904: Boolean(date1904) })
      }))
      .filter((x) => x.shown !== x.text)
    expect(differences).to.deep.equal([])
  })

  it('are part of utils', () => {
    expect(formulajs.utils.numberFormat.formatNumber('0.0%', 0.125)).to.equal('12.5%')
  })

  it('leave out the minus of a number that rounds to zero', () => {
    expect(formatNumber('0.00', -0.0014)).to.equal('0.00')
    expect(formatNumber('#,##0', -0.4)).to.equal('0')
    expect(formatNumber('0.00;(0.00)', -0.0033)).to.equal('(0.00)')
    expect(formatNumber('0.00E+00', -2.89e-9)).to.equal('-2.89E-09')
  })

  it('write the sign in sections with conditions as Excel does', () => {
    const shown = (code, value) => formatNumber(code, value)
    expect(shown('[<=0]"B"0', -6.3)).to.equal('-B6')
    expect(shown('[<-4]"A"0', -5)).to.equal('A5')
    expect(shown('[<>-6]"A"0', -5)).to.equal('-A5')
    expect(shown('[<-6]"A"0', -5)).to.equal('5')
    expect(shown('[=-6]"A"0', -5)).to.equal('-5')
    expect(shown('[<-6]"A"0;"B"0', -5)).to.equal('B5')
    expect(shown('[>2]"A"0;"B"0', -5)).to.equal('-B5')
    expect(shown('[>=100]"A"0;[<=-100]"B"0;"C"0', -6.3)).to.equal('-C6')
    expect(shown('[>=100]"A"0;[<=-100]"B"0', 6.3)).to.equal('#####')
  })

  it('show names in the language of a locale code', () => {
    expect(formatNumber('[$-405]d. mmmm yyyy, dddd', TUESDAY)).to.equal('9. leden 2024, úterý')
    expect(formatNumber('[$-405]mmm ddd h AM/PM', TUESDAY)).to.equal('I út 3 odp.')
    expect(formatNumber('[$-405]h:mm A/P', TUESDAY)).to.equal('3:36 odp.')
    expect(formatNumber('[$-41B]mmmm', TUESDAY)).to.equal('január')
    expect(formatNumber('[$-415]mmmm mmmmm', TUESDAY)).to.equal('styczeń s')
    expect(formatNumber('[$-407]mmm', 45352)).to.equal('Mrz')
    expect(formatNumber('[$-cs-CZ]mmmm', TUESDAY)).to.equal('leden')
    expect(formatNumber('mmmm', TUESDAY, { locale: 'pl-PL' })).to.equal('styczeń')
    expect(formatNumber('[$-409]mmmm', TUESDAY, { locale: 'pl-PL' })).to.equal('January')
    expect(formatNumber('[$€-407] #,##0.00', 1234.5)).to.equal('€ 1,234.50')
  })

  it('show the long date and the time of the system', () => {
    expect(formatNumber('[$-F800]dddd, mmmm dd, yyyy', TUESDAY)).to.equal('Tuesday, January 9, 2024')
    expect(formatNumber('[$-F800]dddd, mmmm dd, yyyy', TUESDAY, { locale: 'cs-CZ' })).to.equal('úterý 9. leden 2024')
    expect(formatNumber('[$-F400]h:mm:ss AM/PM', TUESDAY)).to.equal('3:36:00 PM')
    expect(formatNumber('[$-F400]h:mm:ss AM/PM', TUESDAY, { locale: 'cs-CZ' })).to.equal('15:36:00')
  })

  it('show other calendars, eras and numerals', () => {
    const shown = (code, value = TUESDAY) => formatNumber(code, value)
    expect(shown('[$-411]ggge"年"m"月"d"日"', 46301)).to.equal('令和8年10月6日')
    expect(shown('[$-411]ge.m.d', 46301)).to.equal('R8.10.6')
    expect(shown('[$-ja-JP-x-gannen]ggge"年"', 43586)).to.equal('令和元年')
    expect(shown('[$-411]aaa aaaa')).to.equal('火 火曜日')
    expect(shown('[$-404]e/m/d')).to.equal('113/1/9')
    expect(shown('[$-107041E]d/m/yyyy')).to.equal('9/1/2567')
    expect(shown('[$-060409]mmmm yyyy', 42999)).to.equal('Muharram 1439')
    expect(shown('B2yyyy mmmm d', 42999)).to.equal('1439 محرم 1')
    expect(shown('[$-D00041E]d/m/yyyy')).to.equal('๙/๑/๒๐๒๔')
    expect(shown('[$-9000000]0', 12)).to.equal('௧௨')
    expect(shown('[DBNum1][$-411]General', 1234)).to.equal('千二百三十四')
    expect(shown('[DBNum2][$-411]General', 12345)).to.equal('壱萬弐阡参百四拾伍')
    expect(shown('[DBNum3][$-411]General', 1234)).to.equal('千２百３十４')
    expect(shown('[DBNum1][$-411]#,##0', 1234)).to.equal('一,二三四')
    expect(shown('[DBNum2][$-804]General', 1005)).to.equal('壹仟零伍')
    expect(shown('[DBNum1][$-411]ggge"年"m"月"d"日"', 46303)).to.equal('令和八年十月八日')
  })

  it('give null for a date that the calendar does not have', () => {
    expect(formatNumber('yyyy-mm-dd', -1)).to.equal(null)
    expect(formatNumber('yyyy-mm-dd', 2958466)).to.equal(null)
    expect(formatNumber('yyyy-mm-dd', 2957004, { date1904: true })).to.equal(null)
  })

  it('tell the color and the place to fill', () => {
    expect(formatParts('[Red]0;[Color12]0', -5)).to.deep.equal({ text: '5', color: 'Color12', fill: null })
    expect(formatParts('_("$"* #,##0_)', 1234)).to.deep.equal({
      text: ' $1,234 ',
      color: null,
      fill: { index: 2, char: ' ' }
    })
    expect(formatParts('0*-', 7)).to.deep.equal({ text: '7', color: null, fill: { index: 1, char: '-' } })
    expect(formatParts('@*.', 'Name').fill).to.deep.equal({ index: 4, char: '.' })
  })

  it('show text and booleans with the text section', () => {
    expect(formatNumber('0;-0;0;"<"@">"', 'a')).to.equal('<a>')
    expect(formatNumber('0.00', 'a')).to.equal('a')
    expect(formatNumber('0;0;0;', 'a')).to.equal('')
    expect(formatNumber('0', true)).to.equal('TRUE')
  })

  it('take the separators of the caller for numbers and leave text alone', () => {
    const options = { separators: { decimal: ',', group: ' ' } }
    expect(formatNumber('#,##0.00 "a.b"', 1234.5, options)).to.equal('1 234,50 a.b')
    expect(formatNumber('General', 0.5, options)).to.equal('0,5')
    expect(formatNumber('mm:ss.0', 0.5, options)).to.equal('00:00,0')
  })

  it('refuse a code that Excel refuses', () => {
    expect(() => formatNumber('yyyy 0', 1)).to.throw('invalid format code')
    expect(() => formatNumber('0;0;0;@;0', 1)).to.throw('more than four sections')
    expect(() => formatNumber('"open', 1)).to.throw('not closed')
    expect(isValid('#,##0.00 "Kč"')).to.equal(true)
    // TEXT shows letters without quotes, a workbook cannot hold them
    expect(formatNumber('#,##0.00 Kč', 5)).to.equal('5.00 Kč')
    expect(isValid('#,##0.00 Kč')).to.equal(false)
    expect(isValid('0;yyyy 0')).to.equal(false)
  })

  it('are read without showing a value', () => {
    expect(splitSections('0;"a;b"\\;;@')).to.deep.equal(['0', '"a;b"\\;', '@'])
    expect(describeFormat('d.m.yyyy h:mm')).to.deep.equal({ date: true, time: true, percent: false, dayFirst: true })
    expect(describeFormat('0.0%')).to.deep.equal({ date: false, time: false, percent: true })
    expect(describeFormat('[h]:mm')).to.deep.equal({ date: false, time: true, percent: false })
  })

  it('read long codes in linear time', () => {
    const start = performance.now()
    formatNumber('0,'.repeat(20000), 1)
    formatNumber('?'.repeat(20000), 1)
    formatNumber('"a"'.repeat(20000) + '0', 1)
    formatNumber('m'.repeat(3) + ' h'.repeat(20000), 1)
    expect(performance.now() - start).to.be.lessThan(5000)
  })
})

describe('General', () => {
  it('fits a number into eleven characters', () => {
    expect(formatGeneral(0.1 + 0.2)).to.equal('0.3')
    expect(formatGeneral(12345678901)).to.equal('12345678901')
    expect(formatGeneral(123456789012)).to.equal('1.23457E+11')
    expect(formatGeneral(99999999999.9)).to.equal('1E+11')
    expect(formatGeneral(1234567.891234)).to.equal('1234567.891')
    expect(formatGeneral(0.00001)).to.equal('0.00001')
    expect(formatGeneral(0.000012345678)).to.equal('1.23457E-05')
    expect(formatGeneral(-0.0001234567)).to.equal('-0.000123457')
    expect(formatGeneral(1.5e-100)).to.equal('1.5E-100')
  })
})

describe('locales of format codes', () => {
  it('come from Windows language numbers and from tags', () => {
    expect(localeOfWindowsId(0x405)).to.equal('cs')
    expect(localeOfWindowsId(0x809)).to.equal('en')
    expect(localeOfWindowsId(0x404)).to.equal('zh-Hant')
    expect(localeOfWindowsId(0)).to.equal(null)
    expect(localeOfTag('zh-TW')).to.equal('zh-Hant')
    expect(localeOfTag('de_CH')).to.equal('de')
    expect(localeOfTag('?')).to.equal(null)
  })
})
