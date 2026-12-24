import { describe, expect, it } from '@rstest/core'

import * as error from '../src/utils/error.js'
import * as statistical from '../src/statistical.js'

const { FORECAST, FREQUENCY, GROWTH, INTERCEPT, LINEST, LOGEST, TREND } = statistical

const column = (...values) => values.map((value) => [value])

function expectClose(actual, expected, tolerance = 1e-6) {
  expect(actual).to.have.length(expected.length)
  expected.forEach((row, i) => {
    expect(actual[i]).to.have.length(row.length)
    row.forEach((value, j) => {
      if (typeof value === 'number') {
        expect(Math.abs(actual[i][j] - value) / Math.max(1, Math.abs(value))).to.be.below(tolerance)
      } else {
        expect(actual[i][j]).to.equal(value)
      }
    })
  })
}

// Microsoft's examples: office buildings, monthly costs and units
const BUILDINGS = [
  [2310, 2, 2, 20],
  [2333, 2, 2, 12],
  [2356, 3, 1.5, 33],
  [2379, 3, 2, 43],
  [2402, 2, 3, 53],
  [2425, 4, 2, 23],
  [2448, 2, 1.5, 99],
  [2471, 2, 2, 34],
  [2494, 3, 3, 23],
  [2517, 4, 4, 55],
  [2540, 2, 3, 22]
]
const VALUES = column(142000, 144000, 151000, 150000, 139000, 169000, 126000, 142900, 163000, 169000, 149000)
const COSTS = column(133890, 135000, 135790, 137300, 138130, 139100, 139900, 141120, 141890, 143230, 144000, 145290)
const UNITS = column(33100, 47300, 69000, 102000, 150000, 220000)
const MONTHS = column(11, 12, 13, 14, 15, 16)

describe('Regression', () => {
  it('LINEST returns the slope and the intercept', () => {
    expect(LINEST([[1, 9, 5, 7]], [[0, 4, 2, 3]])).to.deep.equal([[2, 1]])
    expectClose(LINEST([[3, 5, 7]]), [[2, 1]])
    expectClose(LINEST([[2, 4, 6.5]], [[1, 2, 3]], false), [[(2 + 8 + 19.5) / 14, 0]])
    expectClose(LINEST([[2, 4, 6.5]], [[1, 2, 3]], [[false]]), [[(2 + 8 + 19.5) / 14, 0]])
  })

  it('LINEST of several variables with statistics', () => {
    expectClose(LINEST(VALUES, BUILDINGS, true, true), [
      [-234.2371645, 2553.21066, 12529.76817, 27.64138737, 52317.83051],
      [13.26801148, 530.6691519, 400.0668382, 5.429374042, 12237.3616],
      [0.996747993, 970.5784629, error.na, error.na, error.na],
      [459.7536742, 6, error.na, error.na, error.na],
      [1732393319, 5652135.316, error.na, error.na, error.na]
    ])
    // the same data in rows
    const inRows = BUILDINGS[0].map((_, j) => BUILDINGS.map((row) => row[j]))
    expectClose(LINEST([VALUES.flat()], inRows), [[-234.2371645, 2553.21066, 12529.76817, 27.64138737, 52317.83051]])
  })

  it('LINEST drops collinear variables', () => {
    const table = LINEST(
      column(3, 5, 7, 10),
      [
        [1, 2],
        [2, 4],
        [3, 6],
        [4.5, 9]
      ],
      true,
      true
    )
    expect(table[0][1]).to.equal(0)
    expect(table[1][1]).to.equal(0)
    expect(table[3][1]).to.equal(2)

    // Excel 16 drops a variable 1.68E-6 off another one and keeps one 1.69E-6 off
    const near = (distance) =>
      LINEST(column(1, 2, 3, 5), [
        [1, 1],
        [2, 2 + distance],
        [3, 3],
        [4, 4 + distance]
      ])[0][1]
    expect(near(1.68e-6)).to.equal(0)
    expect(near(1.69e-6)).to.not.equal(0)
  })

  it('LINEST keeps the digits of nearly collinear data', () => {
    // the Longley data of NIST and its certified results
    const y = column(
      60323,
      61122,
      60171,
      61187,
      63221,
      63639,
      64989,
      63761,
      66019,
      67857,
      68169,
      66513,
      68655,
      69564,
      69331,
      70551
    )
    const x = [
      [83, 234289, 2356, 1590, 107608, 1947],
      [88.5, 259426, 2325, 1456, 108632, 1948],
      [88.2, 258054, 3682, 1616, 109773, 1949],
      [89.5, 284599, 3351, 1650, 110929, 1950],
      [96.2, 328975, 2099, 3099, 112075, 1951],
      [98.1, 346999, 1932, 3594, 113270, 1952],
      [99, 365385, 1870, 3547, 115094, 1953],
      [100, 363112, 3578, 3350, 116219, 1954],
      [101.2, 397469, 2904, 3048, 117388, 1955],
      [104.6, 419180, 2822, 2857, 118734, 1956],
      [108.4, 442769, 2936, 2798, 120445, 1957],
      [110.8, 444546, 4681, 2637, 121950, 1958],
      [112.6, 482704, 3813, 2552, 123366, 1959],
      [114.2, 502601, 3931, 2514, 125368, 1960],
      [115.7, 518173, 4806, 2572, 127852, 1961],
      [116.9, 554894, 4007, 2827, 130081, 1962]
    ]
    const certified = [
      1829.15146461355, -0.0511041056535807, -1.03322686717359, -2.02022980381683, -0.035819179292591, 15.0618722713733,
      -3482258.63459582
    ]
    const table = LINEST(y, x, true, true)
    certified.forEach((value, i) => expect(table[0][i] / value).to.approximately(1, 1e-10))
    expect(table[1][0] / 455.478499142212).to.approximately(1, 1e-10)
  })

  it('LINEST finds what rounding leaves of an exact fit where Excel does', () => {
    const f = (y, x, useConst) => LINEST([y], x && [x], useConst, true)[3][0]

    expect(f([1.1, 2.2, 3.3, 4.4])).to.be.above(1e29)
    expect(f([0.3, 0.6, 0.9], [0.1, 0.2, 0.3])).to.be.above(1e29)
    expect(f([2, 4, 6], undefined, false)).to.be.above(1e29)
    expect(f([2, 4, 6])).to.equal(error.num)
    expect(f([0.1, 0.2, 0.3])).to.equal(error.num)
    expect(f([5, 5, 5])).to.equal(error.num)
  })

  it('LINEST of a fit without residuals and of invalid data', () => {
    expectClose(LINEST([[1, 2]], [[1, 2]], true, true), [
      [1, 0],
      [0, 0],
      [1, 0],
      [error.num, 0],
      [0.5, 0]
    ])
    expect(LINEST([[5, 5, 5]], undefined, true, true)[2][0]).to.equal(1)
    expect(LINEST([[1, true, 3]])).to.equal(error.value)
    expect(LINEST([[1, '2', 3]])).to.equal(error.value)
    expect(LINEST([[1, error.div0, 3]])).to.equal(error.div0)
    expect(LINEST([[1, 2, 3]], [[1, 2]])).to.equal(error.ref)
  })

  it('LOGEST and GROWTH fit an exponential curve', () => {
    const table = LOGEST(UNITS, MONTHS, true, true)
    expectClose([table[0]], [[1.463275628, 495.3047702]])
    expect(table[3][1]).to.equal(4)
    expect(LOGEST([[1, -2, 3]])).to.equal(error.num)

    const fitted = [32618.20377, 47729.42261, 69841.30086, 102197.0734, 149542.4867, 218821.8762]
    expectClose(GROWTH(UNITS, MONTHS), column(...fitted), 1e-8)
    expectClose(GROWTH(UNITS, MONTHS, column(17, 18)), column(320196.7184, 468536.0512), 1e-8)
  })

  it('TREND', () => {
    const months = COSTS.map((_, i) => [i + 1])
    const next = [146171.5152, 147189.697, 148207.8788, 149226.0606, 150244.2424]
    expectClose(TREND(COSTS, months, column(13, 14, 15, 16, 17)), column(...next))
    expect(TREND(COSTS, months)[0][0]).to.approximately(133953.3333, 1e-3)
    expectClose(TREND([[1, 2, 3]], [[1, 2, 3]], [[4, 5]]), [[4, 5]])
    expectClose(TREND(column(2, 4, 6), undefined, [[4]]), [[8]])
    expectClose(TREND(VALUES, BUILDINGS, [[2500, 3, 2, 25]]), [[158261.0956]], 1e-5)
  })

  it('INTERCEPT leaves out pairs that are no numbers', () => {
    expect(INTERCEPT([[1, 9, 5, 7]], [[0, 4, 2, 3]])).to.approximately(1, 1e-12)
    expect(INTERCEPT([[1, 9, 'x', 5, 7]], [[0, 4, 1, 2, 3]])).to.approximately(1, 1e-12)
    expect(INTERCEPT([[1, 2]], [[3, 3]])).to.equal(error.div0)
  })

  it('FREQUENCY', () => {
    expect(FREQUENCY([[1, 2, 3, 4, 5]], [[4, 2]])).to.deep.equal(column(2, 2, 1))
    expect(FREQUENCY([[1, 'a', 3, true]], [[2]])).to.deep.equal(column(1, 1))
    expect(FREQUENCY([[1, 2, 3]], [['x']])).to.deep.equal(column(0, 3))
    expect(FREQUENCY([[1, 5, 7]], [[1, error.div0]])).to.deep.equal(column(1, 2))
    expect(FREQUENCY([[1, 2, 2, 3]], [[2, 2]])).to.deep.equal(column(3, 0, 1))
    expect(FREQUENCY([[1, error.ref]], [[2]])).to.equal(error.ref)
  })

  it('FORECAST.ETS continues a trend and a season', () => {
    const times = Array.from({ length: 16 }, (_, i) => [i + 1])
    const values = times.map(([time], i) => [10 + time + [0, 5, -3, -2][i % 4]])
    const { ETS } = FORECAST
    expect(ETS(20, times, times)).to.approximately(20, 1e-6)
    expect(ETS.SEASONALITY(values, times)).to.equal(4)
    expect(ETS(18, values, times)).to.approximately(33, 1e-4)
    expect(ETS(19, values, times, 4)).to.approximately(26, 1e-4)
    expect(ETS.STAT(values, times, 8)).to.equal(1)
    expect(ETS.CONFINT(18, values, times)).to.approximately(0, 1e-4)
    // a missing time is interpolated, the values of the same time are averaged
    expect(ETS(7, column(1, 1, 3, 4, 5, 6), column(1, 2, 2, 4, 5, 6), 0)).to.approximately(7, 1e-4)
  })

  it('FORECAST.ETS checks the timeline and the target', () => {
    const { ETS } = FORECAST
    const values = column(1, 2, 3, 4)
    expect(ETS(2, values, values)).to.equal(error.num)
    expect(ETS(9, values, column(1, 2, 3))).to.equal(error.na)
    expect(ETS(9, values, column(1, 2, 3.3, 4))).to.equal(error.num)
    expect(ETS.STAT(values, values, 9)).to.equal(error.num)
    expect(ETS(9, values)).to.equal(error.na)

    // more than 30% of the times are missing
    const started = Date.now()
    expect(ETS(100001, column(1, 2, 3), column(1, 2, 4000000000))).to.equal(error.num)
    expect(Date.now() - started).to.be.below(5000)
  })
})
