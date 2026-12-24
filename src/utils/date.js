import { serialFromLocalDate } from './convert.js'
import { dateFromSerial } from './serial.js'

// Conversion between the serial numbers of Excel and the Date objects of JavaScript, by the local calendar and clock

/** Serial number of a Date, its time as the fraction. */
export const dateToSerial = serialFromLocalDate

/** Date of a serial number, to the millisecond. Serial number 60, the February 29, 1900 of Excel, is March 1. */
export function serialToDate(serial) {
  const days = Math.floor(serial)
  const [year, month, day] = dateFromSerial(days)

  return new Date(year, month - 1, day, 0, 0, 0, Math.round((serial - days) * 86400000))
}
