import * as error from './utils/error.js'
import * as utils from './utils/common.js'
import { serialFromLocalDate, toNumber, toStrictNumber } from './utils/convert.js'
import { parseDateTimeText } from './utils/date-text.js'
import { addMonths, days30E, endOfMonth, isEndOfMonth, yearFraction } from './utils/day-count.js'
import { MAX_SERIAL, dateFromSerial, serialFromDate } from './utils/serial.js'

// First day of the week (0 = Sunday) by the return_type of WEEKDAY and WEEKNUM
const WEEK_STARTS = { 1: 0, 2: 1, 11: 1, 12: 2, 13: 3, 14: 4, 15: 5, 16: 6, 17: 0 }

function checkSerial(serial) {
  return serial < 0 || serial >= MAX_SERIAL + 1 ? error.num : serial
}

function toDay(value) {
  const serial = toNumber(value)

  return serial instanceof Error ? serial : checkSerial(Math.floor(serial))
}

function toStrictDay(value) {
  const serial = toStrictNumber(value)

  return serial instanceof Error ? serial : checkSerial(Math.floor(serial))
}

// Seconds since midnight, an exact half second rounded to the even one
function secondsOf(serial) {
  const seconds = (serial - Math.floor(serial)) * 86400
  const rounded = Math.round(seconds)

  return rounded - seconds === 0.5 && rounded % 2 === 1 ? rounded - 1 : rounded
}

// The day of a serial number rounded to the second: 23:59:59.5 is the next day
function toRoundedDay(value) {
  const serial = toNumber(value)

  if (serial instanceof Error) {
    return serial
  }

  return serial < 0 ? error.num : checkSerial(Math.floor(serial) + (secondsOf(serial) === 86400 ? 1 : 0))
}

function toSecondsOfDay(value) {
  const day = toRoundedDay(value)

  return day instanceof Error ? day : secondsOf(toNumber(value)) % 86400
}

// Day of the week, 0 = Sunday; serial number 1 is a Sunday in Excel
function dayOfWeek(serial) {
  return (serial + 6) % 7
}

function isoWeek(day) {
  const thursday = day - ((dayOfWeek(day) + 6) % 7) + 3

  if (thursday < 1) {
    return 52 // the last week of 1899
  }

  return Math.floor((thursday - serialFromDate(dateFromSerial(thursday)[0], 1, 1)) / 7) + 1
}

// Shared implementation of EDATE and EOMONTH; `adjust` takes and returns a [year, month, day]
function moveMonths(start_date, months, adjust) {
  const start = toStrictDay(start_date)
  months = toStrictNumber(months)

  const someError = utils.anyError(start, months)

  if (someError) {
    return someError
  }

  if (Math.abs(months) > 9999 * 12) {
    return error.num
  }

  const [year, month, day] = adjust(addMonths(dateFromSerial(start), Math.trunc(months)))

  return year < 1900 || year > 9999 ? error.num : serialFromDate(year, month, day)
}

// Reads a weekend code or mask as seven flags from Sunday to Saturday; omitted, it is Saturday and Sunday
function parseWeekend(weekend = 1) {
  if (typeof weekend === 'string') {
    // the mask starts on Monday
    return /^[01]{7}$/.test(weekend) ? [...(weekend[6] + weekend.slice(0, 6))].map((flag) => flag === '1') : error.value
  }

  const number = toNumber(weekend)

  if (number instanceof Error) {
    return number
  }

  const code = Math.trunc(number)

  if (code >= 1 && code <= 7) {
    return Array.from({ length: 7 }, (_, day) => day === (code + 5) % 7 || day === code - 1)
  }

  return code >= 11 && code <= 17 ? Array.from({ length: 7 }, (_, day) => day === code - 11) : error.num
}

// Holidays that do not fall on a weekend, each once
function parseHolidays(holidays, isWeekend) {
  const days = new Set()

  for (const holiday of [holidays].flat(Infinity)) {
    if (utils.isDefined(holiday)) {
      const day = toStrictDay(holiday)

      if (day instanceof Error) {
        return day
      }

      if (!isWeekend[dayOfWeek(day)]) {
        days.add(day)
      }
    }
  }

  return days
}

function countWorkdays(start, end, isWeekend, holidays) {
  const holidayDays = parseHolidays(holidays, isWeekend)

  if (holidayDays instanceof Error) {
    return holidayDays
  }

  const first = Math.min(start, end)
  const last = Math.max(start, end)
  const weeks = Math.floor((last - first + 1) / 7)
  let count = weeks * isWeekend.filter((flag) => !flag).length

  for (let day = first + weeks * 7; day <= last; day++) {
    if (!isWeekend[dayOfWeek(day)]) {
      count++
    }
  }

  for (const holiday of holidayDays) {
    if (holiday >= first && holiday <= last) {
      count--
    }
  }

  return start <= end || count === 0 ? count : -count
}

// Shared implementation of WORKDAY and WORKDAY.INTL
function moveWorkdays(start_date, days, weekend, holidays) {
  const start = toStrictDay(start_date)
  days = toStrictNumber(days)

  const someError = utils.anyError(start, days)

  if (someError) {
    return someError
  }

  days = Math.floor(days)

  // Excel looks at the weekend and the holidays only when there is a way to go
  if (days === 0) {
    return start
  }

  if (checkSerial(start + days) instanceof Error) {
    return error.num
  }

  const isWeekend = weekend instanceof Error ? error.num : parseWeekend(weekend)

  if (isWeekend instanceof Error) {
    return isWeekend
  }

  const holidayDays = parseHolidays(holidays, isWeekend)

  if (holidayDays instanceof Error) {
    return holidayDays
  }

  const perWeek = isWeekend.filter((flag) => !flag).length

  if (perWeek === 0) {
    return error.value
  }

  const step = Math.sign(days)
  const ahead = [...holidayDays].filter((day) => (day - start) * step > 0).sort((a, b) => (a - b) * step)
  let passed = 0
  let left = Math.abs(days)
  let day = start

  // whole weeks hold the same number of workdays, less the holidays
  while (left > perWeek) {
    const weeks = Math.floor((left - 1) / perWeek)
    day += step * 7 * weeks
    left -= weeks * perWeek

    if (checkSerial(day) instanceof Error) {
      return error.num
    }

    while (passed < ahead.length && (ahead[passed] - day) * step <= 0) {
      passed++
      left++
    }
  }

  while (left > 0) {
    day += step

    if (checkSerial(day) instanceof Error) {
      return error.num
    }

    if (!isWeekend[dayOfWeek(day)] && !holidayDays.has(day)) {
      left--
    }
  }

  return day
}

/**
 * Returns the serial number of a particular date.
 *
 * Category: Date and time
 *
 * @param {*} year Year
 * @param {*} month Month
 * @param {*} day Day
 * @returns
 */
export function DATE(year, month, day) {
  if (arguments.length < 3) {
    return error.value
  }

  year = toNumber(year)
  month = toNumber(month)
  day = toNumber(day)

  const someError = utils.anyError(year, month, day)

  if (someError) {
    return someError
  }

  year = Math.trunc(year)
  month = Math.floor(month)
  day = Math.floor(day)

  if (year < 0 || year >= 10000 || month < -32767 || month >= 32767) {
    return error.num
  }

  if (year < 1900) {
    year += 1900
  }

  const monthYear = year + Math.floor((month - 1) / 12)

  if (monthYear < 1900 || monthYear > 9999) {
    return error.num
  }

  // Excel takes a day out of its range for the largest one
  return checkSerial(serialFromDate(year, month, day < -32768 || day > 32767 ? 32767 : day))
}

/**
 * Calculates the number of days, months, or years between two dates. This function is useful in formulas where you need to calculate an age.
 *
 * Category: Date and time
 *
 * @param {*} start_date A date that represents the first, or starting date of a given period.
 * @param {*} end_date A date that represents the last, or ending, date of the period.
 * @param {*} unit The type of information that you want returned, where:
 - "Y": The number of complete years in the period.
 - "M": The number of complete months in the period.
 - "D": The number of days in the period.
 - "MD": The difference between the days in start_date and end_date. The months and years of the dates are ignored.
 - "YM": The difference between the months in start_date and end_date. The days and years of the dates are ignored
 - "YD": The difference between the days of start_date and end_date. The years of the dates are ignored.
 * @returns
 */
export function DATEDIF(start_date, end_date, unit) {
  if (arguments.length < 3) {
    return error.value
  }

  const start = toDay(start_date)
  const end = toDay(end_date)
  const someError = utils.anyError(start, end, unit)

  if (someError) {
    return someError
  }

  if (start > end) {
    return error.num
  }

  const [startYear, startMonth, startDay] = dateFromSerial(start)
  const [endYear, endMonth, endDay] = dateFromSerial(end)
  const months = (endYear - startYear) * 12 + endMonth - startMonth - (endDay < startDay ? 1 : 0)

  switch (String(unit).toUpperCase()) {
    case 'Y':
      return Math.floor(months / 12)
    case 'M':
      return months
    case 'D':
      return end - start
    case 'MD':
      return endDay >= startDay ? endDay - startDay : end - serialFromDate(endYear, endMonth - 1, startDay)
    case 'YM':
      return months % 12
    case 'YD': {
      // the end date is moved next to the start date, not the other way around
      const follows = endMonth > startMonth || (endMonth === startMonth && endDay >= startDay)

      return serialFromDate(follows ? startYear : startYear + 1, endMonth, endDay) - start
    }
    default:
      return error.num
  }
}

/**
 * Converts a date in the form of text to a serial number.
 *
 * Category: Date and time
 *
 * @param {*} date_text Text that represents a date in an Excel date format, or a reference to a value that contains text that represents a date in an Excel date format.
 * @returns
 */
export function DATEVALUE(date_text) {
  if (date_text instanceof Error) {
    return date_text
  }

  const parts = typeof date_text === 'string' ? parseDateTimeText(date_text) : undefined

  return parts ? parts[0] : error.value
}

/**
 * Converts a serial number to a day of the month.
 *
 * Category: Date and time
 *
 * @param {*} serial_number The date of the day you are trying to find.
 * @returns
 */
export function DAY(serial_number) {
  const day = arguments.length ? toRoundedDay(serial_number) : error.value

  return day instanceof Error ? day : dateFromSerial(day)[2]
}

/**
 * Returns the number of days between two dates.
 *
 * Category: Date and time
 *
 * @param {*} end_date Start_date and End_date are the two dates between which you want to know the number of days.
 * @param {*} start_date Start_date and End_date are the two dates between which you want to know the number of days.
 * @returns
 */
export function DAYS(end_date, start_date) {
  if (arguments.length < 2) {
    return error.value
  }

  const end = toDay(end_date)
  const start = toDay(start_date)

  return utils.anyError(end, start) || end - start
}

/**
 * Calculates the number of days between two dates based on a 360-day year.
 *
 * Category: Date and time
 *
 * @param {*} start_date A date that represents the start date. If start_date occurs after end_date, the DAYS360 function returns a negative number.
 * @param {*} end_date A date that represents the end date.
 * @param {*} [method] Optional. A logical value that specifies whether to use the U.S. or European method in the calculation.
 * @returns
 */
export function DAYS360(start_date, end_date, method) {
  if (arguments.length < 2) {
    return error.value
  }

  const start = toRoundedDay(start_date)
  const end = toRoundedDay(end_date)
  const isEuropean = utils.isDefined(method) ? utils.parseBool(method) : false
  const someError = utils.anyError(start, end, isEuropean)

  if (someError) {
    return someError
  }

  const from = dateFromSerial(start)
  const to = dateFromSerial(end)

  if (isEuropean) {
    return days30E(from, to)
  }

  const startDay = isEndOfMonth(from) ? 30 : from[2]
  const endDay = to[2] === 31 && startDay === 30 ? 30 : to[2]

  return 360 * (to[0] - from[0]) + 30 * (to[1] - from[1]) + endDay - startDay
}

/**
 * Returns the serial number of the date that is the indicated number of months before or after the start date.
 *
 * Category: Date and time
 *
 * @param {*} start_date A date that represents the start date.
 * @param {*} months The number of months before or after start_date. A positive value for months yields a future date; a negative value yields a past date.
 * @returns
 */
export function EDATE(start_date, months) {
  if (arguments.length < 2) {
    return error.value
  }

  return moveMonths(start_date, months, (date) => date)
}

/**
 * Returns the serial number of the last day of the month before or after a specified number of months.
 *
 * Category: Date and time
 *
 * @param {*} start_date A date that represents the starting date.
 * @param {*} months The number of months before or after start_date. A positive value for months yields a future date; a negative value yields a past date.
 * @returns
 */
export function EOMONTH(start_date, months) {
  if (arguments.length < 2) {
    return error.value
  }

  return moveMonths(start_date, months, endOfMonth)
}

/**
 * Converts a serial number to an hour.
 *
 * Category: Date and time
 *
 * @param {*} serial_number The time that contains the hour you want to find. Times may be entered as text strings within quotation marks (for example, "6:45 PM"), as decimal numbers (for example, 0.78125, which represents 6:45 PM), or as results of other formulas or functions (for example, TIMEVALUE("6:45 PM")).
 * @returns
 */
export function HOUR(serial_number) {
  const seconds = arguments.length ? toSecondsOfDay(serial_number) : error.value

  return seconds instanceof Error ? seconds : Math.floor(seconds / 3600)
}

/**
 * Returns the number of the ISO week number of the year for a given date.
 *
 * Category: Date and time
 *
 * @param {*} date Date is the date-time code used by Excel for date and time calculation.
 * @returns
 */
export function ISOWEEKNUM(date) {
  const day = arguments.length ? toDay(date) : error.value

  return day instanceof Error ? day : isoWeek(day)
}

/**
 * Converts a serial number to a minute.
 *
 * Category: Date and time
 *
 * @param {*} serial_number The time that contains the minute you want to find. Times may be entered as text strings within quotation marks (for example, "6:45 PM"), as decimal numbers (for example, 0.78125, which represents 6:45 PM), or as results of other formulas or functions (for example, TIMEVALUE("6:45 PM")).
 * @returns
 */
export function MINUTE(serial_number) {
  const seconds = arguments.length ? toSecondsOfDay(serial_number) : error.value

  return seconds instanceof Error ? seconds : Math.floor(seconds / 60) % 60
}

/**
 * Converts a serial number to a month.
 *
 * Category: Date and time
 *
 * @param {*} serial_number The date of the month you are trying to find.
 * @returns
 */
export function MONTH(serial_number) {
  const day = arguments.length ? toRoundedDay(serial_number) : error.value

  return day instanceof Error ? day : dateFromSerial(day)[1]
}

/**
 * Returns the number of whole workdays between two dates.
 *
 * Category: Date and time
 *
 * @param {*} start_date A date that represents the start date.
 * @param {*} end_date A date that represents the end date.
 * @param {*} [holidays] Optional. An optional range of one or more dates to exclude from the working calendar, such as state and federal holidays and floating holidays. The list can be either a range of values that contains the dates or an array constant of the serial numbers that represent the dates.
 * @returns
 */
export function NETWORKDAYS(start_date, end_date, holidays) {
  if (arguments.length < 2) {
    return error.value
  }

  const start = toStrictDay(start_date)
  const end = toStrictDay(end_date)

  return utils.anyError(start, end) || countWorkdays(start, end, parseWeekend(), holidays)
}

/**
 * Returns the number of whole workdays between two dates using parameters to indicate which and how many days are weekend days.
 *
 * Category: Date and time
 *
 * @param {*} start_date The date for from which the difference is to be computed. The start_date can be earlier than, the same as, or later than the end_date.
 * @param {*} end_date The date for to which the difference is to be computed.
 * @param {*} [weekend] Optional. Indicates the days of the week that are weekend days and are not included in the number of whole working days between start_date and end_date. Weekend is a weekend number or string that specifies when weekends occur. Weekend number values indicate the following weekend days:
 * @param {*} [holidays] Optional. An optional set of one or more dates that are to be excluded from the working day calendar. holidays shall be a range of values that contain the dates, or an array constant of the serial values that represent those dates. The ordering of dates or serial values in holidays can be arbitrary.
 * @returns
 */
NETWORKDAYS.INTL = function (start_date, end_date, weekend, holidays) {
  if (arguments.length < 2) {
    return error.value
  }

  // Excel reads the weekend before the dates and answers an error given for it with #VALUE!
  const isWeekend = weekend instanceof Error ? error.value : parseWeekend(weekend)

  if (isWeekend instanceof Error) {
    return isWeekend
  }

  const start = toStrictDay(start_date)
  const end = toStrictDay(end_date)

  return utils.anyError(start, end) || countWorkdays(start, end, isWeekend, holidays)
}

/**
 * Returns the serial number of the current date and time.
 *
 * Category: Date and time
 *
 * @returns
 */
export function NOW() {
  return serialFromLocalDate(new Date())
}

/**
 * Converts a serial number to a second.
 *
 * Category: Date and time
 *
 * @param {*} serial_number The time that contains the seconds you want to find. Times may be entered as text strings within quotation marks (for example, "6:45 PM"), as decimal numbers (for example, 0.78125, which represents 6:45 PM), or as results of other formulas or functions (for example, TIMEVALUE("6:45 PM")).
 * @returns
 */
export function SECOND(serial_number) {
  const seconds = arguments.length ? toSecondsOfDay(serial_number) : error.value

  return seconds instanceof Error ? seconds : seconds % 60
}

/**
 * Returns the serial number of a particular time.
 *
 * Category: Date and time
 *
 * @param {*} hour A number from 0 (zero) to 32767 representing the hour. Any value greater than 23 will be divided by 24 and the remainder will be treated as the hour value. For example, TIME(27,0,0) = TIME(3,0,0) = .125 or 3:00 AM.
 * @param {*} minute A number from 0 to 32767 representing the minute. Any value greater than 59 will be converted to hours and minutes. For example, TIME(0,750,0) = TIME(12,30,0) = .520833 or 12:30 PM.
 * @param {*} second A number from 0 to 32767 representing the second. Any value greater than 59 will be converted to hours, minutes, and seconds. For example, TIME(0,0,2000) = TIME(0,33,22) = .023148 or 12:33:20 AM
 * @returns
 */
export function TIME(hour, minute, second) {
  if (arguments.length < 3) {
    return error.value
  }

  const parts = [hour, minute, second].map(toNumber)
  const someError = utils.anyError(...parts)

  if (someError) {
    return someError
  }

  const [hours, minutes, seconds] = parts.map(Math.floor)

  if ([hours, minutes, seconds].some((part) => Math.abs(part) > 32767)) {
    return error.num
  }

  const total = hours * 3600 + minutes * 60 + seconds

  return total < 0 ? error.num : (total % 86400) / 86400
}

/**
 * Converts a time in the form of text to a serial number.
 *
 * Category: Date and time
 *
 * @param {*} time_text A text string that represents a time in any one of the Microsoft Excel time formats; for example, "6:45 PM" and "18:45" text strings within quotation marks that represent time.
 * @returns
 */
export function TIMEVALUE(time_text) {
  if (time_text instanceof Error) {
    return time_text
  }

  const parts = typeof time_text === 'string' ? parseDateTimeText(time_text) : undefined

  return parts ? parts[1] % 1 : error.value
}

/**
 * Returns the serial number of today's date.
 *
 * Category: Date and time
 *
 * @returns
 */
export function TODAY() {
  return Math.floor(serialFromLocalDate(new Date()))
}

/**
 * Converts a serial number to a day of the week.
 *
 * Category: Date and time
 *
 * @param {*} serial_number A sequential number that represents the date of the day you are trying to find.
 * @param {*} [return_type] Optional. A number that determines the type of return value.
 * @returns
 */
export function WEEKDAY(serial_number, return_type) {
  const day = arguments.length ? toRoundedDay(serial_number) : error.value
  const type = return_type === undefined ? 1 : toNumber(return_type)
  const someError = utils.anyError(day, type)

  if (someError) {
    return someError
  }

  const start = WEEK_STARTS[Math.trunc(type)]

  if (Math.trunc(type) === 3) {
    return (dayOfWeek(day) + 6) % 7
  }

  return start === undefined ? error.num : ((dayOfWeek(day) - start + 7) % 7) + 1
}

/**
 * Converts a serial number to a number representing where the week falls numerically with a year.
 *
 * Category: Date and time
 *
 * @param {*} serial_number A date within the week.
 * @param {*} [return_type] Optional. A number that determines on which day the week begins. The default is 1.
 * @returns
 */
export function WEEKNUM(serial_number, return_type) {
  const day = arguments.length ? toStrictDay(serial_number) : error.value
  const type = return_type === undefined ? 1 : toStrictNumber(return_type)
  const someError = utils.anyError(day, type)

  if (someError) {
    return someError
  }

  if (Math.trunc(type) === 21) {
    return isoWeek(day)
  }

  const start = WEEK_STARTS[Math.trunc(type)]

  if (start === undefined) {
    return error.num
  }

  const newYear = serialFromDate(dateFromSerial(day)[0], 1, 1)

  return Math.floor((day - newYear + ((dayOfWeek(newYear) - start + 7) % 7)) / 7) + 1
}

/**
 * Returns the serial number of the date before or after a specified number of workdays.
 *
 * Category: Date and time
 *
 * @param {*} start_date A date that represents the start date.
 * @param {*} days The number of nonweekend and nonholiday days before or after start_date. A positive value for days yields a future date; a negative value yields a past date.
 * @param {*} [holidays] Optional. An optional list of one or more dates to exclude from the working calendar, such as state and federal holidays and floating holidays. The list can be either a range of values that contain the dates or an array constant of the serial numbers that represent the dates.
 * @returns
 */
export function WORKDAY(start_date, days, holidays) {
  if (arguments.length < 2) {
    return error.value
  }

  return moveWorkdays(start_date, days, undefined, holidays)
}

/**
 * Returns the serial number of the date before or after a specified number of workdays using parameters to indicate which and how many days are weekend days.
 *
 * Category: Date and time
 *
 * @param {*} start_date The start date, truncated to integer.
 * @param {*} days The number of workdays before or after the start_date. A positive value yields a future date; a negative value yields a past date; a zero value yields the start_date. Day-offset is truncated to an integer.
 * @param {*} [weekend] Optional. Indicates the days of the week that are weekend days and are not considered working days. Weekend is a weekend number or string that specifies when weekends occur. Weekend number values indicate the following weekend days:
 * @param {*} [holidays] Optional. An optional set of one or more dates that are to be excluded from the working day calendar. Holidays shall be a range of values that contain the dates, or an array constant of the serial values that represent those dates. The ordering of dates or serial values in holidays can be arbitrary.
 * @returns
 */
WORKDAY.INTL = function (start_date, days, weekend, holidays) {
  if (arguments.length < 2) {
    return error.value
  }

  return moveWorkdays(start_date, days, weekend, holidays)
}

/**
 * Converts a serial number to a year.
 *
 * Category: Date and time
 *
 * @param {*} serial_number The date of the year you want to find.
 * @returns
 */
export function YEAR(serial_number) {
  const day = arguments.length ? toRoundedDay(serial_number) : error.value

  return day instanceof Error ? day : dateFromSerial(day)[0]
}

/**
 * Returns the year fraction representing the number of whole days between start_date and end_date.
 *
 * Category: Date and time
 *
 * @param {*} start_date A date that represents the start date.
 * @param {*} end_date A date that represents the end date.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function YEARFRAC(start_date, end_date, basis) {
  if (arguments.length < 2) {
    return error.value
  }

  basis = basis === undefined ? 0 : toStrictNumber(basis)

  if (basis instanceof Error) {
    return basis
  }

  if (basis < 0 || basis >= 5) {
    return error.num
  }

  const first = toStrictDay(start_date)
  const second = toStrictDay(end_date)

  return utils.anyError(first, second) || yearFraction(first, second, Math.trunc(basis))
}
