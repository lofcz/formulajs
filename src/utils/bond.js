import * as error from './error.js'
import { addMonths, days30E, days30US, endOfMonth, isEndOfFebruary, isEndOfMonth, yearFraction } from './day-count.js'
import { MAX_SERIAL, dateFromSerial, serialFromDate } from './serial.js'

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

/**
 * The yield at which a bond has a price, by the steps found from the values recorded from Excel: from an estimate for
 * the mean of price and redemption, at most 100 steps of Newton's method with the slope of a bond with regular
 * coupons. Excel answers with the last step when they do not settle, and #NUM! when they do so on the last one.
 */
export function yieldOfPrice(priceAt, schedule, rate, price, redemption) {
  const { settlement, maturity, frequency, basis, count, periodDays, next, daysToNext } = schedule
  const left = basis === 0 ? days30US(dateFromSerial(settlement), dateFromSerial(next)) : daysToNext
  const toNext = left / periodDays
  const fraction = yearFraction(settlement, maturity, basis)
  const years = fraction < 1 ? fraction : (count - 1 + toNext) / frequency
  const gain = redemption - price
  const payment = (100 * rate) / frequency
  let yld = (100 * rate + gain / years) / (price + gain * (0.5 - 0.25 / years))
  let excess = priceAt(yld) - price

  for (let step = 1; step <= 100; step++) {
    const before = excess

    yld -= excess / discountedPayments({ count, frequency, toNext }, payment, yld, redemption).slope
    excess = priceAt(yld) - price

    if (!(yld > -frequency) || !Number.isFinite(excess)) {
      return error.num
    }

    if (Math.abs(excess - before) < 1e-10 * price) {
      return step === 100 ? error.num : yld
    }
  }

  return yld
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

/**
 * Schedule of a bond with an odd first period, in coupon periods. As in oddLastSchedule, the day counts and the dates
 * a sum starts from are those of the values recorded from Excel.
 */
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

  const step = 12 / frequency
  const settled = dateFromSerial(settlement)
  const issued = dateFromSerial(issue)
  const first = dateFromSerial(firstCoupon)
  const paysAtMonthEnd = isMonthEnd(firstCoupon)
  const quasiCoupon = (periods) => couponAfter(firstCoupon, frequency, -periods, paysAtMonthEnd)
  const days = (from, to) => daysBetween(from, to, basis)
  const regular = basis === 1 ? firstCoupon - quasiCoupon(1) : nominalDays(frequency, basis)
  const firstDays = days(issued, first)

  // It is the count of days that tells a short period from a long one. A period of exactly one coupon is not odd.
  if (firstDays === regular) {
    return error.num
  }

  if (firstDays < regular) {
    return {
      frequency,
      count: couponSchedule(settlement, maturity, frequency, basis).count - 1,
      coupon: firstDays / regular,
      accrued: days(issued, settled) / regular,
      toFirst: days(settled, first) / regular
    }
  }

  // Quasi-coupon periods covering the long first period. Each ends a period before the last one, so a day lost to a
  // short month stays lost, but their number is that of the periods without such a loss.
  let coupon = 0
  let accrued = 0
  let end = first

  for (let periods = 1; ; periods++) {
    const isFirst = quasiCoupon(periods) <= issue

    if (quasiCoupon(periods) < 1) {
      return error.num
    }

    const start = addMonths(end, -step)
    const isIssuedWithin = issue > toSerial(start)
    const from = isIssuedWithin ? issued : start
    const length = basis === 1 ? days(start, end) : regular

    if (toSerial(from) < toSerial(end)) {
      coupon += isFirst ? days(from, end) / length : 1
    }

    if (settlement > toSerial(from) && toSerial(from) < toSerial(end)) {
      accrued += days(from, settlement < toSerial(end) ? settled : end) / length
    }

    if (isFirst) {
      break
    }

    end = start
  }

  // From settlement to the first coupon: whole periods and the rest of one
  let whole = 0

  while (quasiCoupon(whole + 1) > settlement) {
    whole++
  }

  const start = quasiCoupon(whole + 1)
  const length = basis === 1 ? quasiCoupon(whole) - start : regular
  const is30 = basis === 0 || basis === 4
  const rest = is30 ? length - days(dateFromSerial(start), settled) : quasiCoupon(whole) - settlement

  // Excel counts one period more to a first coupon at the end of a month, unless the settlement is at one as well or
  // the months between them make whole periods
  const months = (first[0] - settled[0]) * 12 + first[1] - settled[1]

  if (paysAtMonthEnd && !isMonthEnd(settlement) && (months === 0 || months % step !== 0)) {
    whole++
  }

  return { frequency, count, coupon, accrued, toFirst: whole + rest / length }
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

/** Days between two ends of a 30/360 period: the last day of February is the 30th as well. */
function thirtiethDays(from, to) {
  const thirtieth = (date) => (isEndOfFebruary(date) ? [date[0], date[1], 30] : date)

  return days30E(thirtieth(from), thirtieth(to))
}

/**
 * Coupon, accrued interest and time to maturity of a bond with an odd last period, in coupon periods. The rules of
 * the day counts are those of the values recorded from Excel, which counts the 30/360 days of the interest, of the
 * accrued interest and of the time left in three ways.
 */
export function oddLastSchedule(settlement, maturity, lastInterest, frequency, basis) {
  if (!(maturity > settlement && settlement > lastInterest)) {
    return error.num
  }

  // Coupon dates back from maturity to the last interest date have to be dates of Excel
  for (let date = maturity, count = 1; date > lastInterest; count++) {
    date = couponAfter(maturity, frequency, -count, false)

    if (date < 1) {
      return error.num
    }
  }

  const isAtMonthEnd = lastInterest === 59 || isMonthEnd(lastInterest)
  const settled = dateFromSerial(settlement)
  let coupon = 0
  let accrued = 0
  let left = 0
  let start = lastInterest

  for (;;) {
    const end = couponAfter(start, frequency, 1, false)

    if (end > MAX_SERIAL) {
      return error.num
    }

    // An end of a month that is reached there closes the last period, whatever day the short months have left
    const isLast = (isAtMonthEnd ? toSerial(endOfMonth(dateFromSerial(end))) : end) >= maturity
    const from = dateFromSerial(start)
    const to = dateFromSerial(end)
    const until = dateFromSerial(Math.min(end, maturity))
    const isPassed = settlement > end
    let couponDays = daysBetween
    let otherDays = daysBetween

    // Excel uses the actual days for the bases 2 and 3 as well
    if (basis === 0) {
      couponDays = thirtiethDays
      otherDays = days30US
    } else if (basis === 4) {
      couponDays = days30E
      otherDays = days30E
    }

    const length = couponDays(from, to, 1)
    coupon += isLast ? couponDays(from, dateFromSerial(maturity), 1) / length : 1

    if (settlement > start) {
      accrued += isPassed ? 1 : otherDays(from, settled, 1) / length
    }

    if (!isPassed) {
      left += otherDays(settlement > start ? settled : from, until, 1) / length
    }

    if (isLast) {
      return { coupon, accrued, left }
    }

    start = end
  }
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
