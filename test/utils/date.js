import { describe, expect, it } from '@rstest/core'
import * as dateUtils from '../../src/utils/date.js'

describe('Date & Time utils', () => {
  describe('dateToSerial ', () => {
    it('should convert JS Date to Serial', () => {
      expect(dateUtils.dateToSerial(new Date(1900, 0, 1))).to.equal(1)
    })
  })

  describe('serialToDate ', () => {
    it('should convert Serial to JS Date', () => {
      expect(dateUtils.serialToDate(1)).to.deep.equal(new Date(1900, 0, 1))
    })
  })
})
