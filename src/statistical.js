import jStat from 'jstat'

import * as error from './utils/error.js'
import * as evalExpression from './utils/criteria-eval.js'
import * as mathTrig from './math-trig.js'
import * as lookup from './lookup-reference.js'
import * as utils from './utils/common.js'

import {
  betaDensity,
  betaQuantile,
  betaTails,
  binomialDensity,
  gammaFunction,
  gammaQuantile,
  gammaTails,
  logGamma,
  normalCdf,
  normalDensity,
  normalQuantile,
  poissonDensity,
  tDensity,
  tUpper,
  tUpperInverse
} from './utils/special-functions.js'

import {
  confidenceInterval,
  detectSeasonality,
  etsModel,
  etsStatistic,
  forecast,
  prepareSeries
} from './utils/forecast-ets.js'
import { linest, predict } from './utils/regression.js'
import { T } from './text.js'

function finiteOrNum(number) {
  return Number.isFinite(number) ? number : error.num
}

function meanOf(numbers) {
  return numbers.reduce((sum, number) => sum + number, 0) / numbers.length
}

function sampleVariance(numbers) {
  const mean = meanOf(numbers)

  return numbers.reduce((sum, number) => sum + Math.pow(number - mean, 2), 0) / (numbers.length - 1)
}

// Pairs of numbers from two ranges of the same size; a pair with anything else in it is left out
function numberPairs(array1, array2) {
  const flat1 = [array1].flat(Infinity)
  const flat2 = [array2].flat(Infinity)

  if (flat1.length !== flat2.length) {
    return error.na
  }

  const pairs = flat1.map((value, i) => [value, flat2[i]])
  const invalid = pairs.find(([first, second]) => first instanceof Error || second instanceof Error)

  if (invalid) {
    return utils.anyError(...invalid)
  }

  return pairs.filter(([first, second]) => typeof first === 'number' && typeof second === 'number')
}

// Numbers of a single value given in place of a range: a logical value or an empty cell has none
function singleNumber(value) {
  const number = typeof value === 'boolean' || value === null || value === '' ? null : utils.parseNumber(value)

  if (number instanceof Error) {
    return value instanceof Error ? value : []
  }

  return number === null ? [] : [number]
}

function isDegrees(deg_freedom) {
  return deg_freedom >= 1 && deg_freedom <= 1e10
}

function gammaDensity(x, alpha, beta) {
  if (x === 0) {
    return alpha < 1 ? error.num : alpha === 1 ? 1 / beta : 0
  }

  const z = x / beta

  return alpha < 1 ? (poissonDensity(alpha, z) * alpha) / x : poissonDensity(alpha - 1, z) / beta
}

function fTails(x, deg_freedom1, deg_freedom2) {
  const scaled = deg_freedom1 * x
  const total = deg_freedom2 + scaled

  return betaTails(scaled / total, deg_freedom2 / total, deg_freedom1 / 2, deg_freedom2 / 2)
}

function fQuantile(probability, deg_freedom1, deg_freedom2, isUpper) {
  const { x, y } = betaQuantile(probability, deg_freedom1 / 2, deg_freedom2 / 2, isUpper)

  return finiteOrNum((deg_freedom2 * x) / (deg_freedom1 * y))
}

// Probabilities of at most and of more than `successes`
function binomialTails(successes, trials, probability) {
  if (successes < 0) {
    return { lower: 0, upper: 1 }
  }

  return successes >= trials
    ? { lower: 1, upper: 0 }
    : betaTails(1 - probability, probability, trials - successes, successes + 1)
}

function hypergeometricDensity(successes, sample, populationSuccesses, population) {
  const others = population - populationSuccesses
  const p = sample / population
  const q = (population - sample) / population

  return (
    (binomialDensity(successes, populationSuccesses, p, q) * binomialDensity(sample - successes, others, p, q)) /
    binomialDensity(sample, population, p, q)
  )
}

// Sum of the densities from `successes` down, on the side away from the mean
function hypergeometricTail(successes, sample, populationSuccesses, population) {
  let term = hypergeometricDensity(successes, sample, populationSuccesses, population)
  let sum = term

  for (let i = successes; i > 0 && term > sum * 1e-17; i--) {
    term *= ((i / (sample - i + 1)) * (population - populationSuccesses - sample + i)) / (populationSuccesses - i + 1)
    sum += term
  }

  return sum
}

/**
 * Reads two paired ranges as numbers, without the pairs that have an empty cell.
 *
 * @param {*} array1
 * @param {*} array2
 * @returns {[number[], number[]]|Error} #N/A for ranges of different lengths, #DIV/0! when no pair is left.
 */
function parsePairs(array1, array2) {
  if (!utils.isDefined(array1) || !utils.isDefined(array2)) {
    return error.value
  }

  const flat1 = utils.flatten(array1)
  const flat2 = utils.flatten(array2)

  if (flat1.length !== flat2.length) {
    return error.na
  }

  const [values1, values2] = utils.withoutEmptyPairs(flat1, flat2)

  if (values1.length === 0) {
    return error.div0
  }

  const numbers1 = utils.parseNumberArray(values1)
  const numbers2 = utils.parseNumberArray(values2)

  return utils.anyIsError(numbers1, numbers2) ? error.value : [numbers1, numbers2]
}

/**
 * Returns the average of the absolute deviations of data points from their mean.
 *
 * Category: Statistical
 *
 * @param {*} args number1, number2, ... Number1 is required, subsequent numbers are optional. 1 to 255 arguments for which you want the average of the absolute deviations. You can also use a single array or a reference to an array instead of arguments separated by commas.
 * @returns
 */
export function AVEDEV() {
  const flatArguments = utils.flatten(arguments)
  const flatArgumentsDefined = flatArguments.filter(utils.isDefined)

  if (flatArgumentsDefined.length === 0) {
    return error.num
  }

  const range = utils.parseNumberArray(flatArgumentsDefined)

  if (range instanceof Error) {
    return range
  }

  return jStat.sum(jStat(range).subtract(jStat.mean(range)).abs()[0]) / range.length
}

/**
 * Returns the average of its arguments.
 *
 * Category: Statistical
 *
 * @param {*} args number1, number2, ...Numbers, value references or ranges for which you want the average.
 * @returns
 */
export function AVERAGE() {
  const flatArguments = utils.flatten(arguments)
  const flatArgumentsDefined = flatArguments.filter(utils.isDefined)

  if (flatArgumentsDefined.length === 0) {
    return error.div0
  }

  const someError = utils.anyError.apply(undefined, flatArgumentsDefined)

  if (someError) {
    return someError
  }

  const range = utils.numbers(flatArgumentsDefined)
  const n = range.length

  let sum = 0
  let count = 0
  let result

  for (let i = 0; i < n; i++) {
    sum += range[i]
    count += 1
  }

  result = sum / count

  if (isNaN(result)) {
    result = error.num
  }

  return result
}

/**
 * Returns the average of its arguments, including numbers, text, and logical values.
 *
 * Category: Statistical
 *
 * @param {*} args value1, value2, ... Value1 is required, subsequent values are optional. 1 to 255 values, ranges of values, or values for which you want the average.
 * @returns
 */
export function AVERAGEA() {
  const flatArguments = utils.flatten(arguments)
  const flatArgumentsDefined = flatArguments.filter(utils.isDefined)

  if (flatArgumentsDefined.length === 0) {
    return error.div0
  }

  const someError = utils.anyError.apply(undefined, flatArgumentsDefined)

  if (someError) {
    return someError
  }

  const range = flatArgumentsDefined
  const n = range.length

  let sum = 0
  let count = 0
  let result

  for (let i = 0; i < n; i++) {
    const el = range[i]

    if (typeof el === 'number') {
      sum += el
    }

    if (el === true) {
      sum++
    }

    if (el !== null) {
      count++
    }
  }

  result = sum / count

  if (isNaN(result)) {
    result = error.num
  }

  return result
}

/**
 * Returns the average (arithmetic mean) of all the values in a range that meet a given criteria.
 *
 * Category: Statistical
 *
 * @param {*} range One or more values to average, including numbers or names, arrays, or references that contain numbers.
 * @param {*} criteria The criteria in the form of a number, expression, value reference, or text that defines which values are averaged.
 * @param {*} [average_range] Optional. The actual set of values to average. If omitted, range is used.
 * @returns
 */
export function AVERAGEIF(range, criteria, average_range) {
  if (arguments.length <= 1) {
    return error.na
  }

  average_range = average_range || range

  const flatAverageRange = utils.flatten(average_range)
  const flatAverageRangeDefined = flatAverageRange.filter(utils.isDefined)

  average_range = utils.parseNumberArray(flatAverageRangeDefined)
  range = utils.flatten(range)

  if (average_range instanceof Error) {
    return average_range
  }

  let average_count = 0
  let result = 0

  const isWildcard = criteria === void 0 || criteria === '*'
  const tokenizedCriteria = isWildcard ? null : evalExpression.parse(criteria + '')

  for (let i = 0; i < range.length; i++) {
    const value = range[i]

    if (isWildcard) {
      result += average_range[i]
      average_count++
    } else {
      const tokens = [evalExpression.createToken(value, evalExpression.TOKEN_TYPE_LITERAL)].concat(tokenizedCriteria)

      if (evalExpression.compute(tokens)) {
        result += average_range[i]
        average_count++
      }
    }
  }

  return result / average_count
}

/**
 * Returns the average (arithmetic mean) of all values that meet multiple criteria.
 *
 * Category: Statistical
 *
 * @param {*} args One or more values to average, including numbers or names, arrays, or references that contain numbers.
 * @returns
 */
export function AVERAGEIFS() {
  // Does not work with multi dimensional ranges yet!
  // http://office.microsoft.com/en-001/excel-help/averageifs-function-HA010047493.aspx
  const values = utils.applyCriteria(...arguments)
  const result = values.reduce((acc, value) => acc + value, 0)
  const average = result / values.length

  return isNaN(average) ? 0 : average
}

export const BETA = {}

/**
 * Returns the beta cumulative distribution function.
 *
 * Category: Statistical
 *
 * @param {*} x The value between A and B at which to evaluate the function
 * @param {*} alpha A parameter of the distribution.
 * @param {*} beta A parameter of the distribution.
 * @param {*} cumulative A logical value that determines the form of the function. If cumulative is TRUE, BETA.DIST returns the cumulative distribution function; if FALSE, it returns the probability density function.
 * @param {*} [a] Optional. A lower bound to the interval of x.
 * @param {*} [b] Optional. An upper bound to the interval of x.
 * @returns
 */
BETA.DIST = function (x, alpha, beta, cumulative, a, b) {
  if (arguments.length < 4) {
    return error.na
  }

  x = utils.parseNumber(x)
  alpha = utils.parseNumber(alpha)
  beta = utils.parseNumber(beta)
  cumulative = utils.parseBool(cumulative ?? false)
  a = a === undefined ? 0 : utils.parseNumber(a)
  b = b === undefined ? 1 : utils.parseNumber(b)

  const invalid = utils.anyError(x, alpha, beta, cumulative, a, b)
  if (invalid) {
    return invalid
  }

  if (alpha <= 0 || beta <= 0 || x < a || x > b || a >= b) {
    return error.num
  }

  const left = (x - a) / (b - a)
  const right = (b - x) / (b - a)

  return finiteOrNum(
    cumulative ? betaTails(left, right, alpha, beta).lower : betaDensity(left, right, alpha, beta) / (b - a)
  )
}

/**
 * Returns the inverse of the cumulative distribution function for a specified beta distribution.
 *
 * Category: Statistical
 *
 * @param {*} probability A probability associated with the beta distribution.
 * @param {*} alpha A parameter of the distribution.
 * @param {*} beta A parameter the distribution.
 * @param {*} [a] Optional. A lower bound to the interval of x.
 * @param {*} [b] Optional. An upper bound to the interval of x.
 * @returns
 */
BETA.INV = function (probability, alpha, beta, a, b) {
  if (arguments.length < 3) {
    return error.na
  }

  probability = utils.parseNumber(probability)
  alpha = utils.parseNumber(alpha)
  beta = utils.parseNumber(beta)
  a = a === undefined ? 0 : utils.parseNumber(a)
  b = b === undefined ? 1 : utils.parseNumber(b)

  const invalid = utils.anyError(probability, alpha, beta, a, b)
  if (invalid) {
    return invalid
  }

  if (probability <= 0 || probability > 1 || alpha <= 0 || beta <= 0 || a >= b) {
    return error.num
  }

  const { x, y } = betaQuantile(probability, alpha, beta, false)

  // Measured from the nearer bound
  return finiteOrNum(x < 0.5 ? a + x * (b - a) : b - y * (b - a))
}

export const BINOM = {}

/**
 * Returns the individual term binomial distribution probability.
 *
 * Category: Statistical
 *
 * @param {*} number_s The number of successes in trials.
 * @param {*} trials The number of independent trials.
 * @param {*} probability_s The probability of success on each trial.
 * @param {*} cumulative A logical value that determines the form of the function. If cumulative is TRUE, then BINOM.DIST returns the cumulative distribution function, which is the probability that there are at most number_s successes; if FALSE, it returns the probability mass function, which is the probability that there are number_s successes.
 * @returns
 */
BINOM.DIST = function (number_s, trials, probability_s, cumulative) {
  if (arguments.length < 4) {
    return error.na
  }

  number_s = utils.truncate(utils.parseNumber(number_s))
  trials = utils.truncate(utils.parseNumber(trials))
  probability_s = utils.parseNumber(probability_s)
  cumulative = utils.parseBool(cumulative ?? false)

  const invalid = utils.anyError(number_s, trials, probability_s, cumulative)
  if (invalid) {
    return invalid
  }

  if (number_s < 0 || number_s > trials || probability_s < 0 || probability_s > 1) {
    return error.num
  }

  return finiteOrNum(
    cumulative
      ? binomialTails(number_s, trials, probability_s).lower
      : binomialDensity(number_s, trials, probability_s, 1 - probability_s)
  )
}

/**
 * Returns the probability of a trial result using a binomial distribution.
 *
 * Category: Statistical
 *
 * @param {*} trials The number of independent trials. Must be greater than or equal to 0.
 * @param {*} probability_s The probability of success in each trial. Must be greater than or equal to 0 and less than or equal to 1.
 * @param {*} number_s The number of successes in trials. Must be greater than or equal to 0 and less than or equal to Trials.
 * @param {*} [number_s2] Optional. If provided, returns the probability that the number of successful trials will fall between Number_s and number_s2. Must be greater than or equal to Number_s and less than or equal to Trials.
 * @returns
 */
BINOM.DIST.RANGE = function (trials, probability_s, number_s, number_s2) {
  if (arguments.length < 3) {
    return error.na
  }

  trials = utils.truncate(utils.parseNumber(trials))
  probability_s = utils.parseNumber(probability_s)
  number_s = utils.truncate(utils.parseNumber(number_s))
  number_s2 = number_s2 === undefined ? number_s : utils.truncate(utils.parseNumber(number_s2))

  const invalid = utils.anyError(trials, probability_s, number_s, number_s2)
  if (invalid) {
    return invalid
  }

  if (probability_s < 0 || probability_s > 1 || number_s < 0 || number_s > number_s2 || number_s2 > trials) {
    return error.num
  }

  if (number_s2 - number_s < 1000) {
    let result = 0

    for (let i = number_s; i <= number_s2; i++) {
      result += binomialDensity(i, trials, probability_s, 1 - probability_s)
    }

    return Math.min(1, result)
  }

  const below = binomialTails(number_s - 1, trials, probability_s)
  const upTo = binomialTails(number_s2, trials, probability_s)

  return finiteOrNum(number_s > trials * probability_s ? below.upper - upTo.upper : upTo.lower - below.lower)
}

/**
 * Returns the smallest value for which the cumulative binomial distribution is less than or equal to a criterion value.
 *
 * Category: Statistical
 *
 * @param {*} trials The number of Bernoulli trials.
 * @param {*} probability_s The probability of a success on each trial.
 * @param {*} alpha The criterion value.
 * @returns
 */
BINOM.INV = function (trials, probability_s, alpha) {
  if (arguments.length < 3) {
    return error.na
  }

  trials = utils.truncate(utils.parseNumber(trials))
  probability_s = utils.parseNumber(probability_s)
  alpha = utils.parseNumber(alpha)

  const invalid = utils.anyError(trials, probability_s, alpha)
  if (invalid) {
    return invalid
  }

  if (trials < 0 || probability_s < 0 || probability_s > 1 || alpha < 0 || alpha > 1) {
    return error.num
  }

  // A probability that equals alpha in exact arithmetic may be one rounding step below it
  const target = alpha * (1 - 1e-14)
  let low = 0
  let high = trials

  while (low < high) {
    const middle = Math.floor((low + high) / 2)

    if (binomialTails(middle, trials, probability_s).lower >= target) {
      high = middle
    } else {
      low = middle + 1
    }
  }

  return low
}

export const CHISQ = {}

/**
 * Returns the cumulative beta probability density function.
 *
 * Category: Statistical
 *
 * @param {*} x The value at which you want to evaluate the distribution.
 * @param {*} deg_freedom The number of degrees of freedom.
 * @param {*} cumulative A logical value that determines the form of the function. If cumulative is TRUE, CHISQ.DIST returns the cumulative distribution function; if FALSE, it returns the probability density function.
 * @returns
 */
CHISQ.DIST = function (x, deg_freedom, cumulative) {
  if (arguments.length < 3) {
    return error.na
  }

  x = utils.parseNumber(x)
  deg_freedom = utils.truncate(utils.parseNumber(deg_freedom))
  cumulative = utils.parseBool(cumulative ?? false)

  const invalid = utils.anyError(x, deg_freedom, cumulative)
  if (invalid) {
    return invalid
  }

  if (x < 0 || !isDegrees(deg_freedom)) {
    return error.num
  }

  return cumulative ? gammaTails(deg_freedom / 2, x / 2).lower : gammaDensity(x, deg_freedom / 2, 2)
}

/**
 * Returns the one-tailed probability of the chi-squared distribution.
 *
 * Category: Statistical
 *
 * @param {*} x The value at which you want to evaluate the distribution.
 * @param {*} deg_freedom The number of degrees of freedom.
 * @returns
 */
CHISQ.DIST.RT = function (x, deg_freedom) {
  if (arguments.length < 2) {
    return error.na
  }

  x = utils.parseNumber(x)
  deg_freedom = utils.truncate(utils.parseNumber(deg_freedom))

  const invalid = utils.anyError(x, deg_freedom)
  if (invalid) {
    return invalid
  }

  if (x < 0 || !isDegrees(deg_freedom)) {
    return error.num
  }

  return gammaTails(deg_freedom / 2, x / 2).upper
}

/**
 * Returns the cumulative beta probability density function.
 *
 * Category: Statistical
 *
 * @param {*} probability A probability associated with the chi-squared distribution.
 * @param {*} deg_freedom The number of degrees of freedom.
 * @returns
 */
CHISQ.INV = function (probability, deg_freedom) {
  if (arguments.length < 2) {
    return error.na
  }

  probability = utils.parseNumber(probability)
  deg_freedom = utils.truncate(utils.parseNumber(deg_freedom))

  const invalid = utils.anyError(probability, deg_freedom)
  if (invalid) {
    return invalid
  }

  if (probability < 0 || probability >= 1 || !isDegrees(deg_freedom)) {
    return error.num
  }

  return 2 * gammaQuantile(probability, deg_freedom / 2, false)
}

/**
 * Returns the inverse of the one-tailed probability of the chi-squared distribution.
 *
 * Category: Statistical
 *
 * @param {*} probability A probability associated with the chi-squared distribution.
 * @param {*} deg_freedom The number of degrees of freedom.
 * @returns
 */
CHISQ.INV.RT = function (probability, deg_freedom) {
  if (arguments.length < 2) {
    return error.na
  }

  probability = utils.parseNumber(probability)
  deg_freedom = utils.truncate(utils.parseNumber(deg_freedom))

  const invalid = utils.anyError(probability, deg_freedom)
  if (invalid) {
    return invalid
  }

  if (probability <= 0 || probability > 1 || !isDegrees(deg_freedom)) {
    return error.num
  }

  return 2 * gammaQuantile(probability, deg_freedom / 2, true)
}

/**
 * Returns the test for independence.
 *
 * Category: Statistical
 *
 * @param {*} actual_range The range of data that contains observations to test against expected values.
 * @param {*} expected_range The range of data that contains the ratio of the product of row totals and column totals to the grand total.
 * @returns
 */
CHISQ.TEST = function (actual_range, expected_range) {
  if (arguments.length < 2) {
    return error.na
  }

  const actual = utils.toRows(actual_range)
  const expected = utils.toRows(expected_range)
  const rows = actual.length
  const columns = actual[0].length

  if (expected.length !== rows || expected[0].length !== columns) {
    return error.na
  }

  let chi = 0

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < columns; j++) {
      const observed = actual[i][j]
      const theoretical = expected[i][j]
      const invalid = utils.anyError(observed, theoretical)

      if (invalid) {
        return invalid
      }

      if (typeof observed !== 'number' || typeof theoretical !== 'number') {
        continue
      }

      if (theoretical === 0) {
        return error.div0
      }

      chi += Math.pow(observed - theoretical, 2) / theoretical
    }
  }

  const deg_freedom = rows > 1 && columns > 1 ? (rows - 1) * (columns - 1) : rows * columns - 1

  return deg_freedom < 1 ? error.na : gammaTails(deg_freedom / 2, chi / 2).upper
}

export const CONFIDENCE = {}

/**
 * Returns the confidence interval for a population mean.
 *
 * Category: Statistical
 *
 * @param {*} alpha The significance level used to compute the confidence level. The confidence level equals 100*(1 - alpha)%, or in other words, an alpha of 0.05 indicates a 95 percent confidence level.
 * @param {*} standard_dev The population standard deviation for the data range and is assumed to be known.
 * @param {*} size The sample size.
 * @returns
 */
CONFIDENCE.NORM = function (alpha, standard_dev, size) {
  if (arguments.length < 3) {
    return error.na
  }

  alpha = utils.parseNumber(alpha)
  standard_dev = utils.parseNumber(standard_dev)
  size = utils.truncate(utils.parseNumber(size))

  const invalid = utils.anyError(alpha, standard_dev, size)
  if (invalid) {
    return invalid
  }

  if (alpha <= 0 || alpha >= 1 || standard_dev <= 0 || size < 1) {
    return error.num
  }

  return (-normalQuantile(alpha / 2) * standard_dev) / Math.sqrt(size)
}

/**
 * Returns the confidence interval for a population mean, using a Student's t distribution.
 *
 * Category: Statistical
 *
 * @param {*} alpha The significance level used to compute the confidence level. The confidence level equals 100*(1 - alpha)%, or in other words, an alpha of 0.05 indicates a 95 percent confidence level.
 * @param {*} standard_dev The population standard deviation for the data range and is assumed to be known.
 * @param {*} size The sample size.
 * @returns
 */
CONFIDENCE.T = function (alpha, standard_dev, size) {
  if (arguments.length < 3) {
    return error.na
  }

  alpha = utils.parseNumber(alpha)
  standard_dev = utils.parseNumber(standard_dev)
  size = utils.truncate(utils.parseNumber(size))

  const invalid = utils.anyError(alpha, standard_dev, size)
  if (invalid) {
    return invalid
  }

  if (alpha <= 0 || alpha >= 1 || standard_dev <= 0 || size < 1) {
    return error.num
  }

  if (size === 1) {
    return error.div0
  }

  return finiteOrNum((tUpperInverse(alpha / 2, size - 1) * standard_dev) / Math.sqrt(size))
}

/**
 * Returns the correlation coefficient between two data sets.
 *
 * Category: Statistical
 *
 * @param {*} array1 A range of value values.
 * @param {*} array2 A second range of value values.
 * @returns
 */
export function CORREL(array1, array2) {
  return PEARSON(array1, array2)
}

/**
 * Counts how many numbers are in the list of arguments.
 *
 * Category: Statistical
 *
 * @param {*} args Cell reference, or range within which you want to count numbers.count numbers.
 * @returns
 */
export function COUNT() {
  const flatArguments = utils.flatten(arguments)

  return utils.numbers(flatArguments).length
}

/**
 * Counts how many values are in the list of arguments.
 *
 * Category: Statistical
 *
 * @param {*} args Arguments representing the values that you want to count.
 * @returns
 */
export function COUNTA() {
  const flatArguments = utils.flatten(arguments)

  return flatArguments.length - COUNTBLANK(flatArguments)
}

/**
 * Counts the number of blank values within a range.
 *
 * Category: Statistical
 *
 * @param {*} args The range from which you want to count the blank values.
 * @returns
 */
export function COUNTBLANK() {
  const range = utils.flatten(arguments)

  let blanks = 0
  let element

  for (let i = 0; i < range.length; i++) {
    element = range[i]

    if (element === undefined || element === null || element === '') {
      blanks++
    }
  }

  return blanks
}

/**
 * Counts the number of values within a range that meet the given criteria.
 *
 * Category: Statistical
 *
 * @returns
 */
export function COUNTIF(range, criteria) {
  range = utils.flatten(range)

  const isWildcard = criteria === void 0 || criteria === '*'

  if (isWildcard) {
    return range.length
  }

  let matches = 0

  const tokenizedCriteria = evalExpression.parse(criteria + '')

  for (let i = 0; i < range.length; i++) {
    const value = range[i]
    const tokens = [evalExpression.createToken(value, evalExpression.TOKEN_TYPE_LITERAL)].concat(tokenizedCriteria)

    if (evalExpression.compute(tokens)) {
      matches++
    }
  }

  return matches
}

/**
 * Counts the number of values within a range that meet multiple criteria.
 *
 * Category: Statistical
 *
 * @param {*} args Range in which to evaluate the associated criteria.
 * @returns
 */
export function COUNTIFS() {
  const args = utils.argsToArray(arguments)
  const results = new Array(utils.flatten(args[0]).length)

  for (let i = 0; i < results.length; i++) {
    results[i] = true
  }

  for (let i = 0; i < args.length; i += 2) {
    const range = utils.flatten(args[i])
    const criteria = args[i + 1]
    const isWildcard = criteria === void 0 || criteria === '*'

    if (!isWildcard) {
      const tokenizedCriteria = evalExpression.parse(criteria + '')

      for (let j = 0; j < range.length; j++) {
        const value = range[j]
        const tokens = [evalExpression.createToken(value, evalExpression.TOKEN_TYPE_LITERAL)].concat(tokenizedCriteria)

        results[j] = results[j] && evalExpression.compute(tokens)
      }
    }
  }

  let result = 0

  for (let i = 0; i < results.length; i++) {
    if (results[i]) {
      result++
    }
  }

  return result
}

export const COVARIANCE = {}

/**
 * Returns covariance, the average of the products of paired deviations.
 *
 * Category: Statistical
 *
 * @param {*} array1 The first value range of integers.
 * @param {*} array2 The second value range of integers.
 * @returns
 */
COVARIANCE.P = (array1, array2) => {
  const pairs = parsePairs(array1, array2)

  if (pairs instanceof Error) {
    return pairs
  }

  ;[array1, array2] = pairs

  const mean1 = jStat.mean(array1)
  const mean2 = jStat.mean(array2)

  let result = 0

  const n = array1.length

  for (let i = 0; i < n; i++) {
    result += (array1[i] - mean1) * (array2[i] - mean2)
  }

  return result / n
}

/**
 * Returns the sample covariance, the average of the products deviations for each data point pair in two data sets.
 *
 * Category: Statistical
 *
 * @param {*} array1 The first value range of integers.
 * @param {*} array2 The second value range of integers.
 * @returns
 */
COVARIANCE.S = (array1, array2) => {
  const pairs = parsePairs(array1, array2)

  if (pairs instanceof Error) {
    return pairs
  }

  ;[array1, array2] = pairs

  return array1.length < 2 ? error.div0 : jStat.covariance(array1, array2)
}

/**
 * Returns the sum of squares of deviations.
 *
 * Category: Statistical
 *
 * @param {*} args number1, number2, ... Number1 is required, subsequent numbers are optional. 1 to 255 arguments for which you want to calculate the sum of squared deviations. You can also use a single array or a reference to an array instead of arguments separated by commas.
 * @returns
 */
export function DEVSQ() {
  const range = utils.parseNumberArray(utils.withoutEmpty(utils.flatten(arguments)))

  if (range instanceof Error) {
    return range
  }

  const mean = jStat.mean(range)

  let result = 0

  for (let i = 0; i < range.length; i++) {
    result += Math.pow(range[i] - mean, 2)
  }

  return result
}

export const EXPON = {}

/**
 * Returns the exponential distribution.
 *
 * Category: Statistical
 *
 * @param {*} x The value of the function.
 * @param {*} lambda The parameter value.
 * @param {*} cumulative A logical value that indicates which form of the exponential function to provide. If cumulative is TRUE, EXPON.DIST returns the cumulative distribution function; if FALSE, it returns the probability density function.
 * @returns
 */
EXPON.DIST = function (x, lambda, cumulative) {
  if (arguments.length < 3) {
    return error.na
  }

  x = utils.parseNumber(x)
  lambda = utils.parseNumber(lambda)
  cumulative = utils.parseBool(cumulative ?? false)

  const invalid = utils.anyError(x, lambda, cumulative)
  if (invalid) {
    return invalid
  }

  if (x < 0 || lambda <= 0) {
    return error.num
  }

  return cumulative ? -Math.expm1(-lambda * x) : lambda * Math.exp(-lambda * x)
}

export const F = {}

/**
 * Returns the F probability distribution.
 *
 * Category: Statistical
 *
 * @param {*} x The value at which to evaluate the function.
 * @param {*} deg_freedom1 The numerator degrees of freedom.
 * @param {*} deg_freedom2 The denominator degrees of freedom.
 * @param {*} cumulative A logical value that determines the form of the function. If cumulative is TRUE, F.DIST returns the cumulative distribution function; if FALSE, it returns the probability density function.
 * @returns
 */
F.DIST = function (x, deg_freedom1, deg_freedom2, cumulative) {
  if (arguments.length < 4) {
    return error.na
  }

  x = utils.parseNumber(x)
  deg_freedom1 = utils.truncate(utils.parseNumber(deg_freedom1))
  deg_freedom2 = utils.truncate(utils.parseNumber(deg_freedom2))
  cumulative = utils.parseBool(cumulative ?? false)

  const invalid = utils.anyError(x, deg_freedom1, deg_freedom2, cumulative)
  if (invalid) {
    return invalid
  }

  if (x < 0 || !isDegrees(deg_freedom1) || !isDegrees(deg_freedom2)) {
    return error.num
  }

  if (cumulative) {
    return finiteOrNum(fTails(x, deg_freedom1, deg_freedom2).lower)
  }

  const total = deg_freedom2 + deg_freedom1 * x
  const density = betaDensity((deg_freedom1 * x) / total, deg_freedom2 / total, deg_freedom1 / 2, deg_freedom2 / 2)

  return finiteOrNum((density * deg_freedom1 * deg_freedom2) / total / total)
}

/**
 * Returns the F probability distribution.
 *
 * Category: Statistical
 *
 * @param {*} x The value at which to evaluate the function.
 * @param {*} deg_freedom1 The numerator degrees of freedom.
 * @param {*} deg_freedom2 The denominator degrees of freedom.
 * @returns
 */
F.DIST.RT = function (x, deg_freedom1, deg_freedom2) {
  if (arguments.length < 3) {
    return error.na
  }

  x = utils.parseNumber(x)
  deg_freedom1 = utils.truncate(utils.parseNumber(deg_freedom1))
  deg_freedom2 = utils.truncate(utils.parseNumber(deg_freedom2))

  const invalid = utils.anyError(x, deg_freedom1, deg_freedom2)
  if (invalid) {
    return invalid
  }

  if (x < 0 || !isDegrees(deg_freedom1) || !isDegrees(deg_freedom2)) {
    return error.num
  }

  return finiteOrNum(fTails(x, deg_freedom1, deg_freedom2).upper)
}

/**
 * Returns the inverse of the F probability distribution.
 *
 * Category: Statistical
 *
 * @param {*} probability A probability associated with the F cumulative distribution.
 * @param {*} deg_freedom1 The numerator degrees of freedom.
 * @param {*} deg_freedom2 The denominator degrees of freedom.
 * @returns
 */
F.INV = function (probability, deg_freedom1, deg_freedom2) {
  if (arguments.length < 3) {
    return error.na
  }

  probability = utils.parseNumber(probability)
  deg_freedom1 = utils.truncate(utils.parseNumber(deg_freedom1))
  deg_freedom2 = utils.truncate(utils.parseNumber(deg_freedom2))

  const invalid = utils.anyError(probability, deg_freedom1, deg_freedom2)
  if (invalid) {
    return invalid
  }

  if (probability < 0 || probability > 1 || !isDegrees(deg_freedom1) || !isDegrees(deg_freedom2)) {
    return error.num
  }

  return fQuantile(probability, deg_freedom1, deg_freedom2, false)
}

/**
 * Returns the inverse of the F probability distribution.
 *
 * Category: Statistical
 *
 * @param {*} probability A probability associated with the F cumulative distribution.
 * @param {*} deg_freedom1 The numerator degrees of freedom.
 * @param {*} deg_freedom2 The denominator degrees of freedom.
 * @returns
 */
F.INV.RT = function (probability, deg_freedom1, deg_freedom2) {
  if (arguments.length < 3) {
    return error.na
  }

  probability = utils.parseNumber(probability)
  deg_freedom1 = utils.truncate(utils.parseNumber(deg_freedom1))
  deg_freedom2 = utils.truncate(utils.parseNumber(deg_freedom2))

  const invalid = utils.anyError(probability, deg_freedom1, deg_freedom2)
  if (invalid) {
    return invalid
  }

  if (probability <= 0 || probability > 1 || !isDegrees(deg_freedom1) || !isDegrees(deg_freedom2)) {
    return error.num
  }

  return fQuantile(probability, deg_freedom1, deg_freedom2, true)
}

/**
 * Returns the result of an F-test.
 *
 * Category: Statistical
 *
 * @param {*} array1 The first array or range of data.
 * @param {*} array2 The second array or range of data.
 * @returns
 */
F.TEST = function (array1, array2) {
  if (arguments.length < 2) {
    return error.na
  }

  array1 = utils.numbersIn(array1)
  array2 = utils.numbersIn(array2)

  const invalid = utils.anyError(array1, array2)
  if (invalid) {
    return invalid
  }

  const deg_freedom1 = array1.length - 1
  const deg_freedom2 = array2.length - 1

  if (deg_freedom1 < 1 || deg_freedom2 < 1) {
    return error.div0
  }

  const squares1 = deg_freedom1 * sampleVariance(array1)
  const squares2 = deg_freedom2 * sampleVariance(array2)

  if (squares1 === 0 || squares2 === 0) {
    return error.div0
  }

  const total = squares1 + squares2
  const { lower, upper } = betaTails(squares1 / total, squares2 / total, deg_freedom1 / 2, deg_freedom2 / 2)

  return finiteOrNum(2 * Math.min(lower, upper))
}

/**
 * Returns the Fisher transformation.
 *
 * Category: Statistical
 *
 * @param {*} x A numeric value for which you want the transformation.
 * @returns
 */
export function FISHER(x) {
  x = utils.parseNumber(x)

  if (x instanceof Error) {
    return x
  }

  return Math.log((1 + x) / (1 - x)) / 2
}

/**
 * Returns the inverse of the Fisher transformation.
 *
 * Category: Statistical
 *
 * @param {*} y The value for which you want to perform the inverse of the transformation.
 * @returns
 */
export function FISHERINV(y) {
  y = utils.parseNumber(y)

  if (y instanceof Error) {
    return y
  }

  const e2y = Math.exp(2 * y)

  return (e2y - 1) / (e2y + 1)
}

/**
 * Returns a value along a linear trend.
 *
 * Category: Statistical
 *
 * @param {*} x The data point for which you want to predict a value.
 * @param {*} known_ys The dependent array or range of data.
 * @param {*} known_xs The independent array or range of data.
 * @returns
 */
export function FORECAST(x, known_ys, known_xs) {
  x = utils.parseNumber(x)
  known_ys = utils.parseNumberArray(utils.flatten(known_ys))
  known_xs = utils.parseNumberArray(utils.flatten(known_xs))

  if (utils.anyIsError(x, known_ys, known_xs)) {
    return error.value
  }

  const xmean = jStat.mean(known_xs)
  const ymean = jStat.mean(known_ys)

  const n = known_xs.length

  let num = 0
  let den = 0

  for (let i = 0; i < n; i++) {
    num += (known_xs[i] - xmean) * (known_ys[i] - ymean)
    den += Math.pow(known_xs[i] - xmean, 2)
  }

  const b = num / den
  const a = ymean - b * xmean

  return a + b * x
}

/**
 * Returns a future value based on the existing values by exponential smoothing.
 *
 * Category: Statistical
 *
 * @param {*} target_date The point of the timeline to predict a value for.
 * @param {*} values The historical values.
 * @param {*} timeline The dates or numbers of the values, with a constant step between them.
 * @param {*} [seasonality] Optional. The length of the season, 0 for none and 1, the default, to detect it.
 * @param {*} [data_completion] Optional. 1, the default, to interpolate missing points, 0 to count them as zeros.
 * @param {*} [aggregation] Optional. How to combine values of the same time: 1 average, 2 count, 3 counta, 4 max, 5 median, 6 min, 7 sum.
 * @returns
 */
FORECAST.ETS = function (target_date, values, timeline, seasonality, data_completion, aggregation) {
  return arguments.length < 3
    ? error.na
    : utils.catchError(() => {
        const model = etsModel(values, timeline, seasonality, data_completion, aggregation)

        return forecast(model, target_date)
      })
}

/**
 * Returns a confidence interval for the forecast value at the specified target date.
 *
 * Category: Statistical
 *
 * @param {*} target_date The point of the timeline to predict a value for.
 * @param {*} values The historical values.
 * @param {*} timeline The dates or numbers of the values, with a constant step between them.
 * @param {*} [confidence_level] Optional. The probability that the value lies within the interval, 0.95 if omitted.
 * @param {*} [seasonality] Optional. The length of the season, 0 for none and 1, the default, to detect it.
 * @param {*} [data_completion] Optional. 1, the default, to interpolate missing points, 0 to count them as zeros.
 * @param {*} [aggregation] Optional. How to combine values of the same time: 1 average, 2 count, 3 counta, 4 max, 5 median, 6 min, 7 sum.
 * @returns
 */
FORECAST.ETS.CONFINT = function (
  target_date,
  values,
  timeline,
  confidence_level,
  seasonality,
  data_completion,
  aggregation
) {
  if (arguments.length < 3) {
    return error.na
  }

  const level = confidence_level === undefined ? 0.95 : utils.parseNumber(confidence_level)

  if (level instanceof Error) {
    return level
  }

  if (level <= 0 || level >= 1) {
    return error.num
  }

  return utils.catchError(() => {
    const model = etsModel(values, timeline, seasonality, data_completion, aggregation)

    return confidenceInterval(model, target_date, level)
  })
}

/**
 * Returns the length of the repetitive pattern Excel detects for the specified time series.
 *
 * Category: Statistical
 *
 * @param {*} values The historical values.
 * @param {*} timeline The dates or numbers of the values, with a constant step between them.
 * @param {*} [data_completion] Optional. 1, the default, to interpolate missing points, 0 to count them as zeros.
 * @param {*} [aggregation] Optional. How to combine values of the same time: 1 average, 2 count, 3 counta, 4 max, 5 median, 6 min, 7 sum.
 * @returns
 */
FORECAST.ETS.SEASONALITY = function (values, timeline, data_completion, aggregation) {
  return arguments.length < 2
    ? error.na
    : utils.catchError(() => detectSeasonality(prepareSeries(values, timeline, data_completion, aggregation).series))
}

/**
 * Returns a statistical value as a result of time series forecasting.
 *
 * Category: Statistical
 *
 * @param {*} values The historical values.
 * @param {*} timeline The dates or numbers of the values, with a constant step between them.
 * @param {*} statistic_type 1 alpha, 2 beta, 3 gamma, 4 MASE, 5 SMAPE, 6 MAE, 7 RMSE, 8 step size.
 * @param {*} [seasonality] Optional. The length of the season, 0 for none and 1, the default, to detect it.
 * @param {*} [data_completion] Optional. 1, the default, to interpolate missing points, 0 to count them as zeros.
 * @param {*} [aggregation] Optional. How to combine values of the same time: 1 average, 2 count, 3 counta, 4 max, 5 median, 6 min, 7 sum.
 * @returns
 */
FORECAST.ETS.STAT = function (values, timeline, statistic_type, seasonality, data_completion, aggregation) {
  if (arguments.length < 3) {
    return error.na
  }

  const type = utils.truncate(utils.parseNumber(statistic_type))

  if (type instanceof Error) {
    return type
  }

  if (type < 1 || type > 8) {
    return error.num
  }

  return utils.catchError(() =>
    etsStatistic(etsModel(values, timeline, seasonality, data_completion, aggregation), type)
  )
}

/**
 * Returns a frequency distribution as a vertical array.
 *
 * Category: Statistical
 *
 * @param {*} data_array An array of or reference to a set of values for which you want to count frequencies. If data_array contains no values, FREQUENCY returns an array of zeros.
 * @param {*} bins_array An array of or reference to intervals into which you want to group the values in data_array. If bins_array contains no values, FREQUENCY returns the number of elements in data_array.
 * @returns
 */
export function FREQUENCY(data_array, bins_array) {
  if (data_array === undefined || bins_array === undefined) {
    return error.na
  }

  const values = Array.isArray(data_array) ? utils.numbersIn(data_array) : singleNumber(data_array)

  if (values instanceof Error) {
    return values
  }

  // An error among the bins is no bin
  const bins = Array.isArray(bins_array)
    ? bins_array.flat(Infinity).filter((bin) => typeof bin === 'number')
    : singleNumber(bins_array)

  // Without bins Excel still returns the two counts of a single one
  if (bins instanceof Error || bins.length === 0) {
    return [[0], [values.length]]
  }

  const sorted = bins.map((bin, index) => ({ bin, index })).sort((a, b) => a.bin - b.bin || a.index - b.index)
  const counts = new Array(bins.length + 1).fill(0)

  for (const number of values) {
    // The first bin that is not below the number
    let low = 0
    let high = sorted.length

    while (low < high) {
      const middle = (low + high) >> 1

      if (sorted[middle].bin < number) {
        low = middle + 1
      } else {
        high = middle
      }
    }

    counts[low < sorted.length ? sorted[low].index : bins.length]++
  }

  return counts.map((count) => [count])
}

/**
 * Returns the Gamma function value.
 *
 * Category: Statistical
 *
 * @param {*} number Returns a number.
 * @returns
 */
export function GAMMA(number) {
  if (arguments.length < 1) {
    return error.na
  }

  number = utils.parseNumber(number)

  const invalid = utils.anyError(number)
  if (invalid) {
    return invalid
  }

  return finiteOrNum(gammaFunction(number))
}

/**
 * Returns the gamma distribution.
 *
 * Category: Statistical
 *
 * @param {*} x The value at which you want to evaluate the distribution.
 * @param {*} alpha A parameter to the distribution.
 * @param {*} beta A parameter to the distribution. If beta = 1, GAMMA.DIST returns the standard gamma distribution.
 * @param {*} cumulative A logical value that determines the form of the function. If cumulative is TRUE, GAMMA.DIST returns the cumulative distribution function; if FALSE, it returns the probability density function.
 * @returns
 */
GAMMA.DIST = function (x, alpha, beta, cumulative) {
  if (arguments.length < 4) {
    return error.na
  }

  x = utils.parseNumber(x)
  alpha = utils.parseNumber(alpha)
  beta = utils.parseNumber(beta)
  cumulative = utils.parseBool(cumulative ?? false)

  const invalid = utils.anyError(x, alpha, beta, cumulative)
  if (invalid) {
    return invalid
  }

  if (x < 0 || alpha <= 0 || beta <= 0) {
    return error.num
  }

  return cumulative ? gammaTails(alpha, x / beta).lower : gammaDensity(x, alpha, beta)
}

/**
 * Returns the inverse of the gamma cumulative distribution.
 *
 * Category: Statistical
 *
 * @param {*} probability The probability associated with the gamma distribution.
 * @param {*} alpha A parameter to the distribution.
 * @param {*} beta A parameter to the distribution. If beta = 1, GAMMA.INV returns the standard gamma distribution.
 * @returns
 */
GAMMA.INV = function (probability, alpha, beta) {
  if (arguments.length < 3) {
    return error.na
  }

  probability = utils.parseNumber(probability)
  alpha = utils.parseNumber(alpha)
  beta = utils.parseNumber(beta)

  const invalid = utils.anyError(probability, alpha, beta)
  if (invalid) {
    return invalid
  }

  if (probability < 0 || probability >= 1 || alpha <= 0 || beta <= 0) {
    return error.num
  }

  return gammaQuantile(probability, alpha, false) * beta
}

/**
 * Returns the natural logarithm of the gamma function, Γ(x).
 *
 * Category: Statistical
 *
 * @param {*} x The value for which you want to calculate GAMMALN.
 * @returns
 */
export function GAMMALN(x) {
  if (arguments.length < 1) {
    return error.na
  }

  x = utils.parseNumber(x)

  const invalid = utils.anyError(x)
  if (invalid) {
    return invalid
  }

  if (x <= 0) {
    return error.num
  }

  return logGamma(x)
}

/**
 * Returns the natural logarithm of the gamma function, Γ(x).
 *
 * Category: Statistical
 *
 * @param {*} x The value for which you want to calculate GAMMALN.PRECISE.
 * @returns
 */
GAMMALN.PRECISE = function (x) {
  return arguments.length < 1 ? error.na : GAMMALN(x)
}

/**
 * Returns 0.5 less than the standard normal cumulative distribution.
 *
 * Category: Statistical
 *
 * @param {*} z Returns a number.
 * @returns
 */
export function GAUSS(z) {
  if (arguments.length < 1) {
    return error.na
  }

  z = utils.parseNumber(z)

  const invalid = utils.anyError(z)
  if (invalid) {
    return invalid
  }

  return normalCdf(z) - 0.5
}

/**
 * Returns the geometric mean.
 *
 * Category: Statistical
 *
 * @param {*} args number1, number2, ... Number1 is required, subsequent numbers are optional. 1 to 255 arguments for which you want to calculate the mean. You can also use a single array or a reference to an array instead of arguments separated by commas.
 * @returns
 */
export function GEOMEAN() {
  const args = utils.parseNumberArray(utils.withoutEmpty(utils.flatten(arguments)))

  if (args instanceof Error) {
    return args
  }

  return jStat.geomean(args)
}

/**
 * Returns values along an exponential trend.
 *
 * Category: Statistical
 *
 * @param {*} known_y The set of y-values you already know in the relationship y = b*m^x.
 - If the array known_y's is in a single column, then each column of known_x's is interpreted as a separate variable.
 - If the array known_y's is in a single row, then each row of known_x's is interpreted as a separate variable.
 - If any of the numbers in known_y's is 0 or negative, GROWTH returns the #NUM! error value.
 * @param {*} [known_x] Optional. An optional set of x-values that you may already know in the relationship y = b*m^x.
 - The array known_x's can include one or more sets of variables. If only one variable is used, known_y's and known_x's can be ranges of any shape, as long as they have equal dimensions. If more than one variable is used, known_y's must be a vector (that is, a range with a height of one row or a width of one column).
 - If known_x's is omitted, it is assumed to be the array {1,2,3,...} that is the same size as known_y's.
 * @param {*} [new_x] Optional. Are new x-values for which you want GROWTH to return corresponding y-values.
 - new_x's must include a column (or row) for each independent variable, just as known_x's does. So, if known_y's is in a single column, known_x's and new_x's must have the same number of columns. If known_y's is in a single row, known_x's and new_x's must have the same number of rows.
 - If new_x's is omitted, it is assumed to be the same as known_x's.
 - If both known_x's and new_x's are omitted, they are assumed to be the array {1,2,3,...} that is the same size as known_y's.
 * @param {*} [use_const] Optional. A logical value specifying whether to force the constant b to equal 1. If const is TRUE or omitted, b is calculated normally. If const is FALSE, b is set equal to 1 and the m-values are adjusted so that y = m^x.
 - If const is TRUE or omitted, b is calculated normally.
 - If const is FALSE, b is set equal to 1 and the m-values are adjusted so that y = m^x.
 * @returns
 */
export function GROWTH(known_y, known_x, new_x, use_const) {
  return known_y === undefined ? error.na : utils.catchError(() => predict(known_y, known_x, new_x, use_const, true))
}

/**
 * Returns the harmonic mean.
 *
 * Category: Statistical
 *
 * @param {*} args number1, number2, ... Number1 is required, subsequent numbers are optional. 1 to 255 arguments for which you want to calculate the mean. You can also use a single array or a reference to an array instead of arguments separated by commas.
 * @returns
 */
export function HARMEAN() {
  const range = utils.parseNumberArray(utils.withoutEmpty(utils.flatten(arguments)))

  if (range instanceof Error) {
    return range
  }

  const n = range.length

  let den = 0

  for (let i = 0; i < n; i++) {
    den += 1 / range[i]
  }

  return n / den
}

export const HYPGEOM = {}

/**
 * Returns the hypergeometric distribution.
 *
 * Category: Statistical
 *
 * @param {*} sample_s The number of successes in the sample.
 * @param {*} number_sample The size of the sample.
 * @param {*} population_s The number of successes in the population.
 * @param {*} number_pop The population size.
 * @param {*} cumulative A logical value that determines the form of the function. If cumulative is TRUE, then HYPGEOM.DIST returns the cumulative distribution function; if FALSE, it returns the probability mass function.
 * @returns
 */
HYPGEOM.DIST = function (sample_s, number_sample, population_s, number_pop, cumulative) {
  if (arguments.length < 5) {
    return error.na
  }

  sample_s = utils.truncate(utils.parseNumber(sample_s))
  number_sample = utils.truncate(utils.parseNumber(number_sample))
  population_s = utils.truncate(utils.parseNumber(population_s))
  number_pop = utils.truncate(utils.parseNumber(number_pop))
  cumulative = utils.parseBool(cumulative ?? false)

  const invalid = utils.anyError(sample_s, number_sample, population_s, number_pop, cumulative)
  if (invalid) {
    return invalid
  }

  const most = Math.min(number_sample, population_s)

  if (
    number_sample < 1 ||
    number_sample > number_pop ||
    population_s < 1 ||
    population_s > number_pop ||
    sample_s < Math.max(0, number_sample - number_pop + population_s) ||
    sample_s > most
  ) {
    return error.num
  }

  if (!cumulative) {
    return hypergeometricDensity(sample_s, number_sample, population_s, number_pop)
  }

  if (sample_s === most) {
    return 1
  }

  if (sample_s * number_pop <= number_sample * population_s) {
    return hypergeometricTail(sample_s, number_sample, population_s, number_pop)
  }

  // Above the mean the upper tail is the small one; it is counted by the members that are no successes
  return 1 - hypergeometricTail(number_sample - sample_s - 1, number_sample, number_pop - population_s, number_pop)
}

/**
 * Returns the intercept of the linear regression line.
 *
 * Category: Statistical
 *
 * @param {*} known_y The dependent set of observations or data.
 * @param {*} known_x The independent set of observations or data.
 * @returns
 */
export function INTERCEPT(known_y, known_x) {
  if (known_y === undefined || known_x === undefined) {
    return error.na
  }

  const pairs = numberPairs(known_y, known_x)

  if (pairs instanceof Error) {
    return pairs
  }

  const ys = pairs.map(([y]) => y)
  const xs = pairs.map(([, x]) => x)
  const ymean = meanOf(ys)
  const xmean = meanOf(xs)

  let products = 0
  let squares = 0

  for (let i = 0; i < pairs.length; i++) {
    products += (xs[i] - xmean) * (ys[i] - ymean)
    squares += Math.pow(xs[i] - xmean, 2)
  }

  return squares === 0 ? error.div0 : ymean - (products / squares) * xmean
}

/**
 * Returns the kurtosis of a data set.
 *
 * Category: Statistical
 *
 * @param {*} args number1, number2, ... Number1 is required, subsequent numbers are optional. 1 to 255 arguments for which you want to calculate kurtosis. You can also use a single array or a reference to an array instead of arguments separated by commas.
 * @returns
 */
export function KURT() {
  const range = utils.parseNumberArray(utils.withoutEmpty(utils.flatten(arguments)))

  if (range instanceof Error) {
    return range
  }

  const mean = jStat.mean(range)
  const n = range.length
  const deviation = jStat.stdev(range, true)

  if (n < 4 || deviation === 0) {
    return error.div0
  }

  let sigma = 0

  for (let i = 0; i < n; i++) {
    sigma += Math.pow(range[i] - mean, 4)
  }

  sigma = sigma / Math.pow(deviation, 4)

  return ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * sigma - (3 * (n - 1) * (n - 1)) / ((n - 2) * (n - 3))
}

/**
 * Returns the k-th largest value in a data set.
 *
 * Category: Statistical
 *
 * @param {*} array The array or range of data for which you want to determine the k-th largest value.
 * @param {*} k The position (from the largest) in the array or value range of data to return.
 * @returns
 */
export function LARGE(array, k) {
  const someError = utils.anyError.apply(undefined, array)

  if (someError) {
    return someError
  }

  if (utils.anyIsError(k)) {
    return k
  }

  array = utils.numbers(utils.flatten(array))
  k = utils.parseNumber(k)

  if (k < 0 || array.length < k) {
    return error.value
  }

  return array.sort((a, b) => b - a)[k - 1]
}

/**
 * Returns the parameters of a linear trend.
 *
 * Category: Statistical
 *
 * @param {*} known_y The set of y-values that you already know in the relationship y = mx + b.
 - If the range of known_y's is in a single column, each column of known_x's is interpreted as a separate variable.
 - If the range of known_y's is contained in a single row, each row of known_x's is interpreted as a separate variable.
 * @param {*} [known_x] Optional. A set of x-values that you may already know in the relationship y = mx + b.
 - The range of known_x's can include one or more sets of variables. If only one variable is used, known_y's and known_x's can be ranges of any shape, as long as they have equal dimensions. If more than one variable is used, known_y's must be a vector (that is, a range with a height of one row or a width of one column).
 - If known_x's is omitted, it is assumed to be the array {1,2,3,...} that is the same size as known_y's.
 * @returns
 */
export function LINEST(known_y, known_x, use_const, stats) {
  return known_y === undefined ? error.na : utils.catchError(() => linest(known_y, known_x, use_const, stats, false))
}

// According to Microsoft:
// http://office.microsoft.com/en-us/starter-help/logest-function-HP010342665.aspx
// LOGEST returns are based on the following linear model:
// ln y = x1 ln m1 + ... + xn ln mn + ln b
/**
 * Returns the parameters of an exponential trend.
 *
 * Category: Statistical
 *
 * @param {*} known_y The set of y-values you already know in the relationship y = b*m^x.
 - If the array known_y's is in a single column, then each column of known_x's is interpreted as a separate variable.
 - If the array known_y's is in a single row, then each row of known_x's is interpreted as a separate variable.
 * @param {*} [known_x] Optional. An optional set of x-values that you may already know in the relationship y = b*m^x.
 - The array known_x's can include one or more sets of variables. If only one variable is used, known_y's and known_x's can be ranges of any shape, as long as they have equal dimensions. If more than one variable is used, known_y's must be a range of values with a height of one row or a width of one column (which is also known as a vector).
 - If known_x's is omitted, it is assumed to be the array {1,2,3,...} that is the same size as known_y's.
 * @returns
 */
export function LOGEST(known_y, known_x, use_const, stats) {
  return known_y === undefined ? error.na : utils.catchError(() => linest(known_y, known_x, use_const, stats, true))
}

export const LOGNORM = {}

/**
 * Returns the cumulative lognormal distribution.
 *
 * Category: Statistical
 *
 * @param {*} x The value at which to evaluate the function.
 * @param {*} mean The mean of ln(x).
 * @param {*} standard_dev The standard deviation of ln(x).
 * @param {*} cumulative A logical value that determines the form of the function. If cumulative is TRUE, LOGNORM.DIST returns the cumulative distribution function; if FALSE, it returns the probability density function.
 * @returns
 */
LOGNORM.DIST = function (x, mean, standard_dev, cumulative) {
  if (arguments.length < 4) {
    return error.na
  }

  x = utils.parseNumber(x)
  mean = utils.parseNumber(mean)
  standard_dev = utils.parseNumber(standard_dev)
  cumulative = utils.parseBool(cumulative ?? false)

  const invalid = utils.anyError(x, mean, standard_dev, cumulative)
  if (invalid) {
    return invalid
  }

  if (x <= 0 || standard_dev <= 0) {
    return error.num
  }

  const z = (Math.log(x) - mean) / standard_dev

  return cumulative ? normalCdf(z) : normalDensity(z) / (x * standard_dev)
}

/**
 * Returns the inverse of the lognormal cumulative distribution.
 *
 * Category: Statistical
 *
 * @param {*} probability A probability associated with the lognormal distribution.
 * @param {*} mean The mean of ln(x).
 * @param {*} standard_dev The standard deviation of ln(x).
 * @returns
 */
LOGNORM.INV = function (probability, mean, standard_dev) {
  if (arguments.length < 3) {
    return error.na
  }

  const logarithm = NORM.INV(probability, mean, standard_dev)

  return logarithm instanceof Error ? logarithm : finiteOrNum(Math.exp(logarithm))
}

/**
 * Returns the maximum value in a list of arguments.
 *
 * Category: Statistical
 *
 * @param {*} args number1, number2, ... Number1 is required, subsequent numbers are optional. 1 to 255 numbers for which you want to find the maximum value.
 * @returns
 */
export function MAX() {
  const flatArguments = utils.flatten(arguments)
  const someError = utils.anyError.apply(undefined, flatArguments)

  if (someError) {
    return someError
  }

  const range = utils.numbers(flatArguments)

  return range.length === 0 ? 0 : Math.max.apply(Math, range)
}

/**
 * Returns the maximum value in a list of arguments, including numbers, text, and logical values.
 *
 * Category: Statistical
 *
 * @param {*} args value1, value2,... Number arguments 2 to 255 for which you want to find the largest value.
 * @returns
 */
export function MAXA() {
  const flatArguments = utils.flatten(arguments)
  const someError = utils.anyError.apply(undefined, flatArguments)

  if (someError) {
    return someError
  }

  let range = utils.arrayValuesToNumbers(flatArguments)

  range = range.map((value) => (value === undefined || value === null ? 0 : value))

  return range.length === 0 ? 0 : Math.max.apply(Math, range)
}

/**
 * Returns the maximum of all values in a range that meet multiple criteria.
 *
 * Category: Statistical
 *
 * @returns
 */
export function MAXIFS() {
  const values = utils.applyCriteria(...arguments)

  return values.length === 0 ? 0 : Math.max.apply(Math, values)
}

/**
 * Returns the median of the given numbers.
 *
 * Category: Statistical
 *
 * @param {*} args number1, number2, ... Number1 is required, subsequent numbers are optional. 1 to 255 numbers for which you want the median.
 * @returns
 */
export function MEDIAN() {
  const flatArguments = utils.flatten(arguments)
  const someError = utils.anyError.apply(undefined, flatArguments)

  if (someError) {
    return someError
  }

  const range = utils.arrayValuesToNumbers(flatArguments)

  let result = jStat.median(range)

  if (isNaN(result)) {
    result = error.num
  }

  return result
}

/**
 * Returns the minimum value in a list of arguments.
 *
 * Category: Statistical
 *
 * @param {*} args number1, number2, ... Number1 is optional, subsequent numbers are optional. 1 to 255 numbers for which you want to find the minimum value.
 * @returns
 */
export function MIN() {
  const flatArguments = utils.flatten(arguments)
  const someError = utils.anyError.apply(undefined, flatArguments)

  if (someError) {
    return someError
  }

  const range = utils.numbers(flatArguments)

  return range.length === 0 ? 0 : Math.min.apply(Math, range)
}

/**
 * Returns the smallest value in a list of arguments, including numbers, text, and logical values.
 *
 * Category: Statistical
 *
 * @param {*} args value1, value2, ... Value1 is required, subsequent values are optional. 1 to 255 values for which you want to find the smallest value.
 * @returns
 */
export function MINA() {
  const flatArguments = utils.flatten(arguments)
  const someError = utils.anyError.apply(undefined, flatArguments)

  if (someError) {
    return someError
  }

  let range = utils.arrayValuesToNumbers(flatArguments)

  range = range.map((value) => (value === undefined || value === null ? 0 : value))

  return range.length === 0 ? 0 : Math.min.apply(Math, range)
}

/**
 * Returns the minimum of all values in a range that meet multiple criteria.
 *
 * Category: Statistical
 *
 * @returns
 */
export function MINIFS() {
  const values = utils.applyCriteria(...arguments)

  return values.length === 0 ? 0 : Math.min.apply(Math, values)
}

export const MODE = {}

/**
 * Returns a vertical array of the most frequently occurring, or repetitive values in an array or range of data.
 *
 * Category: Statistical
 *
 * @param {*} args number1, number2, ... Number arguments 2 to 254 for which you want to calculate the mode. You can also use a single array or a reference to an array instead of arguments separated by commas.
 * @returns
 */
MODE.MULT = function () {
  // Credits: Roönaän
  const range = utils.parseNumberArray(utils.flatten(arguments))

  if (range instanceof Error) {
    return range
  }

  const n = range.length
  const count = {}

  let maxItems = []
  let max = 0
  let currentItem

  for (let i = 0; i < n; i++) {
    currentItem = range[i]
    count[currentItem] = count[currentItem] ? count[currentItem] + 1 : 1

    if (count[currentItem] > max) {
      max = count[currentItem]
      maxItems = []
    }

    if (count[currentItem] === max) {
      maxItems[maxItems.length] = currentItem
    }
  }

  return maxItems
}

/**
 * Returns the most common value in a data set.
 *
 * Category: Statistical
 *
 * @param {*} args number1, number2, ... Arguments 2 to 254 for which you want to calculate the mode. You can also use a single array or a reference to an array instead of arguments separated by commas.
 * @returns
 */
MODE.SNGL = function () {
  const range = utils.parseNumberArray(utils.flatten(arguments))

  if (range instanceof Error) {
    return range
  }

  return MODE.MULT(range).sort((a, b) => a - b)[0]
}

export const NEGBINOM = {}

/**
 * Returns the negative binomial distribution.
 *
 * Category: Statistical
 *
 * @param {*} number_f The number of failures.
 * @param {*} number_s The threshold number of successes.
 * @param {*} probability_s The probability of a success.
 * @param {*} cumulative A logical value that determines the form of the function. If cumulative is TRUE, NEGBINOM.DIST returns the cumulative distribution function; if FALSE, it returns the probability density function.
 * @returns
 */
NEGBINOM.DIST = function (number_f, number_s, probability_s, cumulative) {
  if (arguments.length < 4) {
    return error.na
  }

  number_f = utils.truncate(utils.parseNumber(number_f))
  number_s = utils.truncate(utils.parseNumber(number_s))
  probability_s = utils.parseNumber(probability_s)
  cumulative = utils.parseBool(cumulative ?? false)

  const invalid = utils.anyError(number_f, number_s, probability_s, cumulative)
  if (invalid) {
    return invalid
  }

  if (number_f < 0 || number_s < 1 || probability_s < 0 || probability_s > 1) {
    return error.num
  }

  return finiteOrNum(
    cumulative
      ? betaTails(probability_s, 1 - probability_s, number_s, number_f + 1).lower
      : (number_s / (number_s + number_f)) *
          binomialDensity(number_s, number_s + number_f, probability_s, 1 - probability_s)
  )
}

export const NORM = {}

/**
 * Returns the normal cumulative distribution.
 *
 * Category: Statistical
 *
 * @param {*} x The value for which you want the distribution.
 * @param {*} mean The arithmetic mean of the distribution.
 * @param {*} standard_dev The standard deviation of the distribution.
 * @param {*} cumulative A logical value that determines the form of the function. If cumulative is TRUE, NORM.DIST returns the cumulative distribution function; if FALSE, it returns the probability density function.
 * @returns
 */
NORM.DIST = function (x, mean, standard_dev, cumulative) {
  if (arguments.length < 4) {
    return error.na
  }

  x = utils.parseNumber(x)
  mean = utils.parseNumber(mean)
  standard_dev = utils.parseNumber(standard_dev)
  cumulative = utils.parseBool(cumulative ?? false)

  const invalid = utils.anyError(x, mean, standard_dev, cumulative)
  if (invalid) {
    return invalid
  }

  if (standard_dev <= 0) {
    return error.num
  }

  const z = (x - mean) / standard_dev

  return cumulative ? normalCdf(z) : normalDensity(z) / standard_dev
}

/**
 * Returns the inverse of the normal cumulative distribution.
 *
 * Category: Statistical
 *
 * @param {*} probability A probability corresponding to the normal distribution.
 * @param {*} mean The arithmetic mean of the distribution.
 * @param {*} standard_dev The standard deviation of the distribution.
 * @returns
 */
NORM.INV = function (probability, mean, standard_dev) {
  if (arguments.length < 3) {
    return error.na
  }

  probability = utils.parseNumber(probability)
  mean = utils.parseNumber(mean)
  standard_dev = utils.parseNumber(standard_dev)

  const invalid = utils.anyError(probability, mean, standard_dev)
  if (invalid) {
    return invalid
  }

  if (probability <= 0 || probability >= 1 || standard_dev <= 0) {
    return error.num
  }

  return mean + standard_dev * normalQuantile(probability)
}

NORM.S = {}

/**
 * Returns the standard normal cumulative distribution.
 *
 * Category: Statistical
 *
 * @param {*} z The value for which you want the distribution.
 * @param {*} cumulative Cumulative is a logical value that determines the form of the function. If cumulative is TRUE, NORMS.DIST returns the cumulative distribution function; if FALSE, it returns the probability mass function.
 * @returns
 */
NORM.S.DIST = function (z, cumulative) {
  if (arguments.length < 2) {
    return error.na
  }

  z = utils.parseNumber(z)
  cumulative = utils.parseBool(cumulative ?? false)

  const invalid = utils.anyError(z, cumulative)
  if (invalid) {
    return invalid
  }

  return cumulative ? normalCdf(z) : normalDensity(z)
}

/**
 * Returns the inverse of the standard normal cumulative distribution.
 *
 * Category: Statistical
 *
 * @param {*} probability A probability corresponding to the normal distribution.
 * @returns
 */
NORM.S.INV = function (probability) {
  return arguments.length < 1 ? error.na : NORM.INV(probability, 0, 1)
}

/**
 * Returns the Pearson product moment correlation coefficient.
 *
 * Category: Statistical
 *
 * @param {*} array1 A set of independent values.
 * @param {*} array2 A set of dependent values.
 * @returns
 */
export function PEARSON(array1, array2) {
  const pairs = parsePairs(array1, array2)

  if (pairs instanceof Error) {
    return pairs
  }

  ;[array1, array2] = pairs

  const xmean = jStat.mean(array1)
  const ymean = jStat.mean(array2)
  const n = array1.length

  let num = 0
  let den1 = 0
  let den2 = 0

  for (let i = 0; i < n; i++) {
    num += (array1[i] - xmean) * (array2[i] - ymean)
    den1 += Math.pow(array1[i] - xmean, 2)
    den2 += Math.pow(array2[i] - ymean, 2)
  }

  if (den1 === 0 || den2 === 0) {
    return error.div0
  }

  return num / Math.sqrt(den1 * den2)
}

export const PERCENTILE = {}

/**
 * Returns the k-th percentile of values in a range, where k is in the range 0..1, exclusive.
 *
 * Category: Statistical
 *
 * @returns
 */
PERCENTILE.EXC = (array, k) => {
  array = utils.parseNumberArray(utils.flatten(array))
  k = utils.parseNumber(k)

  if (utils.anyIsError(array, k)) {
    return error.value
  }

  array = array.sort((a, b) => a - b)

  const n = array.length

  if (k < 1 / (n + 1) || k > 1 - 1 / (n + 1)) {
    return error.num
  }

  const l = k * (n + 1) - 1
  const fl = Math.floor(l)

  return utils.cleanFloat(l === fl ? array[l] : array[fl] + (l - fl) * (array[fl + 1] - array[fl]))
}

/**
 * Returns the k-th percentile of values in a range.
 *
 * Category: Statistical
 *
 * @param {*} array The array or range of data that defines relative standing.
 * @param {*} k The percentile value in the range 0..1, inclusive.
 * @returns
 */
PERCENTILE.INC = (array, k) => {
  array = utils.parseNumberArray(utils.flatten(array))
  k = utils.parseNumber(k)

  if (utils.anyIsError(array, k)) {
    return error.value
  }

  array = array.sort((a, b) => a - b)

  const n = array.length
  const l = k * (n - 1)
  const fl = Math.floor(l)

  return utils.cleanFloat(l === fl ? array[l] : array[fl] + (l - fl) * (array[fl + 1] - array[fl]))
}

export const PERCENTRANK = {}

/**
 * Returns the rank of a value in a data set as a percentage (0..1, exclusive) of the data set.
 *
 * Category: Statistical
 *
 * @param {*} array The array or range of data with numeric values that defines relative standing
 * @param {*} x The value for which you want to know the rank.
 * @param {*} [significance] Optional. A value that identifies the number of significant digits for the returned percentage value. If omitted, PERCENTRANK.EXC uses three digits (0.xxx).
 * @returns
 */
PERCENTRANK.EXC = (array, x, significance) => {
  significance = significance === undefined ? 3 : significance
  array = utils.parseNumberArray(utils.flatten(array))
  x = utils.parseNumber(x)
  significance = utils.parseNumber(significance)

  if (utils.anyIsError(array, x, significance)) {
    return error.value
  }

  array = array.sort((a, b) => a - b)

  const uniques = lookup.UNIQUE.apply(null, array)
  const n = array.length
  const m = uniques.length
  const power = Math.pow(10, significance)

  let result = 0
  let match = false
  let i = 0

  while (!match && i < m) {
    if (x === uniques[i]) {
      result = (array.indexOf(uniques[i]) + 1) / (n + 1)
      match = true
    } else if (x >= uniques[i] && (x < uniques[i + 1] || i === m - 1)) {
      result = (array.indexOf(uniques[i]) + 1 + (x - uniques[i]) / (uniques[i + 1] - uniques[i])) / (n + 1)
      match = true
    }

    i++
  }

  return Math.floor(result * power) / power
}

/**
 * Returns the percentage rank of a value in a data set.
 *
 * Category: Statistical
 *
 * @param {*} array The array or range of data with numeric values that defines relative standing.
 * @param {*} x The value for which you want to know the rank.
 * @param {*} [significance] Optional. A value that identifies the number of significant digits for the returned percentage value. If omitted, PERCENTRANK.INC uses three digits (0.xxx).
 * @returns
 */
PERCENTRANK.INC = (array, x, significance) => {
  significance = significance === undefined ? 3 : significance
  array = utils.parseNumberArray(utils.flatten(array))
  x = utils.parseNumber(x)
  significance = utils.parseNumber(significance)

  if (utils.anyIsError(array, x, significance)) {
    return error.value
  }

  array = array.sort((a, b) => a - b)

  const uniques = lookup.UNIQUE.apply(null, array)
  const n = array.length
  const m = uniques.length
  const power = Math.pow(10, significance)

  let result = 0
  let match = false
  let i = 0

  while (!match && i < m) {
    if (x === uniques[i]) {
      result = array.indexOf(uniques[i]) / (n - 1)
      match = true
    } else if (x >= uniques[i] && (x < uniques[i + 1] || i === m - 1)) {
      result = (array.indexOf(uniques[i]) + (x - uniques[i]) / (uniques[i + 1] - uniques[i])) / (n - 1)
      match = true
    }

    i++
  }

  return Math.floor(result * power) / power
}

/**
 * Returns the number of permutations for a given number of objects.
 *
 * Category: Statistical
 *
 * @param {*} number An integer that describes the number of objects.
 * @param {*} number_chosen An integer that describes the number of objects in each permutation.
 * @returns
 */
export function PERMUT(number, number_chosen) {
  number = utils.parseNumber(number)
  number_chosen = utils.parseNumber(number_chosen)

  if (utils.anyIsError(number, number_chosen)) {
    return error.value
  }

  return mathTrig.FACT(number) / mathTrig.FACT(number - number_chosen)
}

/**
 * Returns the number of permutations for a given number of objects (with repetitions) that can be selected from the total objects.
 *
 * Category: Statistical
 *
 * @param {*} number An integer that describes the total number of objects.
 * @param {*} number_chosen An integer that describes the number of objects in each permutation.
 * @returns
 */
export function PERMUTATIONA(number, number_chosen) {
  number = utils.parseNumber(number)
  number_chosen = utils.parseNumber(number_chosen)

  if (utils.anyIsError(number, number_chosen)) {
    return error.value
  }

  return Math.pow(number, number_chosen)
}

/**
 * Returns the value of the density function for a standard normal distribution.
 *
 * Category: Statistical
 *
 * @param {*} x X is the number for which you want the density of the standard normal distribution.
 * @returns
 */
export function PHI(x) {
  if (arguments.length < 1) {
    return error.na
  }

  x = utils.parseNumber(x)

  const invalid = utils.anyError(x)
  if (invalid) {
    return invalid
  }

  return normalDensity(x)
}

export const POISSON = {}

/**
 * Returns the Poisson distribution.
 *
 * Category: Statistical
 *
 * @param {*} x The number of events.
 * @param {*} mean The expected numeric value.
 * @param {*} cumulative A logical value that determines the form of the probability distribution returned. If cumulative is TRUE, POISSON.DIST returns the cumulative Poisson probability that the number of random events occurring will be between zero and x inclusive; if FALSE, it returns the Poisson probability mass function that the number of events occurring will be exactly x.
 * @returns
 */
POISSON.DIST = function (x, mean, cumulative) {
  if (arguments.length < 3) {
    return error.na
  }

  x = utils.truncate(utils.parseNumber(x))
  mean = utils.parseNumber(mean)
  cumulative = utils.parseBool(cumulative ?? false)

  const invalid = utils.anyError(x, mean, cumulative)
  if (invalid) {
    return invalid
  }

  if (x < 0 || mean < 0) {
    return error.num
  }

  return cumulative ? gammaTails(x + 1, mean).upper : poissonDensity(x, mean)
}

/**
 * Returns the probability that values in a range are between two limits.
 *
 * Category: Statistical
 *
 * @param {*} x_range The range of numeric values of x with which there are associated probabilities.
 * @param {*} prob_range A set of probabilities associated with values in x_range.
 * @param {*} [lower_limit] Optional. The lower bound on the value for which you want a probability.
 * @param {*} [upper_limit] Optional. The optional upper bound on the value for which you want a probability.
 * @returns
 */
export function PROB(x_range, prob_range, lower_limit, upper_limit) {
  if (lower_limit === undefined) {
    return 0
  }

  upper_limit = upper_limit === undefined ? lower_limit : upper_limit

  x_range = utils.parseNumberArray(utils.flatten(x_range))
  prob_range = utils.parseNumberArray(utils.flatten(prob_range))
  lower_limit = utils.parseNumber(lower_limit)
  upper_limit = utils.parseNumber(upper_limit)

  if (utils.anyIsError(x_range, prob_range, lower_limit, upper_limit)) {
    return error.value
  }

  let result = 0

  for (let i = 0; i < x_range.length; i++) {
    if (x_range[i] >= lower_limit && x_range[i] <= upper_limit) {
      result += prob_range[i]
    }
  }

  return result
}

export const QUARTILE = {}

/**
 * Returns the quartile of the data set, based on percentile values from 0..1, exclusive.
 *
 * Category: Statistical
 *
 * @param {*} array The array or value range of numeric values for which you want the quartile value.
 * @param {*} quart Indicates which value to return.
 * @returns
 */
QUARTILE.EXC = (range, quart) => {
  range = utils.parseNumberArray(utils.numbers(utils.flatten(range)))
  quart = utils.parseNumber(quart)

  if (utils.anyIsError(range, quart)) {
    return error.value
  }

  switch (quart) {
    case 1:
      return PERCENTILE.EXC(range, 0.25)
    case 2:
      return PERCENTILE.EXC(range, 0.5)
    case 3:
      return PERCENTILE.EXC(range, 0.75)
    default:
      return error.num
  }
}

/**
 * Returns the quartile of a data set.
 *
 * Category: Statistical
 *
 * @param {*} array The array or value range of numeric values for which you want the quartile value.
 * @param {*} quart Indicates which value to return.
 * @returns
 */
QUARTILE.INC = (range, quart) => {
  range = utils.parseNumberArray(utils.numbers(utils.flatten(range)))
  quart = utils.parseNumber(quart)

  if (utils.anyIsError(range, quart)) {
    return error.value
  }

  switch (quart) {
    case 1:
      return PERCENTILE.INC(range, 0.25)
    case 2:
      return PERCENTILE.INC(range, 0.5)
    case 3:
      return PERCENTILE.INC(range, 0.75)
    default:
      return error.num
  }
}

export const RANK = {}

/**
 * Returns the rank of a number in a list of numbers.
 *
 * Category: Statistical
 *
 * @param {*} number The number whose rank you want to find.
 * @param {*} ref An array of, or a reference to, a list of numbers. Nonnumeric values in Ref are ignored.
 * @param {*} [order] Optional. A number specifying how to rank number.
 * @returns
 */
RANK.AVG = (number, ref, order) => {
  number = utils.parseNumber(number)
  ref = utils.parseNumberArray(utils.flatten(ref))

  if (utils.anyIsError(number, ref)) {
    return error.value
  }

  ref = utils.flatten(ref)
  order = order || false

  const sort = order ? (a, b) => a - b : (a, b) => b - a

  ref = ref.sort(sort)

  const length = ref.length

  let count = 0

  for (let i = 0; i < length; i++) {
    if (ref[i] === number) {
      count++
    }
  }

  return count > 1 ? (2 * ref.indexOf(number) + count + 1) / 2 : ref.indexOf(number) + 1
}

/**
 * Returns the rank of a number in a list of numbers.
 *
 * Category: Statistical
 *
 * @param {*} number The number whose rank you want to find.
 * @param {*} ref An array of, or a reference to, a list of numbers. Non-numeric values in Ref are ignored.
 * @param {*} [order] Optional. A number specifying how to rank number.
 * @returns
 */
RANK.EQ = (number, ref, order) => {
  number = utils.parseNumber(number)
  ref = utils.parseNumberArray(utils.flatten(ref))

  if (utils.anyIsError(number, ref)) {
    return error.value
  }

  order = order || false

  const sort = order ? (a, b) => a - b : (a, b) => b - a

  ref = ref.sort(sort)

  return ref.indexOf(number) + 1
}

/**
 * Returns the row number of a reference.
 *
 * Category: Lookup and reference
 *
 * @param {*} reference the value or range of values for which you want the row number.
 * @param {*} index
 * @returns
 */
export function ROW(reference, index) {
  if (arguments.length !== 2) {
    return error.na
  }

  if (index < 0) {
    return error.num
  }

  if (!(reference instanceof Array) || typeof index !== 'number') {
    return error.value
  }

  if (reference.length === 0) {
    return undefined
  }

  return jStat.row(reference, index)
}

/**
 * Returns the square of the Pearson product moment correlation coefficient.
 *
 * Category: Statistical
 *
 * @param {*} known_y An array or range of data points.
 * @param {*} known_x An array or range of data points.
 * @returns
 */
export function RSQ(known_y, known_x) {
  const correlation = PEARSON(known_y, known_x)

  return correlation instanceof Error ? correlation : Math.pow(correlation, 2)
}

/**
 * Returns the skewness of a distribution.
 *
 * Category: Statistical
 *
 * @param {*} args number1, number2, ... Number1 is required, subsequent numbers are optional. 1 to 255 arguments for which you want to calculate skewness. You can also use a single array or a reference to an array instead of arguments separated by commas.
 * @returns
 */
export function SKEW() {
  const range = utils.parseNumberArray(utils.withoutEmpty(utils.flatten(arguments)))

  if (range instanceof Error) {
    return range
  }

  const mean = jStat.mean(range)
  const n = range.length
  const deviation = jStat.stdev(range, true)

  if (n < 3 || deviation === 0) {
    return error.div0
  }

  let sigma = 0

  for (let i = 0; i < n; i++) {
    sigma += Math.pow(range[i] - mean, 3)
  }

  return (n * sigma) / ((n - 1) * (n - 2) * Math.pow(deviation, 3))
}

/**
 * Returns the skewness of a distribution based on a population.
 *
 * Category: Statistical
 *
 * @returns
 */
SKEW.P = function () {
  const range = utils.parseNumberArray(utils.withoutEmpty(utils.flatten(arguments)))

  if (range instanceof Error) {
    return range
  }

  const mean = jStat.mean(range)
  const n = range.length

  let m2 = 0
  let m3 = 0

  for (let i = 0; i < n; i++) {
    m3 += Math.pow(range[i] - mean, 3)
    m2 += Math.pow(range[i] - mean, 2)
  }

  m3 = m3 / n
  m2 = m2 / n

  return n < 3 || m2 === 0 ? error.div0 : m3 / Math.pow(m2, 3 / 2)
}

/**
 * Returns the slope of the linear regression line.
 *
 * Category: Statistical
 *
 * @param {*} known_y An array or value range of numeric dependent data points.
 * @param {*} known_x The set of independent data points.
 * @returns
 */
export function SLOPE(known_y, known_x) {
  const pairs = parsePairs(known_y, known_x)

  if (pairs instanceof Error) {
    return pairs
  }

  ;[known_y, known_x] = pairs

  const xmean = jStat.mean(known_x)
  const ymean = jStat.mean(known_y)
  const n = known_x.length

  let num = 0
  let den = 0

  for (let i = 0; i < n; i++) {
    num += (known_x[i] - xmean) * (known_y[i] - ymean)
    den += Math.pow(known_x[i] - xmean, 2)
  }

  return den === 0 ? error.div0 : num / den
}

/**
 * Returns the k-th smallest value in a data set.
 *
 * Category: Statistical
 *
 * @param {*} array An array or range of numerical data for which you want to determine the k-th smallest value.
 * @param {*} k The position (from the smallest) in the array or range of data to return.
 * @returns
 */
export function SMALL(array, k) {
  array = utils.parseNumberArray(utils.flatten(array))
  k = utils.parseNumber(k)

  if (utils.anyIsError(array, k)) {
    return array
  }

  return array.sort((a, b) => a - b)[k - 1]
}

/**
 * Returns a normalized value.
 *
 * Category: Statistical
 *
 * @param {*} x The value you want to normalize.
 * @param {*} mean The arithmetic mean of the distribution.
 * @param {*} standard_dev The standard deviation of the distribution.
 * @returns
 */
export function STANDARDIZE(x, mean, standard_dev) {
  x = utils.parseNumber(x)
  mean = utils.parseNumber(mean)
  standard_dev = utils.parseNumber(standard_dev)

  if (utils.anyIsError(x, mean, standard_dev)) {
    return error.value
  }

  return (x - mean) / standard_dev
}

export const STDEV = {}

/**
 * Calculates standard deviation based on the entire population.
 *
 * Category: Statistical
 *
 * @param {*} args number1, number2, ... Number arguments 2 to 254 corresponding to a population. You can also use a single array or a reference to an array instead of arguments separated by commas.
 * @returns
 */
STDEV.P = function () {
  const v = VAR.P.apply(this, arguments)

  let result = Math.sqrt(v)

  if (isNaN(result)) {
    result = error.num
  }

  return result
}

/**
 * Estimates standard deviation based on a sample.
 *
 * Category: Statistical
 *
 * @param {*} args number1, number2, ... Number arguments 2 to 254 corresponding to a sample of a population. You can also use a single array or a reference to an array instead of arguments separated by commas.
 * @returns
 */
STDEV.S = function () {
  const v = VAR.S.apply(this, arguments)
  const result = Math.sqrt(v)

  return result
}

/**
 * Estimates standard deviation based on a sample, including numbers, text, and logical values.
 *
 * Category: Statistical
 *
 * @param {*} args value1, value2, ... Value1 is required, subsequent values are optional. 1 to 255 values corresponding to a sample of a population. You can also use a single array or a reference to an array instead of arguments separated by commas.
 * @returns
 */
export function STDEVA() {
  const v = VARA.apply(this, arguments)
  const result = Math.sqrt(v)

  return result
}

/**
 * Calculates standard deviation based on the entire population, including numbers, text, and logical values.
 *
 * Category: Statistical
 *
 * @param {*} args value1, value2, ... Value1 is required, subsequent values are optional. 1 to 255 values corresponding to a population. You can also use a single array or a reference to an array instead of arguments separated by commas.
 * @returns
 */
export function STDEVPA() {
  const v = VARPA.apply(this, arguments)

  let result = Math.sqrt(v)

  if (isNaN(result)) {
    result = error.num
  }

  return result
}

/**
 * Returns the standard error of the predicted y-value for each x in the regression.
 *
 * Category: Statistical
 *
 * @param {*} known_y An array or range of dependent data points.
 * @param {*} known_x An array or range of independent data points.
 * @returns
 */
export function STEYX(known_y, known_x) {
  const pairs = parsePairs(known_y, known_x)

  if (pairs instanceof Error) {
    return pairs
  }

  ;[known_y, known_x] = pairs

  const xmean = jStat.mean(known_x)
  const ymean = jStat.mean(known_y)
  const n = known_x.length

  let lft = 0
  let num = 0
  let den = 0

  for (let i = 0; i < n; i++) {
    lft += Math.pow(known_y[i] - ymean, 2)
    num += (known_x[i] - xmean) * (known_y[i] - ymean)
    den += Math.pow(known_x[i] - xmean, 2)
  }

  if (n < 3 || den === 0) {
    return error.div0
  }

  return Math.sqrt((lft - (num * num) / den) / (n - 2))
}

/**
 * Returns the Percentage Points (probability) for the Student t-distribution.
 *
 * Category: Statistical
 *
 * @param {*} x The numeric value at which to evaluate the distribution
 * @param {*} deg_freedom An integer indicating the number of degrees of freedom.
 * @param {*} cumulative A logical value that determines the form of the function. If cumulative is TRUE, T.DIST returns the cumulative distribution function; if FALSE, it returns the probability density function.
 * @returns
 */
T.DIST = function (x, deg_freedom, cumulative) {
  if (arguments.length < 3) {
    return error.na
  }

  x = utils.parseNumber(x)
  deg_freedom = utils.truncate(utils.parseNumber(deg_freedom))
  cumulative = utils.parseBool(cumulative ?? false)

  const invalid = utils.anyError(x, deg_freedom, cumulative)
  if (invalid) {
    return invalid
  }

  if (deg_freedom < 1) {
    return error.num
  }

  return finiteOrNum(cumulative ? tUpper(-x, deg_freedom) : tDensity(x, deg_freedom))
}

/**
 * Returns the Percentage Points (probability) for the Student t-distribution
 *
 * Category: Statistical
 *
 * @param {*} x The numeric value at which to evaluate the distribution.
 * @param {*} deg_freedom An integer indicating the number of degrees of freedom.
 * @returns
 */
T.DIST['2T'] = function (x, deg_freedom) {
  if (arguments.length < 2) {
    return error.na
  }

  x = utils.parseNumber(x)
  deg_freedom = utils.truncate(utils.parseNumber(deg_freedom))

  const invalid = utils.anyError(x, deg_freedom)
  if (invalid) {
    return invalid
  }

  if (x < 0 || deg_freedom < 1) {
    return error.num
  }

  return finiteOrNum(2 * tUpper(x, deg_freedom))
}

/**
 * Returns the Student's t-distribution.
 *
 * Category: Statistical
 *
 * @param {*} x The numeric value at which to evaluate the distribution.
 * @param {*} deg_freedom An integer indicating the number of degrees of freedom.
 * @returns
 */
T.DIST.RT = function (x, deg_freedom) {
  if (arguments.length < 2) {
    return error.na
  }

  x = utils.parseNumber(x)
  deg_freedom = utils.truncate(utils.parseNumber(deg_freedom))

  const invalid = utils.anyError(x, deg_freedom)
  if (invalid) {
    return invalid
  }

  if (deg_freedom < 1) {
    return error.num
  }

  return finiteOrNum(tUpper(x, deg_freedom))
}

/**
 * Returns the t-value of the Student's t-distribution as a function of the probability and the degrees of freedom.
 *
 * Category: Statistical
 *
 * @param {*} probability The probability associated with the Student's t-distribution.
 * @param {*} deg_freedom The number of degrees of freedom with which to characterize the distribution.
 * @returns
 */
T.INV = function (probability, deg_freedom) {
  if (arguments.length < 2) {
    return error.na
  }

  probability = utils.parseNumber(probability)
  deg_freedom = utils.truncate(utils.parseNumber(deg_freedom))

  const invalid = utils.anyError(probability, deg_freedom)
  if (invalid) {
    return invalid
  }

  if (probability <= 0 || probability >= 1 || deg_freedom < 1) {
    return error.num
  }

  return finiteOrNum(-tUpperInverse(probability, deg_freedom))
}

/**
 * Returns the inverse of the Student's t-distribution
 *
 * Category: Statistical
 *
 * @param {*} probability The probability associated with the Student's t-distribution.
 * @param {*} deg_freedom The number of degrees of freedom with which to characterize the distribution.
 * @returns
 */
T.INV['2T'] = function (probability, deg_freedom) {
  if (arguments.length < 2) {
    return error.na
  }

  probability = utils.parseNumber(probability)
  deg_freedom = utils.truncate(utils.parseNumber(deg_freedom))

  const invalid = utils.anyError(probability, deg_freedom)
  if (invalid) {
    return invalid
  }

  if (probability <= 0 || probability > 1 || deg_freedom < 1) {
    return error.num
  }

  return finiteOrNum(tUpperInverse(probability / 2, deg_freedom))
}

// The algorithm can be found here:
// http://www.chem.uoa.gr/applets/AppletTtest/Appl_Ttest2.html
/**
 * Returns the probability associated with a Student's t-test.
 *
 * Category: Statistical
 *
 * @param {*} array1 The first data set.
 * @param {*} array2 The second data set.
 * @returns
 */
T.TEST = function (array1, array2, tails, type) {
  if (arguments.length < 4) {
    return error.na
  }

  tails = utils.truncate(utils.parseNumber(tails))
  type = utils.truncate(utils.parseNumber(type))

  const invalid = utils.anyError(tails, type)
  if (invalid) {
    return invalid
  }

  if ((tails !== 1 && tails !== 2) || type < 1 || type > 3) {
    return error.num
  }

  let t, deg_freedom

  if (type === 1) {
    const pairs = numberPairs(array1, array2)

    if (pairs instanceof Error) {
      return pairs
    }

    const differences = pairs.map(([first, second]) => first - second)
    const n = differences.length

    if (n < 2) {
      return error.div0
    }

    t = meanOf(differences) / Math.sqrt(sampleVariance(differences) / n)
    deg_freedom = n - 1
  } else {
    array1 = utils.numbersIn(array1)
    array2 = utils.numbersIn(array2)

    const invalid = utils.anyError(array1, array2)
    if (invalid) {
      return invalid
    }

    const n1 = array1.length
    const n2 = array2.length

    if (n1 < 2 || n2 < 2) {
      return error.div0
    }

    const share1 = sampleVariance(array1) / n1
    const share2 = sampleVariance(array2) / n2
    let variance = share1 + share2

    if (type === 2) {
      deg_freedom = n1 + n2 - 2
      variance = (((n1 - 1) * n1 * share1 + (n2 - 1) * n2 * share2) / deg_freedom) * (1 / n1 + 1 / n2)
    } else {
      deg_freedom = (variance * variance) / ((share1 * share1) / (n1 - 1) + (share2 * share2) / (n2 - 1))
    }

    t = (meanOf(array1) - meanOf(array2)) / Math.sqrt(variance)
  }

  return Number.isFinite(t) ? finiteOrNum(tails * tUpper(Math.abs(t), deg_freedom)) : error.div0
}

// Re-export T with statistical methods
export { T }

/**
 * Returns values along a linear trend.
 *
 * Category: Statistical
 *
 * @param {*} known_ys The set of y-values you already know in the relationship y = mx + b
 * @param {*} known_xs An optional set of x-values that you may already know in the relationship y = mx + b
 * @param {*} [new_xs] Optional. New x-values for which you want TREND to return corresponding y-values.
 * @returns
 */
export function TREND(known_y, known_x, new_x, use_const) {
  return known_y === undefined ? error.na : utils.catchError(() => predict(known_y, known_x, new_x, use_const, false))
}

/**
 * Returns the mean of the interior of a data set.
 *
 * Category: Statistical
 *
 * @param {*} array The array or range of values to trim and average.
 * @param {*} percent The fractional number of data points to exclude from the calculation. For example, if percent = 0.2, 4 points are trimmed from a data set of 20 points (20 x 0.2): 2 from the top and 2 from the bottom of the set.
 * @returns
 */
export function TRIMMEAN(range, percent) {
  range = utils.parseNumberArray(utils.withoutEmpty(utils.flatten(range)))
  percent = utils.parseNumber(percent)

  if (utils.anyIsError(range, percent)) {
    return error.value
  }

  const trim = mathTrig.FLOOR(range.length * percent, 2) / 2

  return jStat.mean(
    utils.initial(
      utils.rest(
        range.sort((a, b) => a - b),
        trim
      ),
      trim
    )
  )
}

export const VAR = {}

/**
 * Calculates variance based on the entire population.
 *
 * Category: Statistical
 *
 * @param {*} args number1, number2, ... Number arguments 2 to 254 corresponding to a population.
 * @returns
 */
VAR.P = function () {
  const range = utils.numbers(utils.flatten(arguments))
  const n = range.length

  let sigma = 0

  const mean = AVERAGE(range)

  let result

  for (let i = 0; i < n; i++) {
    sigma += Math.pow(range[i] - mean, 2)
  }

  result = sigma / n

  if (isNaN(result)) {
    result = error.num
  }

  return result
}

/**
 * Estimates variance based on a sample.
 *
 * Category: Statistical
 *
 * @param {*} args number1, number2, ... Number arguments 2 to 254 corresponding to a sample of a population.
 * @returns
 */
VAR.S = function () {
  const range = utils.numbers(utils.flatten(arguments))
  const n = range.length

  let sigma = 0

  const mean = AVERAGE(range)

  for (let i = 0; i < n; i++) {
    sigma += Math.pow(range[i] - mean, 2)
  }

  return sigma / (n - 1)
}

/**
 * Estimates variance based on a sample, including numbers, text, and logical values.
 *
 * Category: Statistical
 *
 * @param {*} args value1, value2, ... Value1 is required, subsequent values are optional. 1 to 255 value arguments corresponding to a sample of a population.
 * @returns
 */
export function VARA() {
  const range = utils.flatten(arguments)
  const n = range.length

  let sigma = 0
  let count = 0

  const mean = AVERAGEA(range)

  for (let i = 0; i < n; i++) {
    const el = range[i]

    if (typeof el === 'number') {
      sigma += Math.pow(el - mean, 2)
    } else if (el === true) {
      sigma += Math.pow(1 - mean, 2)
    } else {
      sigma += Math.pow(0 - mean, 2)
    }

    if (el !== null) {
      count++
    }
  }

  return sigma / (count - 1)
}

/**
 * Calculates variance based on the entire population, including numbers, text, and logical values.
 *
 * Category: Statistical
 *
 * @param {*} args value1, value2, ... Value1 is required, subsequent values are optional. 1 to 255 value arguments corresponding to a population.
 * @returns
 */
export function VARPA() {
  const range = utils.flatten(arguments)
  const n = range.length

  let sigma = 0
  let count = 0

  const mean = AVERAGEA(range)

  let result

  for (let i = 0; i < n; i++) {
    const el = range[i]

    if (typeof el === 'number') {
      sigma += Math.pow(el - mean, 2)
    } else if (el === true) {
      sigma += Math.pow(1 - mean, 2)
    } else {
      sigma += Math.pow(0 - mean, 2)
    }

    if (el !== null) {
      count++
    }
  }

  result = sigma / count

  if (isNaN(result)) {
    result = error.num
  }

  return result
}

export const WEIBULL = {}

/**
 * Returns the Weibull distribution.
 *
 * Category: Statistical
 *
 * @param {*} x The value at which to evaluate the function.
 * @param {*} alpha A parameter to the distribution.
 * @param {*} beta A parameter to the distribution.
 * @param {*} cumulative Determines the form of the function.
 * @returns
 */
WEIBULL.DIST = function (x, alpha, beta, cumulative) {
  if (arguments.length < 4) {
    return error.na
  }

  x = utils.parseNumber(x)
  alpha = utils.parseNumber(alpha)
  beta = utils.parseNumber(beta)
  cumulative = utils.parseBool(cumulative ?? false)

  const invalid = utils.anyError(x, alpha, beta, cumulative)
  if (invalid) {
    return invalid
  }

  if (x < 0 || alpha <= 0 || beta <= 0) {
    return error.num
  }

  const power = Math.pow(x / beta, alpha)

  return cumulative
    ? -Math.expm1(-power)
    : finiteOrNum((alpha / beta) * Math.pow(x / beta, alpha - 1) * Math.exp(-power))
}

export const Z = {}

/**
 * Returns the one-tailed probability-value of a z-test.
 *
 * Category: Statistical
 *
 * @param {*} array The array or range of data against which to test x.
 * @param {*} x The value to test.
 * @param {*} [sigma] Optional. The population (known) standard deviation. If omitted, the sample standard deviation is used.
 * @returns
 */
Z.TEST = function (array, x, sigma) {
  if (arguments.length < 2) {
    return error.na
  }

  array = utils.numbersIn(array)
  x = utils.parseNumber(x)
  sigma = sigma === undefined ? sigma : utils.parseNumber(sigma)

  const invalid = utils.anyError(array, x, sigma)
  if (invalid) {
    return invalid
  }

  const n = array.length

  if (n === 0) {
    return error.na
  }

  if (sigma < 0) {
    return error.num
  }

  sigma = sigma === undefined && n > 1 ? Math.sqrt(sampleVariance(array)) : sigma

  if (!sigma) {
    return error.div0
  }

  return normalCdf((x - meanOf(array)) / (sigma / Math.sqrt(n)))
}
