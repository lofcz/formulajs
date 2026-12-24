import { describe, expect, it } from '@rstest/core'

import * as error from '../src/utils/error.js'
import * as financial from '../src/financial.js'

describe('Financial', () => {
  it('ACCRINT', () => {
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 1, 0, true)).to.approximately(
      183.88888888888889,
      1e-9,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 1, 0, true)).to.approximately(
      183.88888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 2, 0, true)).to.approximately(
      183.88888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 4, 0, true)).to.approximately(
      183.88888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 1, 1, true)).to.approximately(
      183.606557377049,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 2, 1, true)).to.approximately(
      183.516483516484,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 4, 1, true)).to.approximately(
      183.516483516484,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 1, 2, true)).to.approximately(185, 1e-9)
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 2, 2, true)).to.approximately(
      183.888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 4, 2, true)).to.approximately(
      183.888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 1, 3, true)).to.approximately(
      183.83561643835617,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 2, 3, true)).to.approximately(
      183.424657534247,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 4, 3, true)).to.approximately(
      183.424657534247,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 1, 4, true)).to.approximately(
      183.88888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 2, 4, true)).to.approximately(
      183.88888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 4, 4, true)).to.approximately(
      183.88888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 1, 0, false)).to.approximately(
      183.88888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 2, 0, false)).to.approximately(
      183.88888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 4, 0, false)).to.approximately(
      183.88888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 1, 1, false)).to.approximately(
      183.333333333333,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 2, 1, false)).to.approximately(
      184.340659340659,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 4, 1, false)).to.approximately(
      184.340659340659,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 1, 2, false)).to.approximately(
      186.38888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 2, 2, false)).to.approximately(
      186.38888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 4, 2, false)).to.approximately(
      186.38888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 1, 3, false)).to.approximately(
      183.83561643835617,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 2, 3, false)).to.approximately(
      183.83561643835617,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 4, 3, false)).to.approximately(
      183.83561643835617,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 1, 4, false)).to.approximately(
      183.88888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 2, 4, false)).to.approximately(
      183.88888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 4, 4, false)).to.approximately(
      183.88888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 1, 0, true)).to.approximately(
      16.11111111111111,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 2, 0, true)).to.approximately(
      16.11111111111111,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 4, 0, true)).to.approximately(
      16.11111111111111,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 1, 1, true)).to.approximately(
      15.3873792948574,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 2, 1, true)).to.approximately(
      15.8469945355191,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 4, 1, true)).to.approximately(
      14.8351648351648,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 1, 2, true)).to.approximately(
      15.833333333333332,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 2, 2, true)).to.approximately(
      14.4444444444444,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 4, 2, true)).to.approximately(
      13.3333333333333,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 1, 3, true)).to.approximately(
      15.616438356164384,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 2, 3, true)).to.approximately(
      15.616438356164384,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 4, 3, true)).to.approximately(
      15.2054794520548,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 1, 4, true)).to.approximately(
      16.11111111111111,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 2, 4, true)).to.approximately(
      16.11111111111111,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 4, 4, true)).to.approximately(
      16.11111111111111,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 1, 0, false)).to.approximately(
      16.11111111111111,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 2, 0, false)).to.approximately(
      -83.8888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 4, 0, false)).to.approximately(
      -133.888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 1, 1, false)).to.approximately(
      15.3873792948574,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 2, 1, false)).to.approximately(
      -84.1530054644809,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 4, 1, false)).to.approximately(
      -135.164835164835,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 1, 2, false)).to.approximately(
      15.833333333333332,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 2, 2, false)).to.approximately(
      -85.5555555555556,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 4, 2, false)).to.approximately(
      -136.666666666667,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 1, 3, false)).to.approximately(
      15.616438356164384,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 2, 3, false)).to.approximately(
      -84.3835616438356,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 4, 3, false)).to.approximately(
      -134.794520547945,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 1, 4, false)).to.approximately(
      16.11111111111111,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 2, 4, false)).to.approximately(
      -83.8888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '3/30/2012', 0.1, 1000, 4, 4, false)).to.approximately(
      -133.888888888889,
      1e-9
    )
    expect(financial.ACCRINT('2/2/2012', '12/4/2013', '2/1/2012', 0.1, 1000, 4, 4, false)).to.equal(error.num)
    expect(financial.ACCRINT('Hello World!', '3/30/2012', '12/4/2013', 0.1, 1000, 2, 0)).to.equal(error.value)
    expect(financial.ACCRINT('2/2/2012', 'Hello World!', '12/4/2013', 0.1, 1000, 2, 0)).to.equal(error.value)
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', 'Hello World!', 0.1, 1000, 2, 0)).to.equal(error.value)
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0, 1000, 2, 0)).to.equal(error.num)
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', -0.1, 1000, 2, 0)).to.equal(error.num)
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 0, 2, 0)).to.equal(error.num)
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, -1000, 2, 0)).to.equal(error.num)
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 3, 0)).to.equal(error.num)
    expect(financial.ACCRINT('2/2/2012', '3/30/2012', '12/4/2013', 0.1, 1000, 2, 5)).to.equal(error.num)
  })

  it('COUPDAYS', () => {
    expect(financial.COUPDAYS('01/25/2011', '11/15/2011', 2, 1)).to.equal(181)
    expect(financial.COUPDAYS('01/25/2011', '11/15/2011', '2', 1)).to.equal(181)
    expect(financial.COUPDAYS('01/25/2011', '11/15/2011', 2, '1')).to.equal(181)
    expect(financial.COUPDAYS('01/25/2011', '11/15/2011', '2', '1')).to.equal(181)
    expect(financial.COUPDAYS('01/32/2011', '11/15/2011', 2, 1)).to.equal(error.value)
    expect(financial.COUPDAYS('01/25/2011', '11/33/2011', 2, 1)).to.equal(error.value)
    expect(financial.COUPDAYS('01/32/2011', '11/33/2011', 2, 1)).to.equal(error.value)
    expect(financial.COUPDAYS('01/25/2011', '11/15/2011', 0, 1)).to.equal(error.num)
    expect(financial.COUPDAYS('01/25/2011', '11/15/2011', 1, 1)).to.equal(365)
    expect(financial.COUPDAYS('01/25/2011', '11/15/2011', 3, 1)).to.equal(error.num)
    expect(financial.COUPDAYS('01/25/2011', '11/15/2011', 4, 1)).to.equal(92)
    expect(financial.COUPDAYS('01/25/2011', '11/15/2011', 5, 1)).to.equal(error.num)
    expect(financial.COUPDAYS('01/25/2011', '11/15/2011', 2, -1)).to.equal(error.num)
    expect(financial.COUPDAYS('01/25/2011', '11/15/2011', 2, 0)).to.equal(180)
    expect(financial.COUPDAYS('01/25/2011', '11/15/2011', 2, 2)).to.equal(180)
    expect(financial.COUPDAYS('01/25/2011', '11/15/2011', 2, 3)).to.equal(182.5)
    expect(financial.COUPDAYS('01/25/2011', '11/15/2011', 2, 4)).to.equal(180)
    expect(financial.COUPDAYS('01/25/2011', '11/15/2011', 2, 5)).to.equal(error.num)
    expect(financial.COUPDAYS('12/25/2011', '11/15/2011', 2, 5)).to.equal(error.num)
  })

  it('CUMIPMT', () => {
    expect(financial.CUMIPMT(0.1 / 12, 30 * 12, 100000, 13, 24, 0)).to.approximately(-9916.77251395708, 1e-9)
    expect(financial.CUMIPMT(0.1 / 12, 30 * 12, 100000, 13, 24, 1)).to.approximately(-9834.815716321069, 1e-9)
    expect(financial.CUMIPMT(-0.1 / 12, 30 * 12, 100000, 13, 24, 0)).to.equal(error.num)
    expect(financial.CUMIPMT(0.1 / 12, -30 * 12, 100000, 13, 24, 0)).to.equal(error.num)
    expect(financial.CUMIPMT(0.1 / 12, 30 * 12, -100000, 13, 24, 0)).to.equal(error.num)
    expect(financial.CUMIPMT(0.1 / 12, 30 * 12, 100000, 0, 24, 0)).to.equal(error.num)
    expect(financial.CUMIPMT(0.1 / 12, 30 * 12, 100000, 13, 0, 0)).to.equal(error.num)
    expect(financial.CUMIPMT(0.1 / 12, 30 * 12, 100000, 24, 13, 0)).to.equal(error.num)
    expect(financial.CUMIPMT(0.1 / 12, 30 * 12, 100000, 13, 24, 2)).to.equal(error.num)
    expect(financial.CUMIPMT(0.1 / 12, 30 * 12, 100000, 1, 24, 0)).to.approximately(-19891.752778759568, 1e-9)
    expect(financial.CUMIPMT('invalid', 30 * 12, 100000, 13, 24, 0)).to.equal(error.value)
    expect(financial.CUMIPMT(0.005333, 120, 737.17, 1, 120, 0)).to.approximately(-262.766924283291, 1e-9)
    expect(financial.CUMIPMT(0.005333, 120, 737.17, 1, 120, 1)).to.approximately(-257.462548900007, 1e-9)
  })

  it('CUMIPMT and CUMPRINC add up the periods without going through them', () => {
    const rate = 0.09 / 12
    let interest = 0
    let principal = 0
    let interestDue = 0
    let principalDue = 0

    for (let per = 5; per <= 40; per++) {
      interest += financial.IPMT(rate, per, 360, 125000)
      principal += financial.PPMT(rate, per, 360, 125000)
      interestDue += financial.IPMT(rate, per, 360, 125000, 0, 1)
      principalDue += financial.PPMT(rate, per, 360, 125000, 0, 1)
    }

    expect(financial.CUMIPMT(rate, 360, 125000, 5, 40, 0)).to.approximately(interest, 1e-7)
    expect(financial.CUMPRINC(rate, 360, 125000, 5, 40, 0)).to.approximately(principal, 1e-7)
    expect(financial.CUMIPMT(rate, 360, 125000, 5, 40, 1)).to.approximately(interestDue, 1e-7)
    expect(financial.CUMPRINC(rate, 360, 125000, 5, 40, 1)).to.approximately(principalDue, 1e-7)
    expect(financial.CUMIPMT(rate, 360, 125000, 1, 1, 1)).to.approximately(0, 1e-9)

    const started = Date.now()
    expect(financial.CUMIPMT(1e-12, 1e10, 1000, 1, 1e10, 0)).to.approximately(
      -1000 * (0.01 / -Math.expm1(-0.01) - 1),
      1e-6
    )
    expect(financial.CUMPRINC(1e-12, 1e10, 1000, 1, 1e10, 0)).to.approximately(-1000, 1e-9)
    expect(Date.now() - started).to.be.below(5000)
  })

  it('CUMIPMT and CUMPRINC refuse periods after the last one and missing arguments', () => {
    expect(financial.CUMIPMT(0.01, 12, 1000, 1, 13, 0)).to.equal(error.num)
    expect(financial.CUMPRINC(0.01, 12, 1000, 1, 13, 0)).to.equal(error.num)
    expect(financial.CUMIPMT(0.01, 12, 1000, 1, undefined, 0)).to.equal(error.na)
    expect(financial.CUMPRINC(0.01, 12, 1000, 1, 1)).to.equal(error.na)
  })

  it('CUMPRINC', () => {
    expect(financial.CUMPRINC(0.1 / 12, 30 * 12, 100000, 13, 24, 0)).to.approximately(-614.0863271085149, 1e-9)
    expect(financial.CUMPRINC(0.1 / 12, 30 * 12, 100000, 13, 24, 1)).to.approximately(-609.0112334960476, 1e-9)
    expect(financial.CUMPRINC(-0.1 / 12, 30 * 12, 100000, 13, 24, 0)).to.equal(error.num)
    expect(financial.CUMPRINC(0.1 / 12, -30 * 12, 100000, 13, 24, 0)).to.equal(error.num)
    expect(financial.CUMPRINC(0.1 / 12, 30 * 12, -100000, 13, 24, 0)).to.equal(error.num)
    expect(financial.CUMPRINC(0.1 / 12, 30 * 12, 100000, 0, 24, 0)).to.equal(error.num)
    expect(financial.CUMPRINC(0.1 / 12, 30 * 12, 100000, 13, 0, 0)).to.equal(error.num)
    expect(financial.CUMPRINC(0.1 / 12, 30 * 12, 100000, 24, 13, 0)).to.equal(error.num)
    expect(financial.CUMPRINC(0.1 / 12, 30 * 12, 100000, 13, 24, 2)).to.equal(error.num)
    expect(financial.CUMPRINC(0.1 / 12, 30 * 12, 100000, 1, 24, 0)).to.approximately(-1169.9649033716187, 1e-9)
    expect(financial.CUMPRINC(0.1 / 12, 30 * 12, 100000, 1, 24, 1)).to.approximately(-1986.7420529305305, 1e-9)
    expect(financial.CUMPRINC('invalid', 30 * 12, 100000, 1, 24, 1)).to.equal(error.value)
  })

  it('DB', () => {
    expect(financial.DB(1000000, 100000, 6, 1)).to.equal(319000)
    expect(financial.DB(1000000, 100000, 6, 2)).to.equal(217239)
    expect(financial.DB(1000000, 100000, 6, 3)).to.approximately(147939.759, 1e-9)
    expect(financial.DB(1000000, 100000, 6, 4)).to.approximately(100746.97587900002, 1e-9)
    expect(financial.DB(1000000, 100000, 6, 5)).to.approximately(68608.690573599, 1e-9)
    expect(financial.DB(1000000, 100000, 6, 6)).to.approximately(46722.518280620934, 1e-9)
    expect(financial.DB(1000000, 100000, 6, 1, 6)).to.equal(159500)
    expect(financial.DB(1000000, 100000, 6, 2, 6)).to.approximately(268119.5, 1e-9)
    expect(financial.DB(1000000, 100000, 6, 3, 6)).to.approximately(182589.3795, 1e-9)
    expect(financial.DB(1000000, 100000, 6, 4, 6)).to.approximately(124343.36743949998, 1e-9)
    expect(financial.DB(1000000, 100000, 6, 5, 6)).to.approximately(84677.83322629951, 1e-9)
    expect(financial.DB(1000000, 100000, 6, 6, 6)).to.approximately(57665.60442710997, 1e-9)
    expect(financial.DB(1000000, 100000, 6, 1, 9)).to.equal(239250)
    expect(financial.DB(1000000, 100000, 6, 2, 9)).to.approximately(242679.25, 1e-9)
    expect(financial.DB(1000000, 100000, 6, 3, 9)).to.approximately(165264.56925, 1e-9)
    expect(financial.DB(1000000, 100000, 6, 4, 9)).to.approximately(112545.17165925002, 1e-9)
    expect(financial.DB(1000000, 100000, 6, 5, 9)).to.approximately(76643.26189994926, 1e-9)
    expect(financial.DB(1000000, 100000, 6, 6, 9)).to.approximately(52194.061353865436, 1e-9)
    expect(financial.DB('Hello World!', 100000, 6, 1, 6)).to.equal(error.value)
    expect(financial.DB(1000000, 'Hello World!', 6, 1, 6)).to.equal(error.value)
    expect(financial.DB(1000000, 100000, 'Hello World!', 1, 6)).to.equal(error.value)
    expect(financial.DB(1000000, 100000, 6, 'Hello World!', 6)).to.equal(error.value)
    expect(financial.DB(1000000, 100000, 6, 1, 'Hello World!')).to.equal(error.value)
    expect(financial.DB(-1000000, 100000, 6, 1, 6)).to.equal(error.num)
    expect(financial.DB(1000000, -100000, 6, 1, 6)).to.equal(error.num)
    expect(financial.DB(1000000, 100000, -6, 1, 6)).to.equal(error.num)
    expect(financial.DB(1000000, 100000, 6, -1, 6)).to.equal(error.num)
    expect(financial.DB(1000000, 100000, 6, 1, -1)).to.equal(error.num)
    expect(financial.DB(1000000, 100000, 6, 1, 13)).to.equal(error.num)
    expect(financial.DB(1000000, 100000, 6, 8, 6)).to.equal(error.num)
    expect(financial.DB(1000000, 1000000, 6, 1, 6)).to.equal(0)
    expect(financial.DB(100000, 1000000, 6, 1, 6)).to.approximately(-23400, 1e-9)
  })

  it('DB truncates the period and the month and charges a year more after a short first one', () => {
    expect(financial.DB(1000000, 100000, 6, 1, 7)).to.approximately(186083.3333333333, 1e-9)
    expect(financial.DB(1000000, 100000, 6, 7, 7)).to.approximately(15845.098473848071, 1e-9)
    expect(financial.DB(1000000, 100000, 6, 7, 12)).to.equal(error.num)
    expect(financial.DB(1000, 100, 10, 2, 2.5)).to.equal(financial.DB(1000, 100, 10, 2, 2))
    expect(financial.DB(1000, 100, 10, 0)).to.equal(error.num)
    expect(financial.DB(9e307, 100, 10, 1) / 9e307).to.approximately(1, 1e-9)
    expect(financial.DB(1e9, 1, 1e12, 1e12)).to.equal(0)
    expect(financial.DB(error.na, 1, 10, 1)).to.equal(error.na)
  })

  it('VDB', () => {
    // the examples of Microsoft's documentation
    expect(financial.VDB(2400, 300, 3650, 0, 1)).to.approximately(1.32, 5e-3)
    expect(financial.VDB(2400, 300, 120, 0, 1)).to.approximately(40, 1e-9)
    expect(financial.VDB(2400, 300, 10, 0, 1)).to.approximately(480, 1e-9)
    expect(financial.VDB(2400, 300, 120, 6, 18)).to.approximately(396.31, 5e-3)
    expect(financial.VDB(2400, 300, 120, 6, 18, 1.5)).to.approximately(311.81, 5e-3)
    expect(financial.VDB(2400, 300, 10, 0, 0.875, 1.5)).to.approximately(315, 1e-9)
    // the whole life takes the cost down to the salvage value, unless it stays with the declining balance
    expect(financial.VDB(10000, 100, 10, 0, 10)).to.approximately(9900, 1e-9)
    expect(financial.VDB(10000, 100, 10, 0, 10, 2, true)).to.approximately(10000 * (1 - 0.8 ** 10), 1e-9)
    expect(financial.VDB(2400, 300, 10, 2.5, 2.5)).to.equal(0)
    expect(financial.VDB(2400, 300, 10, 5, 4)).to.equal(error.num)
    expect(financial.VDB(2400, 300, 10, 0, 11)).to.equal(error.num)
    expect(financial.VDB('x', 300, 10, 0, 1)).to.equal(error.value)
  })

  // Results of Excel 16. The asset is bought on 2008-08-19, the first period ends on 2008-12-31.
  it('AMORLINC and AMORDEGRC', () => {
    expect(financial.AMORLINC(2400, 39679, 39813, 300, 1, 0.15, 1)).to.approximately(360, 1e-9)
    expect(financial.AMORDEGRC(2400, 39679, 39813, 300, 1, 0.15, 1)).to.equal(776)
    // bought on the last day of the first period: a whole period
    expect(financial.AMORLINC(2400, 39813, 39813, 300, 0, 0.15)).to.approximately(360, 1e-9)
    expect(financial.AMORDEGRC(2400, 39813, 39813, 300, 0, 0.15)).to.equal(900)
    // no more than the cost less the salvage value
    expect(financial.AMORLINC(2400, 39679, 39813, 2400, 0, 0.15)).to.equal(0)
    expect(financial.AMORDEGRC(2400, 39679, 39813, 2399.5, 0, 0.15)).to.equal(1)
    // bought on 29 February 2020
    expect(financial.AMORLINC(5000, 43890, 44196, 500, 0, 0.2, 3)).to.approximately(307000 / 365, 1e-9)
    // coefficients of 1.5 up to a life of 4 years, 2 up to 6, then 2.5
    expect(financial.AMORDEGRC(1000000, 40000, 40000, 0, 0, 1 / 2)).to.equal(error.num)
    expect(financial.AMORDEGRC(1000000, 40000, 40000, 0, 0, 1 / 4)).to.equal(375000)
    expect(financial.AMORDEGRC(1000000, 40000, 40000, 0, 0, 1 / 6)).to.equal(333333)
    expect(financial.AMORDEGRC(1000000, 40000, 40000, 0, 0, 1 / 7)).to.equal(357143)
    // half of the book value in the last but one period, nothing after the last
    expect(financial.AMORDEGRC(10000, 40000, 40100, 500, 2, 1 / 4)).to.equal(2806)
    expect(financial.AMORDEGRC(10000, 40000, 40100, 500, 2, 1 / 3)).to.equal(4320)
    expect(financial.AMORDEGRC(10000, 40000, 40100, 0, 3, 1 / 3)).to.equal(0)
    expect(financial.AMORDEGRC(2400, 39679, 39813, 300, 1, 0.15, true)).to.equal(error.value)
    expect(financial.AMORLINC(2400, 39679, 39813, 300, undefined, 0.15)).to.equal(error.na)
    expect(financial.AMORLINC(2400, 39679, 39813, 300, 1, 0.15, 2)).to.equal(error.num)
  })

  it('depreciation does not count through the periods of an absurd life', () => {
    const started = Date.now()
    expect(financial.VDB(1e9, 1, 1e12, 0, 1e11)).to.equal(error.num)
    expect(financial.VDB(1e9, 1, 1e12, 5e10, 1e11, 2, true)).to.equal(error.num)
    expect(financial.AMORDEGRC(1e9, 39679, 39813, 0, 1e12, 1e-7, 1)).to.equal(0)
    expect(financial.AMORDEGRC(1e300, 39679, 39813, 0, 1e12, 1e-13, 1)).to.equal(error.num)
    expect(Date.now() - started).to.be.below(5000)
  })

  it('DDB', () => {
    expect(financial.DDB(1000000, 100000, 6, 1)).to.approximately(333333.3333333333, 1e-9)
    expect(financial.DDB(1000000, 100000, 6, 2)).to.approximately(222222.22222222225, 1e-9)
    expect(financial.DDB(1000000, 100000, 6, 3)).to.approximately(148148.14814814815, 1e-9)
    expect(financial.DDB(1000000, 100000, 6, 4)).to.approximately(98765.43209876546, 1e-9)
    expect(financial.DDB(1000000, 100000, 6, 5)).to.approximately(65843.62139917696, 1e-9)
    expect(financial.DDB(1000000, 100000, 6, 6)).to.approximately(31687.242798353895, 1e-9)
    expect(financial.DDB(1000000, 100000, 6, 1, 1.5)).to.equal(250000)
    expect(financial.DDB(1000000, 100000, 6, 2, 1.5)).to.equal(187500)
    expect(financial.DDB(1000000, 100000, 6, 3, 1.5)).to.equal(140625)
    expect(financial.DDB(1000000, 100000, 6, 4, 1.5)).to.approximately(105468.75, 1e-9)
    expect(financial.DDB(1000000, 100000, 6, 5, 1.5)).to.approximately(79101.5625, 1e-9)
    expect(financial.DDB(1000000, 100000, 6, 6, 1.5)).to.approximately(59326.171875, 1e-9)
    expect(financial.DDB('Hello World!', 100000, 6, 6, 1.5)).to.equal(error.value)
    expect(financial.DDB(1000000, 'Hello World!', 6, 6, 1.5)).to.equal(error.value)
    expect(financial.DDB(1000000, 100000, 'Hello World!', 6, 1.5)).to.equal(error.value)
    expect(financial.DDB(1000000, 100000, 6, 'Hello World!', 1.5)).to.equal(error.value)
    expect(financial.DDB(1000000, 100000, 6, 6, 'Hello World!')).to.equal(error.value)
    expect(financial.DDB(-1000000, 100000, 6, 1, 1.5)).to.equal(error.num)
    expect(financial.DDB(1000000, -100000, 6, 1, 1.5)).to.equal(error.num)
    expect(financial.DDB(1000000, 100000, -6, 1, 1.5)).to.equal(error.num)
    expect(financial.DDB(1000000, 100000, 6, -1, 1.5)).to.equal(error.num)
    expect(financial.DDB(1000000, 100000, 6, 1, -1.5)).to.equal(error.num)
    expect(financial.DDB(1000000, 100000, 6, 1, 0)).to.equal(error.num)
    expect(financial.DDB(1000000, 100000, 6, 7, 1.5)).to.equal(error.num)
    expect(financial.DDB(1000000, 1000000, 6, 1, 1.5)).to.equal(0)
    expect(financial.DDB(100000, 1000000, 6, 1, 1.5)).to.equal(0)
  })

  it('DDB takes fractional periods and refuses a period or life of zero', () => {
    expect(financial.DDB(1000000, 100000, 6, 0)).to.equal(error.num)
    expect(financial.DDB(1000000, 100000, 0, 0)).to.equal(error.num)
    expect(financial.DDB(1000000, 100000, 6, 0.5)).to.approximately(1000000 / 3, 1e-9)
    expect(financial.DDB(1000000, 100000, 6, 2.5)).to.approximately((1000000 * (2 / 3) ** 1.5) / 3, 1e-9)
    // the last period only depreciates down to the salvage value
    expect(financial.DDB(1000, 300, 4, 2)).to.approximately(200, 1e-9)
    expect(financial.DDB(1000, 300, 4, 3)).to.equal(0)
  })

  describe('DISC', () => {
    it('should calculate the discount rate for a security', () => {
      expect(financial.DISC('01/04/2023', '01/31/2023', 99.71275, 100, 0)).to.approximately(0.0383, 1e-11)
      expect(financial.DISC('01/04/2023', '01/31/2023', 99.71275, 100, 1)).to.approximately(0.03883194444, 1e-11)
      expect(financial.DISC('01/04/2023', '01/31/2023', 99.71275, 100, 2)).to.approximately(0.0383, 1e-11)
      expect(financial.DISC('01/04/2023', '01/31/2023', 99.71275, 100, 3)).to.approximately(0.03883194444, 1e-11)
      expect(financial.DISC('01/04/2023', '01/31/2023', 99.71275, 100, 4)).to.approximately(0.03977307692, 1e-11)
      expect(financial.DISC('01/04/2023', '12/28/2023', 95.6145, 100, 0)).to.approximately(0.04459830508, 1e-11)
      expect(financial.DISC('01/04/2023', '12/28/2023', 95.6145, 100, 1)).to.approximately(0.0447125, 1e-11)
      expect(financial.DISC('01/04/2023', '12/28/2023', 95.6145, 100, 2)).to.approximately(0.0441, 1e-11)
      expect(financial.DISC('01/04/2023', '12/28/2023', 95.6145, 100, 3)).to.approximately(0.0447125, 1e-11)
      expect(financial.DISC('01/04/2023', '12/28/2023', 95.6145, 100, 4)).to.approximately(0.04459830508, 1e-11)
    })

    it('should throw an error if input is out-of-bounds', () => {
      expect(financial.DISC('01/04/2023', '01/31/2023', -1, 100, 1)).to.equal(error.num)
      expect(financial.DISC('01/04/2023', '01/31/2023', 99.71275, -1, 1)).to.equal(error.num)
      expect(financial.DISC('01/04/2023', '01/31/2023', 99.71275, 100, -1)).to.equal(error.num)
      expect(financial.DISC('01/04/2023', '01/31/2023', 99.71275, 100, 5)).to.equal(error.num)
    })

    it('should throw an error if input is of unsupported type/format', () => {
      expect(financial.DISC('Hello World!', '01/31/2023', 99.71275, 100, 1)).to.equal(error.value)
      expect(financial.DISC('01/04/2023', 'Hello World!', 99.71275, 100, 1)).to.equal(error.value)
      expect(financial.DISC('01/04/2023', '01/31/2023', 'Hello World!', 100, 1)).to.equal(error.value)
      expect(financial.DISC('01/04/2023', '01/31/2023', 99.71275, 'Hello World!', 1)).to.equal(error.value)
      expect(financial.DISC('01/04/2023', '01/31/2023', 99.71275, 100, 'Hello World!')).to.equal(error.value)
    })

    it('should throw an error if maturity is earlier than settlement', () => {
      expect(financial.DISC('01/04/2023', '01/03/2023', 99.71275, 100, 1)).to.equal(error.num)
    })
  })

  it('DOLLARDE', () => {
    expect(financial.DOLLARDE(1.1, 1)).to.approximately(1.1, 1e-9)
    expect(financial.DOLLARDE(1.1, 2)).to.approximately(1.5, 1e-9)
    expect(financial.DOLLARDE(1.1, 4)).to.approximately(1.25, 1e-9)
    expect(financial.DOLLARDE(1.1, 8)).to.approximately(1.125, 1e-9)
    expect(financial.DOLLARDE(1.1, 16)).to.approximately(1.625, 1e-9)
    expect(financial.DOLLARDE(1.1, 32)).to.approximately(1.3125, 1e-9)
    expect(financial.DOLLARDE(-1.1, 1)).to.approximately(-1.1, 1e-9)
    expect(financial.DOLLARDE(-1.1, 2)).to.approximately(-1.5, 1e-9)
    expect(financial.DOLLARDE(-1.1, 4)).to.approximately(-1.25, 1e-9)
    expect(financial.DOLLARDE(-1.1, 8)).to.approximately(-1.125, 1e-9)
    expect(financial.DOLLARDE(-1.1, 16)).to.approximately(-1.625, 1e-9)
    expect(financial.DOLLARDE(-1.1, 32)).to.approximately(-1.3125, 1e-9)
    expect(financial.DOLLARDE(1.1, 1.5)).to.approximately(1.1, 1e-9)
    expect(financial.DOLLARDE('Hello World!', 1)).to.equal(error.value)
    expect(financial.DOLLARDE(1.1, 'Hello World!')).to.equal(error.value)
    expect(financial.DOLLARDE(1.1, -1)).to.equal(error.num)
    expect(financial.DOLLARDE(1.1, 0.5)).to.equal(error.div0)
  })

  it('DOLLARFR', () => {
    expect(financial.DOLLARFR(1.1, 1)).to.approximately(1.1, 1e-9)
    expect(financial.DOLLARFR(1.5, 2)).to.approximately(1.1, 1e-9)
    expect(financial.DOLLARFR(1.25, 4)).to.approximately(1.1, 1e-9)
    expect(financial.DOLLARFR(1.125, 8)).to.approximately(1.1, 1e-9)
    expect(financial.DOLLARFR(1.625, 16)).to.approximately(1.1, 1e-9)
    expect(financial.DOLLARFR(1.3125, 32)).to.approximately(1.1, 1e-9)
    expect(financial.DOLLARFR(-1.1, 1)).to.approximately(-1.1, 1e-9)
    expect(financial.DOLLARFR(-1.5, 2)).to.approximately(-1.1, 1e-9)
    expect(financial.DOLLARFR(-1.25, 4)).to.approximately(-1.1, 1e-9)
    expect(financial.DOLLARFR(-1.125, 8)).to.approximately(-1.1, 1e-9)
    expect(financial.DOLLARFR(-1.625, 16)).to.approximately(-1.1, 1e-9)
    expect(financial.DOLLARFR(-1.3125, 32)).to.approximately(-1.1, 1e-9)
    expect(financial.DOLLARFR(-1.1, 1.5)).to.approximately(-1.1, 1e-9)
    expect(financial.DOLLARFR('Hello World!', 1)).to.equal(error.value)
    expect(financial.DOLLARFR(1.5, 'Hello World!')).to.equal(error.value)
    expect(financial.DOLLARFR(1.5, -1)).to.equal(error.num)
    expect(financial.DOLLARFR(1.5, 0.5)).to.equal(error.div0)
  })

  it('DOLLARDE and DOLLARFR keep all digits and the sign', () => {
    expect(financial.DOLLARDE(1.123456789, 16)).to.approximately(1 + 12.3456789 / 16, 1e-14)
    expect(financial.DOLLARDE(-1.02, 16)).to.equal(-1.125)
    expect(financial.DOLLARFR(-1.125, 16)).to.equal(-1.02)
    expect(financial.DOLLARDE(1.5, undefined)).to.equal(error.na)
    expect(financial.DOLLARFR(undefined, 2)).to.equal(error.na)
  })

  it('EFFECT and NOMINAL refuse logical values', () => {
    expect(financial.EFFECT(true, 4)).to.equal(error.value)
    expect(financial.EFFECT(0.05, true)).to.equal(error.value)
    expect(financial.NOMINAL(true, 4)).to.equal(error.value)
    expect(financial.NOMINAL(0.05, true)).to.equal(error.value)
  })

  it('EFFECT', () => {
    expect(financial.EFFECT(0.1, 4)).to.approximately(0.10381289062499977, 1e-9)
    expect(financial.EFFECT(0.1, 4.5)).to.approximately(0.10381289062499977, 1e-9)
    expect(financial.EFFECT('Hello', 4)).to.equal(error.value)
    expect(financial.EFFECT(0.1, 'World')).to.equal(error.value)
    expect(financial.EFFECT(-0.1, 4)).to.equal(error.num)
    expect(financial.EFFECT(0.1, 0.5)).to.equal(error.num)
  })

  // Results of Excel 16
  it('annuity functions take any type but 0 as payments at the beginning of the period', () => {
    for (const type of [1, '5', -1, 2.5, 255, true]) {
      expect(financial.PMT(0.05, 10, 1000, 0, type)).to.approximately(-123.33769044329205, 1e-9)
      expect(financial.FV(0.05, 10, -100, 0, type)).to.approximately(1320.6787162326273, 1e-9)
      expect(financial.PV(0.05, 10, -100, 0, type)).to.approximately(810.7821675644054, 1e-9)
      expect(financial.NPER(0.05, -100, 1000, 0, type)).to.approximately(13.253227898138054, 1e-9)
    }

    expect(financial.PMT(0.05, 10, 1000, '')).to.equal(error.value)
    expect(financial.FV(0.05, 10, -100, 0, '')).to.equal(error.value)
  })

  it('annuity functions at the edges of the rate', () => {
    expect(financial.PMT(1e-10, 10, 1000)).to.approximately(-100.000000055, 1e-10)
    expect(financial.PPMT(1e-10, 1, 10, 1000)).to.approximately(-99.999999955, 1e-10)
    expect(financial.PPMT(1e15, 1, 10, 1000) * 1e132).to.approximately(-1, 1e-9)
    expect(financial.PMT(0.05, 1000000, 1000)).to.equal(-50)
    expect(financial.PMT(-1, 10, 1000)).to.equal(error.num)
    expect(financial.PV(-1, 10, -100)).to.equal(error.div0)
    expect(financial.NPER(-1, -100, 1000)).to.equal(error.num)
    expect(financial.NPER(0, 0, 1000)).to.equal(error.div0)
    expect(financial.NPER(0.01, -100, 20000)).to.equal(error.num)
  })

  it('IPMT and PPMT take periods from 1 to nper', () => {
    for (const per of [0, -1, 11]) {
      expect(financial.IPMT(0.05, per, 10, 1000)).to.equal(error.num)
      expect(financial.PPMT(0.05, per, 10, 1000)).to.equal(error.num)
    }

    expect(financial.PPMT(0.05, 'x', 10, 1000)).to.equal(error.value)
  })

  it('annuity functions pass on the error they are given', () => {
    expect(financial.PMT(error.na, 10, 1000)).to.equal(error.na)
    expect(financial.FV(0.05, error.div0, 1000)).to.equal(error.div0)
    expect(financial.PV(0.05, 10, error.ref)).to.equal(error.ref)
  })

  it('EUROCONVERT', () => {
    expect(financial.EUROCONVERT(1.2, 'DEM', 'EUR')).to.equal(0.61)
    expect(financial.EUROCONVERT(1, 'FRF', 'EUR', true, 3)).to.approximately(0.152449, 1e-6)
    expect(financial.EUROCONVERT(1, 'FRF', 'EUR', false, 3)).to.equal(0.15)
    expect(financial.EUROCONVERT(1, 'FRF', 'DEM', true, 3)).to.approximately(0.29728616, 1e-12)
    expect(financial.EUROCONVERT(1, 'frf', 'dem', null, 3)).to.equal(0.3)
    expect(financial.EUROCONVERT(100, 'EUR', 'ITL')).to.equal(193627)
    expect(financial.EUROCONVERT(1, 'USD', 'EUR')).to.equal(error.value)
    expect(financial.EUROCONVERT(1, 'FRF', 'DEM', true, 2)).to.equal(error.value)
    expect(financial.EUROCONVERT('invalid', 'FRF', 'DEM')).to.equal(error.value)
    expect(financial.EUROCONVERT(error.div0, 'FRF', 'DEM')).to.equal(error.div0)
    expect(financial.EUROCONVERT(1, 'FRF')).to.equal(error.na)
  })

  it('FV', () => {
    expect(financial.FV(0.06 / 12, 10, -200, -500, 1)).to.approximately(2581.4033740601185, 1e-9)
    expect(financial.FV(0.12 / 12, 12, -1000)).to.approximately(12682.503013196976, 1e-9)
    expect(financial.FV(0.11 / 12, 35, -2000, undefined, 1)).to.approximately(82846.24637190053, 1e-9)
    expect(financial.FV(0.06 / 12, 12, -100, -1000, 1)).to.approximately(2301.4018303408993, 1e-9)
    expect(financial.FV(0, 12, -100, -1000, 1)).to.equal(2200)
    expect(financial.FV('invalid', 12, -100, -1000, 1)).to.equal(error.value)
  })

  it('FVSCHEDULE', () => {
    expect(financial.FVSCHEDULE(100, [0.09, 0.1, 0.11])).to.approximately(133.08900000000003, 1e-9)
    expect(financial.FVSCHEDULE(100, ['Hello World!', 0.1, 0.11])).to.equal(error.value)
  })

  it('IPMT', () => {
    expect(financial.IPMT(0.1 / 12, 6, 2 * 12, 100000, 1000000, 0)).to.approximately(928.8235718400465, 1e-9)
    expect(financial.IPMT(0.1 / 12, 6, 2 * 12, 100000, 1000000, 1)).to.approximately(921.1473439736042, 1e-9)
    expect(financial.IPMT(0.1 / 12, 1, 2 * 12, 100000, 1000000, 1)).to.equal(0)
    expect(financial.IPMT(0.1 / 12, 1, 2 * 12, 100000, 1000000, 0)).to.approximately(-833.3333333333334, 1e-9)
    expect(financial.IPMT('invalid', 1, 2 * 12, 100000, 1000000, 1)).to.equal(error.value)
  })
  describe('IRR', () => {
    it('returns a numeric error when no rate brings the cash flows to zero', () => {
      expect(financial.IRR([-100, 200, -110])).to.equal(error.num)
      expect(financial.IRR([-100, 300, -250], 0.5)).to.equal(error.num)
      expect(financial.IRR([-1000, 1500, -700], -0.5)).to.equal(error.num)
      expect(financial.IRR([-1e-12, 2e-12, -1.1e-12])).to.equal(error.num)
    })

    it('finds the rate of losses, loans and very small cash flows', () => {
      expect(financial.IRR([-100, 40])).to.approximately(-0.6, 1e-12)
      expect(financial.IRR([100, -50, -70], 3)).to.approximately((50 + Math.sqrt(30500)) / 200 - 1, 1e-10)
      expect(financial.IRR([-1e-12, 2e-12])).to.approximately(1, 1e-9)
      expect(financial.IRR([1e-12, -2e-12], 5)).to.approximately(1, 1e-9)
    })

    it('IRR', () => {
      expect(financial.IRR([-75000, 12000, 15000, 18000, 21000, 24000])).to.approximately(0.05715142887178467, 1e-9)
      expect(
        financial.IRR([
          [-75000, 12000],
          [15000, 18000],
          [21000, 24000]
        ])
      ).to.approximately(0.05715142887178467, 1e-9)
      expect(financial.IRR([-75000, 12000, 15000, 18000, 21000, 24000], 0.1)).to.approximately(
        0.05715142887178467,
        1e-9
      )
      expect(financial.IRR([-75000, 12000, 15000, 18000, 21000, 24000], 0.075)).to.approximately(
        0.05715142887178447,
        1e-9
      )
      expect(financial.IRR([-75000, 12000, 15000, 18000, 21000, 24000], 0.05)).to.approximately(
        0.05715142887178453,
        1e-9
      )
      expect(financial.IRR([12000, 15000, 18000, 21000, 24000])).to.equal(error.num)
      expect(financial.IRR([-12000, -15000, -18000, -21000, -24000])).to.equal(error.num)
      expect(financial.IRR([-12000, -15000, -18000, -21000, -24000], 'invalid')).to.equal(error.value)
      expect(
        financial.IRR([-9765000, -24338874, -3354506, 814300, 1595562, 1975118, 1688159, 391944])
      ).to.approximately(-0.33923419058193316, 1e-9)
    })

    it('should escape undefined value', () => {
      expect(financial.IRR([-4500, 3045, 2371])).to.approximately(0.13918184162670671, 1e-9)
      expect(financial.IRR([-4500, null, 3045, null, 2371])).to.approximately(0.13918184162670671, 1e-9)
      expect(financial.IRR([[-4500], [null], [3045], [null], [2371]])).to.approximately(0.13918184162670671, 1e-9)
    })
  })

  it('ISPMT', () => {
    expect(financial.ISPMT(0.1 / 12, 6, 2 * 12, 100000)).to.equal(-625)
    expect(financial.ISPMT('invalid', 6, 2 * 12, 100000)).to.equal(error.value)
  })

  it('MIRR keeps the original periods of interleaved cash flows', () => {
    const receipts = 50 * 1.12 ** 2 + 130
    const costs = 100 + 100 / 1.1 ** 2
    expect(financial.MIRR([-100, 50, -100, 130], 0.1, 0.12)).to.approximately((receipts / costs) ** (1 / 3) - 1, 1e-12)
    // the example of Microsoft's documentation
    expect(financial.MIRR([-120000, 39000, 30000, 21000, 37000, 46000], 0.1, 0.12)).to.approximately(0.126094, 1e-6)
  })

  it('MIRR counts zero periods and compounds a receipt at time zero', () => {
    const expected = Math.sqrt((100 * 1.12 ** 2) / (121 / 1.1 ** 2)) - 1
    expect(financial.MIRR([100, 0, -121], 0.1, 0.12)).to.approximately(expected, 1e-12)
  })

  it('MIRR needs both a cost and a receipt', () => {
    expect(financial.MIRR([0, 100], 0.1, 0.12)).to.equal(error.div0)
    expect(financial.MIRR([-100, 0], 0.1, 0.12)).to.equal(error.div0)
  })

  it('MIRR', () => {
    expect(financial.MIRR([-75000, 12000, 15000, 18000, 21000, 24000], 0.1, 0.12)).to.approximately(
      0.07971710360838036,
      1e-9
    )
    expect(financial.MIRR([-75000, 12000, 15000, 18000, 21000, 24000], 'invalid', 0.12)).to.equal(error.value)
  })

  it('NOMINAL', () => {
    expect(financial.NOMINAL(0.1, 4)).to.approximately(0.09645475633778045, 1e-9)
    expect(financial.NOMINAL(0.1, 4.5)).to.approximately(0.09645475633778045, 1e-9)
    expect(financial.NOMINAL('Hello', 4)).to.equal(error.value)
    expect(financial.NOMINAL(0.1, 'World')).to.equal(error.value)
    expect(financial.NOMINAL(-0.1, 4)).to.equal(error.num)
    expect(financial.NOMINAL(0.1, 0.5)).to.equal(error.num)
  })

  it('NPER', () => {
    expect(financial.NPER(0, -100, -1000, 10000)).to.equal(90)
    expect(financial.NPER(0.1 / 12, -100, -1000, 10000, 0)).to.approximately(63.39385422740764, 1e-9)
    expect(financial.NPER(0.1 / 12, -100, -1000, 10000, 1)).to.approximately(63.016966422019685, 1e-9)
    expect(financial.NPER(0.1 / 12, -100, -1000, 10000)).to.approximately(63.39385422740764, 1e-9)
    expect(financial.NPER(0.1 / 12, -100, -1000)).to.approximately(-9.645090919837394, 1e-9)
    expect(financial.NPER('invalid', -100, -1000)).to.equal(error.value)
  })

  it('NPV', () => {
    expect(financial.NPV(0.1, -10000, 2000, 4000, 8000)).to.approximately(1031.3503176012546, 1e-9)
    expect(financial.NPV(0.1, [-10000, 2000, 4000, 8000])).to.approximately(1031.3503176012546, 1e-9)
    expect(financial.NPV(0.1, [-75000])).to.approximately(-68181.81818181818, 1e-9)
    expect(financial.NPV(0.12, [12000, 15000, 18000, 21000, 24000])).to.approximately(62448.362521940246, 1e-9)
    expect(financial.NPV('invalid', [12000, 15000, 18000, 21000, 24000])).to.equal(error.value)
  })

  it('NPV ignores nonnumeric cash flows', () => {
    const expected = 25.6198347107438

    for (const value of ['30', true, false, 'label', null, '', error.value]) {
      expect(financial.NPV(0.1, [10, value, 20])).to.approximately(expected, 1e-9)
    }

    expect(
      financial.NPV(0.1, [
        [10, '30'],
        [true, 'label', error.value, 20]
      ])
    ).to.approximately(expected, 1e-9)
    expect(financial.NPV('0.1', [10, '30', 20])).to.approximately(expected, 1e-9)
    expect(financial.NPV(0.1, ['30', true, null, error.value])).to.equal(0)
    expect(financial.NPV(0.1, [10, 'label', 0, 20])).to.approximately(24.11720510894064, 1e-9)
    expect(financial.NPV()).to.equal(error.value)
    expect(financial.NPV(0.1, [10, NaN, 20])).to.equal(error.value)
  })

  it('NPV parses values passed directly', () => {
    expect(financial.NPV(0.1, 100, 'x', 300)).to.equal(error.value)
    expect(financial.NPV(0.1, 100, '5', 300)).to.approximately(320.4357625845229, 1e-9)
    expect(financial.NPV(0.1, 100, true, 300)).to.approximately(317.1299774605559, 1e-9)
    expect(financial.NPV(0.1, [100, 'x', 300])).to.approximately(338.8429752066115, 1e-9)
  })

  it('PDURATION', () => {
    expect(financial.PDURATION(0.1, 1000, 2000)).to.approximately(7.272540897341714, 1e-9)
    expect(financial.PDURATION('Hello World!', 1000, 2000)).to.equal(error.value)
    expect(financial.PDURATION(0.1, 'Hello World!', 2000)).to.equal(error.value)
    expect(financial.PDURATION(0.1, 1000, 'Hello World!')).to.equal(error.value)
    expect(financial.PDURATION(0, 1000, 2000)).to.equal(error.num)
    expect(financial.PDURATION(-0.1, 1000, 2000)).to.equal(error.num)
  })

  it('PMT', () => {
    expect(financial.PMT(0.06 / 12, 18 * 12, 0, 50000)).to.approximately(-129.0811608679973, 1e-9)
    expect(financial.PMT(0.1 / 12, 2 * 12, 100000, 1000000, 1)).to.approximately(-42075.45683100995, 1e-9)
    expect(financial.PMT(0.1 / 12, 2 * 12, 100000, 1000000)).to.approximately(-42426.08563793503, 1e-9)
    expect(financial.PMT(0.1 / 12, 2 * 12, 0, 1000000)).to.approximately(-37811.59300418336, 1e-9)
    expect(financial.PMT(0.1 / 12, 2 * 12, 100000)).to.approximately(-4614.49263375167, 1e-9)
    expect(financial.PMT(0, 2 * 12, 100000)).to.approximately(-4166.666666666667, 1e-9)
    expect(financial.PMT('invalid', 2 * 12, 100000)).to.equal(error.value)
  })

  it('PPMT', () => {
    expect(financial.PPMT(0.1 / 12, 1, 2 * 12, 2000)).to.approximately(-75.62318600836673, 10e-9)
    expect(financial.PPMT(0.08, 10, 10, 200000)).to.approximately(-27598.05346242135, 10e-9)
    expect(financial.PPMT(0.1 / 12, 6, 2 * 12, 100000, 1000000, 0)).to.approximately(-43354.909209775076, 1e-9)
    expect(financial.PPMT(0.1 / 12, 6, 2 * 12, 100000, 1000000, 1)).to.approximately(-42996.60417498356, 1e-9)
    expect(financial.PPMT(0.1 / 12, 6, 2 * 12, 100000, 1000000)).to.approximately(-43354.909209775076, 1e-9)
    expect(financial.PPMT(0.1 / 12, 6, 2 * 12, 0, 1000000)).to.approximately(-39413.55382706825, 1e-9)
    expect(financial.PPMT(0.1 / 12, 6, 2 * 12, 100000)).to.approximately(-3941.355382706826, 1e-9)
    expect(financial.PPMT('invalid', 6, 2 * 12, 100000)).to.equal(error.value)
  })

  describe('PRICEDISC', () => {
    it('should calculate the price of a discounted security', () => {
      expect(financial.PRICEDISC('01/05/2023', '01/31/2023', 0.038, 100, 0)).to.approximately(99.72555556, 1e-8)
      expect(financial.PRICEDISC('01/05/2023', '01/31/2023', 0.038, 100, 1)).to.approximately(99.72931507, 1e-8)
      expect(financial.PRICEDISC('01/05/2023', '01/31/2023', 0.038, 100, 2)).to.approximately(99.72555556, 1e-8)
      expect(financial.PRICEDISC('01/05/2023', '01/31/2023', 0.038, 100, 3)).to.approximately(99.72931507, 1e-8)
      expect(financial.PRICEDISC('01/05/2023', '01/31/2023', 0.038, 100, 4)).to.approximately(99.73611111, 1e-8)
      expect(financial.PRICEDISC('01/05/2023', '12/28/2023', 0.044, 100, 0)).to.approximately(95.68555556, 1e-8)
      expect(financial.PRICEDISC('01/05/2023', '12/28/2023', 0.044, 100, 1)).to.approximately(95.69643836, 1e-8)
      expect(financial.PRICEDISC('01/05/2023', '12/28/2023', 0.044, 100, 2)).to.approximately(95.63666667, 1e-8)
      expect(financial.PRICEDISC('01/05/2023', '12/28/2023', 0.044, 100, 3)).to.approximately(95.69643836, 1e-8)
      expect(financial.PRICEDISC('01/05/2023', '12/28/2023', 0.044, 100, 4)).to.approximately(95.68555556, 1e-8)
    })

    it('should throw an error if input is out-of-bounds', () => {
      expect(financial.PRICEDISC('01/05/2023', '01/31/2023', -1, 100, 1)).to.equal(error.num)
      expect(financial.PRICEDISC('01/05/2023', '01/31/2023', 0.038, -1, 1)).to.equal(error.num)
      expect(financial.PRICEDISC('01/05/2023', '01/31/2023', 0.038, 100, -1)).to.equal(error.num)
      expect(financial.PRICEDISC('01/05/2023', '01/31/2023', 0.038, 100, 5)).to.equal(error.num)
    })

    it('should throw an error if input is of unsupported type/format', () => {
      expect(financial.PRICEDISC('Hello World!', '01/31/2023', 0.038, 100, 1)).to.equal(error.value)
      expect(financial.PRICEDISC('01/05/2023', 'Hello World!', 0.038, 100, 1)).to.equal(error.value)
      expect(financial.PRICEDISC('01/05/2023', '01/31/2023', 'Hello World!', 100, 1)).to.equal(error.value)
      expect(financial.PRICEDISC('01/05/2023', '01/31/2023', 0.038, 'Hello World!', 1)).to.equal(error.value)
      expect(financial.PRICEDISC('01/05/2023', '01/31/2023', 0.038, 100, 'Hello World!')).to.equal(error.value)
    })

    it('should throw an error if maturity is earlier than settlement', () => {
      expect(financial.PRICEDISC('01/05/2023', '01/04/2023', 0.038, 100, 1)).to.equal(error.num)
    })
  })

  it('PV', () => {
    expect(financial.PV(0.1 / 12, 2 * 12, 1000, 10000, 0)).to.approximately(-29864.950264779152, 1e-9)
    expect(financial.PV(0.1 / 12, 2 * 12, 1000, 10000, 1)).to.approximately(-30045.54072173169, 1e-9)
    expect(financial.PV(0, 2 * 12, 1000, 10000, 1)).to.equal(-34000)
    expect(financial.PV('invalid', 2 * 12, 1000, 10000, 1)).to.equal(error.value)
  })

  it('RATE finds small rates and returns a numeric error when it does not converge', () => {
    // a loan paid weekly for 30 years, at 6.5 %
    const weekly = financial.PMT(0.065 / 52, 1560, 300000)
    expect(financial.RATE(1560, weekly, 300000)).to.approximately(0.065 / 52, 1e-8)
    expect(financial.RATE(1560, weekly, 300000, 0, 0, 0.002)).to.approximately(0.065 / 52, 1e-8)
    expect(financial.RATE(12, -1, 100, 0, 0, 1e100)).to.equal(error.num)
    expect(financial.RATE(360, financial.PMT(0.065 / 12, 360, 300000), 300000)).to.approximately(0.065 / 12, 1e-8)
  })

  it('RATE finds the positive rate when the first payment is due at once', () => {
    const rate = financial.RATE(20, -17500, 100000, 0, 1)
    expect(rate).to.approximately(0.2060905389, 1e-9)
    // 82500 left after the first payment, repaid by 19 more
    expect(financial.PV(rate, 19, -17500)).to.approximately(82500, 1e-6)
    expect(financial.RATE(12, -100, 1500, 0, 1)).to.approximately(-0.03818437108268965, 1e-9)
  })

  it('RATE', () => {
    expect(financial.RATE(2 * 12, -1000, -10000, 100000)).to.approximately(0.06517891177181546, 1e-9)
    expect(financial.RATE(2 * 12, -1000, -10000, 100000, 0, 0.1)).to.approximately(0.06517891177181533, 1e-9)
    expect(financial.RATE(2 * 12, -1000, -10000, 100000, 0, 0.75)).to.approximately(0.0651789117718154, 1e-9)
    expect(financial.RATE(2 * 12, -1000, -10000, 100000, 0, 0.065)).to.approximately(0.06517891177181524, 1e-9)
    expect(financial.RATE(2 * 12, -1000, -10000, 100000, 1, 0.1)).to.approximately(0.0632395800018064, 1e-9)
    expect(financial.RATE('invalid', -1000, -10000, 100000, 1, 1e-11)).to.equal(error.value)
    expect(financial.RATE(4 * 12, -200, 8000)).to.approximately(0.007701472, 1e-9)
    expect(financial.RATE(37, -7200, -40000, 4477839, 0)).to.approximately(0.10646164, 1e-9)
    expect(financial.RATE(348, -(157119 / 12), 790000)).to.approximately(0.01651835816, 1e-9)
    // digits recorded from Excel, which stops at a step below 1E-7
    expect(financial.RATE(10, -100, 800)).to.approximately(0.042774978035587, 1e-14)
    expect(financial.RATE(2.5, -100, 800)).to.approximately(-0.46096820184854626, 1e-14)
    expect(financial.RATE(10, 0, 800)).to.approximately(-0.999998742518659, 1e-14)
    expect(financial.RATE(255, -100, 800)).to.equal(error.num)
    expect(financial.RATE(10, 1, 800)).to.equal(error.num)
  })

  it('RRI', () => {
    expect(financial.RRI(8, 10000, 11000)).to.approximately(0.011985024140399592, 1e-9)
    expect(financial.RRI(NaN, 10000, 11000)).to.equal(error.value)
    expect(financial.RRI(0, 10000, 11000)).to.equal(error.num)
  })

  it('SLN', () => {
    expect(financial.SLN(30000, 7500, 10)).to.equal(2250)
    expect(financial.SLN(NaN, 7500, 10)).to.equal(error.value)
    expect(financial.SLN(30000, 7500, 0)).to.equal(error.div0)
  })

  it('SYD', () => {
    expect(financial.SYD(30, 7, 10, 1)).to.approximately(4.181818181818182, 1e-9)
    expect(financial.SYD(NaN, 7, 10, 1)).to.equal(error.value)
    expect(financial.SYD(30, 7, 0, 1)).to.equal(error.num)
    expect(financial.SYD(30, 7, 10, 11)).to.equal(error.num)
    expect(financial.SYD(1000, 100, 10, 2.5)).to.approximately((900 * 8.5) / 55, 1e-12)
    expect(financial.SYD(1000, -1, 10, 1)).to.equal(error.num)
  })

  it('TBILLEQ', () => {
    expect(financial.TBILLEQ('03/31/2008', '06/01/2008', 0.0914)).to.approximately(0.09415149356594302, 1e-9)
    expect(financial.TBILLEQ('invalid date', '06/01/2008', 0.0914)).to.equal(error.value)
    expect(financial.TBILLEQ('03/31/2008', '06/01/2008', 0)).to.equal(error.num)
    expect(financial.TBILLEQ('10/01/2008', '06/01/2008', 0.0914)).to.equal(error.num)
    expect(financial.TBILLEQ('09/31/2008', '06/01/2008', 0.0914)).to.equal(error.value)
    expect(financial.TBILLEQ('03/31/2008', '06/01/2009', 0.0914)).to.equal(error.num)
  })

  it('TBILLPRICE', () => {
    expect(financial.TBILLPRICE('03/31/2008', '06/01/2008', 0.0914)).to.approximately(98.42588888888889, 1e-9)
    expect(financial.TBILLPRICE('invalid date', '06/01/2008', 0.0914)).to.equal(error.value)
    expect(financial.TBILLPRICE('03/31/2008', '06/01/2008', 0)).to.equal(error.num)
    expect(financial.TBILLPRICE('10/01/2008', '06/01/2008', 0.0914)).to.equal(error.num)
    expect(financial.TBILLPRICE('03/31/2008', '06/01/2009', 0.0914)).to.equal(error.num)
  })

  it('TBILLYIELD', () => {
    expect(financial.TBILLYIELD('03/31/2008', '06/01/2008', 98.45127777777778)).to.approximately(
      0.0913404157684898,
      1e-9
    )
    expect(financial.TBILLYIELD('invalid date', '06/01/2008', 0.0914)).to.equal(error.value)
    expect(financial.TBILLYIELD('03/31/2008', '06/01/2008', 0)).to.equal(error.num)
    expect(financial.TBILLYIELD('10/01/2008', '06/01/2008', 0.0914)).to.equal(error.num)
    expect(financial.TBILLYIELD('03/31/2008', '06/01/2009', 0.0914)).to.equal(error.num)
  })

  // TODO: support for all browsers
  it('XIRR stays above -100% when the first Newton step overshoots', () => {
    expect(financial.XIRR([-100, 40], [43831, 44561])).to.approximately(Math.sqrt(0.4) - 1, 1e-8)
    expect(financial.XIRR([-100, 50], [43831, 44196])).to.approximately(-0.5, 1e-8)
    expect(financial.XIRR([-100, 40], [43831, 44378])).to.approximately(0.4 ** (365 / 547) - 1, 1e-8)
  })

  it('XIRR finds rates that are very large, very low or that the Newton method leaves', () => {
    expect(financial.XIRR([-1, 4e21], [43831, 44196], 1) / 4e21).to.approximately(1, 1e-8)
    expect(financial.XIRR([-1, 5e-9], [43831, 44196]) + 1).to.approximately(5e-9, 1e-14)
    const flows = [1, 1, -0.01]
    const rate = financial.XIRR(flows, [0, 365, 3650])
    expect(rate).to.approximately(-0.4298280286, 1e-9)
    expect(1 + 1 / (1 + rate) - 0.01 / (1 + rate) ** 10).to.approximately(0, 1e-7)
  })

  it('XIRR returns a numeric error when it has no valid root', () => {
    expect(financial.XIRR([-100, 20], [43831, 43831])).to.equal(error.num)
    expect(financial.XIRR([-100, 20, -100], [43831, 44196, 44561])).to.equal(error.num)
    expect(financial.XIRR([-100, 110], [43831, 44196], -2)).to.equal(error.num)
  })

  it('XIRR', () => {
    const values = [-10000, 2750, 4250, 3250, 2750]
    const dates = ['01/jan/08', '01/mar/08', '30/oct/08', '15/feb/09', '01/apr/09']
    expect(financial.XIRR(values, dates, 0.1)).to.approximately(0.373362535, 1e-4)
    // all positive
    values[0] = -values[0]
    expect(financial.XIRR(values, dates, 0.1)).to.equal(error.num)
    expect(financial.XIRR(values, dates, 'invalid')).to.equal(error.value)
    // digits and errors recorded from Excel
    const year = [0, 365]
    expect(financial.XIRR([-1, 0.5], year, 0.5)).to.equal(-0.5000000074505806)
    expect(financial.XIRR([-1, 0.5], year, 1)).to.equal(error.num)
    expect(financial.XIRR([-1, 2.5, -1], [0, 365, 730])).to.equal(0.9999999880790711)
    expect(financial.XIRR([-1, 2.5, -1], [0, 365, 730], -0.01)).to.equal(error.num)
    expect(financial.XIRR([-1, 2], [1, 5], 1e20)).to.equal(2.944334225e27)
    expect(financial.XIRR([-1, 2], [1, 5])).to.equal(error.num)
    expect(financial.XIRR([1, 1, -0.01], [0, 365, 3650], 10)).to.approximately(-2.009208181872964, 1e-14)
    expect(financial.XIRR([0, -1, 2], [1, 5, 20])).to.equal(2.9802322387695314e-9)
    expect(financial.XIRR([1, 1.01, -0.01], [0, 365, 3650])).to.equal(2.9802322387695314e-9)
    expect(financial.XIRR([-0.35, -0.61, 41.53], [16585, 15776, 19138], 0)).to.equal(0.5477865332031251)
    // the order in which the arguments are checked
    expect(financial.XIRR([-1, 'x'], [1, 2], -2)).to.equal(error.num)
    expect(financial.XIRR([1, 'x'], [1, error.ref])).to.equal(error.ref)
    expect(financial.XIRR([-1, 2, 3], [1, error.ref])).to.equal(error.num)
    expect(financial.XIRR(-5, 1)).to.equal(error.na)
    expect(financial.XIRR(-5, true)).to.equal(error.value)
    expect(financial.XIRR(error.na, 1, -2)).to.equal(error.na)
    expect(financial.XIRR(undefined, [1, 2])).to.equal(error.na)
  })

  it('XNPV', () => {
    const values = [-10000, 2750, 4250, 3250, 2750]
    const dates = ['01/01/2008', '03/01/2008', '10/30/2008', '02/15/2009', '04/01/2009']
    expect(financial.XNPV(0.09, values, dates)).to.approximately(2086.6718943024616, 1e-1)
    expect(financial.XNPV('invalid', values, dates)).to.equal(error.value)
  })

  it('cash flow functions pass on the errors they are given and refuse impossible rates', () => {
    const flows = [[-100], [50], [70]]
    expect(financial.NPV(-1, flows)).to.equal(error.div0)
    expect(financial.NPV(error.na, flows)).to.equal(error.na)
    expect(financial.NPV(0.1, error.ref)).to.equal(error.ref)
    expect(financial.IRR(flows, -1)).to.equal(error.value)
    expect(financial.IRR(flows, 1e15)).to.approximately(0.12321245982864903, 1e-10)
    expect(financial.IRR(flows, 9e307)).to.equal(error.value)
    expect(financial.IRR(null)).to.equal(error.num)
    expect(financial.IRR('x')).to.equal(error.num)
    expect(financial.IRR([[-100], ['x'], [121]])).to.approximately(0.21, 1e-10)
    expect(financial.IRR([[-100], [error.div0]])).to.equal(error.div0)
    expect(financial.MIRR([[-100], [error.na]], 0.1, 0.1)).to.equal(error.na)
    expect(financial.RATE(0, -100, 800)).to.equal(error.num)
    expect(financial.RATE(-1, -100, 800)).to.equal(error.num)
  })

  it('FVSCHEDULE counts an empty cell as no interest and refuses logical values', () => {
    expect(financial.FVSCHEDULE(100, [[0.1, null, 0.2]])).to.approximately(132, 1e-12)
    expect(financial.FVSCHEDULE(100, [[0.1, true]])).to.equal(error.value)
    expect(financial.FVSCHEDULE(100, [[0.1, error.ref]])).to.equal(error.ref)
    expect(financial.FVSCHEDULE(100)).to.equal(error.na)
  })

  it('XNPV refuses dates before the first one, before 1900 and lists of different lengths', () => {
    expect(financial.XNPV(0.09, [[-10000, 2750]], [[39448, 39000]])).to.equal(error.num)
    expect(financial.XNPV(0.05, [[-100, 110]], [[0, 365]])).to.equal(error.num)
    expect(financial.XNPV(0.1, -1, [[1], [2]])).to.equal(error.num)
    expect(financial.XNPV(-1, [[-1, 2]], [[1, 20]])).to.equal(error.num)
    expect(financial.XNPV(0.1, [['2', 2]], [[1, 20]])).to.equal(error.value)
    expect(financial.XNPV(0.1, '2', 1)).to.equal(2)
    expect(financial.XNPV(0.1, [[1], [error.div0]], [[1], [error.ref]])).to.equal(error.div0)
    expect(financial.XNPV(0.1, [[-1, 2]], [[1, 2958464]])).to.equal(error.num)
  })

  it('XIRR checks the guess, the lengths, the dates and the flows in this order', () => {
    expect(financial.XIRR(-5, 1)).to.equal(error.na)
    expect(financial.XIRR([[-1], ['x']], [[1], [2]], -2)).to.equal(error.num)
    expect(financial.XIRR([[-1], [2]], [[1], [20]], true)).to.equal(error.value)
    expect(financial.XIRR([[-1], [2], [3]], [[1], [error.ref]])).to.equal(error.num)
    expect(financial.XIRR([[1], ['x']], [[1], [error.ref]])).to.equal(error.ref)
    expect(financial.XIRR([[-1], ['x']], [[-1], [20]])).to.equal(error.num)
    expect(financial.XIRR([[-1], [true]], [[1], [20]])).to.equal(error.value)
  })

  it('cash flow functions take 200,000 cells', () => {
    const flows = Array.from({ length: 200000 }, (_, i) => [i === 0 ? -1000000 : 10])
    const days = flows.map((_, i) => [40000 + i])
    const started = Date.now()
    expect(financial.IRR(flows)).to.approximately(0.000007968072, 1e-12)
    expect(financial.XIRR(flows.slice(0, 20000), days.slice(0, 20000))).to.be.a('number')
    expect(financial.XNPV(0.1, flows, days)).to.be.a('number')
    expect(financial.MIRR(flows, 0.1, 0.1)).to.equal(error.num)
    expect(
      financial.FVSCHEDULE(
        1,
        flows.map(() => [0.00001])
      )
    ).to.approximately(7.389, 1e-3)
    expect(financial.NPV(0.1, flows)).to.be.a('number')
    expect(Date.now() - started).to.be.below(10000)
  })

  describe('bonds and bills', () => {
    const close = (actual, expected) => expect(actual).to.approximately(expected, 1e-9)

    // Dates as serial numbers, results of Excel 16
    it('coupon schedules', () => {
      // 2020-01-15 to 2025-08-31, 2028-02-28 to 2032-02-29
      expect(financial.COUPDAYS(43845, 45900, 2, 1)).to.equal(184)
      expect(financial.COUPDAYS(46811, 48273, 4, 1)).to.equal(90)
      expect(financial.COUPDAYSNC(43845, 45900, 2, 4)).to.equal(44)
      // 2024-02-29 to 2026-08-31
      expect(financial.COUPDAYBS(45351, 46265, 2)).to.equal(0)
      // 1900-03-15 to 1901-02-28
      expect(financial.COUPPCD(75, 425, 2, 1)).to.equal(59)
      // 2011-01-25 to 2011-11-15: the examples of Microsoft's documentation
      expect(financial.COUPDAYBS(40568, 40862, 2, 1)).to.equal(71)
      expect(financial.COUPDAYSNC(40568, 40862, 2, 1)).to.equal(110)
      expect(financial.COUPNCD(40568, 40862, 2, 1)).to.equal(40678)
      expect(financial.COUPPCD('2011-01-25', '2011-11-15', 2, 1)).to.equal(40497)
      expect(financial.COUPNUM(39107, 39767, 2, 1)).to.equal(4)
    })

    it('coupon functions refuse logical values, missing arguments and settlements from maturity on', () => {
      expect(financial.COUPNUM(39107, 39767, true)).to.equal(error.value)
      expect(financial.COUPNUM(39107, 39767)).to.equal(error.na)
      expect(financial.COUPNUM('', 39767, 2)).to.equal(error.value)
      expect(financial.COUPNUM(39767, 39767, 2)).to.equal(error.num)
      expect(financial.COUPNUM(error.ref, 39767, 2)).to.equal(error.ref)
    })

    it('PRICE and YIELD', () => {
      // 2008-02-15 to 2017-11-15
      close(financial.PRICE(39493, 43054, 0.0575, 0.065, 100, 1, 2), 94.673836367238)
      close(financial.YIELD(39493, 43054, 0.0575, 95.04287, 100, 1, 2), 0.06446011319593671)
      // one coupon left, 2024-12-30 to 2024-12-31
      close(financial.YIELD(45656, 45657, 0.0575, 95, 100, 1, 2), 18.2236853704018)
      expect(financial.PRICE(39493, 43054, 0.0575, 0.065, 0, 1, 2)).to.equal(error.num)
      expect(financial.YIELD(39493, 43054, 0.0575, 0, 100, 1, 2)).to.equal(error.num)
    })

    it('YIELD finds the yield of any price', () => {
      for (const yld of [0, 1e-6, 0.05, 0.9, 3]) {
        for (const basis of [0, 1, 2, 3, 4]) {
          const price = financial.PRICE(39493, 43054, 0.0575, yld, 100, 2, basis)
          expect(financial.YIELD(39493, 43054, 0.0575, price, 100, 2, basis)).to.approximately(yld, 1e-9)
        }
      }
    })

    it('DURATION and MDURATION', () => {
      close(financial.DURATION(39493, 43054, 0.08, 0.09, 1, 2), 6.890389305479629)
      close(financial.MDURATION(39493, 43054, 0.08, 0.09, 1, 2), 6.890389305479629 / 1.09)
      expect(financial.DURATION(39493, 43054, -0.08, 0.09, 1, 2)).to.equal(error.num)
    })

    it('ACCRINT and ACCRINTM', () => {
      // issued 2019-05-17, first interest 2021-03-15, settled 2020-11-02
      close(financial.ACCRINT(43602, 44270, 44137, 0.0625, 1000, 1, 1, true), 91.4678306759488)
      close(financial.ACCRINT(43602, 44270, 44137, 0.0625, 1000, 2, 0, false), 28.645833333333336)
      expect(financial.ACCRINT(43602, 44270, 44137, 0.0625, 1000, 2, 0, 'TRUE')).to.equal(error.value)
      // the example of Microsoft's documentation, 75 days of 365
      close(financial.ACCRINTM(39539, 39614, 0.1, 1000, 3), 1000 * 0.1 * (75 / 365))
      close(financial.ACCRINTM(39539, 39614, 0.1, undefined, 3), 1000 * 0.1 * (75 / 365))
    })

    it('securities sold at a discount or paid at maturity', () => {
      // 2008-02-16 to 2008-03-01, 14 days
      close(financial.YIELDDISC(39494, 39508, 99.795, 100, 2), (0.205 / 99.795) * (360 / 14))
      close(financial.INTRATE(39493, 39583, 1000000, 1014420, 2), 0.05768)
      close(financial.RECEIVED(39493, 39583, 1000000, 0.0575, 2), 1000000 / (1 - (0.0575 * 90) / 360))
      close(financial.PRICEMAT(39494, 39508, 39397, 0.061, 0.061, 1), 99.99621593343134)
      close(financial.YIELDMAT(39494, 39508, 39397, 0.0625, 100.0123, 1), 0.05831741298037647)
      expect(financial.RECEIVED(39493, 39583, 1000000, 5, 2)).to.equal(error.num)
      expect(financial.INTRATE(39493, 39583, true, 1014420, 2)).to.equal(error.value)
    })

    it('Treasury bills of more than half a year', () => {
      // 2007-06-01 to 2008-06-01
      close(financial.TBILLEQ(39234, 39600, 0.05), 0.05285727770682813)
      expect(financial.TBILLEQ(39234, 39601, 0.05)).to.equal(error.num)
      expect(financial.TBILLPRICE(39234, 39600, 1)).to.equal(error.num)
    })

    it('odd first periods', () => {
      const price = (maturity, first) => financial.ODDFPRICE(39763, maturity, 39736, first, 0.0785, 0.0625, 100, 2, 1)
      // the example of Microsoft's documentation, settled 2008-11-11, issued 2008-10-15
      expect(price(44256, 39873)).to.approximately(113.597717, 1e-6)
      expect(financial.ODDFYIELD(39763, 44256, 39736, 39873, 0.0575, 84.5, 100, 2, 0)).to.approximately(
        0.077245542,
        1e-9
      )
      // the first coupon has to be a coupon date of the maturity
      expect(price(44256, 39874)).to.equal(error.num)
      expect(price(44377, 40177)).to.equal(error.num)
      expect(price(44074, 39872)).to.be.above(100)
    })

    it('odd last periods', () => {
      // settled 2008-02-07, matures 2008-06-15, last interest 2007-10-15
      const price = (basis) => financial.ODDLPRICE(39485, 39614, 39370, 0.0375, 0.0405, 100, 2, basis)
      const coupon = 1.875
      const expected = (100 + coupon * (1 + 61 / 183)) / (1 + (0.0405 / 2) * (129 / 183)) - (coupon * 115) / 183
      close(price(1), expected)
      expect(price(2)).to.equal(price(1))
      expect(price(3)).to.equal(price(1))
      close(financial.ODDLYIELD(39485, 39614, 39370, 0.0375, price(0), 100, 2, 0), 0.0405)
      expect(price(false)).to.equal(error.value)
      expect(financial.ODDLPRICE(39485, 39614, undefined, 0.0375, 0.0405, 100, 2, 0)).to.equal(error.na)
    })
  })

  it('returns the errors of Excel for amounts near the end of the range', () => {
    expect(financial.PMT(0.05, 10, 9e307)).to.equal(error.num)
    expect(financial.PMT(0.05, 10, 1000, 9e307)).to.equal(error.num)
    expect(financial.IPMT(0.05, 1, 10, 9e307)).to.equal(error.num)
    expect(financial.PPMT(0.05, 1, 10, 9e307)).to.equal(error.num)
    expect(financial.PPMT(9e307, 1, 10, 1000)).to.equal(0)
    expect(financial.SYD(1000, 100, 9e307, 1)).to.equal(error.div0)
    expect(financial.DDB(1000, 100, 10, 1, 9e307)).to.equal(error.num)
    expect(financial.DDB(error.na, 100, 10, 1)).to.equal(error.na)
    expect(financial.NPV(9e307, [-100, 50, 70])).to.equal(error.div0)
  })

  it('reads the arguments of EFFECT and NOMINAL in order', () => {
    for (const fn of [financial.EFFECT, financial.NOMINAL]) {
      expect(fn(undefined, 'x')).to.equal(error.na)
      expect(fn(-1, undefined)).to.equal(error.na)
      expect(fn(error.div0, true)).to.equal(error.div0)
      expect(fn(true, 4)).to.equal(error.value)
    }
  })

  it('AMORLINC and AMORDEGRC check the cost and the dates before the basis', () => {
    for (const fn of [financial.AMORLINC, financial.AMORDEGRC]) {
      expect(fn(-1, 39679, 39813, 300, 1, 0.15, 'x')).to.equal(error.num)
      expect(fn(2400, 39813, 39679, 300, 1, 0.15, 'x')).to.equal(error.num)
      expect(fn(2400, 39679, 39813, 300, 1, 0.15, 'x')).to.equal(error.value)
    }

    // 465 days are counted in years of 365 days, that of the purchase
    expect(financial.AMORDEGRC(8801, 43675, 44140, 685.78, 1, 0.333333333333333, 1)).to.equal(1598)
    expect(financial.AMORLINC(9e307, 39700, 39813, 0, 0, 100)).to.equal(0)
    expect(financial.AMORLINC(9e307, 39700, 39813, 0, 1, 2)).to.equal(0)
  })

  it('NPV and XNPV tell missing values from empty cells', () => {
    expect(financial.NPV(0.1, [null, 121])).to.approximately(110, 1e-12)
    expect(financial.NPV(0.1, [undefined, 121])).to.equal(error.na)
    expect(financial.XNPV(undefined, [0, 100], [40000, 40365])).to.equal(error.na)
    expect(financial.XNPV(0.1, [0, 100], undefined)).to.equal(error.na)
  })

  // Prices and yields recorded from Excel
  it('counts the coupon periods of an odd last period as Excel does', () => {
    const price = (settlement, maturity, last, frequency, basis) =>
      financial.ODDLPRICE(settlement, maturity, last, 0.0375, 0.0405, 100, frequency, basis)

    // the 31st is reached although the last quasi-coupon date is the 30th
    expect(price('2008-01-31', '2008-05-31', '2007-05-31', 2, 1)).to.approximately(99.87944814227146, 1e-11)
    expect(price('2008-01-31', '2008-05-31', '2007-05-31', 4, 0)).to.approximately(99.88979038903199, 1e-11)
    // days between ends of February
    expect(price('2008-02-29', '2008-04-10', '2007-08-31', 2, 0)).to.approximately(99.96860169530801, 1e-11)
    expect(price('2008-08-31', '2008-11-20', '2008-02-29', 1, 4)).to.approximately(99.91683478904396, 1e-11)
    expect(price('2011-12-01', '2012-02-29', '2011-08-31', 2, 4)).to.approximately(99.91758789978165, 1e-11)
    expect(financial.ODDLPRICE('2008-12-30', '2008-12-31', '2008-06-15', 0.05, 0.04, 100, 2, 0)).to.approximately(
      100,
      1e-11
    )
    // quasi-coupon dates beyond the dates of Excel
    expect(price(10, 300, 5, 2, 0)).to.equal(error.num)
    expect(price('9999-10-01', '9999-12-31', '9999-07-01', 2, 1)).to.equal(error.num)
    expect(price('9999-10-01', '9999-12-31', '9999-06-30', 2, 1)).to.approximately(99.9277057529056, 1e-11)
    expect(financial.ODDLYIELD('2009-03-31', '2009-05-30', '2008-08-31', 0.0875, 100, 100, 2, 0)).to.approximately(
      0.08183771387859111,
      1e-13
    )
    expect(financial.ODDLPRICE('2008-02-07', '2008-06-15', '2007-10-15', 9e307, 0, 9e307, 2, 0)).to.equal(9e307)
  })

  it('counts the coupon periods of an odd first period as Excel does', () => {
    const price = (settlement, maturity, issue, first, frequency, basis) =>
      financial.ODDFPRICE(settlement, maturity, issue, first, 0.0785, 0.0625, 100, frequency, basis)

    expect(price('2008-10-10', '2021-03-01', '2007-11-20', '2009-03-01', 2, 2)).to.approximately(
      113.3946263146325,
      1e-10
    )
    expect(price('2008-09-01', '2021-03-01', '2008-03-01', '2009-03-01', 4, 3)).to.approximately(
      113.64725648061135,
      1e-10
    )
    expect(price('2008-11-11', '2021-02-28', '2008-10-15', '2009-02-28', 4, 1)).to.approximately(
      113.60219559466607,
      1e-10
    )
    expect(price('2008-08-30', '2020-08-31', '2008-08-29', '2009-02-28', 2, 0)).to.approximately(
      113.73440122896982,
      1e-10
    )
    expect(price('2015-02-28', '2016-08-30', '2014-11-29', '2016-05-30', 4, 1)).to.approximately(
      101.860740173036,
      1e-10
    )
    // a first period of exactly one coupon period is not odd
    expect(price('2008-09-02', '2021-03-01', '2008-09-01', '2009-03-01', 2, 0)).to.equal(error.num)
    expect(price('2008-09-02', '2021-03-01', '2008-09-01', '2009-03-01', 2, 2)).to.approximately(
      113.73780335996024,
      1e-10
    )
    expect(price(200, 5000, 5, 252, 2, 1)).to.equal(error.num)
  })

  it('YIELD and ODDFYIELD take the steps of Excel', () => {
    const yld = (settlement, rate, price) =>
      financial.ODDFYIELD(settlement, '2013-05-31', '2011-01-10', '2012-11-30', rate, price, 100, 2, 2)

    expect(financial.YIELD('2008-02-15', '2017-11-15', 0.0575, 1e6, 100, 2, 0)).to.equal(error.num)
    expect(financial.YIELD('2008-02-15', '2017-11-15', 0.0575, 1000, 100, 2, 0)).to.approximately(
      -0.20239620324157762,
      1e-13
    )
    // the steps do not settle here, and the last of a hundred is the answer
    expect(yld('2012-11-20', 0.0528, 100)).to.approximately(0.16526436929035385, 1e-10)
    expect(yld('2012-11-28', 0.0528, 105)).to.approximately(-0.7120804892494583, 1e-8)
    expect(yld('2012-11-01', 0.02, 90.5)).to.equal(error.num)
    expect(yld('2012-11-01', 0.02, 90.2)).to.approximately(0.1062078312980962, 1e-10)
  })

  it('reads all arguments of the odd period functions before it checks them', () => {
    const args = ['2008-11-11', '2021-03-01', '2008-10-15', '2009-03-01']

    expect(financial.ODDFPRICE(...args, error.div0, 0.0625, 100, 2, error.na)).to.equal(error.div0)
    expect(financial.ODDFPRICE(...args, 'x', 0.0625, 100, 3, 1)).to.equal(error.value)
    expect(financial.ODDFYIELD(...args, error.na, 113.6, 100, true, 1)).to.equal(error.na)
  })

  it('gives #NUM! for a result beyond the range of numbers', () => {
    expect(financial.SLN(1e300, 1, 1e-300)).to.equal(error.num)
    expect(financial.ISPMT(1.7e308, 1, 3, 1.7e308)).to.equal(error.num)
    expect(financial.FV(0, 171, -1.7e308)).to.equal(error.num)
    expect(financial.PDURATION(1e-320, 1, 3)).to.equal(error.num)
  })
})
