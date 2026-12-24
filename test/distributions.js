import { describe, expect, it } from '@rstest/core'

import * as compatibility from '../src/compatibility.js'
import * as error from '../src/utils/error.js'
import * as statistical from '../src/statistical.js'

// Values computed with 40 digits from the definitions (mpmath: erfc, gammainc, betainc, binomial, and bisection of
// them for the inverses)
const REFERENCE = [
  [() => statistical.NORM.S.DIST(-10, true), 7.619853024160525e-24],
  [() => statistical.NORM.S.DIST(-30, true), 4.906713927148187e-198],
  [() => statistical.NORM.S.DIST(-3, true), 0.0013498980316300946],
  [() => statistical.NORM.S.DIST(-2.1, true), 0.017864420562816556],
  [() => statistical.NORM.S.DIST(1.2, true), 0.8849303297782918],
  [() => statistical.NORM.S.DIST(1.2, false), 0.19418605498321295],
  [() => statistical.NORM.DIST(1, 10, 1, true), 1.1285884059538405e-19],
  [() => statistical.NORM.DIST(1, 10, 0, true), error.num],
  [() => statistical.NORM.S.INV(1e-20), -9.262340089798407],
  [() => statistical.NORM.S.INV(1e-300), -37.0470962993612],
  [() => statistical.NORM.S.INV(0.001), -3.0902323061678136],
  [() => statistical.NORM.S.INV(0.3), -0.5244005127080408],
  [() => statistical.NORM.S.INV(0.975), 1.9599639845400543],
  [() => statistical.NORM.S.INV(0), error.num],
  [() => statistical.NORM.S.INV(1), error.num],
  [() => statistical.NORM.INV(0.908789, 40, 1.5), 42.00000200956616],
  [() => compatibility.NORMSDIST(-8), 6.220960574271784e-16],
  [() => compatibility.NORMDIST(42, 40, 1.5, true), 0.9087887802741321],
  [() => statistical.GAUSS(2), 0.4772498680518208],
  [() => statistical.PHI(0.75), 0.3011374321548044],
  [() => statistical.CHISQ.DIST.RT(200, 3), 4.2185411071920426e-43],
  [() => statistical.CHISQ.DIST.RT(18.307, 10), 0.0500005890913981],
  [() => statistical.CHISQ.DIST(0.01, 20, true), 2.6789399703472345e-30],
  [() => statistical.CHISQ.DIST(0, 2, false), 0.5],
  [() => statistical.CHISQ.DIST(0.5, 1, true), 0.5204998778130465],
  [() => statistical.CHISQ.DIST(0.5, 1, false), 0.4393912894677224],
  [() => statistical.CHISQ.DIST(2, 3, false), 0.20755374871029736],
  [() => statistical.CHISQ.DIST(2, 0, true), error.num],
  [() => statistical.CHISQ.DIST(-1, 2, true), error.num],
  [() => statistical.CHISQ.INV(0.93, 1), 3.2830202867595357],
  [() => statistical.CHISQ.INV(1e-10, 3), 5.20939762143448e-7],
  [() => statistical.CHISQ.INV.RT(0.050001, 10), 18.306973456961057],
  [() => statistical.CHISQ.INV.RT(1e-20, 10), 118.54144259104658],
  [() => compatibility.CHIDIST(18.307, 10), 0.0500005890913981],
  [() => statistical.F.DIST.RT(15.2068649, 6, 4), 0.009999999952464601],
  [() => statistical.F.DIST.RT(1000, 6, 40), 6.005890309885738e-42],
  [() => statistical.F.DIST(15.2068649, 6, 4, true), 0.9900000000475354],
  [() => statistical.F.DIST(0.0001, 6, 4, true), 1.349240898295286e-11],
  [() => statistical.F.DIST(15.2068649, 6, 4, false), 0.0012237995897796602],
  [() => statistical.F.DIST(1.5, 1, 1, false), 0.10395957349782348],
  [() => statistical.F.DIST(0.3, 1, 7, false), 0.594280086413339],
  [() => statistical.F.DIST(0, 2, 7, false), 1],
  [() => statistical.F.INV(0.01, 6, 4), 0.10930991412457854],
  [() => statistical.F.INV.RT(0.01, 6, 4), 15.20686486115753],
  [() => statistical.F.INV.RT(1e-12, 6, 40), 27.464657570084935],
  [() => statistical.F.INV.RT(0.5, 1, 1), 1],
  [() => statistical.T.DIST(-40, 10, true), 1.1404288715428774e-12],
  [() => statistical.T.DIST(1, 1e9, false), 0.24197072439815798],
  [() => statistical.T.DIST(60, 1, true), 0.9946953263673767],
  [() => statistical.T.DIST(0, 5, true), 0.5],
  [() => statistical.T.DIST(2.5, 7, false), 0.02999022558989219],
  [() => statistical.T.INV(1e-20, 10), -256.4346993185262],
  [() => statistical.T.INV(0.75, 2), 0.816496580927726],
  [() => statistical.T.INV(0.5, 2), 0],
  [() => statistical.T.INV['2T'](0.546449, 60), 0.606533075825755],
  [() => statistical.T.DIST['2T'](1.959999998, 60), 0.054644929975920874],
  [() => statistical.GAMMA.DIST(10.00001131, 9, 2, true), 0.06809400386978733],
  [() => statistical.GAMMA.DIST(10.00001131, 9, 2, false), 0.032639130418294],
  [() => statistical.GAMMA.DIST(0.001, 9, 2, true), 5.379867431302101e-36],
  [() => statistical.GAMMA.DIST(0, 1, 2, false), 0.5],
  [() => statistical.GAMMA.DIST(1000, 1000, 1, true), 0.5042052441802155],
  [() => statistical.GAMMA.INV(0.068094, 9, 2), 10.000011191437178],
  [() => statistical.GAMMA.INV(1e-9, 9, 2), 0.8660641175726466],
  [() => statistical.GAMMA.INV(0.9, 0.01, 1), 0.00001503593623070291],
  [() => statistical.GAMMA.INV(0, 9, 2), 0],
  [() => statistical.GAMMALN(4.5), 2.4537365708424423],
  [() => statistical.GAMMALN(1000000), 12815504.569147613],
  [() => statistical.GAMMALN(16.3), 28.724459070362574],
  [() => statistical.GAMMALN(0), error.num],
  [() => statistical.GAMMA(2.5), 1.329340388179137],
  [() => statistical.GAMMA(-3.75), 0.2678661288614166],
  [() => statistical.GAMMA(-100.3), -1.0431432495782884e-158],
  [() => statistical.GAMMA(0), error.num],
  [() => statistical.GAMMA(-2), error.num],
  [() => statistical.GAMMA(170), 4.269068009004705e304],
  [() => statistical.GAMMA(170.5), 5.56209241456e305],
  [() => statistical.BETA.DIST(2, 8, 10, true, 1, 3), 0.6854705810546875],
  [() => statistical.BETA.DIST(2, 8, 10, false, 1, 3), 1.4837646484375],
  [() => statistical.BETA.DIST(0, 1, 2, false), 2],
  [() => statistical.BETA.DIST(0.2, 0.5, 0.7, false), 0.9541405819570483],
  [() => statistical.BETA.DIST(0.2, 0.5, 7, false), 0.8595087534632792],
  [() => statistical.BETA.DIST(0.2, 5, 0.7, false), 0.003982832592421976],
  [() => statistical.BETA.INV(0.685470581, 8, 10, 1, 3), 1.9999999999631426],
  [() => statistical.BETA.INV(1e-10, 8, 10), 0.01617511612078149],
  [() => statistical.BETA.INV(0.999999, 8, 1), 0.9999998749999454],
  [() => statistical.BETA.INV(0.5, 0.1, 0.1), 0.5],
  [() => statistical.BINOM.DIST(6, 10, 0.5, false), 0.205078125],
  [() => statistical.BINOM.DIST(500, 1000, 0.5, true), 0.5126125090891804],
  [() => statistical.BINOM.DIST(700, 2000, 0.4, false), 4.7366104564950793e-7],
  [() => statistical.BINOM.DIST(700, 2000, 0.4, true), 0.000002371628584995946],
  [() => statistical.BINOM.DIST(0, 10, 0, false), 1],
  [() => statistical.BINOM.DIST(11, 10, 0.5, false), error.num],
  [() => statistical.BINOM.DIST.RANGE(60, 0.75, 48), 0.0839749674290475],
  [() => statistical.BINOM.DIST.RANGE(60, 0.75, 45, 50), 0.5236297934718872],
  [() => statistical.BINOM.DIST.RANGE(2000, 0.75, 1450, 1500), 0.503702654455159],
  [() => statistical.BINOM.DIST.RANGE(5000, 0.5, 1000, 2500), 0.50564161374774],
  [() => statistical.BINOM.INV(6, 0.5, 0.75), 4],
  [() => statistical.BINOM.INV(6, 0.5, 0.34375), 2],
  [() => statistical.BINOM.INV(2000, 0.5, 0.75), 1015],
  [() => compatibility.CRITBINOM(6, 0.5, 0.75), 4],
  [() => statistical.NEGBINOM.DIST(10, 5, 0.25, true), 0.3135140584781766],
  [() => statistical.NEGBINOM.DIST(10, 5, 0.25, false), 0.05504866037517786],
  [() => statistical.NEGBINOM.DIST(700, 500, 0.4, false), 0.004874134529730573],
  [() => statistical.HYPGEOM.DIST(1, 4, 8, 20, true), 0.46542827657378744],
  [() => statistical.HYPGEOM.DIST(3, 4, 8, 20, true), 0.9855521155830753],
  [() => statistical.HYPGEOM.DIST(4, 4, 8, 20, true), 1],
  [() => statistical.HYPGEOM.DIST(1, 4, 8, 20, false), 0.3632610939112487],
  [() => statistical.HYPGEOM.DIST(50, 400, 800, 4000, false), 0.00001108687024415033],
  [() => statistical.HYPGEOM.DIST(90, 400, 800, 4000, true), 0.9153828393852355],
  [() => statistical.HYPGEOM.DIST(4, 8, 10, 14, true), 0.06993006993006994],
  [() => statistical.HYPGEOM.DIST(3, 8, 10, 14, true), error.num],
  [() => compatibility.HYPGEOMDIST(1, 4, 8, 20), 0.3632610939112487],
  [() => statistical.POISSON.DIST(2, 5, true), 0.12465201948308113],
  [() => statistical.POISSON.DIST(200, 180, false), 0.009651740527381398],
  [() => statistical.POISSON.DIST(200, 180, true), 0.9347937055432218],
  [() => statistical.POISSON.DIST(2.9, 5, false), 0.08422433748856833],
  [() => statistical.POISSON.DIST(0, 0, true), 1],
  [() => statistical.POISSON.DIST(1000, 1000, true), 0.508409367168506],
  [() => statistical.EXPON.DIST(0.2, 10, true), 0.8646647167633873],
  [() => statistical.EXPON.DIST(1e-12, 1, true), 9.999999999995e-13],
  [() => statistical.WEIBULL.DIST(105, 20, 100, true), 0.9295813900692768],
  [() => statistical.WEIBULL.DIST(105, 20, 100, false), 0.03558886402450438],
  [() => statistical.LOGNORM.DIST(4, 3.5, 1.2, true), 0.03908355570680047],
  [() => statistical.LOGNORM.DIST(4, 3.5, 1.2, false), 0.017617596681819225],
  [() => statistical.LOGNORM.INV(0.039084, 3.5, 1.2), 4.000025218680635],
  [() => statistical.CONFIDENCE.NORM(0.05, 2.5, 50), 0.692951912174839],
  [() => statistical.CONFIDENCE.T(0.05, 1, 50), 0.2841968554957299],
  [() => statistical.Z.TEST([3, 6, 7, 8, 6, 5, 4, 2, 1, 9], 4), 0.09057419685136377],
  [() => compatibility.BETADIST(1.5, 8, 10, 1, 3), 0.04023678018711507]
]

describe('Distributions', () => {
  it('agree with the reference values in the tails and for large parameters', () => {
    for (const [call, expected] of REFERENCE) {
      const value = call()

      if (expected instanceof Error || expected === 0) {
        expect(value === 0 ? 0 : value, String(call)).to.equal(expected)
      } else {
        expect(value / expected, String(call)).to.approximately(1, 1e-11)
      }
    }
  })

  it('evaluate large parameters without counting through them', () => {
    const started = Date.now()
    expect(statistical.BINOM.INV(1e9, 0.5, 0.75)).to.equal(500010665)
    expect(statistical.POISSON.DIST(1e9, 1e9, true)).to.approximately(0.500008410441739, 1e-12)
    expect(statistical.HYPGEOM.DIST(2.5e8, 1e9, 1e9, 4e9, true)).to.approximately(0.50001822262, 1e-10)
    expect(statistical.GAMMA.DIST(1e9, 1e9, 1, true)).to.approximately(0.50000420522087, 1e-12)
    expect(statistical.CHISQ.INV(0.5, 1e9)).to.approximately(999999999.3333333, 1e-4)
    expect(Date.now() - started).to.be.below(5000)
  })

  it('pass on the error they are given and refuse missing arguments', () => {
    expect(statistical.NORM.DIST(error.div0, 0, 1, true)).to.equal(error.div0)
    expect(statistical.POISSON.DIST(2, error.ref, true)).to.equal(error.ref)
    expect(statistical.NORM.DIST(1, 2, 3)).to.equal(error.na)
    expect(statistical.NORM.S.DIST(1, 'x')).to.equal(error.value)
  })

  it('compatibility names stand for the right-tailed, two-tailed and cumulative forms', () => {
    expect(compatibility.CHIDIST(18.307, 10)).to.approximately(0.0500005890913981, 1e-12)
    expect(compatibility.CHIINV(0.050001, 10)).to.approximately(18.306973456961057, 1e-9)
    expect(compatibility.FDIST(15.2068649, 6, 4)).to.approximately(0.009999999952464601, 1e-12)
    expect(compatibility.FINV(0.01, 6, 4)).to.approximately(15.20686486115753, 1e-9)
    expect(compatibility.TINV(0.546449, 60)).to.approximately(0.606533075825755, 1e-12)
    expect(compatibility.TDIST(1.959999998, 60, 2)).to.approximately(0.054644929975920874, 1e-12)
    expect(compatibility.TDIST(1.959999998, 60, 1)).to.approximately(0.054644929975920874 / 2, 1e-12)
    expect(compatibility.TDIST(-1, 60, 1)).to.equal(error.num)
    expect(compatibility.TDIST(1, 60, 3)).to.equal(error.num)
    expect(compatibility.TDIST(1, 60)).to.equal(error.na)
    expect(compatibility.LOGNORMDIST(4, 3.5, 1.2)).to.approximately(0.03908355570680047, 1e-12)
    expect(compatibility.NEGBINOMDIST(10, 5, 0.25)).to.approximately(0.05504866037517786, 1e-12)
    expect(compatibility.HYPGEOMDIST(1, 4, 8)).to.equal(error.na)
  })
})
