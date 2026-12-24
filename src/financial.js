import * as error from './utils/error.js'
import * as utils from './utils/common.js'
import {
  accruedPeriods,
  actualPeriodDays,
  couponSchedule,
  discountedPayments,
  growthToMaturity,
  lastCouponYield,
  maturityFractions,
  oddFirstPrice,
  oddFirstSchedule,
  oddLastSchedule,
  pricedSchedule,
  yieldOfPrice
} from './utils/bond.js'
import { isLeapYear, yearFraction } from './utils/day-count.js'
import { MIN_NORMAL, roundDecimals, to15Digits } from './utils/rounding.js'
import { dateFromSerial, parseSerial, serialFromDate } from './utils/serial.js'

// Units per euro and the decimals of an amount in the currency
const EURO_RATES = new Map([
  ['ATS', [13.7603, 2]],
  ['BEF', [40.3399, 0]],
  ['CYP', [0.585274, 2]],
  ['DEM', [1.95583, 2]],
  ['EEK', [15.6466, 2]],
  ['ESP', [166.386, 0]],
  ['EUR', [1, 2]],
  ['FIM', [5.94573, 2]],
  ['FRF', [6.55957, 2]],
  ['GRD', [340.75, 2]],
  ['IEP', [0.787564, 2]],
  ['ITL', [1936.27, 0]],
  ['LTL', [3.4528, 2]],
  ['LUF', [40.3399, 0]],
  ['LVL', [0.702804, 2]],
  ['MTL', [0.4293, 2]],
  ['NLG', [2.20371, 2]],
  ['PTE', [200.482, 2]],
  ['SIT', [239.64, 2]],
  ['SKK', [30.126, 2]]
])

// Value of payments of 1 at the end of each of `nper` periods, at the end of the last one:
// ((1 + rate) ^ nper - 1) / rate, without losing digits in the subtraction for rates close to 0
function annuity(rate, nper) {
  if (rate === 0) {
    return nper
  }

  return (Math.abs(rate) < 0.01 ? Math.expm1(nper * Math.log1p(rate)) : Math.pow(1 + rate, nper) - 1) / rate
}

// Excel divides the future value of what is owed by the rate, so that amounts from about 1E307 on are #NUM!
function isOverflowing(rate, nper, pv, fv) {
  const growth = Math.pow(1 + rate, nper)

  return rate !== 0 && Number.isFinite(growth) && !Number.isFinite((pv * growth + fv) / rate)
}

// Arguments of the functions Excel took over from the Analysis ToolPak: a logical value is no number there, and an
// argument that is left out is #N/A
function requiredNumber(value) {
  if (value === undefined) {
    return error.na
  }

  return typeof value === 'boolean' ? error.value : utils.parseNumber(value)
}

function requiredDate(value) {
  return value === undefined ? error.na : parseSerial(value)
}

function parseFrequency(frequency) {
  frequency = requiredNumber(frequency)

  if (frequency instanceof Error) {
    return frequency
  }

  frequency = Math.trunc(frequency)

  return [1, 2, 4].includes(frequency) ? frequency : error.num
}

function parseBasis(basis) {
  basis = basis === undefined ? 0 : requiredNumber(basis)

  if (basis instanceof Error) {
    return basis
  }

  return basis < 0 || basis >= 5 ? error.num : Math.trunc(basis)
}

// Coupon schedule for the COUP functions
function couponArguments(settlement, maturity, frequency, basis) {
  settlement = requiredDate(settlement)
  maturity = requiredDate(maturity)

  const invalid = utils.anyError(settlement, maturity)
  if (invalid) {
    return invalid
  }

  if (settlement >= maturity) {
    return error.num
  }

  frequency = parseFrequency(frequency)
  basis = parseBasis(basis)

  return utils.anyError(frequency, basis) || couponSchedule(settlement, maturity, frequency, basis)
}

// Years from settlement to maturity of a discounted security, once its two amounts are checked as well
function yearsToMaturity(settlement, maturity, amount, otherAmount, basis) {
  basis = parseBasis(basis)
  settlement = requiredDate(settlement)
  maturity = requiredDate(maturity)
  amount = requiredNumber(amount)
  otherAmount = requiredNumber(otherAmount)

  const invalid = utils.anyError(basis, settlement, maturity, amount, otherAmount)
  if (invalid) {
    return invalid
  }

  if (amount <= 0 || otherAmount <= 0 || settlement >= maturity) {
    return error.num
  }

  const years = yearFraction(settlement, maturity, basis)

  return years > 0 ? years : error.num
}

// Payment of a bond with an odd last period. Excel takes what is beyond the range of numbers for 0 there.
function lastPayment(rate, frequency) {
  const payment = (100 * rate) / frequency

  return Number.isFinite(payment) ? payment : 0
}

// Days from settlement to maturity of a Treasury bill, which are a year at most
function treasuryBillDays(settlement, maturity, amount) {
  settlement = requiredDate(settlement)
  maturity = requiredDate(maturity)
  amount = requiredNumber(amount)

  const invalid = utils.anyError(settlement, maturity, amount)
  if (invalid) {
    return invalid
  }

  const [year, month, day] = dateFromSerial(settlement)

  if (settlement >= maturity || year === 9999 || maturity > serialFromDate(year + 1, month, day) || amount <= 0) {
    return error.num
  }

  return maturity - settlement
}

// Depreciation methods that go through the periods take no more of them than this
const MAX_PERIODS = 1000000

// Double-declining balance of one period, down to the salvage value
function decliningBalance(cost, salvage, life, period, factor) {
  const rate = Math.min(factor / life, 1)
  const before = rate < 1 ? cost * Math.pow(1 - rate, period - 1) : period === 1 ? cost : 0
  const after = cost * Math.pow(1 - rate, period)

  return Math.max(before - Math.max(after, salvage), 0)
}

// Declining balance over the first `periods`, going over to the straight line of `linearLife` once that is greater
function switchingBalance(cost, salvage, life, linearLife, periods, factor) {
  let total = 0
  let remaining = cost - salvage

  for (let i = 1; i <= periods; i++) {
    const declining = decliningBalance(cost, salvage, life, i, factor)
    const linear = remaining / (linearLife - (i - 1))

    if (linear > declining) {
      return total + linear * (periods - i + 1)
    }

    total += declining
    remaining -= declining
  }

  return total
}

function isNearlyEqual(a, b) {
  return Math.abs(a - b) < 1e-12 * Math.max(1, Math.abs(a))
}

// Rounded to a whole number after cleaning to 15 digits
function roundHalfUp(number) {
  const clean = Math.abs(to15Digits(number))

  return Math.sign(number) * (clean < 1e15 ? Math.floor(clean + 0.5) : clean)
}

// Checked arguments of AMORLINC and AMORDEGRC
function depreciatedAsset(cost, purchased, firstPeriod, salvage, period, rate, basis) {
  cost = requiredNumber(cost)
  purchased = requiredDate(purchased)
  firstPeriod = requiredDate(firstPeriod)
  salvage = requiredNumber(salvage)
  period = requiredNumber(period)
  rate = requiredNumber(rate)
  basis = parseBasis(basis)

  const invalid = utils.anyError(cost, purchased, firstPeriod, salvage, period, rate)
  if (invalid) {
    return invalid
  }

  if (cost <= 0 || purchased > firstPeriod) {
    return error.num
  }

  if (basis instanceof Error) {
    return basis
  }

  if (salvage < 0 || salvage > cost || period < 0 || rate <= 0 || basis === 2) {
    return error.num
  }

  // Bought on 29 February, an asset is counted from the 28th
  const [year, month, day] = dateFromSerial(purchased)
  const isLeapDay = (basis === 1 || basis === 3) && month === 2 && day === 29
  const start = isLeapDay ? purchased - 1 : purchased
  // The actual days are counted in years as long as that of the purchase
  const years =
    basis === 1 ? (firstPeriod - start) / (isLeapYear(year) ? 366 : 365) : yearFraction(start, firstPeriod, basis)

  // Bought on the last day of the first period, it is charged a whole period
  return { cost, salvage, period, rate, years: years || 1 }
}

// Depreciation of the first period: at most what there is to depreciate. One that overflows is that of a whole year.
function firstDepreciation({ cost, salvage, years }, rate) {
  const charge = years * rate * cost
  const isWholeYear = charge === Infinity
  const wanted = isWholeYear ? rate * cost : charge

  return { isWholeYear, charge: wanted === Infinity ? 0 : Math.min(wanted, cost - salvage) }
}

// Numbers of an array of cash flows, in their order: texts, logical values and empty cells are left out
function cashFlows(values) {
  const flows = [values].flat(Infinity)
  const invalid = flows.find((flow) => flow instanceof Error)

  if (invalid) {
    return invalid
  }

  return flows.includes(NaN) ? error.value : flows.filter((flow) => typeof flow === 'number')
}

// Lists of cash flows and their dates, for XIRR and XNPV; a single value has to be one of its own kind to be counted
function pairedLists(values, dates) {
  const flows = [values].flat(Infinity)
  const days = [dates].flat(Infinity)

  if (flows.length !== days.length) {
    const single = (list, parse) => (list.length === 1 ? parse(list[0]) : 0)

    return utils.anyError(single(flows, utils.parseNumber), single(days, parseSerial)) || error.num
  }

  return { flows, days }
}

function secantRate(balance, previous, rate) {
  let previousBalance = balance(previous)

  for (let i = 0; i < 1000; i++) {
    const current = balance(rate)
    const next = rate - (current * (rate - previous)) / (current - previousBalance)

    if (!(next > -1 && next < Infinity)) {
      return error.num
    }

    previous = rate
    previousBalance = current
    rate = next

    if (Math.abs(rate - previous) < 1e-7) {
      return rate
    }
  }

  return error.num
}

// Values a search for a rate computes before it gives up
const MAX_RATES = 100

/**
 * Rate at which the net present value is 0, searched for as Excel does by its recorded results: which side of 0 is
 * searched depends on the value at a rate of 0, the guess is doubled there, or halved towards -1, until it is past the
 * rate, and that interval is halved.
 */
function searchRate(laterFlows, firstFlow, guess) {
  let count = 0
  const value = (rate) => {
    const result = firstFlow + laterFlows(rate)

    count++

    if (!Number.isFinite(result) || count > MAX_RATES) {
      throw error.num
    }

    return result
  }
  const tolerance = (rate) => 5e-9 + 1e-8 * Math.abs(rate)
  // Whether the rate wanted is above this one, taking the first flow for the investment
  const isBelow = (result) => (firstFlow < 0 ? result > 0 : firstFlow > 0 && result < 0)

  if (guess >= 0 && Math.abs(laterFlows(0)) >= Math.abs(firstFlow)) {
    count = 1

    let low = 0
    let high = guess || 1e-5

    while (isBelow(value(high))) {
      low = high
      high *= 2
    }

    for (;;) {
      const middle = (low + high) / 2

      if (isBelow(value(middle))) {
        low = middle
      } else {
        high = middle
      }

      if (high - low < tolerance(middle)) {
        return middle
      }
    }
  }

  let high = -Math.abs(guess || 1e-5)
  let low = high

  if (isBelow(value(high))) {
    high = 0
  } else {
    do {
      high = low
      low = (low - 1) / 2
    } while (!isBelow(value(low)))
  }

  for (;;) {
    const middle = (low + high) / 2
    const result = value(middle)

    if (Math.abs(result) < 2e-8 * Math.abs(firstFlow) && Math.abs(high - low) < 2 * tolerance(middle)) {
      return middle
    }

    if (isBelow(result)) {
      low = middle
    } else {
      high = middle
    }
  }
}

// Finds the rate nearest to `start` at which `npv` changes its sign, #NUM! if there is none
function bisectRate(npv, start) {
  const minRate = -0.99999999
  const maxRate = 1000
  start = Math.min(start, maxRate)
  const npvAtStart = npv(start)

  let low = start
  let high = start
  let bracket

  while (!bracket && (low > minRate || high < maxRate)) {
    const nextLow = Math.max(minRate, low - 0.1)
    const nextHigh = Math.min(maxRate, high + Math.max(0.1, Math.abs(high)))

    if (npv(nextHigh) * npvAtStart <= 0) {
      bracket = [high, nextHigh]
    } else if (npv(nextLow) * npvAtStart <= 0) {
      bracket = [low, nextLow]
    }

    low = nextLow
    high = nextHigh
  }

  if (!bracket) {
    return error.num
  }

  // Halve the bracket until it cannot be split any further
  let [same, opposite] = bracket
  let middle = (same + opposite) / 2

  while (middle !== same && middle !== opposite) {
    if (npv(middle) * npvAtStart > 0) {
      same = middle
    } else {
      opposite = middle
    }

    middle = (same + opposite) / 2
  }

  return middle
}

// Calculate last coupon date before settlement
/**
 * Returns the accrued interest for a security that pays periodic interest.
 *
 * Category: Financial
 *
 * @param {*} issue The security's issue date.
 * @param {*} first_interest The security's first interest date.
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} rate The security's annual coupon rate.
 * @param {*} par The security's par value. If you omit par, it is taken to be $1,000.
 * @param {*} frequency The number of coupon payments per year. For annual payments, frequency = 1; for semiannual, frequency = 2; for quarterly, frequency = 4.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @param {*} [calc_method] Optional. Whether to count the interest from the issue date, which is the default, or only from the coupon period of the first interest date when the settlement is later than that date.
 * @returns
 */
export function ACCRINT(issue, first_interest, settlement, rate, par, frequency, basis, calc_method) {
  calc_method =
    typeof calc_method === 'string' ? error.value : calc_method === undefined || utils.parseBool(calc_method)
  issue = requiredDate(issue)
  first_interest = requiredDate(first_interest)
  settlement = requiredDate(settlement)
  rate = requiredNumber(rate)
  par = par === undefined ? 1000 : requiredNumber(par)
  frequency = parseFrequency(frequency)
  basis = parseBasis(basis)

  const invalid = utils.anyError(calc_method, issue, first_interest, settlement, rate, par, frequency, basis)
  if (invalid) {
    return invalid
  }

  // Return error if either rate or par are lower than or equal to zero, or if settlement is before or equal to issue
  if (rate <= 0 || par <= 0 || issue >= settlement) {
    return error.num
  }

  const periods = accruedPeriods(issue, first_interest, settlement, frequency, basis, calc_method)

  if (periods instanceof Error) {
    return periods
  }

  const interest = ((par * rate) / frequency) * periods

  return Number.isFinite(interest) ? interest : 0
}

/**
 * Returns the accrued interest for a security that pays interest at maturity.
 *
 * Category: Financial
 *
 * @param {*} issue The security's issue date.
 * @param {*} settlement The security's maturity date.
 * @param {*} rate The security's annual coupon rate.
 * @param {*} par The security's par value. If you omit par, it is taken to be $1,000.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function ACCRINTM(issue, settlement, rate, par, basis) {
  issue = requiredDate(issue)
  settlement = requiredDate(settlement)
  rate = requiredNumber(rate)
  par = par === undefined ? 1000 : requiredNumber(par)
  basis = parseBasis(basis)

  const invalid = utils.anyError(issue, settlement, rate, par, basis)
  if (invalid) {
    return invalid
  }

  if (rate <= 0 || par <= 0 || issue > settlement) {
    return error.num
  }

  return utils.finiteOrNum(par * rate * yearFraction(issue, settlement, basis))
}

/**
 * Returns the depreciation for each accounting period by using a depreciation coefficient.
 *
 * Category: Financial
 *
 * @param {*} cost The cost of the asset.
 * @param {*} purchased The date of the purchase of the asset.
 * @param {*} first_period The date of the end of the first period.
 * @param {*} salvage The salvage value at the end of the life of the asset.
 * @param {*} period The period.
 * @param {*} rate The rate of depreciation.
 * @param {*} [basis] Optional. The type of day count basis to use, which cannot be 2.
 * @returns
 */
export function AMORDEGRC(cost, purchased, first_period, salvage, period, rate, basis) {
  const asset = depreciatedAsset(cost, purchased, first_period, salvage, period, rate, basis)

  if (asset instanceof Error) {
    return asset
  }

  const life = to15Digits(1 / asset.rate)

  // Return error for a life that has no coefficient
  if (life <= 2) {
    return error.num
  }

  const degressive = asset.rate * (life <= 4 ? 1.5 : life <= 6 ? 2 : 2.5)
  const first = firstDepreciation(asset, degressive)
  let charge = roundHalfUp(first.charge)

  if (asset.period === 0) {
    return charge
  }

  // The rate grows to 50% in the last but one period, and the last one takes nothing more
  const last = Math.ceil(life) - (first.isWholeYear ? 2 : 1)
  const wanted = Math.trunc(asset.period)

  if (wanted < 1 || wanted > last) {
    return 0
  }

  if (wanted > MAX_PERIODS) {
    return error.num
  }

  let bookValue = asset.cost - charge

  for (let i = 1; i <= wanted; i++) {
    if (bookValue < asset.salvage || charge === 0) {
      return 0
    }

    if (i < last) {
      charge = roundHalfUp(bookValue * (i === last - 1 ? 0.5 : degressive))
      bookValue -= charge
    }
  }

  return charge
}

/**
 * Returns the depreciation for each accounting period.
 *
 * Category: Financial
 *
 * @param {*} cost The cost of the asset.
 * @param {*} purchased The date of the purchase of the asset.
 * @param {*} first_period The date of the end of the first period.
 * @param {*} salvage The salvage value at the end of the life of the asset.
 * @param {*} period The period.
 * @param {*} rate The rate of depreciation.
 * @param {*} [basis] Optional. The type of day count basis to use, which cannot be 2.
 * @returns
 */
export function AMORLINC(cost, purchased, first_period, salvage, period, rate, basis) {
  const asset = depreciatedAsset(cost, purchased, first_period, salvage, period, rate, basis)

  if (asset instanceof Error) {
    return asset
  }

  const first = firstDepreciation(asset, asset.rate).charge
  const regular = asset.cost * asset.rate
  const left = asset.cost - asset.salvage - first
  const regularPeriods = Math.floor(left / regular)

  if (asset.period === 0) {
    return first
  }

  if (regular === Infinity) {
    return 0
  }

  if (asset.period <= regularPeriods) {
    return regular
  }

  return asset.period === regularPeriods + 1 ? left - regular * regularPeriods : 0
}

/**
 * Returns the number of days from the beginning of the coupon period to the settlement date.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} frequency The number of coupon payments per year. For annual payments, frequency = 1; for semiannual, frequency = 2; for quarterly, frequency = 4.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function COUPDAYBS(settlement, maturity, frequency, basis) {
  const schedule = couponArguments(settlement, maturity, frequency, basis)

  if (schedule instanceof Error) {
    return schedule
  }

  return schedule.accruedDays
}

/**
 * Returns the number of days in the coupon period that contains the settlement date.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} frequency The number of coupon payments per year. For annual payments, frequency = 1; for semiannual, frequency = 2; for quarterly, frequency = 4.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function COUPDAYS(settlement, maturity, frequency, basis) {
  const schedule = couponArguments(settlement, maturity, frequency, basis)

  if (schedule instanceof Error) {
    return schedule
  }

  return schedule.basis === 1 ? actualPeriodDays(schedule) : schedule.periodDays
}

/**
 * Returns the number of days from the settlement date to the next coupon date.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} frequency The number of coupon payments per year. For annual payments, frequency = 1; for semiannual, frequency = 2; for quarterly, frequency = 4.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function COUPDAYSNC(settlement, maturity, frequency, basis) {
  const schedule = couponArguments(settlement, maturity, frequency, basis)

  if (schedule instanceof Error) {
    return schedule
  }

  return schedule.daysToNext
}

/**
 * Returns the next coupon date after the settlement date.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} frequency The number of coupon payments per year. For annual payments, frequency = 1; for semiannual, frequency = 2; for quarterly, frequency = 4.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function COUPNCD(settlement, maturity, frequency, basis) {
  const schedule = couponArguments(settlement, maturity, frequency, basis)

  if (schedule instanceof Error) {
    return schedule
  }

  return schedule.next
}

/**
 * Returns the number of coupons payable between the settlement date and maturity date.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} frequency The number of coupon payments per year. For annual payments, frequency = 1; for semiannual, frequency = 2; for quarterly, frequency = 4.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function COUPNUM(settlement, maturity, frequency, basis) {
  const schedule = couponArguments(settlement, maturity, frequency, basis)

  if (schedule instanceof Error) {
    return schedule
  }

  // Excel has no dates before 1900
  return schedule.previous < 1 ? error.num : schedule.count
}

/**
 * Returns the previous coupon date before the settlement date.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} frequency The number of coupon payments per year. For annual payments, frequency = 1; for semiannual, frequency = 2; for quarterly, frequency = 4.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function COUPPCD(settlement, maturity, frequency, basis) {
  const schedule = couponArguments(settlement, maturity, frequency, basis)

  if (schedule instanceof Error) {
    return schedule
  }

  return schedule.previous
}

/**
 * Returns the cumulative interest paid between two periods.
 *
 * Category: Financial
 *
 * @param {*} rate The interest rate.
 * @param {*} nper The total number of payment periods.
 * @param {*} pv The present value.
 * @param {*} start_period The first period in the calculation. Payment periods are numbered beginning with 1.
 * @param {*} end_period The last period in the calculation.
 * @param {*} type The timing of the payment.
 * @returns
 */
export function CUMIPMT(rate, nper, pv, start_period, end_period, type) {
  const principal = CUMPRINC(rate, nper, pv, start_period, end_period, type)

  if (principal instanceof Error) {
    return principal
  }

  type = utils.parseNumber(type)
  const periods = Math.trunc(utils.parseNumber(end_period)) - Math.trunc(utils.parseNumber(start_period)) + 1

  // What is not repaid of the payments is interest
  return PMT(rate, nper, pv, 0, type) * periods - principal
}

/**
 * Returns the cumulative principal paid on a loan between two periods.
 *
 * Category: Financial
 *
 * @param {*} rate The interest rate.
 * @param {*} nper The total number of payment periods.
 * @param {*} pv The present value.
 * @param {*} start_period The first period in the calculation. Payment periods are numbered beginning with 1.
 * @param {*} end_period The last period in the calculation.
 * @param {*} type The timing of the payment.
 * @returns
 */
export function CUMPRINC(rate, nper, pv, start_period, end, type) {
  if ([rate, nper, pv, start_period, end, type].includes(undefined)) {
    return error.na
  }

  rate = utils.parseNumber(rate)
  nper = utils.parseNumber(nper)
  pv = utils.parseNumber(pv)
  start_period = utils.parseNumber(start_period)
  end = utils.parseNumber(end)
  type = utils.parseNumber(type)

  const invalid = utils.anyError(rate, nper, pv, start_period, end, type)
  if (invalid) {
    return invalid
  }

  // Return error if either rate, nper, or value are lower than or equal to zero
  if (rate <= 0 || nper <= 0 || pv <= 0) {
    return error.num
  }

  start_period = Math.trunc(start_period)
  end = Math.trunc(end)

  // Return error if start < 1, start > end or end > nper
  if (start_period < 1 || start_period > end || end > nper) {
    return error.num
  }

  // Return error if type is neither 0 nor 1
  if (type !== 0 && type !== 1) {
    return error.num
  }

  // The principal repaid grows by the rate from one period to the next. A first payment made at once is all principal.
  const repaid = -pv / annuity(rate, nper)

  if (type === 0) {
    return utils.finiteOrNum(repaid * Math.pow(1 + rate, start_period - 1) * annuity(rate, end - start_period + 1))
  }

  const first = Math.max(start_period, 2)
  const later = end < first ? 0 : repaid * Math.pow(1 + rate, first - 2) * annuity(rate, end - first + 1)

  return utils.finiteOrNum(start_period === 1 ? PMT(rate, nper, pv, 0, 1) + later : later)
}

/**
 * Returns the depreciation of an asset for a specified period by using the fixed-declining balance method.
 *
 * Category: Financial
 *
 * @param {*} cost The initial cost of the asset.
 * @param {*} salvage The value at the end of the depreciation (sometimes called the salvage value of the asset).
 * @param {*} life The number of periods over which the asset is being depreciated (sometimes called the useful life of the asset).
 * @param {*} period The period for which you want to calculate the depreciation. Period must use the same units as life.
 * @param {*} [month] Optional. The number of months in the first year. If month is omitted, it is assumed to be 12.
 * @returns
 */
export function DB(cost, salvage, life, period, month) {
  cost = utils.parseNumber(cost)
  salvage = utils.parseNumber(salvage)
  life = utils.parseNumber(life)
  period = utils.parseNumber(period)
  month = month === undefined ? 12 : utils.parseNumber(month)

  const invalid = utils.anyError(cost, salvage, life, period, month)
  if (invalid) {
    return invalid
  }

  period = Math.trunc(period)
  month = Math.trunc(month)

  if (cost < 0 || salvage < 0 || life <= 0 || month < 1 || month > 12) {
    return error.num
  }

  // A first year of less than 12 months leaves the rest of them to one more year
  if (period < 1 || period > life + (month === 12 ? 0 : 1)) {
    return error.num
  }

  if (cost === 0) {
    return 0
  }

  // Rate is rounded to three decimals places
  const rate = Math.round((1 - Math.pow(salvage / cost, 1 / life)) * 1000) / 1000
  const first = cost * rate * (month / 12)

  if (period === 1) {
    return first
  }

  const depreciation = (cost - first) * Math.pow(1 - rate, period - 2) * rate

  return period === Math.floor(life) + 1 ? (depreciation * (12 - month)) / 12 : depreciation
}

/**
 * Returns the depreciation of an asset for a specified period by using the double-declining balance method or some other method that you specify.
 *
 * Category: Financial
 *
 * @param {*} cost The initial cost of the asset.
 * @param {*} salvage The value at the end of the depreciation (sometimes called the salvage value of the asset). This value can be 0.
 * @param {*} life The number of periods over which the asset is being depreciated (sometimes called the useful life of the asset).
 * @param {*} period The period for which you want to calculate the depreciation. Period must use the same units as life.
 * @param {*} [factor] Optional. The rate at which the balance declines. If factor is omitted, it is assumed to be 2 (the double-declining balance method).
 * @returns
 */
export function DDB(cost, salvage, life, period, factor) {
  // Initialize factor
  factor = factor === undefined ? 2 : factor

  cost = utils.parseNumber(cost)
  salvage = utils.parseNumber(salvage)
  life = utils.parseNumber(life)
  period = utils.parseNumber(period)
  factor = utils.parseNumber(factor)

  const invalid = utils.anyError(cost, salvage, life, period, factor)
  if (invalid) {
    return invalid
  }

  // Excel returns #NUM! when life or period is not positive
  if (cost < 0 || salvage < 0 || life <= 0 || period <= 0 || factor <= 0) {
    return error.num
  }

  // Return error if period is greater than life
  if (period > life) {
    return error.num
  }

  // Return 0 (zero) if salvage is greater than or equal to cost
  if (salvage >= cost) {
    return 0
  }

  if (cost * (factor / life) === Infinity) {
    return error.num
  }

  // The closed form also covers fractional periods; a period below 1 counts as the first one
  const rate = Math.min(factor / life, 1)
  const bookValue = cost * Math.pow(1 - rate, Math.max(period, 1) - 1)

  // Never depreciate below the salvage value
  return Math.max(Math.min(bookValue * rate, bookValue - salvage), 0)
}

/**
 * Returns the discount rate for a security.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} pr The security's price per $100 face value.
 * @param {*} redemption The security's redemption value per $100 face value.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function DISC(settlement, maturity, pr, redemption, basis) {
  const years = yearsToMaturity(settlement, maturity, pr, redemption, basis)

  if (years instanceof Error) {
    return years
  }

  pr = utils.parseNumber(pr)
  redemption = utils.parseNumber(redemption)

  return utils.finiteOrNum((redemption - pr) / redemption / years)
}

/**
 * Converts a dollar price, expressed as a fraction, into a dollar price, expressed as a decimal number.
 *
 * Category: Financial
 *
 * @param {*} fractional_dollar A number expressed as an integer part and a fraction part, separated by a decimal symbol.
 * @param {*} fraction The integer to use in the denominator of the fraction.
 * @returns
 */
export function DOLLARDE(fractional_dollar, fraction) {
  if (fractional_dollar === undefined || fraction === undefined) {
    return error.na
  }

  fractional_dollar = utils.parseNumber(fractional_dollar)
  fraction = utils.parseNumber(fraction)

  const invalid = utils.anyError(fractional_dollar, fraction)
  if (invalid) {
    return invalid
  }

  // Return error if fraction is negative
  if (fraction < 0) {
    return error.num
  }

  // Truncate fraction if it is not an integer
  fraction = Math.trunc(fraction)

  if (fraction === 0) {
    return error.div0
  }

  const integer = Math.trunc(fractional_dollar)
  // The numerator takes as many decimal places as the denominator has digits
  const places = Math.pow(10, Math.ceil(Math.log10(fraction)))

  return utils.finiteOrNum(to15Digits(integer + ((fractional_dollar - integer) * places) / fraction))
}

/**
 * Converts a dollar price, expressed as a decimal number, into a dollar price, expressed as a fraction.
 *
 * Category: Financial
 *
 * @param {*} decimal_dollar A decimal number.
 * @param {*} fraction The integer to use in the denominator of a fraction.
 * @returns
 */
export function DOLLARFR(decimal_dollar, fraction) {
  if (decimal_dollar === undefined || fraction === undefined) {
    return error.na
  }

  decimal_dollar = utils.parseNumber(decimal_dollar)
  fraction = utils.parseNumber(fraction)

  const invalid = utils.anyError(decimal_dollar, fraction)
  if (invalid) {
    return invalid
  }

  // Return error if fraction is negative
  if (fraction < 0) {
    return error.num
  }

  // Truncate fraction if it is not an integer
  fraction = Math.trunc(fraction)

  if (fraction === 0) {
    return error.div0
  }

  const integer = Math.trunc(decimal_dollar)
  // The numerator takes as many decimal places as the denominator has digits
  const places = Math.pow(10, Math.ceil(Math.log10(fraction)))

  return utils.finiteOrNum(to15Digits(integer + ((decimal_dollar - integer) * fraction) / places))
}

/**
 * Returns the Macaulay duration of a security with periodic interest payments, for an assumed par value of $100.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} coupon The security's annual coupon rate.
 * @param {*} yld The security's annual yield.
 * @param {*} frequency The number of coupon payments per year. For annual payments, frequency = 1; for semiannual, frequency = 2; for quarterly, frequency = 4.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function DURATION(settlement, maturity, coupon, yld, frequency, basis) {
  const modified = MDURATION(settlement, maturity, coupon, yld, frequency, basis)

  if (modified instanceof Error) {
    return modified
  }

  return utils.finiteOrNum(modified * (1 + utils.parseNumber(yld) / parseFrequency(frequency)))
}

/**
 * Returns the effective annual interest rate.
 *
 * Category: Financial
 *
 * @param {*} nominal_rate The nominal interest rate.
 * @param {*} npery The number of compounding periods per year.
 * @returns
 */
export function EFFECT(nominal_rate, npery) {
  nominal_rate = requiredNumber(nominal_rate)
  npery = requiredNumber(npery)

  const invalid = utils.anyError(nominal_rate, npery)
  if (invalid) {
    return invalid
  }

  // Return error if rate <=0 or periods < 1
  if (nominal_rate <= 0 || npery < 1) {
    return error.num
  }

  // Truncate periods if it is not an integer
  npery = Math.trunc(npery)

  // Return effective annual interest rate
  return utils.finiteOrNum(Math.pow(1 + nominal_rate / npery, npery) - 1)
}

/**
 * Converts an amount between the euro and a currency it replaced, or between two such currencies through the euro.
 *
 * Category: Financial
 *
 * @param {*} number The amount to convert.
 * @param {*} source The ISO code of the currency of the amount.
 * @param {*} target The ISO code of the currency to convert to.
 * @param {*} [full_precision] Optional. TRUE to keep all digits; FALSE, the default, to round as the currency is.
 * @param {*} [triangulation_precision] Optional. The digits, 3 or more, to round the value in euros to between two currencies.
 * @returns
 */
export function EUROCONVERT(number, source, target, full_precision, triangulation_precision) {
  if (arguments.length < 3) {
    return error.na
  }

  number = utils.parseNumber(number)
  full_precision = utils.parseBool(full_precision)
  const digits = triangulation_precision == null ? Infinity : utils.truncate(utils.parseNumber(triangulation_precision))

  const invalid = utils.anyError(number, source, target, full_precision, digits)
  if (invalid) {
    return invalid
  }

  const [sourceRate] = EURO_RATES.get(String(source).toUpperCase()) ?? []
  const [targetRate, decimals] = EURO_RATES.get(String(target).toUpperCase()) ?? []

  if (sourceRate === undefined || targetRate === undefined || digits < 3) {
    return error.value
  }

  let euros = number / sourceRate

  if (sourceRate !== 1 && targetRate !== 1 && digits !== Infinity) {
    euros = roundDecimals(euros, digits, Math.round)
  }

  const converted = euros * targetRate

  return full_precision ? converted : roundDecimals(converted, decimals, Math.round)
}

/**
 * Returns the future value of an investment.
 *
 * Category: Financial
 *
 * @param {*} rate The interest rate per period.
 * @param {*} nper The total number of payment periods in an annuity.
 * @param {*} pmt The payment made each period; it cannot change over the life of the annuity. Typically, pmt contains principal and interest but no other fees or taxes. If pmt is omitted, you must include the pv argument.
 * @param {*} [pv] Optional. The present value, or the lump-sum amount that a series of future payments is worth right now. If pv is omitted, it is assumed to be 0 (zero), and you must include the pmt argument.
 * @param {*} [type] Optional. The number 0 or 1 and indicates when payments are due. If type is omitted, it is assumed to be 0.
 * @returns
 */
export function FV(rate, nper, payment, value, type) {
  rate = utils.parseNumber(rate)
  nper = utils.parseNumber(nper)
  payment = utils.parseNumber(payment)
  value = utils.parseNumber(value)
  type = utils.parseNumber(type)

  const invalid = utils.anyError(rate, nper, payment, value, type)
  if (invalid) {
    return invalid
  }

  if (rate === 0) {
    return utils.finiteOrNum(-(value + payment * nper))
  }

  const growth = Math.pow(1 + rate, nper)
  // Any type other than 0 stands for payments at the beginning of the period
  const due = type ? payment * (1 + rate) : payment

  return utils.finiteOrNum(-(value * growth + (due * (growth - 1)) / rate))
}

/**
 * Returns the future value of an initial principal after applying a series of compound interest rates.
 *
 * Category: Financial
 *
 * @param {*} principal The present value.
 * @param {*} schedule An array of interest rates to apply.
 * @returns
 */
export function FVSCHEDULE(principal, schedule) {
  if (principal === undefined || schedule === undefined) {
    return error.na
  }

  principal = utils.parseNumber(principal)

  if (principal instanceof Error) {
    return principal
  }

  let future = principal

  // Apply all interests in schedule; an empty cell is no interest
  for (const interest of [schedule].flat(Infinity)) {
    const rate = typeof interest === 'boolean' ? error.value : utils.parseNumber(interest)

    if (rate instanceof Error) {
      return rate
    }

    future *= 1 + rate
  }

  // Return future value
  return utils.finiteOrNum(future)
}

/**
 * Returns the interest rate for a fully invested security.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} investment The amount invested in the security.
 * @param {*} redemption The amount to be received at maturity.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function INTRATE(settlement, maturity, investment, redemption, basis) {
  const years = yearsToMaturity(settlement, maturity, investment, redemption, basis)

  if (years instanceof Error) {
    return years
  }

  investment = utils.parseNumber(investment)
  redemption = utils.parseNumber(redemption)

  return utils.finiteOrNum((redemption - investment) / investment / years)
}

/**
 * Returns the interest payment for an investment for a given period.
 *
 * Category: Financial
 *
 * @param {*} rate The interest rate per period.
 * @param {*} per The period for which you want to find the interest and must be in the range 1 to nper.
 * @param {*} nper The total number of payment periods in an annuity.
 * @param {*} pv The present value, or the lump-sum amount that a series of future payments is worth right now.
 * @param {*} [fv] Optional. The future value, or a cash balance you want to attain after the last payment is made. If fv is omitted, it is assumed to be 0 (the future value of a loan, for example, is 0).
 * @param {*} [type] Optional. The number 0 or 1 and indicates when payments are due. If type is omitted, it is assumed to be 0.
 * @returns
 */
export function IPMT(rate, per, nper, pv, fv, type) {
  rate = utils.parseNumber(rate)
  per = utils.parseNumber(per)
  nper = utils.parseNumber(nper)
  pv = utils.parseNumber(pv)
  fv = utils.parseNumber(fv)
  type = utils.parseNumber(type)

  const invalid = utils.anyError(rate, per, nper, pv, fv, type)
  if (invalid) {
    return invalid
  }

  // Return error if period is not between 1 and nper
  if (per < 1 || per > nper) {
    return error.num
  }

  const payment = PMT(rate, nper, pv, fv, type)

  if (payment instanceof Error) {
    return payment
  }

  // A payment made at the beginning of the first period bears no interest
  if (type) {
    return per === 1 ? 0 : utils.finiteOrNum((FV(rate, per - 2, payment, pv, 1) - payment) * rate)
  }

  return utils.finiteOrNum(FV(rate, per - 1, payment, pv, 0) * rate)
}

/**
 * Returns the internal rate of return for a series of cash flows.
 *
 * Category: Financial
 *
 * @param {*} values An array or a reference to values that contain numbers for which you want to calculate the internal rate of return.
 - Values must contain at least one positive value and one negative value to calculate the internal rate of return.
 - IRR uses the order of values to interpret the order of cash flows. Be sure to enter your payment and income values in the sequence you want.
 - If an array or reference argument contains text, logical values, or empty values, those values are ignored.
 * @param {*} [guess] Optional. A number that you guess is close to the result of IRR.
 - Microsoft Excel uses an iterative technique for calculating IRR. Starting with guess, IRR cycles through the calculation until the result is accurate within 0.00001 percent. If IRR can't find a result that works after 20 tries, the #NUM! error value is returned.
 - In most cases you do not need to provide guess for the IRR calculation. If guess is omitted, it is assumed to be 0.1 (10 percent).
 - If IRR gives the #NUM! error value, or if the result is not close to what you expected, try again with a different value for guess.
 * @returns
 */
export function IRR(values, guess) {
  // Credits: algorithm inspired by Apache OpenOffice
  values = cashFlows(values)
  guess = guess === undefined || guess === null ? 0.1 : utils.parseNumber(guess)

  const invalid = utils.anyError(values, guess)
  if (invalid) {
    return invalid
  }

  // Excel takes guesses above -100% and up to 2^53
  if (guess <= -1 || guess > Number.MAX_SAFE_INTEGER + 1) {
    return error.value
  }

  // Use Float64Array for better performance with numeric operations
  const flows = new Float64Array(values.length)

  let positive = false
  let negative = false
  // Single-pass processing of input values
  for (let i = 0; i < values.length; i++) {
    flows[i] = values[i]

    if (flows[i] > 0) positive = true
    if (flows[i] < 0) negative = true
  }

  // Return error if values does not contain at least one positive value and one negative value
  if (!positive || !negative) {
    return error.num
  }

  // Calculates the npv amount
  const npv = (rate) => {
    if (rate <= -1) rate = -0.999999999

    let result = flows[0]
    const r = 1 + rate

    // Avoid repeated Math.pow calls by using manual exponentiation
    let factor = 1
    for (let i = 1; i < flows.length; i++) {
      factor *= r
      result += flows[i] / factor
    }

    return result
  }

  // Scale the residual tolerance with the cash flows, including very small amounts.
  const scale = flows.reduce((largest, flow) => Math.max(largest, Math.abs(flow)), 0)
  const isRoot = (value) => Number.isFinite(value) && Math.abs(value) <= 1e-12 * scale

  // Combined method: Start with Newton-Raphson for speed, then switch to bisection for reliability
  const combinedMethod = function () {
    // Set maximum epsilon for end of iteration
    const epsMax = 1e-10
    const maxIterations = 1000

    // Phase 1: Newton-Raphson with adaptive step for faster convergence
    let rate = guess
    let prevRate = rate
    let iteration = 0

    // Try Newton-Raphson until it shows signs of instability
    while (iteration < maxIterations) {
      // Limit Newton-Raphson attempts
      const currentNpv = npv(rate)

      // Exit early if we're already close enough
      if (isRoot(currentNpv)) {
        return rate
      }

      // Check if we're stabilizing
      if (iteration > 0 && Math.abs(rate - prevRate) < epsMax * 10) {
        break
      }

      // Calculate approximate derivative using secant method (faster than calculating exact derivative)
      const delta = Math.max(0.0001, Math.abs(rate * 0.0001))
      const derivNpv = (npv(rate + delta) - currentNpv) / delta

      // Exit if derivative is too small (to avoid division by near-zero)
      if (Math.abs(derivNpv) < epsMax) {
        break
      }

      // Calculate next rate using Newton step
      prevRate = rate
      const newtonStep = currentNpv / derivNpv

      // Limit step size for stability
      const maxStep = Math.max(0.1, Math.abs(rate) * 0.5)
      if (Math.abs(newtonStep) > maxStep) {
        rate -= Math.sign(newtonStep) * maxStep
      } else {
        rate -= newtonStep
      }

      // Constrain rate to reasonable values
      if (rate <= -1) rate = -0.99999999
      if (rate > 1000) rate = 1000

      iteration++
    }

    // Phase 2: Bisection method for reliability
    // Use current Newton result as a starting point
    const npvAtRate = npv(rate)

    // If Newton's method gave a good answer, return it
    if (isRoot(npvAtRate)) {
      return rate
    }

    // Otherwise search for a rate around the last one
    return bisectRate(npv, rate)
  }

  // Execute optimized combined method
  return combinedMethod()
}

/**
 * Calculates the interest paid during a specific period of an investment.
 *
 * Category: Financial
 *
 * @param {*} rate The interest rate for the investment.
 * @param {*} per The period for which you want to find the interest, and must be between 1 and Nper.
 * @param {*} nper The total number of payment periods for the investment.
 * @param {*} pv The present value of the investment. For a loan, Pv is the loan amount.
 *
 * @returns
 */
export function ISPMT(rate, per, nper, pv) {
  rate = utils.parseNumber(rate)
  per = utils.parseNumber(per)
  nper = utils.parseNumber(nper)
  pv = utils.parseNumber(pv)

  const invalid = utils.anyError(rate, per, nper, pv)
  if (invalid) {
    return invalid
  }

  if (nper === 0) {
    return error.div0
  }

  // Return interest
  return utils.finiteOrNum(pv * rate * (per / nper - 1))
}

/**
 * Returns the modified Macaulay duration of a security, for an assumed par value of $100.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} coupon The security's annual coupon rate.
 * @param {*} yld The security's annual yield.
 * @param {*} frequency The number of coupon payments per year. For annual payments, frequency = 1; for semiannual, frequency = 2; for quarterly, frequency = 4.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function MDURATION(settlement, maturity, coupon, yld, frequency, basis) {
  settlement = requiredDate(settlement)
  maturity = requiredDate(maturity)
  coupon = requiredNumber(coupon)
  yld = requiredNumber(yld)
  frequency = parseFrequency(frequency)
  basis = parseBasis(basis)

  const invalid = utils.anyError(settlement, maturity, coupon, yld, frequency, basis)
  if (invalid) {
    return invalid
  }

  if (coupon < 0 || yld < 0) {
    return error.num
  }

  const schedule = pricedSchedule(settlement, maturity, frequency, basis)

  if (schedule instanceof Error) {
    return schedule
  }

  if (growthToMaturity(schedule, yld) === Infinity) {
    return error.num
  }

  const { value, slope } = discountedPayments(schedule, (100 * coupon) / frequency, yld, 100)

  return utils.finiteOrNum(-slope / value)
}

/**
 * Returns the internal rate of return where positive and negative cash flows are financed at different rates.
 *
 * Category: Financial
 *
 * @param {*} values An array or a reference to values that contain numbers. These numbers represent a series of payments (negative values) and income (positive values) occurring at regular periods.
 - Values must contain at least one positive value and one negative value to calculate the modified internal rate of return. Otherwise, MIRR returns the #DIV/0! error value.
 - If an array or reference argument contains text, logical values, or empty values, those values are ignored; however, values with the value zero are included.
 * @param {*} finance_rate The interest rate you pay on the money used in the cash flows.
 * @param {*} reinvest_rate The interest rate you receive on the cash flows as you reinvest them.
 * @returns
 */
export function MIRR(values, finance_rate, reinvest_rate) {
  values = cashFlows(values)
  finance_rate = utils.parseNumber(finance_rate)
  reinvest_rate = utils.parseNumber(reinvest_rate)

  const invalid = utils.anyError(values, finance_rate, reinvest_rate)
  if (invalid) {
    return invalid
  }

  // Initialize number of values
  const n = values.length

  // Discount costs to period zero and compound receipts to the last period.
  let costs = 0
  let receipts = 0

  for (let i = 0; i < n; i++) {
    if (values[i] < 0) {
      costs -= values[i] / Math.pow(1 + finance_rate, i)
    } else if (values[i] > 0) {
      receipts += values[i] * Math.pow(1 + reinvest_rate, n - 1 - i)
    }
  }

  if (costs === 0 || receipts === 0) {
    return error.div0
  }

  return utils.finiteOrNum(Math.pow(receipts / costs, 1 / (n - 1)) - 1)
}

/**
 * Returns the annual nominal interest rate.
 *
 * Category: Financial
 *
 * @param {*} effect_rate The effective interest rate.
 * @param {*} npery The number of compounding periods per year.
 * @returns
 */
export function NOMINAL(effect_rate, npery) {
  effect_rate = requiredNumber(effect_rate)
  npery = requiredNumber(npery)

  const invalid = utils.anyError(effect_rate, npery)
  if (invalid) {
    return invalid
  }

  // Return error if rate <=0 or periods < 1
  if (effect_rate <= 0 || npery < 1) {
    return error.num
  }

  // Truncate periods if it is not an integer
  npery = Math.trunc(npery)

  // Return nominal annual interest rate
  return (Math.pow(effect_rate + 1, 1 / npery) - 1) * npery
}

/**
 * Returns the number of periods for an investment.
 *
 * Category: Financial
 *
 * @param {*} rate The interest rate per period.
 * @param {*} pmt The payment made each period; it cannot change over the life of the annuity. Typically, pmt contains principal and interest but no other fees or taxes.
 * @param {*} pv The present value, or the lump-sum amount that a series of future payments is worth right now.
 * @param {*} [fv] Optional. The future value, or a cash balance you want to attain after the last payment is made. If fv is omitted, it is assumed to be 0 (the future value of a loan, for example, is 0).
 * @param {*} [type] Optional. The number 0 or 1 and indicates when payments are due.
 * @returns
 */
export function NPER(rate, pmt, pv, fv, type) {
  rate = utils.parseNumber(rate)
  pmt = utils.parseNumber(pmt)
  pv = utils.parseNumber(pv)
  fv = utils.parseNumber(fv)
  type = utils.parseNumber(type)

  const invalid = utils.anyError(rate, pmt, pv, fv, type)
  if (invalid) {
    return invalid
  }

  if (rate <= -1) {
    return error.num
  }

  if (rate === 0) {
    return pmt === 0 ? error.div0 : utils.finiteOrNum(-(pv + fv) / pmt)
  }

  const payment = type ? pmt * (1 + rate) : pmt

  return utils.finiteOrNum(Math.log((payment - fv * rate) / (pv * rate + payment)) / Math.log(1 + rate))
}

/**
 * Returns the net present value of an investment based on a series of periodic cash flows and a discount rate.
 *
 * Category: Financial
 *
 * @param {*} rate The rate of discount over the length of one period.
 * @param {*} args value1, value2, ... Value1 is required, subsequent values are optional. 1 to 254 arguments representing the payments and income.
 - value1, value2, ... must be equally spaced in time and occur at the end of each period.
 - NPV uses the order of value1, value2, ... to interpret the order of cash flows. Be sure to enter your payment and income values in the correct sequence.
 - Arguments that are empty values, logical values, or text representations of numbers, error values, or text that cannot be translated into numbers are ignored.
 - If an argument is an array or reference, only numbers in that array or reference are counted. Empty values, logical values, text, or error values in the array or reference are ignored.
 * @returns
 */
export function NPV(rate, ...args) {
  if (args.length === 0) {
    return error.value
  }

  rate = utils.parseNumber(rate)

  if (rate instanceof Error) {
    return rate
  }

  // Excel takes a subnormal discount factor for 0
  if (Math.abs(1 / (1 + rate)) < MIN_NORMAL || rate === -1) {
    return error.div0
  }

  let value = 0
  let period = 0

  for (const arg of args) {
    // An element that a calculated array lacks is no empty cell
    if (Array.isArray(arg) && arg.flat(Infinity).includes(undefined)) {
      return error.na
    }

    // Only numbers count in an array, a value passed directly has to be one
    const flows = Array.isArray(arg) ? arg.flat(Infinity).filter((flow) => typeof flow === 'number') : [arg]

    for (const flow of flows) {
      const number = utils.parseNumber(flow)

      if (number instanceof Error) {
        return number
      }

      period++
      value += number / Math.pow(1 + rate, period)
    }
  }

  return utils.finiteOrNum(value)
}

/**
 * Returns the price per $100 face value of a security with an odd first period.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} issue The security's issue date.
 * @param {*} first_coupon The security's first coupon date.
 * @param {*} rate The security's annual coupon rate.
 * @param {*} yld The security's annual yield.
 * @param {*} redemption The security's redemption value per $100 face value.
 * @param {*} frequency The number of coupon payments per year. For annual payments, frequency = 1; for semiannual, frequency = 2; for quarterly, frequency = 4.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function ODDFPRICE(settlement, maturity, issue, first_coupon, rate, yld, redemption, frequency, basis) {
  settlement = requiredDate(settlement)
  maturity = requiredDate(maturity)
  issue = requiredDate(issue)
  first_coupon = requiredDate(first_coupon)
  rate = requiredNumber(rate)
  yld = requiredNumber(yld)
  redemption = requiredNumber(redemption)
  basis = parseBasis(basis)
  frequency = parseFrequency(frequency)

  const invalid = utils.anyError(settlement, maturity, issue, first_coupon, rate, yld, redemption, frequency, basis)
  if (invalid) {
    return invalid
  }

  const schedule = oddFirstSchedule(settlement, maturity, issue, first_coupon, frequency, basis)

  if (schedule instanceof Error) {
    return schedule
  }

  if (rate < 0 || yld < 0 || redemption <= 0) {
    return error.num
  }

  if (Math.pow(1 + yld / frequency, schedule.toFirst + schedule.count) === Infinity) {
    return error.num
  }

  return utils.finiteOrNum(oddFirstPrice(schedule, rate, yld, redemption))
}

/**
 * Returns the yield of a security with an odd first period.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} issue The security's issue date.
 * @param {*} first_coupon The security's first coupon date.
 * @param {*} rate The security's annual coupon rate.
 * @param {*} pr The security's price per $100 face value.
 * @param {*} redemption The security's redemption value per $100 face value.
 * @param {*} frequency The number of coupon payments per year. For annual payments, frequency = 1; for semiannual, frequency = 2; for quarterly, frequency = 4.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function ODDFYIELD(settlement, maturity, issue, first_coupon, rate, pr, redemption, frequency, basis) {
  settlement = requiredDate(settlement)
  maturity = requiredDate(maturity)
  issue = requiredDate(issue)
  first_coupon = requiredDate(first_coupon)
  rate = requiredNumber(rate)
  pr = requiredNumber(pr)
  redemption = requiredNumber(redemption)
  basis = parseBasis(basis)
  frequency = parseFrequency(frequency)

  const invalid = utils.anyError(settlement, maturity, issue, first_coupon, rate, pr, redemption, frequency, basis)
  if (invalid) {
    return invalid
  }

  const schedule = oddFirstSchedule(settlement, maturity, issue, first_coupon, frequency, basis)

  if (schedule instanceof Error) {
    return schedule
  }

  if (rate < 0 || pr <= 0 || redemption <= 0) {
    return error.num
  }

  const priceAt = (yld) => oddFirstPrice(schedule, rate, yld, redemption)

  return yieldOfPrice(priceAt, couponSchedule(settlement, maturity, frequency, basis), rate, pr, redemption)
}

/**
 * Returns the price per $100 face value of a security with an odd last period.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} last_interest The security's last coupon date.
 * @param {*} rate The security's annual coupon rate.
 * @param {*} yld The security's annual yield.
 * @param {*} redemption The security's redemption value per $100 face value.
 * @param {*} frequency The number of coupon payments per year. For annual payments, frequency = 1; for semiannual, frequency = 2; for quarterly, frequency = 4.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function ODDLPRICE(settlement, maturity, last_interest, rate, yld, redemption, frequency, basis) {
  settlement = requiredDate(settlement)
  maturity = requiredDate(maturity)
  last_interest = requiredDate(last_interest)
  rate = requiredNumber(rate)
  yld = requiredNumber(yld)
  redemption = requiredNumber(redemption)
  basis = parseBasis(basis)
  frequency = parseFrequency(frequency)

  const invalid = utils.anyError(settlement, maturity, last_interest, rate, yld, redemption, frequency, basis)
  if (invalid) {
    return invalid
  }

  const schedule = oddLastSchedule(settlement, maturity, last_interest, frequency, basis)

  if (schedule instanceof Error) {
    return schedule
  }

  if (rate < 0 || yld < 0 || redemption <= 0) {
    return error.num
  }

  const payment = lastPayment(rate, frequency)

  return (redemption + payment * schedule.coupon) / (1 + (yld / frequency) * schedule.left) - payment * schedule.accrued
}

/**
 * Returns the yield of a security with an odd last period.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} last_interest The security's last coupon date.
 * @param {*} rate The security's annual coupon rate.
 * @param {*} pr The security's price per $100 face value.
 * @param {*} redemption The security's redemption value per $100 face value.
 * @param {*} frequency The number of coupon payments per year. For annual payments, frequency = 1; for semiannual, frequency = 2; for quarterly, frequency = 4.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function ODDLYIELD(settlement, maturity, last_interest, rate, pr, redemption, frequency, basis) {
  settlement = requiredDate(settlement)
  maturity = requiredDate(maturity)
  last_interest = requiredDate(last_interest)
  rate = requiredNumber(rate)
  pr = requiredNumber(pr)
  redemption = requiredNumber(redemption)
  basis = parseBasis(basis)
  frequency = parseFrequency(frequency)

  const invalid = utils.anyError(settlement, maturity, last_interest, rate, pr, redemption, frequency, basis)
  if (invalid) {
    return invalid
  }

  const schedule = oddLastSchedule(settlement, maturity, last_interest, frequency, basis)

  if (schedule instanceof Error) {
    return schedule
  }

  if (rate < 0 || pr <= 0 || redemption <= 0) {
    return error.num
  }

  if (schedule.left === 0) {
    return 0
  }

  const payment = lastPayment(rate, frequency)
  const paid = pr + payment * schedule.accrued

  const yld = ((redemption + payment * schedule.coupon - paid) / paid) * (frequency / schedule.left)

  return Number.isFinite(yld) ? yld : 0
}

/**
 * Returns the number of periods required by an investment to reach a specified value.
 *
 * Category: Financial
 *
 * @param {*} rate Rate is the interest rate per period.
 * @param {*} pv Pv is the present value of the investment.
 * @param {*} fv Fv is the desired future value of the investment.
 * @returns
 */
export function PDURATION(rate, pv, fv) {
  rate = utils.parseNumber(rate)
  pv = utils.parseNumber(pv)
  fv = utils.parseNumber(fv)

  const invalid = utils.anyError(rate, pv, fv)
  if (invalid) {
    return invalid
  }

  // Return error if any of the parameters is not positive
  if (rate <= 0 || pv <= 0 || fv <= 0) {
    return error.num
  }

  // Return number of periods
  return utils.finiteOrNum((Math.log(fv) - Math.log(pv)) / Math.log1p(rate))
}

/**
 * Returns the periodic payment for an annuity.
 *
 * Category: Financial
 *
 * @param {*} rate The interest rate for the loan.
 * @param {*} nper The total number of payments for the loan.
 * @param {*} pv The present value, or the total amount that a series of future payments is worth now; also known as the principal.
 * @param {*} [fv] Optional. The future value, or a cash balance you want to attain after the last payment is made. If fv is omitted, it is assumed to be 0 (zero), that is, the future value of a loan is 0.
 * @param {*} [type] Optional. The number 0 (zero) or 1 and indicates when payments are due.
 * @returns
 */
export function PMT(rate, nper, pv, fv, type) {
  rate = utils.parseNumber(rate)
  nper = utils.parseNumber(nper)
  pv = utils.parseNumber(pv)
  fv = utils.parseNumber(fv)
  type = utils.parseNumber(type)

  const invalid = utils.anyError(rate, nper, pv, fv, type)
  if (invalid) {
    return invalid
  }

  if (rate === -1 || isOverflowing(rate, nper, pv, fv)) {
    return error.num
  }

  // The interest on the present value, and what adds up to the present and the future value
  const payment = pv * rate + (pv + fv) / annuity(rate, nper)

  // Any type other than 0 stands for payments at the beginning of the period
  return utils.finiteOrNum(-(type ? payment / (1 + rate) : payment))
}

/**
 * Returns the payment on the principal for an investment for a given period.
 *
 * Category: Financial
 *
 * @param {*} rate The interest rate per period.
 * @param {*} per Specifies the period and must be in the range 1 to nper.
 * @param {*} nper The total number of payment periods in an annuity.
 * @param {*} pv The present value — the total amount that a series of future payments is worth now.
 * @param {*} [fv] Optional. The future value, or a cash balance you want to attain after the last payment is made. If fv is omitted, it is assumed to be 0 (zero), that is, the future value of a loan is 0.
 * @param {*} [type] Optional. The number 0 or 1 and indicates when payments are due.
 * @returns
 */
export function PPMT(rate, per, nper, pv, fv, type) {
  rate = utils.parseNumber(rate)
  per = utils.parseNumber(per)
  nper = utils.parseNumber(nper)
  pv = utils.parseNumber(pv)
  fv = utils.parseNumber(fv)
  type = utils.parseNumber(type)

  const invalid = utils.anyError(rate, per, nper, pv, fv, type)
  if (invalid) {
    return invalid
  }

  // Return error if period is not between 1 and nper
  if (per < 1 || per > nper || rate === -1 || isOverflowing(rate, nper, pv, fv)) {
    return error.num
  }

  if (type) {
    const payment = PMT(rate, nper, pv, fv, type)
    const interest = IPMT(rate, per, nper, pv, fv, type)

    return utils.anyError(payment, interest) || payment - interest
  }

  // The principal repaid grows by the rate from one period to the next
  return utils.finiteOrNum((-(pv + fv) / annuity(rate, nper)) * Math.pow(1 + rate, per - 1))
}

/**
 * Returns the price per $100 face value of a security that pays periodic interest.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} rate The security's annual coupon rate.
 * @param {*} yld The security's annual yield.
 * @param {*} redemption The security's redemption value per $100 face value.
 * @param {*} frequency The number of coupon payments per year. For annual payments, frequency = 1; for semiannual, frequency = 2; for quarterly, frequency = 4.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function PRICE(settlement, maturity, rate, yld, redemption, frequency, basis) {
  basis = parseBasis(basis)
  settlement = requiredDate(settlement)
  maturity = requiredDate(maturity)
  rate = requiredNumber(rate)
  yld = requiredNumber(yld)
  redemption = requiredNumber(redemption)
  frequency = parseFrequency(frequency)

  const invalid = utils.anyError(basis, settlement, maturity, rate, yld, redemption, frequency)
  if (invalid) {
    return invalid
  }

  if (rate < 0 || yld < 0 || redemption <= 0) {
    return error.num
  }

  const schedule = pricedSchedule(settlement, maturity, frequency, basis)

  if (schedule instanceof Error) {
    return schedule
  }

  const payment = (100 * rate) / frequency
  const accrued = payment * schedule.accrued

  // One coupon left is discounted by simple interest
  if (schedule.count === 1) {
    return utils.finiteOrNum((redemption + payment) / (1 + (yld / frequency) * schedule.toNext) - accrued)
  }

  if (growthToMaturity(schedule, yld) === Infinity) {
    return error.num
  }

  return utils.finiteOrNum(discountedPayments(schedule, payment, yld, redemption).value - accrued)
}

/**
 * Returns the price per $100 face value of a discounted security.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} discount The security's discount rate.
 * @param {*} redemption The security's redemption value per $100 face value.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function PRICEDISC(settlement, maturity, discount, redemption, basis) {
  const years = yearsToMaturity(settlement, maturity, discount, redemption, basis)

  if (years instanceof Error) {
    return years
  }

  discount = utils.parseNumber(discount)
  redemption = utils.parseNumber(redemption)

  return utils.finiteOrNum(redemption - discount * redemption * years)
}

/**
 * Returns the price per $100 face value of a security that pays interest at maturity.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} issue The security's issue date.
 * @param {*} rate The security's annual coupon rate.
 * @param {*} yld The security's annual yield.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function PRICEMAT(settlement, maturity, issue, rate, yld, basis) {
  basis = parseBasis(basis)
  settlement = requiredDate(settlement)
  maturity = requiredDate(maturity)
  issue = requiredDate(issue)
  rate = requiredNumber(rate)
  yld = requiredNumber(yld)

  const invalid = utils.anyError(basis, settlement, maturity, issue, rate, yld)
  if (invalid) {
    return invalid
  }

  if (rate < 0 || yld < 0 || issue >= settlement || settlement >= maturity) {
    return error.num
  }

  const { toSettlement, toMaturity, left } = maturityFractions(settlement, maturity, issue, basis)

  return ((1 + toMaturity * rate) / (1 + left * yld) - toSettlement * rate) * 100
}

/**
 * Returns the present value of an investment.
 *
 * Category: Financial
 *
 * @param {*} rate The interest rate per period. For example, if you obtain an automobile loan at a 10 percent annual interest rate and make monthly payments, your interest rate per month is 10%/12, or 0.83%. You would enter 10%/12, or 0.83%, or 0.0083, into the formula as the rate.
 * @param {*} nper The total number of payment periods in an annuity. For example, if you get a four-year car loan and make monthly payments, your loan has 4*12 (or 48) periods. You would enter 48 into the formula for nper.
 * @param {*} pmt The payment made each period and cannot change over the life of the annuity. Typically, pmt includes principal and interest but no other fees or taxes. For example, the monthly payments on a $10,000, four-year car loan at 12 percent are $263.33. You would enter -263.33 into the formula as the pmt. If pmt is omitted, you must include the fv argument.
 * @param {*} [fv] Optional. The future value, or a cash balance you want to attain after the last payment is made. If fv is omitted, it is assumed to be 0 (the future value of a loan, for example, is 0). For example, if you want to save $50,000 to pay for a special project in 18 years, then $50,000 is the future value. You could then make a conservative guess at an interest rate and determine how much you must save each month. If fv is omitted, you must include the pmt argument.
 * @param {*} [type] Optional. The number 0 or 1 and indicates when payments are due.
 * @returns
 */
export function PV(rate, per, pmt, fv, type) {
  rate = utils.parseNumber(rate)
  per = utils.parseNumber(per)
  pmt = utils.parseNumber(pmt)
  fv = utils.parseNumber(fv)
  type = utils.parseNumber(type)

  const invalid = utils.anyError(rate, per, pmt, fv, type)
  if (invalid) {
    return invalid
  }

  if (rate === -1) {
    return error.div0
  }

  if (rate === 0) {
    return utils.finiteOrNum(-pmt * per - fv)
  }

  const growth = Math.pow(1 + rate, per)
  // Any type other than 0 stands for payments at the beginning of the period
  const due = type ? pmt * (1 + rate) : pmt

  return utils.finiteOrNum((((1 - growth) / rate) * due - fv) / growth)
}

/**
 * Returns the interest rate per period of an annuity.
 *
 * Category: Financial
 *
 * @param {*} nper The total number of payment periods in an annuity.
 * @param {*} pmt The payment made each period and cannot change over the life of the annuity. Typically, pmt includes principal and interest but no other fees or taxes. If pmt is omitted, you must include the fv argument.
 * @param {*} pv The present value — the total amount that a series of future payments is worth now.
 * @param {*} [fv] Optional. The future value, or a cash balance you want to attain after the last payment is made. If fv is omitted, it is assumed to be 0 (the future value of a loan, for example, is 0). If fv is omitted, you must include the pmt argument.
 * @param {*} [type] Optional. The number 0 or 1 and indicates when payments are due.
 * @param {*} [guess] Optional. Your guess for what the rate will be. If you omit guess, it is assumed to be 10 percent. If RATE does not converge, try different values for guess. RATE usually converges if guess is between 0 and 1.
 - If you omit guess, it is assumed to be 10 percent.
 - If RATE does not converge, try different values for guess. RATE usually converges if guess is between 0 and 1.
 * @returns
 */
export function RATE(nper, pmt, pv, fv, type, guess) {
  nper = utils.parseNumber(nper)
  pmt = utils.parseNumber(pmt)
  pv = utils.parseNumber(pv)
  fv = utils.parseNumber(fv)
  type = utils.parseNumber(type)
  guess = guess === undefined ? 0.1 : utils.parseNumber(guess)

  const invalid = utils.anyError(nper, pmt, pv, fv, type, guess)
  if (invalid) {
    return invalid
  }

  if (nper <= 0) {
    return error.num
  }

  const balance = (rate) => {
    const growth = Math.pow(1 + rate, nper)
    const payments = Math.abs(rate) < 0.01 ? annuity(rate, nper) : (growth - 1) / rate

    // Any type other than 0 stands for payments at the beginning of the period
    return pv * growth + pmt * (type ? 1 + rate : 1) * payments + fv
  }

  // The secant method from these two points and with this limit gives the digits of Excel, and #NUM! where it does
  const second = guess === 0 ? 0.001 : guess * 0.99
  const rate = secantRate(balance, guess, second)

  // With payments at the beginning nothing is owed at a rate of -100% either. The present values have no such root.
  return type && !(rate > -0.999) ? secantRate((r) => balance(r) / Math.pow(1 + r, nper), guess, second) : rate
}

/**
 * Returns the amount received at maturity for a fully invested security.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} investment The amount invested in the security.
 * @param {*} discount The security's discount rate.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function RECEIVED(settlement, maturity, investment, discount, basis) {
  const years = yearsToMaturity(settlement, maturity, investment, discount, basis)

  if (years instanceof Error) {
    return years
  }

  investment = utils.parseNumber(investment)
  discount = utils.parseNumber(discount)

  const share = 1 - discount * years

  return share > 0 ? investment / share : error.num
}

/**
 * Returns an equivalent interest rate for the growth of an investment.
 *
 * Category: Financial
 *
 * @param {*} nper Nper is the number of periods for the investment.
 * @param {*} pv Pv is the present value of the investment.
 * @param {*} fv Fv is the future value of the investment.
 * @returns
 */
export function RRI(nper, pv, fv) {
  nper = utils.parseNumber(nper)
  pv = utils.parseNumber(pv)
  fv = utils.parseNumber(fv)

  const invalid = utils.anyError(nper, pv, fv)
  if (invalid) {
    return invalid
  }

  // Return error if there is no period or nothing to grow from
  if (nper <= 0 || pv === 0) {
    return error.num
  }

  // Return equivalent interest rate
  return utils.finiteOrNum(Math.pow(fv / pv, 1 / nper) - 1)
}

/**
 * Returns the straight-line depreciation of an asset for one period.
 *
 * Category: Financial
 *
 * @param {*} cost The initial cost of the asset.
 * @param {*} salvage The value at the end of the depreciation (sometimes called the salvage value of the asset).
 * @param {*} life The number of periods over which the asset is depreciated (sometimes called the useful life of the asset).
 * @returns
 */
export function SLN(cost, salvage, life) {
  cost = utils.parseNumber(cost)
  salvage = utils.parseNumber(salvage)
  life = utils.parseNumber(life)

  const invalid = utils.anyError(cost, salvage, life)
  if (invalid) {
    return invalid
  }

  // Return error if life equal to 0 (zero)
  if (life === 0) {
    return error.div0
  }

  // Return straight-line depreciation
  return utils.finiteOrNum((cost - salvage) / life)
}

/**
 * Returns the sum-of-years' digits depreciation of an asset for a specified period.
 *
 * Category: Financial
 *
 * @param {*} cost The initial cost of the asset.
 * @param {*} salvage The value at the end of the depreciation (sometimes called the salvage value of the asset).
 * @param {*} life The number of periods over which the asset is depreciated (sometimes called the useful life of the asset).
 * @param {*} per The period and must use the same units as life.
 * @returns
 */
export function SYD(cost, salvage, life, per) {
  // Return error if any of the parameters is not a number
  cost = utils.parseNumber(cost)
  salvage = utils.parseNumber(salvage)
  life = utils.parseNumber(life)
  per = utils.parseNumber(per)

  const invalid = utils.anyError(cost, salvage, life, per)
  if (invalid) {
    return invalid
  }

  // Return error if there is no life or the salvage value is negative
  if (life <= 0 || salvage < 0) {
    return error.num
  }

  // Return error if period is lower than 1 or greater than life
  if (per < 1 || per > life) {
    return error.num
  }

  const digits = life * (life + 1)

  // Return sum-of-years' digits depreciation
  return digits === Infinity ? error.div0 : utils.finiteOrNum(((cost - salvage) * (life - per + 1) * 2) / digits)
}

/**
 * Returns the bond-equivalent yield for a Treasury bill.
 *
 * Category: Financial
 *
 * @param {*} settlement The Treasury bill's settlement date. The security settlement date is the date after the issue date when the Treasury bill is traded to the buyer.
 * @param {*} maturity The Treasury bill's maturity date. The maturity date is the date when the Treasury bill expires.
 * @param {*} discount The Treasury bill's discount rate.
 * @returns
 */
export function TBILLEQ(settlement, maturity, discount) {
  const days = treasuryBillDays(settlement, maturity, discount)

  if (days instanceof Error) {
    return days
  }

  discount = utils.parseNumber(discount)
  const price = 100 - (100 * discount * days) / 360

  if (price <= 0) {
    return error.num
  }

  if (days <= 182) {
    return (365 * discount) / (360 - discount * days)
  }

  // A bill of more than half a year is compared with a bond that pays a coupon in between
  const years = Math.min(days, 365) / 365

  return (-2 * years + 2 * Math.sqrt(years * years - (2 * years - 1) * (1 - 100 / price))) / (2 * years - 1)
}

/**
 * Returns the price per $100 face value for a Treasury bill.
 *
 * Category: Financial
 *
 * @param {*} settlement The Treasury bill's settlement date. The security settlement date is the date after the issue date when the Treasury bill is traded to the buyer.
 * @param {*} maturity The Treasury bill's maturity date. The maturity date is the date when the Treasury bill expires.
 * @param {*} discount The Treasury bill's discount rate.
 * @returns
 */
export function TBILLPRICE(settlement, maturity, discount) {
  const days = treasuryBillDays(settlement, maturity, discount)

  if (days instanceof Error) {
    return days
  }

  discount = utils.parseNumber(discount)
  const price = 100 * (1 - (discount * days) / 360)

  return price > 0 ? price : error.num
}

/**
 * Returns the yield for a Treasury bill.
 *
 * Category: Financial
 *
 * @param {*} settlement The Treasury bill's settlement date. The security settlement date is the date after the issue date when the Treasury bill is traded to the buyer.
 * @param {*} maturity The Treasury bill's maturity date. The maturity date is the date when the Treasury bill expires.
 * @param {*} pr The Treasury bill's price per $100 face value.
 * @returns
 */
export function TBILLYIELD(settlement, maturity, pr) {
  const days = treasuryBillDays(settlement, maturity, pr)

  if (days instanceof Error) {
    return days
  }

  pr = utils.parseNumber(pr)

  return utils.finiteOrNum(((100 - pr) / pr) * (360 / days))
}

/**
 * Returns the depreciation of an asset for a specified or partial period by using a declining balance method.
 *
 * Category: Financial
 *
 * @param {*} cost The initial cost of the asset.
 * @param {*} salvage The value at the end of the depreciation (sometimes called the salvage value of the asset).
 * @param {*} life The number of periods over which the asset is depreciated (sometimes called the useful life of the asset).
 * @param {*} start_period The starting period for which you want to calculate the depreciation. It must use the same units as life.
 * @param {*} end_period The ending period for which you want to calculate the depreciation. It must use the same units as life.
 * @param {*} [factor] Optional. The rate at which the balance declines. If factor is omitted, it is assumed to be 2 (the double-declining balance method).
 * @param {*} [no_switch] Optional. Whether to stay with the declining balance when the straight-line depreciation is greater. If omitted, it is FALSE.
 * @returns
 */
export function VDB(cost, salvage, life, start_period, end_period, factor, no_switch) {
  cost = utils.parseNumber(cost)
  salvage = utils.parseNumber(salvage)
  life = utils.parseNumber(life)
  start_period = utils.parseNumber(start_period)
  end_period = utils.parseNumber(end_period)
  factor = factor === undefined ? 2 : utils.parseNumber(factor)
  no_switch = utils.parseBool(no_switch)

  const invalid = utils.anyError(cost, salvage, life, start_period, end_period, factor, no_switch)
  if (invalid) {
    return invalid
  }

  if (cost < 0 || salvage < 0 || life <= 0 || factor <= 0) {
    return error.num
  }

  if (start_period < 0 || end_period < start_period || end_period > life || end_period > MAX_PERIODS) {
    return error.num
  }

  const first = Math.floor(start_period)
  const last = Math.ceil(end_period)

  if (no_switch) {
    let total = 0

    for (let i = first + 1; i <= last; i++) {
      let share = 1

      if (i === first + 1) {
        share = Math.min(end_period, first + 1) - start_period
      } else if (i === last) {
        share = end_period + 1 - last
      }

      total += share * decliningBalance(cost, salvage, life, i, factor)
    }

    return total
  }

  // Depreciation of the whole periods from `from` to `to`, starting with the value left at `from`
  const between = (from, to) => {
    const value = cost - switchingBalance(cost, salvage, life, life, from, factor)

    return switchingBalance(value, salvage, life, life - from, to - from, factor)
  }

  // Parts of the first and the last period outside the range
  let outside = 0

  if (!isNearlyEqual(start_period, first)) {
    outside += (start_period - first) * between(first, first + 1)
  }

  if (!isNearlyEqual(end_period, last)) {
    outside += (last - end_period) * between(last - 1, last)
  }

  return between(first, last) - outside
}

/**
 * Returns the internal rate of return for a schedule of cash flows that is not necessarily periodic.
 *
 * Category: Financial
 *
 * @param {*} values A series of cash flows that corresponds to a schedule of payments in dates. The first payment is optional and corresponds to a cost or payment that occurs at the beginning of the investment. If the first value is a cost or payment, it must be a negative value. All succeeding payments are discounted based on a 365-day year. The series of values must contain at least one positive and one negative value.
 * @param {*} dates A schedule of payment dates that corresponds to the cash flow payments. Dates may occur in any order. Dates should be entered by using the DATE function, or as results of other formulas or functions. For example, use DATE(2008,5,23) for the 23rd day of May, 2008. Problems can occur if dates are entered as text. .
 * @param {*} [guess] Optional. A number that you guess is close to the result of XIRR.
 * @returns
 */
export function XIRR(values, dates, guess) {
  if (values === undefined || dates === undefined) {
    return error.na
  }

  guess = guess === undefined ? 0.1 : requiredNumber(guess)

  if (guess instanceof Error) {
    return guess
  }

  const single = utils.anyError(
    Array.isArray(values) ? 0 : requiredNumber(values),
    Array.isArray(dates) ? 0 : parseSerial(dates)
  )

  // A date before 1900 is no error before the flows are counted
  if (single && single !== error.num) {
    return single
  }

  if (guess <= -1) {
    return error.num
  }

  values = [values].flat(Infinity)
  dates = [dates].flat(Infinity)

  if (values.length !== dates.length) {
    return error.num
  }

  if (values.length < 2) {
    return error.na
  }

  const days = dates.map((date) => parseSerial(date ?? 0))
  const flows = values.map((flow) => requiredNumber(flow ?? 0))
  const invalid = utils.anyError(...days) || utils.anyError(...flows)

  if (invalid) {
    return invalid
  }

  // Return error if the flows do not contain at least one positive value and one negative value
  if (!flows.some((flow) => flow > 0) || !flows.some((flow) => flow < 0)) {
    return error.num
  }

  const laterFlows = (rate) =>
    flows.reduce((sum, flow, i) => (i > 0 ? sum + flow / Math.pow(1 + rate, (days[i] - days[0]) / 365) : 0), 0)

  return utils.catchError(() => searchRate(laterFlows, flows[0], guess))
}

/**
 * Returns the net present value for a schedule of cash flows that is not necessarily periodic.
 *
 * Category: Financial
 *
 * @param {*} rate The discount rate to apply to the cash flows.
 * @param {*} values A series of cash flows that corresponds to a schedule of payments in dates. The first payment is optional and corresponds to a cost or payment that occurs at the beginning of the investment. If the first value is a cost or payment, it must be a negative value. All succeeding payments are discounted based on a 365-day year. The series of values must contain at least one positive value and one negative value.
 * @param {*} dates A schedule of payment dates that corresponds to the cash flow payments. The first payment date indicates the beginning of the schedule of payments. All other dates must be later than this date, but they may occur in any order.
 * @returns
 */
export function XNPV(rate, values, dates) {
  if (rate === undefined || values === undefined || dates === undefined) {
    return error.na
  }

  rate = requiredNumber(rate)

  if (rate instanceof Error) {
    return rate
  }

  const lists = pairedLists(values, dates)

  if (lists instanceof Error) {
    return lists
  }

  const { flows, days } = lists
  const first = parseSerial(days[0])
  const isSingle = flows.length === 1
  let result = 0

  for (let i = 0; i < flows.length; i++) {
    if (flows[i] instanceof Error) {
      return flows[i]
    }

    const day = parseSerial(days[i])

    // Excel answers #NUM! to whatever it cannot use after the first pair, except to an error it is given
    if (day instanceof Error) {
      return i > 0 && !(days[i] instanceof Error) ? error.num : day
    }

    // Return error if a date is before the first one or before 1900
    if (day < first || first < 1) {
      return error.num
    }

    const flow = flows[i] ?? 0

    // Text counts as a number only when it is the single flow
    if (typeof flow === 'boolean' || (typeof flow !== 'number' && !isSingle)) {
      return i > 0 ? error.num : error.value
    }

    const amount = utils.parseNumber(flow)

    if (amount instanceof Error) {
      return amount
    }

    const factor = Math.pow(1 + rate, (day - first) / 365)

    // Return error if there is no growth to discount by
    if (rate <= -1 || factor === Infinity) {
      return error.num
    }

    result += amount / factor
  }

  return utils.finiteOrNum(result)
}

/**
 * Returns the yield on a security that pays periodic interest.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} rate The security's annual coupon rate.
 * @param {*} pr The security's price per $100 face value.
 * @param {*} redemption The security's redemption value per $100 face value.
 * @param {*} frequency The number of coupon payments per year. For annual payments, frequency = 1; for semiannual, frequency = 2; for quarterly, frequency = 4.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function YIELD(settlement, maturity, rate, pr, redemption, frequency, basis) {
  basis = parseBasis(basis)
  settlement = requiredDate(settlement)
  maturity = requiredDate(maturity)
  rate = requiredNumber(rate)
  pr = requiredNumber(pr)
  redemption = requiredNumber(redemption)
  frequency = parseFrequency(frequency)

  const invalid = utils.anyError(basis, settlement, maturity, rate, pr, redemption, frequency)
  if (invalid) {
    return invalid
  }

  if (rate < 0 || pr <= 0 || redemption <= 0) {
    return error.num
  }

  const schedule = pricedSchedule(settlement, maturity, frequency, basis)

  if (schedule instanceof Error) {
    return schedule
  }

  if (schedule.count === 1) {
    return utils.finiteOrNum(lastCouponYield(schedule, rate, pr, redemption))
  }

  const payment = (100 * rate) / frequency
  const priceAt = (yld) => discountedPayments(schedule, payment, yld, redemption).value - payment * schedule.accrued

  return yieldOfPrice(priceAt, schedule, rate, pr, redemption)
}

/**
 * Returns the annual yield for a discounted security.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} pr The security's price per $100 face value.
 * @param {*} redemption The security's redemption value per $100 face value.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function YIELDDISC(settlement, maturity, pr, redemption, basis) {
  const years = yearsToMaturity(settlement, maturity, pr, redemption, basis)

  if (years instanceof Error) {
    return years
  }

  pr = utils.parseNumber(pr)
  redemption = utils.parseNumber(redemption)

  return utils.finiteOrNum((redemption - pr) / pr / years)
}

/**
 * Returns the annual yield of a security that pays interest at maturity.
 *
 * Category: Financial
 *
 * @param {*} settlement The security's settlement date. The security settlement date is the date after the issue date when the security is traded to the buyer.
 * @param {*} maturity The security's maturity date. The maturity date is the date when the security expires.
 * @param {*} issue The security's issue date.
 * @param {*} rate The security's annual coupon rate.
 * @param {*} pr The security's price per $100 face value.
 * @param {*} [basis] Optional. The type of day count basis to use.
 * @returns
 */
export function YIELDMAT(settlement, maturity, issue, rate, pr, basis) {
  basis = parseBasis(basis)
  settlement = requiredDate(settlement)
  maturity = requiredDate(maturity)
  issue = requiredDate(issue)
  rate = requiredNumber(rate)
  pr = requiredNumber(pr)

  const invalid = utils.anyError(basis, settlement, maturity, issue, rate, pr)
  if (invalid) {
    return invalid
  }

  if (rate < 0 || pr <= 0 || issue >= settlement || settlement >= maturity) {
    return error.num
  }

  const { toSettlement, toMaturity, left } = maturityFractions(settlement, maturity, issue, basis)
  const paid = pr / 100 + toSettlement * rate

  return (1 + toMaturity * rate - paid) / paid / left
}
