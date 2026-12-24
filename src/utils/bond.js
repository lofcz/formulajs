import * as error from './error.js'
import { addMonths, days30E, days30US, endOfMonth, isEndOfFebruary, isEndOfMonth, yearFraction } from './day-count.js'
import { dateFromSerial, serialFromDate } from './serial.js'

// Coupon schedules and accrued interest of bonds. Dates are serial numbers, `frequency` is the number of
// coupons per year and `basis` the day count basis from 0 to 4; the caller has checked them.

const toSerial = ([year, month, day]) => serialFromDate(year, month, day)

/** Days between two dates under a day count basis. */
function daysBetween(from, to, basis) {
  if (basis === 0) {
    return days30US(from, to)
  }

  return basis === 4 ? days30E(from, to) : toSerial(to) - toSerial(from)
}

/** Days of a coupon period where they do not depend on its dates. */
function nominalDays(frequency, basis) {
  return (basis === 3 ? 365 : 360) / frequency
}

/**
 * Coupon schedule around the settlement date. Coupons are paid every 12 / frequency months counted back from
 * maturity, at the end of the month when the bond matures at the end of one.
 */
export function couponSchedule(settlement, maturity, frequency, basis) {
  const settled = dateFromSerial(settlement)
  const matures = dateFromSerial(maturity)
  const step = 12 / frequency
  const paysAtMonthEnd = isEndOfMonth(matures)

  const couponDate = (coupons) => {
    if (coupons === 0) {
      return matures
    }

    const date = addMonths(matures, -coupons * step)

    return paysAtMonthEnd ? endOfMonth(date) : date
  }

  // Coupons left: count the months first, then correct the count by the days
  let count = Math.max(1, Math.floor((12 * (matures[0] - settled[0]) + matures[1] - settled[1]) / step))

  while (toSerial(couponDate(count)) > settlement) {
    count++
  }

  while (toSerial(couponDate(count - 1)) <= settlement) {
    count--
  }

  const previousDate = couponDate(count)
  const nextDate = couponDate(count - 1)
  // Excel has no dates before 1900
  const previous = previousDate[0] >= 1900 ? toSerial(previousDate) : 0
  const next = toSerial(nextDate)
  const from = dateFromSerial(previous)

  let accruedDays = settlement - previous
  let daysToNext = next - settlement

  if (basis === 0) {
    // A next coupon on the 31st or at the end of February counts as the 30th
    const isThirtieth = nextDate[2] === 31 || isEndOfFebruary(nextDate)
    accruedDays = days30US(from, settled)
    daysToNext = days30US(from, isThirtieth ? [nextDate[0], nextDate[1], 30] : nextDate) - accruedDays
  } else if (basis === 4) {
    accruedDays = days30E(from, settled)
    daysToNext = days30E(settled, nextDate)
  }

  return {
    settlement,
    maturity,
    frequency,
    basis,
    count,
    previous,
    next,
    accruedDays,
    daysToNext,
    periodDays: basis === 1 ? next - previous : nominalDays(frequency, basis)
  }
}

/**
 * Days of the coupon period of the settlement for COUPDAYS and the actual/actual basis. Excel does not subtract
 * COUPPCD from COUPNCD there: it walks back from maturity date by date, so a day limited by a short month stays
 * limited, and then steps between ends of months whatever the maturity was.
 */
export function actualPeriodDays({ settlement, maturity, frequency }) {
  const step = 12 / frequency
  const settled = dateFromSerial(settlement)
  const isAfterSettlement = (date) => (date[0] - settled[0] || date[1] - settled[1] || date[2] - settled[2]) > 0
  let next = dateFromSerial(maturity)
  let previous = addMonths(next, -step)

  while (isAfterSettlement(previous)) {
    next = previous
    previous = addMonths(next, -step)
  }

  const before = (date) => (isEndOfMonth(date) ? endOfMonth(addMonths(date, -step)) : addMonths(date, -step))
  previous = before(next)

  while (isAfterSettlement(previous)) {
    next = previous
    previous = before(next)
  }

  const days = toSerial(next) - toSerial(previous)

  // Before 1900 there is no 29 February 1900 to count
  return previous[0] < 1900 && toSerial(next) > 60 ? days - 1 : days
}

/** Coupon schedule of a priced bond, which needs a coupon date before the settlement. */
export function pricedSchedule(settlement, maturity, frequency, basis) {
  if (settlement >= maturity) {
    return error.num
  }

  const schedule = couponSchedule(settlement, maturity, frequency, basis)

  if (schedule.previous < 1) {
    return error.num
  }

  const accrued = schedule.accruedDays / schedule.periodDays

  // The pricing formulas take the days to the next coupon as those of the period less the days passed
  return { ...schedule, accrued, toNext: (schedule.periodDays - schedule.accruedDays) / schedule.periodDays }
}

/** Present value of the payments left, and its slope by the yield. */
export function discountedPayments({ count, frequency, toNext }, payment, yld, redemption) {
  const base = 1 + yld / frequency
  let value = 0
  let slope = 0

  for (let k = 0; k <= count; k++) {
    const periods = toNext + (k === count ? count - 1 : k)
    const present = (k === count ? redemption : payment) / Math.pow(base, periods)
    value += present
    slope -= (periods * present) / (base * frequency)
  }

  return { value, slope }
}

/** Growth of an amount up to the maturity, beyond which there is nothing to discount by when it is infinite. */
export function growthToMaturity({ count, frequency, toNext }, yld) {
  return Math.pow(1 + yld / frequency, count - 1 + toNext)
}

/** Yield of a bond with one coupon left: simple interest up to maturity. */
export function lastCouponYield(schedule, rate, price, redemption) {
  const { settlement, maturity, frequency, basis, accruedDays } = schedule
  const is30 = basis === 0 || basis === 4
  const period = is30 ? 360 / frequency : schedule.next - schedule.previous
  const left = daysBetween(dateFromSerial(settlement), dateFromSerial(maturity), basis)

  if (left === 0) {
    return 0
  }

  const payment = rate / frequency
  const cost = price / 100 + (accruedDays / period) * payment

  return ((redemption / 100 + payment - cost) / cost) * ((frequency * period) / left)
}

/** The yield at which the payments left are worth `target`. */
export function yieldOfPayments(schedule, rate, target, redemption) {
  const { frequency } = schedule
  const payment = (100 * rate) / frequency
  const at = (yld) => discountedPayments(schedule, payment, yld, redemption)
  let yld = rate

  for (let i = 0; i < 50 && yld > -frequency; i++) {
    const { value, slope } = at(yld)
    const next = yld - (value - target) / slope

    if (!Number.isFinite(next)) {
      break
    }

    if (Math.abs(next - yld) <= 1e-15 * Math.max(1, Math.abs(next))) {
      return next
    }

    yld = next
  }

  // Far from par Newton's method can leave the range. The value falls with the yield, so halve a bracket.
  let low = -frequency
  let high = 1

  while (at(high).value > target) {
    low = high
    high *= 2

    if (high === Infinity) {
      return error.num
    }
  }

  let middle = low + (high - low) / 2

  while (middle > low && middle < high) {
    if (at(middle).value <= target) {
      high = middle
    } else {
      low = middle
    }

    middle = low + (high - low) / 2
  }

  return middle
}

/**
 * Coupon periods accrued by ACCRINT up to the settlement, from the issue or from the coupon date before it. The
 * coupon dates step from the first interest date, each from the one next to it, so a day limited by a short month
 * stays limited.
 */
export function accruedPeriods(issue, firstInterest, settlement, frequency, basis, isFromIssue) {
  if (issue <= 0 || firstInterest <= 0) {
    return error.num
  }

  const step = 12 / frequency
  const firstDate = dateFromSerial(firstInterest)
  const paysAtMonthEnd = firstInterest === 59 || (firstInterest !== 60 && isEndOfMonth(firstDate))

  const move = (date, direction) => {
    const moved = addMonths(date, direction * step)

    return paysAtMonthEnd ? endOfMonth(moved) : moved
  }

  const issueDate = dateFromSerial(issue)
  const beforeFirst = move(firstDate, -1)
  let start = beforeFirst

  if (isFromIssue && settlement > firstInterest) {
    start = firstDate

    for (let next = move(start, 1); toSerial(next) < settlement; next = move(next, 1)) {
      start = next
    }
  }

  if (toSerial(start) < 1) {
    return error.num
  }

  const period = basis === 1 ? firstInterest - Math.max(toSerial(beforeFirst), 0) : nominalDays(frequency, basis)
  const accruedFrom = toSerial(start) < issue ? issueDate : start
  let periods = daysBetween(accruedFrom, dateFromSerial(settlement), basis) / period

  while (toSerial(start) > issue) {
    const end = start
    start = move(end, -1)

    if (toSerial(start) < 1) {
      return 0
    }

    if (toSerial(start) >= issue) {
      periods += isFromIssue ? 1 : 0
      continue
    }

    let length = 365 / frequency

    if (basis === 1) {
      length = toSerial(end) - toSerial(start)
    } else if (basis === 4) {
      length = days30E(start, end)
    } else if (basis !== 3) {
      const thirtieth = (date) => (date[2] === 31 || isEndOfFebruary(date) ? [date[0], date[1], 30] : date)
      length = days30E(thirtieth(start), thirtieth(end))
    }

    periods += daysBetween(issueDate, end, basis) / length
  }

  return periods
}

/** Date some coupon periods after a serial number, as a serial number. */
function couponAfter(serial, frequency, coupons, isAtMonthEnd) {
  const date = addMonths(dateFromSerial(serial), (12 / frequency) * coupons)

  return toSerial(isAtMonthEnd ? endOfMonth(date) : date)
}

const isMonthEnd = (serial) => isEndOfMonth(dateFromSerial(serial))

/** Days of an odd period: from the last day of February the 31st is the 30th as well. */
function oddDays(from, to, basis) {
  const start = dateFromSerial(from)
  const end = dateFromSerial(to)

  if (basis === 0 && isEndOfFebruary(start) && end[2] === 31) {
    end[2] = 30
  }

  return daysBetween(start, end, basis)
}

/**
 * Days of [from, to] as a fraction of the quasi-coupon period [start, end] of `length` days; a whole period is 1
 * whatever its days add up to.
 */
function shareOfPeriod(from, to, start, end, length, basis) {
  const first = Math.max(from, start)
  const last = Math.min(to, end)

  if (last <= first) {
    return 0
  }

  return first === start && last === end ? 1 : oddDays(first, last, basis) / length
}

/** Schedule of a bond with an odd first period, in coupon periods. */
export function oddFirstSchedule(settlement, maturity, issue, firstCoupon, frequency, basis) {
  if (!(maturity > firstCoupon && firstCoupon > settlement && settlement > issue)) {
    return error.num
  }

  // Regular coupons are counted back from maturity, and the first coupon has to be one of their dates
  const maturesAtMonthEnd = isMonthEnd(maturity)
  let count = 0
  let date = maturity

  while (date > firstCoupon) {
    count++
    date = couponAfter(maturity, frequency, -count, maturesAtMonthEnd)
  }

  if (date !== firstCoupon) {
    return error.num
  }

  const lengthOf = (start, end) => (basis === 1 ? end - start : nominalDays(frequency, basis))
  const paysAtMonthEnd = isMonthEnd(firstCoupon)
  const regularStart = couponAfter(firstCoupon, frequency, -1, paysAtMonthEnd)
  const isShort = regularStart <= issue
  let coupon = 0
  let accrued = 0

  if (isShort) {
    const length = lengthOf(regularStart, firstCoupon)
    coupon = oddDays(issue, firstCoupon, basis) / length
    accrued = oddDays(issue, settlement, basis) / length
  } else {
    // Quasi-coupon periods covering the long first period. Each starts from the date after it, so a day lost to a
    // short month stays lost.
    for (let end = firstCoupon; end > issue;) {
      const start = couponAfter(end, frequency, -1, false)
      const length = lengthOf(start, end)
      coupon += shareOfPeriod(issue, firstCoupon, start, end, length, basis)
      accrued += shareOfPeriod(issue, settlement, start, end, length, basis)
      end = start
    }
  }

  // From settlement to the first coupon: whole periods and the rest of one
  let whole = 0
  let end = firstCoupon
  let start = regularStart

  while (start > settlement) {
    whole++
    end = start
    start = couponAfter(firstCoupon, frequency, -whole - 1, paysAtMonthEnd)
  }

  const length = lengthOf(start, end)
  const is30 = basis === 0 || basis === 4
  const rest = (is30 ? length - oddDays(start, settlement, basis) : end - settlement) / length

  // Excel counts one period more to a first coupon at the end of a month when the settlement is neither at one nor
  // in the days a shorter month cut off
  const isInCutDays = whole > 0 && settlement >= couponAfter(firstCoupon, frequency, -whole, false)

  if (!isShort && paysAtMonthEnd && maturesAtMonthEnd && !isMonthEnd(settlement) && !isInCutDays) {
    whole++
  }

  return { frequency, count, coupon, accrued, toFirst: whole + rest }
}

export function oddFirstPrice({ frequency, count, coupon, accrued, toFirst }, rate, yld, redemption) {
  const payment = (100 * rate) / frequency
  const base = 1 + yld / frequency
  let price = (payment * coupon) / Math.pow(base, toFirst)

  for (let k = 1; k <= count; k++) {
    price += payment / Math.pow(base, toFirst + k)
  }

  return price + redemption / Math.pow(base, toFirst + count) - payment * accrued
}

/** Coupon, accrued interest and time to maturity of a bond with an odd last period, in coupon periods. */
export function oddLastSchedule(settlement, maturity, lastInterest, frequency, basis) {
  if (!(maturity > settlement && settlement > lastInterest)) {
    return error.num
  }

  let coupon = 0
  let accrued = 0
  let left = 0

  for (let start = lastInterest; start < maturity;) {
    const end = couponAfter(start, frequency, 1, false)
    // Excel uses the actual days for the bases 2 and 3 as well
    const length = basis === 0 || basis === 4 ? 360 / frequency : end - start
    coupon += shareOfPeriod(lastInterest, maturity, start, end, length, basis)
    accrued += shareOfPeriod(lastInterest, settlement, start, end, length, basis)
    left += shareOfPeriod(settlement, maturity, start, end, length, basis)
    start = end
  }

  return { coupon, accrued, left }
}

/** Year fractions of a security that pays its interest at maturity. */
export function maturityFractions(settlement, maturity, issue, basis) {
  const toSettlement = yearFraction(issue, settlement, basis)

  if (basis !== 1) {
    const toMaturity = yearFraction(issue, maturity, basis)

    return { toSettlement, toMaturity, left: toMaturity - toSettlement }
  }

  // The actual/actual basis counts all of them in years of issue to settlement
  const day = toSettlement / (settlement - issue)

  return { toSettlement, toMaturity: day * (maturity - issue), left: day * (maturity - settlement) }
}
