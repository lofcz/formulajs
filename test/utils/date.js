import { describe, expect, it } from '@rstest/core'
import * as dateUtils from '../../src/utils/date.js'

describe('Date & Time utils', () => {
  describe('dateToSerial ', () => {
    it('should convert JS Date to Serial', () => {
      expect(dateUtils.dateToSerial(new Date(1900, 0, 1))).to.equal(1)
      expect(dateUtils.dateToSerial(new Date(2011, 6, 5, 18))).to.equal(40729.75)
    })
  })

  describe('serialToDate ', () => {
    it('should convert Serial to JS Date', () => {
      expect(dateUtils.serialToDate(1)).to.deep.equal(new Date(1900, 0, 1))
      expect(dateUtils.serialToDate(59)).to.deep.equal(new Date(1900, 1, 28))
      expect(dateUtils.serialToDate(61)).to.deep.equal(new Date(1900, 2, 1))
      expect(dateUtils.serialToDate(40729.1805555556)).to.deep.equal(new Date(2011, 6, 5, 4, 20))
      expect(dateUtils.serialToDate(2958465)).to.deep.equal(new Date(9999, 11, 31))
    })
  })
})
