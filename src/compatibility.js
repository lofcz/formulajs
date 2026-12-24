import * as dateTime from './date-time.js'
import * as engineering from './engineering.js'
import * as mathTrig from './math-trig.js'
import * as error from './utils/error.js'
import * as statistical from './statistical.js'
import * as utils from './utils/common.js'

export const BETAINV = statistical.BETA.INV
export const BINOMDIST = statistical.BINOM.DIST
export const CEILINGMATH = mathTrig.CEILING.MATH
export const CEILINGPRECISE = mathTrig.CEILING.PRECISE
export const CHIDIST = statistical.CHISQ.DIST.RT
export const CHIDISTRT = statistical.CHISQ.DIST.RT
export const CHIINV = statistical.CHISQ.INV.RT
export const CHIINVRT = statistical.CHISQ.INV.RT
export const CHITEST = statistical.CHISQ.TEST
export const COVAR = statistical.COVARIANCE.P
export const COVARIANCEP = statistical.COVARIANCE.P
export const COVARIANCES = statistical.COVARIANCE.S
export const CRITBINOM = statistical.BINOM.INV
export const ERFCPRECISE = engineering.ERFC.PRECISE
export const ERFPRECISE = engineering.ERF.PRECISE
export const EXPONDIST = statistical.EXPON.DIST
export const FDIST = statistical.F.DIST.RT
export const FDISTRT = statistical.F.DIST.RT
export const FINV = statistical.F.INV.RT
export const FINVRT = statistical.F.INV.RT
export const FLOORMATH = mathTrig.FLOOR.MATH
export const FLOORPRECISE = mathTrig.FLOOR.PRECISE
export const FTEST = statistical.F.TEST
export const GAMMADIST = statistical.GAMMA.DIST
export const GAMMAINV = statistical.GAMMA.INV
export const GAMMALNPRECISE = statistical.GAMMALN.PRECISE
export const LOGINV = statistical.LOGNORM.INV
export const LOGNORMINV = statistical.LOGNORM.INV
export const MODEMULT = statistical.MODE.MULT
export const MODESNGL = statistical.MODE.SNGL
export const NETWORKDAYSINTL = dateTime.NETWORKDAYS.INTL
export const NORMDIST = statistical.NORM.DIST
export const NORMINV = statistical.NORM.INV
export const NORMSINV = statistical.NORM.S.INV
export const PERCENTILEEXC = statistical.PERCENTILE.EXC
export const PERCENTILEINC = statistical.PERCENTILE.INC
export const PERCENTRANKEXC = statistical.PERCENTRANK.EXC
export const PERCENTRANKINC = statistical.PERCENTRANK.INC
export const POISSONDIST = statistical.POISSON.DIST
export const QUARTILEEXC = statistical.QUARTILE.EXC
export const QUARTILEINC = statistical.QUARTILE.INC
export const RANKAVG = statistical.RANK.AVG
export const RANKEQ = statistical.RANK.EQ
export const SKEWP = statistical.SKEW.P
export const STDEVP = statistical.STDEV.P
export const STDEVS = statistical.STDEV.S
export const TDISTRT = statistical.T.DIST.RT
export const TINV = statistical.T.INV['2T']
export const TTEST = statistical.T.TEST
export const VARP = statistical.VAR.P
export const VARS = statistical.VAR.S
export const WEIBULLDIST = statistical.WEIBULL.DIST
export const WORKDAYINTL = dateTime.WORKDAY.INTL
export const ZTEST = statistical.Z.TEST

/**
 * Returns the cumulative beta probability density function.
 *
 * Category: Compatibility
 *
 * @param {*} x The value between A and B at which to evaluate the function.
 * @param {*} alpha A parameter of the distribution.
 * @param {*} beta A parameter of the distribution.
 * @param {*} [a] Optional. A lower bound to the interval of x.
 * @param {*} [b] Optional. An upper bound to the interval of x.
 * @returns
 */
export function BETADIST(x, alpha, beta, a, b) {
  return arguments.length < 3 ? error.na : statistical.BETA.DIST(x, alpha, beta, true, a, b)
}

/**
 * Returns the hypergeometric distribution.
 *
 * Category: Compatibility
 *
 * @param {*} sample_s The number of successes in the sample.
 * @param {*} number_sample The size of the sample.
 * @param {*} population_s The number of successes in the population.
 * @param {*} number_pop The population size.
 * @returns
 */
export function HYPGEOMDIST(sample_s, number_sample, population_s, number_pop) {
  return arguments.length < 4
    ? error.na
    : statistical.HYPGEOM.DIST(sample_s, number_sample, population_s, number_pop, false)
}

/**
 * Returns the cumulative lognormal distribution.
 *
 * Category: Compatibility
 *
 * @param {*} x The value at which to evaluate the function.
 * @param {*} mean The mean of ln(x).
 * @param {*} standard_dev The standard deviation of ln(x).
 * @returns
 */
export function LOGNORMDIST(x, mean, standard_dev) {
  return arguments.length < 3 ? error.na : statistical.LOGNORM.DIST(x, mean, standard_dev, true)
}

/**
 * Returns the negative binomial distribution.
 *
 * Category: Compatibility
 *
 * @param {*} number_f The number of failures.
 * @param {*} number_s The threshold number of successes.
 * @param {*} probability_s The probability of a success.
 * @returns
 */
export function NEGBINOMDIST(number_f, number_s, probability_s) {
  return arguments.length < 3 ? error.na : statistical.NEGBINOM.DIST(number_f, number_s, probability_s, false)
}

/**
 * Returns the standard normal cumulative distribution.
 *
 * Category: Compatibility
 *
 * @param {*} z The value for which you want the distribution.
 * @returns
 */
export function NORMSDIST(z) {
  return arguments.length < 1 ? error.na : statistical.NORM.S.DIST(z, true)
}

/**
 * Returns the Student's t-distribution.
 *
 * Category: Compatibility
 *
 * @param {*} x The numeric value at which to evaluate the distribution, which cannot be negative.
 * @param {*} deg_freedom An integer indicating the number of degrees of freedom.
 * @param {*} tails The number of distribution tails to return, 1 or 2.
 * @returns
 */
export function TDIST(x, deg_freedom, tails) {
  if (arguments.length < 3) {
    return error.na
  }

  x = utils.parseNumber(x)
  deg_freedom = utils.parseNumber(deg_freedom)
  tails = utils.truncate(utils.parseNumber(tails))

  const invalid = utils.anyError(x, deg_freedom, tails)
  if (invalid) {
    return invalid
  }

  if (x < 0 || (tails !== 1 && tails !== 2)) {
    return error.num
  }

  return tails === 1 ? statistical.T.DIST.RT(x, deg_freedom) : statistical.T.DIST['2T'](x, deg_freedom)
}
