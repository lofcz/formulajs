import * as error from './error.js'
import { toNumber } from './convert.js'

// Serial numbers of the 1900 date system: 1 is 1900-01-01 and 60 is 1900-02-29, a day Excel counts although
// 1900 was no leap year. Calendar arithmetic on them needs no Date object and no time zone.

export const MAX_SERIAL = 2958465 // 9999-12-31

export function daysInMonth(year, month) {
  const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 || year === 1900

  return [31, isLeapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]
}

/** Serial number of a date; months and days beyond their range roll over. */
export function serialFromDate(year, month, day) {
  const days = Date.UTC(2000, (year - 2000) * 12 + month - 1, 1) / 86400000 + 25569
  const first = days <= 60 ? days - 1 : days

  return first + day - 1
}

/** [year, month, day] of a serial number. */
export function dateFromSerial(serial) {
  if (serial === 0) {
    return [1900, 1, 0]
  }

  if (serial === 60) {
    return [1900, 2, 29]
  }

  const date = new Date(((serial < 60 ? serial + 1 : serial) - 25569) * 86400000)

  return [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()]
}

export function isLastDayOfMonth(serial) {
  const [year, month, day] = dateFromSerial(serial)

  return day === daysInMonth(year, month)
}

/** The serial number, or #NUM! when it is outside the calendar. */
export function checkSerial(serial) {
  return serial < 0 || serial >= MAX_SERIAL + 1 ? error.num : serial
}

/** Serial number of the day a date argument stands for: a number, a Date or a text. */
export function toDay(value) {
  const serial = toNumber(value)

  return serial instanceof Error ? serial : checkSerial(Math.floor(serial))
}

/** The same without logical values, as the functions of the Analysis ToolPak take a date. */
export function parseSerial(value) {
  return typeof value === 'boolean' ? error.value : toDay(value)
}

/** The same with #N/A for an argument written empty. */
export function toStrictDay(value) {
  return value === undefined ? error.na : parseSerial(value)
}
