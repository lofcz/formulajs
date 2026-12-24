import { describe, expect, it } from '@rstest/core'

import { besselI, besselJ, besselK, besselY } from '../../src/utils/bessel.js'

// x, order, J, Y, I, K: the series, summed with 420 decimal digits
const VALUES = [
  [0.1, 5, 2.603081790964441e-9, -24461484.502303917, 2.605251929893697e-9, 38376009.99583593],
  [1.9, 2, 0.32992572769238726, -0.669878679001289, 0.6032724329434784, 0.2969092982578029],
  [9.3, 1, 0.20041392784370235, 0.169061307061415, 1371.039295167825, 0.00003904166852725515],
  [20, 10, 0.1864825580239451, -0.0438946535156584, 3540200.2090195213, 6.3162145283215796e-9],
  [24.9, 50, 8.19551544761147e-12, -895880446.9591987, 3.6259883083379017e-9, 2468625.544773105],
  [25.1, 0, 0.1082756714999493, -0.11676770763803711, 6369018573.8034935, 3.1283127143211217e-12],
  [48.5, 26, 0.014405906132273761, 0.1238422082064947, 68361723668850550, 1.3291056714590838e-19],
  [100, 99, 0.1152439253230378, -0.13355738564340544, 1.1194083719009786e22, 3.174211419933636e-25],
  [300, 3, 0.03232857767083936, -0.032818167765077164, 4.409100609587602e128, 3.7798766693627464e-132]
]

describe('Bessel functions', () => {
  it('keep 13 digits for small and large arguments and orders', () => {
    for (const [x, order, ...expected] of VALUES) {
      ;[besselJ, besselY, besselI, besselK].forEach((bessel, i) => {
        expect(Math.abs(bessel(order, x) / expected[i] - 1)).to.be.below(1e-13)
      })
    }
  })

  it('of odd orders are odd', () => {
    expect(besselJ(3, -2)).to.equal(-besselJ(3, 2))
    expect(besselI(3, -2)).to.equal(-besselI(3, 2))
    expect(besselJ(2, -2)).to.equal(besselJ(2, 2))
  })

  it('end at once for arguments and orders without a bound', () => {
    // Hankel's expansion with 80 decimal digits
    expect(besselJ(0, 1e6)).to.approximately(0.000331043013739874, 1e-15)
    expect(Math.abs(besselJ(1, 1e300))).to.be.below(1e-149)
    expect(besselI(1, 1e300)).to.equal(Infinity)
    expect(besselK(1, 1e300)).to.equal(0)
    expect(besselJ(1e12, 5)).to.equal(0)
    expect(besselY(1e12, 5)).to.equal(-Infinity)
    expect(besselI(1e12, 5)).to.equal(0)
    expect(besselK(1e12, 5)).to.equal(Infinity)
    // the recurrence is not run for this many orders
    expect(besselJ(1e9, 1e9)).to.equal(undefined)
  })
})
