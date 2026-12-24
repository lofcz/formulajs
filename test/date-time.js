import { describe, expect, it } from '@rstest/core'

import * as dateTime from '../src/date-time.js'
import * as error from '../src/utils/error.js'

describe('Date & Time', () => {
  describe('DATE', () => {
    it('should return a serial number', () => {
      expect(dateTime.DATE(1900, 1, 1)).to.equal(1)
      expect(dateTime.DATE(2008, 2, 29)).to.equal(39507)
      expect(dateTime.DATE('2020', '1', '1')).to.equal(43831)
    })

    it('should add 1900 to a year before 1900', () => {
      expect(dateTime.DATE(10, 1, 1)).to.equal(3654)
      expect(dateTime.DATE(1899, 1, 1)).to.equal(693598)
    })

    it('should roll months and days over', () => {
      expect(dateTime.DATE(2000, -36, 1)).to.equal(35400)
      expect(dateTime.DATE(2020, 14, 0)).to.equal(44227)
      expect(dateTime.DATE(1900, 1, 0)).to.equal(0)
    })

    it('should return an error outside of the date system and for malformed input', () => {
      expect(dateTime.DATE(-1, 1, 1)).to.equal(error.num)
      expect(dateTime.DATE(1900, 1, -1)).to.equal(error.num)
      expect(dateTime.DATE(1900, 0, 31)).to.equal(error.num)
      expect(dateTime.DATE(10000, 1, 1)).to.equal(error.num)
      expect(dateTime.DATE('invalid')).to.equal(error.value)
      expect(dateTime.DATE(2020, 1, error.na)).to.equal(error.na)
    })
  })

  it('DATEDIF', () => {
    expect(dateTime.DATEDIF('1/1/2001', '1/1/2003', 'Y')).to.equal(2)
    expect(dateTime.DATEDIF('1/1/2001', '3/1/2003', 'Y')).to.equal(2)
    expect(dateTime.DATEDIF('6/1/2001', '8/15/2002', 'D')).to.equal(440)
    expect(dateTime.DATEDIF('2007-01-01', '2007-01-10', 'd')).to.equal(9)
    expect(dateTime.DATEDIF('2007-01-01', '2007-01-31', 'm')).to.equal(0)
    expect(dateTime.DATEDIF('2007-01-01', '2007-02-01', 'm')).to.equal(1)
    expect(dateTime.DATEDIF('2007-01-01', '2007-02-28', 'm')).to.equal(1)
    expect(dateTime.DATEDIF('2007-01-01', '2007-12-31', 'd')).to.equal(364)
    expect(dateTime.DATEDIF('2007-01-01', '2007-01-31', 'y')).to.equal(0)
    expect(dateTime.DATEDIF('2007-01-01', '2008-07-01', 'd')).to.equal(547)
    expect(dateTime.DATEDIF('2007-01-01', '2008-07-01', 'm')).to.equal(18)
    expect(dateTime.DATEDIF('2007-01-01', '2008-07-01', 'ym')).to.equal(6)
    expect(dateTime.DATEDIF('2007-01-01', '2008-07-01', 'yd')).to.equal(181)
    expect(dateTime.DATEDIF('2008-01-01', '2009-07-01', 'yd')).to.equal(182)
    expect(dateTime.DATEDIF('2007-01-01', '2007-01-31', 'md')).to.equal(30)
    expect(dateTime.DATEDIF('2007-02-01', '2009-03-01', 'md')).to.equal(0)
    expect(dateTime.DATEDIF('2008-02-01', '2009-03-01', 'md')).to.equal(0)
    expect(dateTime.DATEDIF('2008-02-01', '2009-03-01', 'md')).to.equal(0)
    expect(dateTime.DATEDIF('1959-07-20', '2020-05-04', 'md')).to.equal(14)
  })

  it('DATEDIF returns errors', () => {
    expect(dateTime.DATEDIF('2/1/2007', '1/1/2007', 'd')).to.equal(error.num)
    expect(dateTime.DATEDIF('1/1/2007', '2/1/2007', 'x')).to.equal(error.num)
    expect(dateTime.DATEDIF('a', '2/1/2007', 'd')).to.equal(error.value)
  })

  describe('DATEVALUE', () => {
    it('should return the serial number of the day', () => {
      expect(dateTime.DATEVALUE('1/1/1900')).to.equal(1)
      expect(dateTime.DATEVALUE('2/29/1900')).to.equal(60)
      expect(dateTime.DATEVALUE('02/29/2008')).to.equal(39507)
      expect(dateTime.DATEVALUE('15-Jan-2024 18:00')).to.equal(45306)
      expect(dateTime.DATEVALUE('12/31/9999')).to.equal(2958465)
    })

    it('should return an error for anything else', () => {
      expect(dateTime.DATEVALUE('foo bar')).to.equal(error.value)
      expect(dateTime.DATEVALUE('2/30/2008')).to.equal(error.value)
      expect(dateTime.DATEVALUE(1)).to.equal(error.value)
    })
  })

  it('DAY', () => {
    expect(dateTime.DAY(1)).to.equal(1)
    expect(dateTime.DAY(2958465)).to.equal(31)
    expect(dateTime.DAY('1')).to.equal(1)
    expect(dateTime.DAY('1/1/1900')).to.equal(1)
    expect(dateTime.DAY(new Date(1900, 0, 1))).to.equal(1)
    expect(dateTime.DAY(-1)).to.equal(error.num)
    expect(dateTime.DAY('a')).to.equal(error.value)
  })

  it('DAYS', () => {
    expect(dateTime.DAYS(2, 1)).to.equal(1)
    expect(dateTime.DAYS('1/2/1900', '1/1/1900')).to.equal(1)
    expect(dateTime.DAYS(new Date(1900, 1, 2), new Date(1900, 1, 1))).to.equal(1)
    expect(dateTime.DAYS('a', 1)).to.equal(error.value)
    expect(dateTime.DAYS(1, 'a')).to.equal(error.value)
    expect(dateTime.DAYS('1/1/1900 00:20', '1/1/1900 01:30')).to.equal(0)
    expect(dateTime.DAYS(dateTime.NOW(), dateTime.TODAY())).to.equal(0)
  })

  it('DAYS360', () => {
    expect(dateTime.DAYS360('1/1/1901', '1/2/1901', true)).to.equal(1)
    expect(dateTime.DAYS360('1/1/1901', '12/31/1901', true)).to.equal(359)
    expect(dateTime.DAYS360('1/1/1901', '1/1/1902', true)).to.equal(360)
    expect(dateTime.DAYS360('1/1/1901', '2/1/1901', true)).to.equal(30)
    expect(dateTime.DAYS360('1/1/1901', '1/2/1901', false)).to.equal(1)
    expect(dateTime.DAYS360('1/1/1901', '1/2/1901')).to.equal(1)
    expect(dateTime.DAYS360('1/1/1901', '12/31/1901', false)).to.equal(360)
    expect(dateTime.DAYS360('1/1/1901', '12/31/1901')).to.equal(360)
    expect(dateTime.DAYS360('1/1/1901', '1/1/1902', false)).to.equal(360)
    expect(dateTime.DAYS360('1/1/1901', '2/1/1901', false)).to.equal(30)
    expect(dateTime.DAYS360('1/30/1901', '12/31/1901', false)).to.equal(330)
    expect(dateTime.DAYS360('1/1/1901', 'a')).to.equal(error.value)
    expect(dateTime.DAYS360('a', '1/2/1901')).to.equal(error.value)
    expect(dateTime.DAYS360('1/1/1901', '1/2/1901', 'a')).to.equal(error.value)
  })

  it('EDATE', () => {
    expect(dateTime.EDATE('a', 0)).to.equal(error.value)
    expect(dateTime.EDATE('1/1/1900', 'a')).to.equal(error.value)
    expect(dateTime.EDATE(undefined, 1)).to.equal(error.na)
    expect(dateTime.EDATE(true, 1)).to.equal(error.value)
    expect(dateTime.EDATE('1/1/1900', -1)).to.equal(error.num)
    expect(dateTime.EDATE(new Date(2011, 0, 23), 1)).to.equal(dateTime.DATE(2011, 2, 23))
    expect(dateTime.EDATE('3/30/2023', 1)).to.equal(dateTime.DATE(2023, 4, 30))
    expect(dateTime.EDATE('3/31/2023', 1)).to.equal(dateTime.DATE(2023, 4, 30))
    expect(dateTime.EDATE('3/27/2023', -1)).to.equal(dateTime.DATE(2023, 2, 27))
    expect(dateTime.EDATE('3/28/2023', -1)).to.equal(dateTime.DATE(2023, 2, 28))
    expect(dateTime.EDATE('3/29/2023', -1)).to.equal(dateTime.DATE(2023, 2, 28))
    expect(dateTime.EDATE('3/31/2023', -1)).to.equal(dateTime.DATE(2023, 2, 28))
    expect(dateTime.EDATE('3/31/2008', -1)).to.equal(39507)
    expect(dateTime.EDATE('3/31/2100', -1)).to.equal(dateTime.DATE(2100, 2, 28))
  })

  it('EOMONTH', () => {
    expect(dateTime.EOMONTH('a', 0)).to.equal(error.value)
    expect(dateTime.EOMONTH('1/1/1900', 'a')).to.equal(error.value)
    expect(dateTime.EOMONTH('1/1/2005', 12)).to.equal(38748)
    expect(dateTime.EOMONTH(new Date(2011, 0, 2), 1)).to.equal(dateTime.DATE(2011, 2, 28))
  })

  it('February 1900 ends on the 28th unless the date is its 29th itself', () => {
    expect(dateTime.EOMONTH(1, 1)).to.equal(59)
    expect(dateTime.EDATE(31, 1)).to.equal(59)
    expect(dateTime.EDATE(60, 12)).to.equal(425)
  })

  it('reads the day after rounding to the second', () => {
    expect(dateTime.YEAR(42369.999995)).to.equal(2016)
    expect(dateTime.MONTH(42369.999995)).to.equal(1)
    expect(dateTime.DAY(42369.999995)).to.equal(1)
    expect(dateTime.WEEKDAY(42369.999995)).to.equal(6)
    expect(dateTime.HOUR(42369.999995)).to.equal(0)
    expect(dateTime.DAY(2958465.999995)).to.equal(error.num)
    expect(dateTime.SECOND(65672.5 / 86400)).to.equal(32)
  })

  it('HOUR', () => {
    expect(dateTime.HOUR('1/1/1900')).to.equal(0)
    expect(dateTime.HOUR('1/1/1900 1:00')).to.equal(1)
    expect(dateTime.HOUR('1:00')).to.equal(1)
    expect(dateTime.HOUR('0.75')).to.equal(18)
    expect(dateTime.HOUR('12:30 AM')).to.equal(0)
    expect(dateTime.HOUR('a')).to.equal(error.value)
  })

  it('ISOWEEKNUM', () => {
    expect(dateTime.ISOWEEKNUM(1)).to.equal(52)
    expect(dateTime.ISOWEEKNUM('1/1/1901')).to.equal(1)
    expect(dateTime.ISOWEEKNUM('1/8/1901')).to.equal(2)
    expect(dateTime.ISOWEEKNUM('12/29/1901')).to.equal(52)
    expect(dateTime.ISOWEEKNUM('6/6/1902')).to.equal(23)
    expect(dateTime.ISOWEEKNUM('a')).to.equal(error.value)
    expect(dateTime.ISOWEEKNUM(new Date('2021-02-04T00:00:00.123Z'))).to.equal(5)
  })

  it('MINUTE', () => {
    expect(dateTime.MINUTE('1/1/1901')).to.equal(0)
    expect(dateTime.MINUTE('1/1/1901 1:01')).to.equal(1)
    expect(dateTime.MINUTE('1:01')).to.equal(1)
    expect(dateTime.MINUTE('a')).to.equal(error.value)
  })

  it('MONTH', () => {
    expect(dateTime.MONTH('1/1/1900')).to.equal(1)
    expect(dateTime.MONTH('12/1/1900')).to.equal(12)
    expect(dateTime.MONTH('a')).to.equal(error.value)
  })

  it('NETWORKDAYS', () => {
    expect(dateTime.NETWORKDAYS('2013-12-04', '2013-12-04')).to.equal(1)
    expect(dateTime.NETWORKDAYS('2013-12-04', '2013-12-05')).to.equal(2)
    expect(dateTime.NETWORKDAYS('2013-12-04', '2013-12-06')).to.equal(3)
    expect(dateTime.NETWORKDAYS('2013-12-04', '2013-12-07')).to.equal(3)
    expect(dateTime.NETWORKDAYS('2013-12-04', '2013-12-08')).to.equal(3)
    expect(dateTime.NETWORKDAYS('2013-12-04', '2013-12-09')).to.equal(4)
    expect(dateTime.NETWORKDAYS('2013-12-07', '2013-12-07')).to.equal(0)
    expect(dateTime.NETWORKDAYS('2013-12-07', '2013-12-08')).to.equal(0)
    expect(dateTime.NETWORKDAYS('12/4/2013', '12/4/2013')).to.equal(1)
    expect(dateTime.NETWORKDAYS('12/4/2013', '1/4/2014', '1/1/2014')).to.equal(22)
    expect(dateTime.NETWORKDAYS('12/4/2013', '1/4/2014', ['1/1/2014', '1/2/2014', '1/3/2014'])).to.equal(20)
    expect(dateTime.NETWORKDAYS('a', '1/2/1900')).to.equal(error.value)
    expect(dateTime.NETWORKDAYS('1/1/1900', 'a')).to.equal(error.value)
    expect(dateTime.NETWORKDAYS('1/1/1900', '2/1/1900', 'a')).to.equal(error.value)
  })

  it('NETWORKDAYS.INTL', () => {
    expect(dateTime.NETWORKDAYS.INTL('12/4/2013', '12/5/2013')).to.equal(2)
    expect(dateTime.NETWORKDAYS.INTL('12/8/2013', '12/9/2013', 2)).to.equal(0)
    expect(dateTime.NETWORKDAYS.INTL('12/4/2013', '12/4/2013', -1)).to.equal(error.num)
    expect(dateTime.NETWORKDAYS.INTL('1/1/2021', '2/24/2021', 'smlkml')).to.equal(error.value)
    expect(dateTime.NETWORKDAYS.INTL('1/1/2021', '2/24/2021', '00011')).to.equal(error.value)
    expect(dateTime.NETWORKDAYS.INTL('1/1/2021', '2/24/2021', '0001101')).to.equal(32)
    expect(dateTime.NETWORKDAYS.INTL('11/01/2021', '11/30/2021', '1110111')).to.equal(4)
  })

  it('NOW and TODAY', () => {
    const now = new Date()
    const today = dateTime.DATE(now.getFullYear(), now.getMonth() + 1, now.getDate())

    expect(dateTime.NOW() - today).to.be.within(0, 1.01)
    expect(dateTime.TODAY() - today).to.be.within(0, 1)
    expect(Number.isInteger(dateTime.TODAY())).to.equal(true)
  })

  it('SECOND', () => {
    expect(dateTime.SECOND('1/1/1900')).to.equal(0)
    expect(dateTime.SECOND('1/1/1900 1:00:01')).to.equal(1)
    expect(dateTime.SECOND('a')).to.equal(error.value)
  })

  it('TIME', () => {
    expect(dateTime.TIME(0, 0, 0)).to.equal(0)
    expect(dateTime.TIME(1, 1, 1)).to.approximately(0.04237268518518519, 1e-9)
    expect(dateTime.TIME(-1, -1, -1)).to.equal(error.num)
    expect(dateTime.TIME('invalid')).to.equal(error.value)
    expect(dateTime.TIME(27, 0, 0)).to.equal(0.125)
    expect(dateTime.TIME(0, 32768, 0)).to.equal(error.num)
  })

  it('TIMEVALUE', () => {
    expect(dateTime.TIMEVALUE('1/1/1900 00:00:00')).to.equal(0)
    expect(dateTime.TIMEVALUE('1/1/1900 12:00:00')).to.approximately(0.5, 1e-9)
    expect(dateTime.TIMEVALUE('a')).to.equal(error.value)
  })

  it('WEEKDAY', () => {
    expect(dateTime.WEEKDAY('1/1/1901')).to.equal(3)
    expect(dateTime.WEEKDAY('1/1/1901', 2)).to.equal(2)
    expect(dateTime.WEEKDAY('a')).to.equal(error.value)
    expect(dateTime.WEEKDAY(1, 3)).to.equal(6)
    expect(dateTime.WEEKDAY(1, 16)).to.equal(2)
    expect(dateTime.WEEKDAY(1, 4)).to.equal(error.num)
  })

  it('WEEKNUM', () => {
    expect(dateTime.WEEKNUM('1/1/1900')).to.equal(1)
    expect(dateTime.WEEKNUM('2/1/1900')).to.equal(5)
    expect(dateTime.WEEKNUM('2/1/1909', 2)).to.equal(6)
    expect(dateTime.WEEKNUM('1/1/1901', 21)).to.equal(1)
    expect(dateTime.WEEKNUM('a')).to.equal(error.value)
    expect(dateTime.WEEKNUM(43831, true)).to.equal(error.value)
    expect(dateTime.WEEKNUM(43831, 3)).to.equal(error.num)
  })

  it('WORKDAY', () => {
    expect(dateTime.WORKDAY('1/1/1900', 1)).to.equal(2)
    expect(dateTime.WORKDAY('2/28/1900', 1)).to.equal(60)
    expect(dateTime.WORKDAY('2/28/1900', -1)).to.equal(58)
    expect(dateTime.WORKDAY('1/1/1900', 7)).to.equal(10)
    expect(dateTime.WORKDAY('1/18/1900', -7)).to.equal(9)
    expect(dateTime.WORKDAY('1/1/1900', 2, '1/2/1900')).to.equal(4)
    expect(dateTime.WORKDAY('3/5/1900', -1, '3/2/1900')).to.equal(61)
    expect(dateTime.WORKDAY('a', 1, '1/2/1900')).to.equal(error.value)
    expect(dateTime.WORKDAY('1/1/1900', 'a')).to.equal(error.value)
    expect(dateTime.WORKDAY('1/1/1900', 1, 'a')).to.equal(error.value)
    expect(dateTime.WORKDAY('2023-05-05', -10, ['2023-04-29', '2023-04-30', '2023-05-01'])).to.equal(
      dateTime.DATE(2023, 4, 20)
    )
    expect(dateTime.WORKDAY('1/1/1900', -1)).to.equal(error.num)
    expect(dateTime.WORKDAY(43831, -0.5)).to.equal(43830)
    expect(dateTime.WORKDAY(39722, 151, [[39778, 39786, 39834]])).to.equal(39938)
    expect(dateTime.WORKDAY(1, 2000000)).to.equal(2799999)
  })

  it('WORKDAY.INTL', () => {
    expect(dateTime.WORKDAY.INTL('1/1/1900', 1)).to.equal(2)
    expect(dateTime.WORKDAY.INTL('1/1/1905', 1, 2)).to.equal(dateTime.DATE(1905, 1, 3))
    expect(dateTime.WORKDAY.INTL('1/1/1900', 1, 'a')).to.equal(error.value)
    expect(dateTime.WORKDAY.INTL(43831, 1, '1111111')).to.equal(error.value)
    expect(dateTime.WORKDAY.INTL(43831, 5, '1111110')).to.equal(43863)
    expect(dateTime.WORKDAY.INTL(2958465, 5, 1)).to.equal(error.num)
  })

  it('takes holidays without changing them', () => {
    const holidays = [['1/1/2014'], ['1/2/2014'], [null]]

    expect(dateTime.NETWORKDAYS('12/4/2013', '1/4/2014', holidays)).to.equal(21)
    expect(dateTime.WORKDAY('12/31/2013', 1, holidays)).to.equal(dateTime.DATE(2014, 1, 3))
    expect(holidays).to.deep.equal([['1/1/2014'], ['1/2/2014'], [null]])
  })

  it('YEAR', () => {
    expect(dateTime.YEAR('1/1/1900')).to.equal(1900)
    expect(dateTime.YEAR('a')).to.equal(error.value)
  })

  it('YEARFRAC', () => {
    expect(dateTime.YEARFRAC('1/1/1900', '1/2/1900')).to.approximately(0.002777777777777778, 1e-3)
    expect(dateTime.YEARFRAC('1/31/1900', '3/31/1900', 0)).to.approximately(0.16666666666666666, 1e-3)
    expect(dateTime.YEARFRAC('1/31/1900', '2/1/1900', 0)).to.approximately(0.002777777777777778, 1e-3)
    expect(dateTime.YEARFRAC('1/30/1900', '3/31/1900', 0)).to.approximately(0.16666666666666666, 1e-3)

    expect(dateTime.YEARFRAC('1/1/1900', '1/2/1900', 1)).to.approximately(0.0027397260273972603, 1e-3)
    expect(dateTime.YEARFRAC('1/1/1904', '1/1/1905', 1)).to.equal(1)
    expect(dateTime.YEARFRAC('5/1/1903', '5/1/1904', 1)).to.equal(1)
    expect(dateTime.YEARFRAC('1/1/1904', '1/2/1904', 1)).to.approximately(0.00273224043715847, 1e-3)

    expect(dateTime.YEARFRAC('1/1/1900', '1/2/1900', 2)).to.approximately(0.002777777777777778, 1e-3)
    expect(dateTime.YEARFRAC('1/1/1900', '1/2/1900', 3)).to.approximately(0.0027397260273972603, 1e-3)
    expect(dateTime.YEARFRAC('1/1/1900', '1/2/1900', 4)).to.approximately(0.002777777777777778, 1e-3)
    expect(dateTime.YEARFRAC('a', '1/2/1900')).to.equal(error.value)
    expect(dateTime.YEARFRAC('1/1/1900', 'a')).to.equal(error.value)
  })

  // Excel converts all arguments before it looks at their range, as recorded for SEQUENCE(0,1,#N/A)
  it('DATE reads its arguments before the year is checked', () => {
    expect(dateTime.DATE(-1, 'x', 1)).to.equal(error.value)
    expect(dateTime.DATE(10000, 1, error.na)).to.equal(error.na)
    expect(dateTime.DATE(-1, 1, 1)).to.equal(error.num)
  })

  // recorded in Excel for holidays that are a range of two areas, which is #VALUE!
  it('WORKDAY.INTL reports holidays that are an error before a wrong weekend', () => {
    expect(dateTime.WORKDAY.INTL(43831, 5, 99, error.value)).to.equal(error.value)
    expect(dateTime.WORKDAY.INTL(43831, 0, 99, error.value)).to.equal(43831)
    expect(dateTime.WORKDAY.INTL(error.na, 5, 99, error.value)).to.equal(error.na)
  })
})
