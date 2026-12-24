import * as error from './error.js'
import { toNumber as convert } from './convert.js'
import { leastSquares } from './regression.js'
import { normalQuantile } from './special-functions.js'

// FORECAST.ETS: additive Holt-Winters (level, trend, season: the "AAA" exponential smoothing Excel documents) with
// the smoothing parameters chosen by minimising the one-step squared error on a grid, and the seasonality detected
// from the autocorrelation of the detrended series. The optimiser of Excel is undocumented, so the results agree
// with Excel on data with an exact trend or season and are close to it otherwise.
//
// The functions throw the error objects of a formula; catchError at the entry points returns them.

function toNumber(value) {
  const number = convert(value)
  if (number instanceof Error) {
    throw number
  }
  return number
}

function isOmitted(value) {
  return value === undefined || value === null
}

const AGGREGATORS = {
  1: (xs) => xs.reduce((a, b) => a + b, 0) / xs.length,
  2: (xs) => xs.length,
  3: (xs) => xs.length,
  4: (xs) => xs.reduce((a, b) => Math.max(a, b)),
  5: (xs) => {
    const s = xs.slice().sort((a, b) => a - b)
    const h = s.length >> 1
    return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2
  },
  6: (xs) => xs.reduce((a, b) => Math.min(a, b)),
  7: (xs) => xs.reduce((a, b) => a + b, 0)
}

/**
 * Regularise (values, timeline) into an evenly spaced series.
 * Returns { series, start, step }.
 */
export function prepareSeries(values, timeline, completion, aggregation) {
  const vs = [values].flat(Infinity)
  const ts = [timeline].flat(Infinity)
  if (vs.length !== ts.length) {
    throw error.na
  }
  if (vs.length < 3) {
    throw error.num
  }
  const complete = isOmitted(completion) ? 1 : Math.trunc(toNumber(completion))
  if (complete !== 0 && complete !== 1) {
    throw error.num
  }
  const agg = isOmitted(aggregation) ? 1 : Math.trunc(toNumber(aggregation))
  if (!AGGREGATORS[agg]) {
    throw error.num
  }

  const byTime = new Map()
  for (let i = 0; i < ts.length; i++) {
    const t = ts[i]
    if (t instanceof Error) {
      throw t
    }
    if (typeof t !== 'number' && !(t instanceof Date)) {
      throw error.value
    }
    const time = t instanceof Date ? toNumber(t) : t
    const v = vs[i]
    if (v instanceof Error) {
      throw v
    }
    if (!byTime.has(time)) {
      byTime.set(time, [])
    }
    if (typeof v === 'number') {
      byTime.get(time).push(v)
    } else if (agg === 3 && v !== null && v !== undefined) {
      byTime.get(time).push(0)
    }
  }
  const times = [...byTime.keys()].sort((a, b) => a - b)
  if (times.length < 3) {
    throw error.num
  }
  let step = Infinity
  for (let i = 1; i < times.length; i++) {
    step = Math.min(step, times[i] - times[i - 1])
  }
  if (!(step > 0)) {
    throw error.num
  }
  for (let i = 1; i < times.length; i++) {
    const q = (times[i] - times[0]) / step
    if (Math.abs(q - Math.round(q)) > 1e-9) {
      throw error.num
    }
  }
  const length = Math.round((times[times.length - 1] - times[0]) / step) + 1
  // "FORECAST.ETS supports up to 30% missing data"; beyond that the timeline
  // has no constant step.
  if (times.length < 0.7 * length) {
    throw error.num
  }
  const series = new Array(length).fill(null)
  times.forEach((t) => {
    const xs = byTime.get(t)
    if (xs.length) {
      series[Math.round((t - times[0]) / step)] = AGGREGATORS[agg](xs)
    }
  })
  // Missing points: linear interpolation (completion 1) or zero.
  for (let i = 0; i < length; i++) {
    if (series[i] !== null) {
      continue
    }
    if (complete === 0) {
      series[i] = 0
      continue
    }
    let prev = i - 1
    while (prev >= 0 && series[prev] === null) {
      prev--
    }
    let next = i + 1
    while (next < length && series[next] === null) {
      next++
    }
    if (prev < 0 && next >= length) {
      series[i] = 0
    } else if (prev < 0) {
      series[i] = series[next]
    } else if (next >= length) {
      series[i] = series[prev]
    } else {
      series[i] = series[prev] + ((series[next] - series[prev]) * (i - prev)) / (next - prev)
    }
  }
  return { series, start: times[0], step, end: times[times.length - 1] }
}

export function detectSeasonality(series) {
  const n = series.length
  // Detrend with a least-squares line.
  const X = series.map((_, i) => [i])
  const fit = leastSquares(series, X, true)
  const r = series.map((y, i) => y - (fit.b + fit.m[0] * i))
  const mean = r.reduce((a, b) => a + b, 0) / n
  let denom = 0
  for (let i = 0; i < n; i++) {
    denom += (r[i] - mean) ** 2
  }
  if (denom < 1e-12) {
    return 1
  }
  const maxLag = Math.min(Math.floor(n / 2), 8760)
  let best = 1
  let bestAcf = 0.3
  const acf = []
  for (let lag = 1; lag <= maxLag; lag++) {
    let s = 0
    for (let i = lag; i < n; i++) {
      s += (r[i] - mean) * (r[i - lag] - mean)
    }
    acf[lag] = s / denom
  }
  for (let lag = 2; lag <= maxLag; lag++) {
    const isPeak = acf[lag] >= acf[lag - 1] && (lag === maxLag || acf[lag] >= acf[lag + 1])
    if (isPeak && acf[lag] > bestAcf + 1e-9) {
      best = lag
      bestAcf = acf[lag]
    }
  }
  return best
}

function seasonLength(seasonality, series) {
  if (isOmitted(seasonality)) {
    return detectSeasonality(series)
  }
  const s = Math.trunc(toNumber(seasonality))
  if (s < 0 || s > 8760) {
    throw error.num
  }
  if (s === 1) {
    return detectSeasonality(series)
  }
  if (s === 0) {
    return 1
  }
  if (s * 2 > series.length) {
    throw error.num
  }
  return s
}

/** Run Holt-Winters additive smoothing; returns state and one-step errors. */
function holtWinters(series, m, alpha, beta, gamma) {
  const n = series.length
  const seasonal = m > 1
  let level
  let trend
  const season = new Array(Math.max(m, 1)).fill(0)
  let start
  if (seasonal) {
    let first = 0
    let second = 0
    for (let i = 0; i < m; i++) {
      first += series[i]
      second += series[i + m]
    }
    first /= m
    second /= m
    trend = (second - first) / m
    level = first + (trend * (m - 1)) / 2
    for (let i = 0; i < m; i++) {
      season[i] = series[i] - (first + trend * (i - (m - 1) / 2))
    }
    // Level at time m-1 (end of the first season).
    level = first + (trend * (m - 1)) / 2
    start = m
  } else {
    level = series[0]
    trend = series[1] - series[0]
    start = 1
  }
  const errors = []
  for (let t = start; t < n; t++) {
    const s = seasonal ? season[t % m] : 0
    const forecast = level + trend + s
    const y = series[t]
    errors.push(y - forecast)
    const prevLevel = level
    level = alpha * (y - s) + (1 - alpha) * (level + trend)
    trend = beta * (level - prevLevel) + (1 - beta) * trend
    if (seasonal) {
      season[t % m] = gamma * (y - level) + (1 - gamma) * s
    }
  }
  return { level, trend, season, errors, n }
}

function sse(errors) {
  return errors.reduce((a, e) => a + e * e, 0)
}

function fitEts(series, m) {
  const grid = [0.001, 0.05, 0.1, 0.2, 0.3, 0.5, 0.7, 0.9]
  const gammas = m > 1 ? grid : [0]
  let best = null
  grid.forEach((alpha) =>
    grid.forEach((beta) =>
      gammas.forEach((gamma) => {
        const run = holtWinters(series, m, alpha, beta, gamma)
        const cost = sse(run.errors)
        if (!best || cost < best.cost - 1e-12) {
          best = { alpha, beta, gamma, cost, run }
        }
      })
    )
  )
  // Local refinement around the best grid point (coordinate search).
  const keys = m > 1 ? ['alpha', 'beta', 'gamma'] : ['alpha', 'beta']
  let stepSize = 0.05
  for (let iter = 0; iter < 30 && stepSize > 1e-4; iter++) {
    let improved = false
    for (let k = 0; k < keys.length; k++) {
      for (let sign = -1; sign <= 1; sign += 2) {
        const key = keys[k]
        const value = best[key] + sign * stepSize
        if (value >= 0.001 && value <= 0.999) {
          const trial = { ...best, [key]: value }
          const run = holtWinters(series, m, trial.alpha, trial.beta, trial.gamma)
          const cost = sse(run.errors)
          if (cost < best.cost - 1e-12) {
            best = { ...trial, cost, run }
            improved = true
          }
        }
      }
    }
    if (!improved) {
      stepSize /= 2
    }
  }
  return best
}

export function etsModel(values, timeline, seasonality, completion, aggregation) {
  const { series, step, end, start } = prepareSeries(values, timeline, completion, aggregation)
  const m = seasonLength(seasonality, series)
  if (m > 1 && series.length < 2 * m) {
    throw error.num
  }
  const fit = fitEts(series, m)
  return { series, step, end, start, m, fit }
}

function horizon(model, target) {
  const t = toNumber(target)
  const h = (t - model.end) / model.step
  if (h < 0) {
    throw error.num
  }
  return h
}

function etsForecast(model, h) {
  const { run } = model.fit
  const { m } = model
  const n = model.series.length
  const whole = Math.max(1, Math.ceil(h - 1e-9))
  const s = m > 1 ? run.season[(n - 1 + whole) % m] : 0
  return run.level + h * run.trend + s
}

/** Forecast for a point of the timeline from its end on. */
export function forecast(model, target) {
  const h = horizon(model, target)
  return h === 0 ? model.series[model.series.length - 1] : etsForecast(model, h)
}

/** Half the width of the interval around the forecast that holds the value with this probability. */
export function confidenceInterval(model, target, level) {
  const h = Math.max(1, Math.ceil(horizon(model, target) - 1e-9))
  const { alpha, beta, gamma, run } = model.fit
  const mse = run.errors.length ? sse(run.errors) / run.errors.length : 0
  let variance = 1
  for (let j = 1; j < h; j++) {
    const seasonalTerm = model.m > 1 && j % model.m === 0 ? gamma : 0
    variance += (alpha * (1 + j * beta) + seasonalTerm) ** 2
  }
  return normalQuantile(0.5 + level / 2) * Math.sqrt(mse * variance)
}

/** One of the eight statistics of FORECAST.ETS.STAT. */
export function etsStatistic(model, type) {
  const { alpha, beta, gamma, run } = model.fit
  const errs = run.errors
  const count = errs.length || 1
  const offset = model.series.length - errs.length
  switch (type) {
    case 1:
      return alpha
    case 2:
      return beta
    case 3:
      return model.m > 1 ? gamma : 0
    case 4: {
      // MASE: MAE over the in-sample naive (seasonal) forecast MAE.
      const lag = model.m > 1 ? model.m : 1
      let naive = 0
      let terms = 0
      for (let i = lag; i < model.series.length; i++) {
        naive += Math.abs(model.series[i] - model.series[i - lag])
        terms++
      }
      const mae = errs.reduce((a, e) => a + Math.abs(e), 0) / count
      if (!terms || naive === 0) {
        throw error.div0
      }
      return mae / (naive / terms)
    }
    case 5: {
      let total = 0
      errs.forEach((e, i) => {
        const actual = model.series[i + offset]
        const forecast = actual - e
        const denom = (Math.abs(actual) + Math.abs(forecast)) / 2
        total += denom === 0 ? 0 : Math.abs(e) / denom
      })
      return total / count
    }
    case 6:
      return errs.reduce((a, e) => a + Math.abs(e), 0) / count
    case 7:
      return Math.sqrt(sse(errs) / count)
    default:
      return model.step
  }
}
