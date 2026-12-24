import { dateFromSerial } from './serial.js'

// Day counting between dates given as [year, month, day]. February 1900 has 28 days here: only the serial
// number 60 itself is a 29 February.

function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function isLeapYear(year) {
  return daysInMonth(year, 2) === 29
}

/** Whole months later, or earlier, the day limited to the length of the month. */
export function addMonths([year, month, day], months) {
  const target = month + months - 1
  const targetYear = year + Math.floor(target / 12)
  const targetMonth = (((target % 12) + 12) % 12) + 1

  return [targetYear, targetMonth, Math.min(day, daysInMonth(targetYear, targetMonth))]
}

export function endOfMonth([year, month]) {
  return [year, month, daysInMonth(year, month)]
}

export function isEndOfMonth([year, month, day]) {
  return day === (year === 1900 && month === 2 ? 29 : daysInMonth(year, month))
}

export function isEndOfFebruary([year, month, day]) {
  return month === 2 && day === daysInMonth(year, 2)
}

/** European 30/360 method. */
export function days30E(start, end) {
  return 360 * (end[0] - start[0]) + 30 * (end[1] - start[1]) + Math.min(end[2], 30) - Math.min(start[2], 30)
}

/** US 30/360 method of YEARFRAC and the bond functions, which differs from DAYS360 at the end of a month. */
export function days30US(start, end) {
  let startDay = start[2]
  let endDay = end[2]

  if (startDay >= 30) {
    startDay = 30
    endDay = Math.min(endDay, 30)
  } else if (isEndOfFebruary(start)) {
    startDay = 30
    endDay = isEndOfFebruary(end) ? 30 : endDay
  }

  return 360 * (end[0] - start[0]) + 30 * (end[1] - start[1]) + endDay - startDay
}

/** Length of the year for the actual/actual method. */
function actualYearLength(start, end) {
  const [startYear, startMonth, startDay] = start
  const [endYear, endMonth, endDay] = end
  const isWithinYear =
    startYear === endYear ||
    (endYear === startYear + 1 && (startMonth > endMonth || (startMonth === endMonth && startDay >= endDay)))

  if (isWithinYear) {
    const hasLeapDay =
      (isLeapYear(startYear) && startMonth <= 2) ||
      (isLeapYear(endYear) && endMonth >= 3) ||
      (endMonth === 2 && endDay === 29)

    return hasLeapDay ? 366 : 365
  }

  const leapYears = (year) => Math.floor(year / 4) - Math.floor(year / 100) + Math.floor(year / 400)
  const years = endYear - startYear + 1

  return (years * 365 + leapYears(endYear) - leapYears(startYear - 1)) / years
}

/** Fraction of a year between two serial numbers in any order, for the day count bases 0 to 4. */
export function yearFraction(start, end, basis) {
  const first = Math.min(start, end)
  const last = Math.max(start, end)
  const from = dateFromSerial(first)
  const to = dateFromSerial(last)

  switch (basis) {
    case 0:
      return days30US(from, to) / 360
    case 1:
      return (last - first) / actualYearLength(from, to)
    case 2:
      return (last - first) / 360
    case 3:
      return (last - first) / 365
    default:
      return days30E(from, to) / 360
  }
}
