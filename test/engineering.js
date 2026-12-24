import { describe, expect, it } from '@rstest/core'

import * as engineering from '../src/engineering.js'
import * as error from '../src/utils/error.js'

describe('Engineering', () => {
  it('BESSELI', () => {
    expect(engineering.BESSELI(1.5, 1)).to.approximately(0.981666, 10e-6)
    expect(engineering.BESSELI(1.5, 2)).to.approximately(0.337835, 10e-6)
    expect(engineering.BESSELI('invalid')).to.equal(error.value)
    expect(engineering.BESSELI(2.5)).to.equal(error.na)
    expect(engineering.BESSELI(undefined, 1)).to.equal(error.na)
    expect(engineering.BESSELI(2.5, 1.9)).to.equal(engineering.BESSELI(2.5, 1))
    expect(engineering.BESSELI(2.5, -1)).to.equal(error.num)
    expect(engineering.BESSELI(1000, 1)).to.equal(error.num)
  })

  it('BESSELJ', () => {
    expect(engineering.BESSELJ(1.9, 2)).to.approximately(0.329926, 10e-6)
    expect(engineering.BESSELJ('invalid')).to.equal(error.value)
    expect(engineering.BESSELJ(2.5)).to.equal(error.na)
    expect(engineering.BESSELJ(undefined, 1)).to.equal(error.na)
    expect(engineering.BESSELJ(2.5, 1.9)).to.equal(engineering.BESSELJ(2.5, 1))
    expect(engineering.BESSELJ(2.5, -1)).to.equal(error.num)
  })

  it('BESSELK', () => {
    expect(engineering.BESSELK(1.5, 1)).to.approximately(0.277388, 10e-6)
    expect(engineering.BESSELK('invalid')).to.equal(error.value)
    expect(engineering.BESSELK(2.5)).to.equal(error.na)
    expect(engineering.BESSELK(undefined, 1)).to.equal(error.na)
    expect(engineering.BESSELK(2.5, 1.9)).to.equal(engineering.BESSELK(2.5, 1))
    expect(engineering.BESSELK(2.5, -1)).to.equal(error.num)
    expect(engineering.BESSELK(0, 1)).to.equal(error.num)
  })

  it('BESSELY', () => {
    expect(engineering.BESSELY(2.5, 1)).to.approximately(0.145918, 10e-6)
    expect(engineering.BESSELY('invalid')).to.equal(error.value)
    expect(engineering.BESSELY(2.5)).to.equal(error.na)
    expect(engineering.BESSELY(undefined, 1)).to.equal(error.na)
    expect(engineering.BESSELY(2.5, 1.9)).to.equal(engineering.BESSELY(2.5, 1))
    expect(engineering.BESSELY(2.5, -1)).to.equal(error.num)
    expect(engineering.BESSELY(-1, 1)).to.equal(error.num)
  })

  it('BIN2DEC', () => {
    expect(engineering.BIN2DEC(1100100)).to.equal(100)
    expect(engineering.BIN2DEC(1111111111)).to.equal(-1)
    expect(engineering.BIN2DEC('101010')).to.equal(42)
    expect(engineering.BIN2DEC(1000000000)).to.equal(-512)
    expect(engineering.BIN2DEC(1234567890)).to.equal(error.num)
    expect(engineering.BIN2DEC('a')).to.equal(error.num)
  })

  it('BIN2HEX', () => {
    expect(engineering.BIN2HEX(11111011, 4)).to.equal('00FB')
    expect(engineering.BIN2HEX(1110)).to.equal('E')
    expect(engineering.BIN2HEX(1111111111)).to.equal('FFFFFFFFFF')
    expect(engineering.BIN2HEX('a')).to.equal(error.num)
    expect(engineering.BIN2HEX(1, 'a')).to.equal(error.value)
    expect(engineering.BIN2HEX(1, -1)).to.equal(error.num)
    expect(engineering.BIN2HEX('101010')).to.equal('2A')
    expect(engineering.BIN2HEX(111111111)).to.equal('1FF')
    expect(engineering.BIN2HEX(1000000000)).to.equal('FFFFFFFE00')
    expect(engineering.BIN2HEX('Hello World!')).to.equal(error.num)
    expect(engineering.BIN2HEX(1234567890)).to.equal(error.num)
    expect(engineering.BIN2HEX(101010101010)).to.equal(error.num)
    expect(engineering.BIN2HEX(101010, 1)).to.equal(error.num)
    expect(engineering.BIN2HEX(101010, -4)).to.equal(error.num)
    expect(engineering.BIN2HEX(101010, 'Hello World!')).to.equal(error.value)
  })

  it('BIN2OCT', () => {
    expect(engineering.BIN2OCT(1001, 3)).to.equal('011')
    expect(engineering.BIN2OCT(1100100)).to.equal('144')
    expect(engineering.BIN2OCT(1111111111)).to.equal('7777777777')
    expect(engineering.BIN2OCT('a')).to.equal(error.num)
    expect(engineering.BIN2OCT(1, 'a')).to.equal(error.value)
    expect(engineering.BIN2OCT(1, -1)).to.equal(error.num)
    expect(engineering.BIN2OCT('101010')).to.equal('52')
    expect(engineering.BIN2OCT(101010, 4.5)).to.equal('0052')
    expect(engineering.BIN2OCT('Hello World!')).to.equal(error.num)
    expect(engineering.BIN2OCT(1234567890)).to.equal(error.num)
    expect(engineering.BIN2OCT(101010101010)).to.equal(error.num)
    expect(engineering.BIN2OCT(101010, 1)).to.equal(error.num)
    expect(engineering.BIN2OCT(101010, -4)).to.equal(error.num)
    expect(engineering.BIN2OCT(101010, 'Hello World!')).to.equal(error.value)
  })

  it('BITAND', () => {
    expect(engineering.BITAND(1, 5)).to.equal(1)
    expect(engineering.BITAND(13, 25)).to.equal(9)
    expect(engineering.BITAND('a', 1)).to.equal(error.value)
    expect(engineering.BITAND(-1, 1)).to.equal(error.num)
    expect(engineering.BITAND(1.1, 1)).to.equal(error.num)
    expect(engineering.BITAND(281474976710656, 1)).to.equal(error.num)
    expect(engineering.BITAND('Hello World!', 1)).to.equal(error.value)
    expect(engineering.BITAND(2 ** 47 + 5, 2 ** 47 + 3)).to.equal(2 ** 47 + 1)
    expect(engineering.BITAND(error.na, 1)).to.equal(error.na)
  })

  it('BITLSHIFT', () => {
    expect(engineering.BITLSHIFT(4, 2)).to.equal(16)
    expect(engineering.BITLSHIFT('a', 1)).to.equal(error.value)
    expect(engineering.BITLSHIFT(-1, 1)).to.equal(error.num)
    expect(engineering.BITLSHIFT(1.1, 1)).to.equal(error.num)
    expect(engineering.BITLSHIFT(281474976710656, 1)).to.equal(error.num)
    expect(engineering.BITLSHIFT(1, 54)).to.equal(error.num)
    expect(engineering.BITLSHIFT('Hello World!', 1)).to.equal(error.value)
    expect(engineering.BITLSHIFT(1, 47)).to.equal(2 ** 47)
    expect(engineering.BITLSHIFT(1, 48)).to.equal(error.num)
    expect(engineering.BITLSHIFT(3, 31)).to.equal(3 * 2 ** 31)
    expect(engineering.BITLSHIFT(4, 2.9)).to.equal(16)
    expect(engineering.BITLSHIFT(2 ** 47, -46)).to.equal(2)
  })

  it('BITOR', () => {
    expect(engineering.BITOR(23, 10)).to.equal(31)
    expect(engineering.BITOR('a', 1)).to.equal(error.value)
    expect(engineering.BITOR(-1, 1)).to.equal(error.num)
    expect(engineering.BITOR(1.1, 1)).to.equal(error.num)
    expect(engineering.BITOR(281474976710656, 1)).to.equal(error.num)
    expect(engineering.BITOR('Hello World!', 1)).to.equal(error.value)
    expect(engineering.BITOR(2 ** 47, 2 ** 31)).to.equal(2 ** 47 + 2 ** 31)
  })

  it('BITRSHIFT', () => {
    expect(engineering.BITRSHIFT(13, 2)).to.equal(3)
    expect(engineering.BITRSHIFT('a', 1)).to.equal(error.value)
    expect(engineering.BITRSHIFT(-1, 1)).to.equal(error.num)
    expect(engineering.BITRSHIFT(1.1, 1)).to.equal(error.num)
    expect(engineering.BITRSHIFT(281474976710656, 1)).to.equal(error.num)
    expect(engineering.BITRSHIFT(1, 54)).to.equal(error.num)
    expect(engineering.BITLSHIFT(0, 0)).to.equal(0)
    expect(engineering.BITLSHIFT(1.5, 1)).to.equal(error.num)
    expect(engineering.BITLSHIFT('Hello World!', 1)).to.equal(error.value)
    expect(engineering.BITRSHIFT(2 ** 47, 40)).to.equal(128)
    expect(engineering.BITRSHIFT(1, 53)).to.equal(0)
    expect(engineering.BITRSHIFT(1, -40)).to.equal(2 ** 40)
  })

  it('BITXOR', () => {
    expect(engineering.BITXOR(5, 3)).to.equal(6)
    expect(engineering.BITXOR('a', 1)).to.equal(error.value)
    expect(engineering.BITXOR(-1, 1)).to.equal(error.num)
    expect(engineering.BITXOR(1.1, 1)).to.equal(error.num)
    expect(engineering.BITXOR(281474976710656, 1)).to.equal(error.num)
    expect(engineering.BITXOR('Hello World!', 1)).to.equal(error.value)
    expect(engineering.BITXOR(2 ** 48 - 1, 2 ** 31)).to.equal(2 ** 48 - 1 - 2 ** 31)
  })

  it('COMPLEX', () => {
    expect(engineering.COMPLEX(3, 4)).to.equal('3+4i')
    expect(engineering.COMPLEX(3, 4, 'j')).to.equal('3+4j')
    expect(engineering.COMPLEX(0, 1)).to.equal('i')
    expect(engineering.COMPLEX(0, -1)).to.equal('-i')
    expect(engineering.COMPLEX(3, -1, 'j')).to.equal('3-j')
    expect(engineering.COMPLEX(1, 0)).to.equal('1')
    expect(engineering.COMPLEX(0, 0)).to.equal('0')
    expect(engineering.COMPLEX('a', 1)).to.equal(error.value)
    expect(engineering.COMPLEX(1, 1, 'k')).to.equal(error.value)
    expect(engineering.COMPLEX(1e-10, 9e307)).to.equal('0.0000000001+9E+307i')
    expect(engineering.COMPLEX(0.1 + 0.2, 1 / 3)).to.equal('0.3+0.333333333333333i')
    expect(engineering.COMPLEX(3, 4, '')).to.equal('3+4i')
    expect(engineering.COMPLEX(3, 4, null)).to.equal('3+4i')
    expect(engineering.COMPLEX(3, null)).to.equal('3')
    expect(engineering.COMPLEX(3, 4, 'I')).to.equal(error.value)
    expect(engineering.COMPLEX(true, 4)).to.equal(error.value)
    expect(engineering.COMPLEX(3, 'x')).to.equal(error.value)
    expect(engineering.COMPLEX(undefined, 4)).to.equal(error.na)
    // Excel reads the suffix first
    expect(engineering.COMPLEX(error.na, 4, 'x')).to.equal(error.value)
    expect(engineering.COMPLEX(error.na, error.div0)).to.equal(error.na)
  })

  it('CONVERT', () => {
    expect(engineering.CONVERT(1, 'lbm', 'kg')).to.approximately(0.45359237, 1e-9)
    // expect(engineering.CONVERT(68, 'F', 'C')).to.equal(20);
    expect(engineering.CONVERT(2.5, 'ft', 'sec')).to.equal(error.na)
    expect(engineering.CONVERT(engineering.CONVERT(100, 'ft', 'm'), 'ft', 'm')).to.approximately(9.290304, 1e-9)
    expect(engineering.CONVERT('a', 1)).to.equal(error.value)
    expect(engineering.CONVERT(1, 'invalid', 'invalid')).to.equal(error.na)
    expect(engineering.CONVERT(1, 'da', 'invalid')).to.equal(error.na)
    expect(engineering.CONVERT(1, 'ki', 'invalid')).to.equal(error.na)
    expect(engineering.CONVERT(1, 'invalid', 'da')).to.equal(error.na)
    expect(engineering.CONVERT(1, 'invalid', 'ki')).to.equal(error.na)

    expect(engineering.CONVERT(2, 'mi', 'yd')).to.equal(3520)
    expect(engineering.CONVERT(2, 'nm', 'mm')).to.approximately(0.000002, 1e-9)
    expect(engineering.CONVERT(2, 'kg', 'lbm')).to.approximately(4.409245243697551, 1e-9)
    expect(engineering.CONVERT(2, 'g', 'lbm')).to.approximately(0.004409245243697552, 1e-9)
    expect(engineering.CONVERT(2, 'mg', 'lbm')).to.approximately(0.000004409245243697551, 1e-9)
    expect(engineering.CONVERT(3583, 'byte', 'kbyte')).to.approximately(3.583, 1e-9)
    expect(engineering.CONVERT(3583, 'byte', 'bit')).to.equal(28664)
    expect(engineering.CONVERT(64, 'kibyte', 'bit')).to.equal(524288)
    expect(engineering.CONVERT('Lots of', 'mi', 'yard')).to.equal(error.value)
    expect(engineering.CONVERT(1, 'mi', 'yard')).to.equal(error.na)
    expect(engineering.CONVERT(2000, 'l', 'm3')).to.equal(2)
    expect(engineering.CONVERT(2000, 'l', 'm^3')).to.equal(2)
    expect(engineering.CONVERT('x', error.na, 'ft')).to.equal(error.value)
    expect(engineering.CONVERT(1, 'x', true)).to.equal(error.value)
    expect(engineering.CONVERT(undefined, 'lbm', error.div0)).to.equal(error.na)
  })

  it('DEC2BIN', () => {
    expect(engineering.DEC2BIN(9)).to.equal('1001')
    expect(engineering.DEC2BIN(9, 4)).to.equal('1001')
    expect(engineering.DEC2BIN(-100)).to.equal('1110011100')
    expect(engineering.DEC2BIN('a')).to.equal(error.value)
    expect(engineering.DEC2BIN(512)).to.equal(error.num)
    expect(engineering.DEC2BIN(1, 'a')).to.equal(error.value)
    expect(engineering.DEC2BIN(1, -1)).to.equal(error.num)
  })

  it('DEC2HEX', () => {
    expect(engineering.DEC2HEX(100, 4)).to.equal('0064')
    expect(engineering.DEC2HEX(-54)).to.equal('FFFFFFFFCA')
    expect(engineering.DEC2HEX(28)).to.equal('1C')
    expect(engineering.DEC2HEX(549755813888)).to.equal(error.num)
    expect(engineering.DEC2HEX(64, 1)).to.equal(error.num)
    expect(engineering.DEC2HEX('a')).to.equal(error.value)
    expect(engineering.DEC2HEX(1, 'a')).to.equal(error.value)
    expect(engineering.DEC2HEX(1, -1)).to.equal(error.num)
    // Excel reads the second argument first
    expect(engineering.DEC2HEX(error.na, 'a')).to.equal(error.value)
    expect(engineering.DEC2HEX(error.na, 11)).to.equal(error.num)
    expect(engineering.DEC2HEX(error.na, 10)).to.equal(error.na)
    expect(engineering.DEC2HEX(undefined, 'a')).to.equal(error.value)
    expect(engineering.DEC2HEX(undefined, 5)).to.equal(error.na)
  })

  it('DEC2OCT', () => {
    expect(engineering.DEC2OCT(58)).to.equal('72')
    expect(engineering.DEC2OCT(58, 3)).to.equal('072')
    expect(engineering.DEC2OCT(-100)).to.equal('7777777634')
    expect(engineering.DEC2OCT('a')).to.equal(error.value)
    expect(engineering.DEC2OCT(549755813888)).to.equal(error.num)
    expect(engineering.DEC2OCT(1, 'a')).to.equal(error.value)
    expect(engineering.DEC2OCT(1, -1)).to.equal(error.num)
  })

  it('DELTA', () => {
    expect(engineering.DELTA(5, 4)).to.equal(0)
    expect(engineering.DELTA(5, 5)).to.equal(1)
    expect(engineering.DELTA(0.5, 0)).to.equal(0)
    expect(engineering.DELTA('a')).to.equal(error.value)
    expect(engineering.DELTA(5, true)).to.equal(error.value)
    expect(engineering.DELTA(undefined, 4)).to.equal(error.na)
    // Excel reads the second number first
    expect(engineering.DELTA(error.na, error.div0)).to.equal(error.div0)
  })

  // TODO: find cases where upper_bound is used
  it('ERF', () => {
    expect(engineering.ERF(0.745)).to.approximately(0.7079289200957377, 1e-9)
    expect(engineering.ERF(1)).to.approximately(0.8427007929497149, 1e-9)
    expect(engineering.ERF('a')).to.equal(error.value)
    expect(engineering.ERF(0, undefined)).to.equal(error.na)
    expect(engineering.ERF('x', error.na)).to.equal(error.value)
  })

  it('ERFC', () => {
    expect(engineering.ERFC(1)).to.approximately(0.1572992070502851, 1e-9)
    expect(engineering.ERFC('a')).to.equal(error.value)
  })

  it('GESTEP', () => {
    expect(engineering.GESTEP(5, 4)).to.equal(1)
    expect(engineering.GESTEP(5, 5)).to.equal(1)
    expect(engineering.GESTEP(-4, -5)).to.equal(1)
    expect(engineering.GESTEP(-1)).to.equal(0)
    expect(engineering.GESTEP('a')).to.equal(error.value)
    expect(engineering.GESTEP(5, 'x')).to.equal(error.value)
    expect(engineering.GESTEP(5, true)).to.equal(error.value)
    expect(engineering.GESTEP(undefined, 4)).to.equal(error.na)
    // Excel reads the step first
    expect(engineering.GESTEP(undefined, 'x')).to.equal(error.value)
    expect(engineering.GESTEP(error.na, error.div0)).to.equal(error.div0)
  })

  it('HEX2BIN', () => {
    expect(engineering.HEX2BIN('F', 8)).to.equal('00001111')
    expect(engineering.HEX2BIN('B7')).to.equal('10110111')
    expect(engineering.HEX2BIN('FFFFFFFFFF')).to.equal('1111111111')
    expect(engineering.HEX2BIN('z')).to.equal(error.num)
    expect(engineering.HEX2BIN('200')).to.equal(error.num)
    expect(engineering.HEX2BIN(1, 'a')).to.equal(error.value)
    expect(engineering.HEX2BIN(1, -1)).to.equal(error.num)
  })

  it('HEX2DEC', () => {
    expect(engineering.HEX2DEC('A5')).to.equal(165)
    expect(engineering.HEX2DEC('FFFFFFFF5B')).to.equal(-165)
    expect(engineering.HEX2DEC('3DA408B9')).to.equal(1034160313)
    expect(engineering.HEX2DEC('z')).to.equal(error.num)
  })

  it('HEX2OCT', () => {
    expect(engineering.HEX2OCT('F', 3)).to.equal('017')
    expect(engineering.HEX2OCT('3B4E')).to.equal('35516')
    expect(engineering.HEX2OCT('FFFFFFFF00')).to.equal('7777777400')
    expect(engineering.HEX2OCT('z')).to.equal(error.num)
    expect(engineering.HEX2OCT('FFDFFFFFFF')).to.equal(error.num)
    expect(engineering.HEX2OCT(1, 'a')).to.equal(error.value)
    expect(engineering.HEX2OCT(1, -1)).to.equal(error.num)
  })

  it('IMABS', () => {
    expect(engineering.IMABS('5+12i')).to.equal(13)
    expect(engineering.IMABS('a')).to.equal(error.num)
    expect(engineering.IMABS('3e200+4e200i')).to.approximately(5e200, 1e186)
    expect(engineering.IMABS('')).to.equal(error.num)
    expect(engineering.IMABS(null)).to.equal(0)
    expect(engineering.IMABS(error.ref)).to.equal(error.ref)
    expect(engineering.IMABS(undefined)).to.equal(error.na)
  })

  it('IMAGINARY', () => {
    expect(engineering.IMAGINARY('1e-3-2i')).to.equal(-2)
    expect(engineering.IMAGINARY('1e+5+2i')).to.equal(2)
    expect(engineering.IMAGINARY('3-1.5E-7i')).to.equal(-1.5e-7)
    expect(engineering.IMAGINARY('3+4i')).to.equal(4)
    expect(engineering.IMAGINARY('i')).to.equal(1)
    expect(engineering.IMAGINARY('+i')).to.equal(1)
    expect(engineering.IMAGINARY('-j')).to.equal(-1)
    expect(engineering.IMAGINARY('0-j')).to.equal(-1)
    expect(engineering.IMAGINARY('4')).to.equal(0)
    expect(engineering.IMAGINARY(4)).to.equal(0)
    expect(engineering.IMAGINARY(0)).to.equal(0)
    expect(engineering.IMAGINARY('1+k')).to.equal(error.num)
  })

  it('IMARGUMENT', () => {
    expect(engineering.IMARGUMENT('3+4i')).to.approximately(0.9272952180016122, 1e-9)
    expect(engineering.IMARGUMENT('a')).to.equal(error.num)
    expect(engineering.IMARGUMENT(0)).to.equal(error.div0)
    expect(engineering.IMARGUMENT('2i')).to.equal(Math.PI / 2)
    expect(engineering.IMARGUMENT('-2i')).to.equal(-Math.PI / 2)
    expect(engineering.IMARGUMENT('2')).to.equal(0)
    expect(engineering.IMARGUMENT('-2')).to.equal(Math.PI)
    expect(engineering.IMARGUMENT('-1+2i')).to.approximately(2.0344439357957027, 1e-9)
    expect(engineering.IMARGUMENT('-1-2i')).to.approximately(-2.0344439357957027, 1e-9)
  })

  it('IMCONJUGATE', () => {
    expect(engineering.IMCONJUGATE('3+4i')).to.equal('3-4i')
    expect(engineering.IMCONJUGATE('a')).to.equal(error.num)
  })

  it('IMCOS', () => {
    const im = engineering.IMCOS('1+i')
    expect(engineering.IMREAL(im)).to.approximately(0.8337300251311491, 1e-9)
    expect(engineering.IMAGINARY(im)).to.approximately(-0.9888977057628651, 1e-9)
    expect(engineering.IMCOS('a')).to.equal(error.num)
    expect(engineering.IMCOS(true)).to.equal(error.value)
  })

  it('IMCOSH', () => {
    const im = engineering.IMCOSH('4+3i')
    expect(engineering.IMREAL(im)).to.approximately(-27.034945603074224, 1e-9)
    expect(engineering.IMAGINARY(im)).to.approximately(3.851153334811777, 1e-9)
    expect(engineering.IMCOSH('a')).to.equal(error.num)
    expect(engineering.IMCOSH(true)).to.equal(error.value)
  })

  it('IMCOT', () => {
    const im = engineering.IMCOT('4+3i')
    expect(engineering.IMREAL(im)).to.approximately(0.0049011823943044056, 1e-9)
    expect(engineering.IMAGINARY(im)).to.approximately(-0.9992669278059017, 1e-9)
    expect(engineering.IMCOT('a')).to.equal(error.num)
    expect(engineering.IMCOT(true)).to.equal(error.value)
  })

  it('IMCSC', () => {
    expect(engineering.IMCSC('1+i')).to.equal('0.621518017170428-0.303931001628426i')
    expect(engineering.IMCSC(true)).to.equal(error.value)
    expect(engineering.IMCSC(false)).to.equal(error.value)
    expect(engineering.IMCSC('Hello World!')).to.equal(error.num)
  })

  it('IMCSC', () => {
    expect(engineering.IMCSCH('1+i')).to.equal('0.303931001628426-0.621518017170428i')
    expect(engineering.IMCSCH(true)).to.equal(error.value)
    expect(engineering.IMCSCH(false)).to.equal(error.value)
    expect(engineering.IMCSCH('Hello World!')).to.equal(error.num)
  })

  it('IMDIV', () => {
    expect(engineering.IMDIV('-238+240i', '10+24i')).to.equal('5+12i')
    expect(engineering.IMDIV('a', 'i')).to.equal(error.num)
    expect(engineering.IMDIV('i', '0')).to.equal(error.num)
    expect(engineering.IMDIV('j', '1')).to.equal('j')
    expect(engineering.IMDIV('1', 'j')).to.equal('-j')
    expect(engineering.IMDIV('1e200+1e200i', '1e200+1e200i')).to.equal('1')
    expect(engineering.IMDIV('i', 'j')).to.equal(error.value)
  })

  it('IMEXP', () => {
    const im = engineering.IMEXP('1+i')
    expect(engineering.IMREAL(im)).to.approximately(1.4686939399158851, 1e-9)
    expect(engineering.IMAGINARY(im)).to.approximately(2.2873552871788423, 1e-9)
    expect(engineering.IMEXP('a')).to.equal(error.num)
  })

  it('IMLN', () => {
    expect(engineering.IMREAL(engineering.IMLN('-2'))).to.approximately(0.6931471805599453, 1e-9)
    expect(engineering.IMAGINARY(engineering.IMLN('-2'))).to.approximately(3.141592653589793, 1e-9)
    const im = engineering.IMLN('3+4i')
    expect(engineering.IMREAL(im)).to.approximately(1.6094379124341003, 1e-9)
    expect(engineering.IMAGINARY(im)).to.approximately(0.9272952180016122, 1e-9)
    expect(engineering.IMLN('a')).to.equal(error.num)
    expect(engineering.IMLN('0')).to.equal(error.num)
    expect(engineering.IMREAL(engineering.IMLN('1e200+1e200i'))).to.approximately(460.8635921890891, 1e-12)
  })

  it('IMLOG10', () => {
    expect(engineering.IMREAL(engineering.IMLOG10('-2'))).to.approximately(0.3010299956639812, 1e-9)
    expect(engineering.IMAGINARY(engineering.IMLOG10('-2'))).to.approximately(1.3643763538418412, 1e-9)
    const im = engineering.IMLOG10('3+4i')
    expect(engineering.IMREAL(im)).to.approximately(0.6989700043360187, 1e-9)
    expect(engineering.IMAGINARY(im)).to.approximately(0.4027191962733731, 1e-9)
    expect(engineering.IMLOG10('a')).to.equal(error.num)
  })

  it('IMLOG2', () => {
    expect(engineering.IMREAL(engineering.IMLOG2('-2'))).to.approximately(1, 1e-9)
    expect(engineering.IMAGINARY(engineering.IMLOG2('-2'))).to.approximately(4.532360141827194, 1e-9)
    const im = engineering.IMLOG2('3+4i')
    expect(engineering.IMREAL(im)).to.approximately(2.321928094887362, 1e-9)
    expect(engineering.IMAGINARY(im)).to.approximately(1.3378042124509761, 1e-9)
    expect(engineering.IMLOG2('a')).to.equal(error.num)
  })

  it('IMPOWER', () => {
    const im = engineering.IMPOWER('2+3i', 3)
    expect(engineering.IMREAL(im)).to.approximately(-45.99999999999999, 1e-9)
    expect(engineering.IMAGINARY(im)).to.approximately(9.000000000000007, 1e-9)
    expect(engineering.IMPOWER('2+3i', 'a')).to.equal(error.value)
    expect(engineering.IMPOWER('a', 1)).to.equal(error.num)
    expect(engineering.IMPOWER('2+3i', 3)).to.equal('-46+9i')
    expect(engineering.IMPOWER('1+i', -2)).to.equal('-0.5i')
    expect(engineering.IMPOWER('0', 2)).to.equal('0')
    expect(engineering.IMPOWER('0', 0)).to.equal(error.num)
  })

  it('IMPRODUCT', () => {
    expect(engineering.IMPRODUCT('3+4i', '5-3i')).to.equal('27+11i')
    expect(engineering.IMPRODUCT('3+4i', 3)).to.equal('9+12i')
    expect(engineering.IMPRODUCT('1+2i', '30+0i')).to.equal('30+60i')
    expect(engineering.IMPRODUCT('a', '1')).to.equal(error.num)
    expect(engineering.IMPRODUCT()).to.equal(error.value)
    expect(engineering.IMPRODUCT([[1, 2, 3]], ['10', '20'])).to.equal('1200')
    expect(engineering.IMPRODUCT('2', undefined, '3')).to.equal('6')
    expect(engineering.IMPRODUCT('2', null, '3')).to.equal('0')
    expect(engineering.IMPRODUCT('j', 'j')).to.equal('-1')
  })

  it('IMREAL', () => {
    expect(engineering.IMREAL('1.2246467991473532e-16+2i')).to.equal(1.2246467991473532e-16)
    expect(engineering.IMREAL('1e-3-2i')).to.equal(0.001)
    expect(engineering.IMREAL('1e+5+2i')).to.equal(100000)
    expect(engineering.IMREAL('6-9i')).to.equal(6)
    expect(engineering.IMREAL('i')).to.equal(0)
    expect(engineering.IMREAL('+i')).to.equal(0)
    expect(engineering.IMREAL('-j')).to.equal(0)
    expect(engineering.IMREAL('0-j')).to.equal(0)
    expect(engineering.IMREAL('4')).to.equal(4)
    expect(engineering.IMREAL(4)).to.equal(4)
    expect(engineering.IMREAL(0)).to.equal(0)
    expect(engineering.IMREAL('1+k')).to.equal(error.num)
    expect(engineering.IMREAL('+1+j')).to.equal(1)
    expect(engineering.IMREAL('-1+j')).to.equal(-1)
    expect(engineering.IMREAL('4j')).to.equal(0)
    for (const text of ['3+4', '3+4I', '3 + 4i', '3+4ij', '3++4i', '+', 'e5', '0x1F']) {
      expect(engineering.IMREAL(text)).to.equal(error.num)
    }
    expect(engineering.IMREAL('.5E+3-1.e-2i')).to.equal(500)
  })

  it('IMSEC', () => {
    const im = engineering.IMSEC('4+3i')
    expect(engineering.IMREAL(im)).to.approximately(-0.06529402785794704, 1e-9)
    expect(engineering.IMAGINARY(im)).to.approximately(-0.07522496030277322, 1e-9)
    expect(engineering.IMSEC(true)).to.equal(error.value)
    expect(engineering.IMSEC('a')).to.equal(error.num)
  })

  it('IMSECH', () => {
    const im = engineering.IMSECH('4+3i')
    expect(engineering.IMREAL(im)).to.approximately(-0.03625349691586887, 1e-9)
    expect(engineering.IMAGINARY(im)).to.approximately(-0.005164344607753179, 1e-9)
    expect(engineering.IMSECH(true)).to.equal(error.value)
    expect(engineering.IMSECH('a')).to.equal(error.num)
  })

  it('IMSIN', () => {
    const im = engineering.IMSIN('4+3i')
    expect(engineering.IMREAL(im)).to.approximately(-7.61923172032141, 1e-9)
    expect(engineering.IMAGINARY(im)).to.approximately(-6.5481200409110025, 1e-9)
    expect(engineering.IMSIN('a')).to.equal(error.num)
    expect(engineering.IMSIN(true)).to.equal(error.value)
  })

  it('IMSINH', () => {
    const im = engineering.IMSINH('4+3i')
    expect(engineering.IMREAL(im)).to.approximately(-27.016813258003932, 1e-9)
    expect(engineering.IMAGINARY(im)).to.approximately(3.853738037919377, 1e-9)
    expect(engineering.IMSINH('a')).to.equal(error.num)
    expect(engineering.IMSINH(true)).to.equal(error.value)
  })

  it('IMSQRT', () => {
    expect(engineering.IMREAL(engineering.IMSQRT('-4'))).to.approximately(0, 1e-9)
    expect(engineering.IMAGINARY(engineering.IMSQRT('-4'))).to.approximately(2, 1e-9)
    const im = engineering.IMSQRT('1+i')
    expect(engineering.IMREAL(im)).to.approximately(1.0986841134678098, 1e-9)
    expect(engineering.IMAGINARY(im)).to.approximately(0.45508986056222733, 1e-9)
    expect(engineering.IMSQRT('a')).to.equal(error.num)
    expect(engineering.IMSQRT('-4')).to.equal('2i')
    expect(engineering.IMSQRT('0')).to.equal('0')
    expect(engineering.IMSQRT('3-4j')).to.equal('2-j')
  })

  it('IMSUB', () => {
    expect(engineering.IMSUB('13+4j', '5+3j')).to.equal('8+j')
    expect(engineering.IMSUB('13', '5+3j')).to.equal('8-3j')
    expect(engineering.IMSUB('a', '5+3i')).to.equal(error.num)
  })

  it('IMSUM', () => {
    expect(engineering.IMSUM('3+6i', '5-2i')).to.equal('8+4i')
    expect(engineering.IMSUM('3+4i', '5-3i')).to.equal('8+i')
    expect(engineering.IMSUM('25+100i', '33-2i', 100, '5i', 1, 2, 3, 1000, '1000i')).to.equal('1164+1103i')
    expect(engineering.IMSUM('a', '5+3i')).to.equal(error.num)
    expect(engineering.IMSUM(1, 2, 3)).to.equal('6')
    expect(engineering.IMSUM(1, '2i', 3)).to.equal('4+2i')
    expect(engineering.IMSUM()).to.equal(error.value)
    expect(
      engineering.IMSUM([
        [1, null],
        ['2i', 3]
      ])
    ).to.equal('4+2i')
    expect(engineering.IMSUM('1', undefined, '2')).to.equal('3')
    expect(engineering.IMSUM(undefined, '1')).to.equal(error.na)
    expect(engineering.IMSUM(['', 1])).to.equal(error.num)
    expect(engineering.IMSUM('1+i', ['1+j'])).to.equal(error.value)
    expect(engineering.IMSUM('1+j', '1+j')).to.equal('2+2j')
  })

  it('IMTAN', () => {
    const im = engineering.IMTAN('4+3i')
    expect(engineering.IMREAL(im)).to.approximately(0.004908258067495992, 1e-9)
    expect(engineering.IMAGINARY(im)).to.approximately(1.000709536067233, 1e-9)
    expect(engineering.IMTAN('a')).to.equal(error.num)
    expect(engineering.IMTAN(true)).to.equal(error.value)
    expect(engineering.IMTAN('1+800i')).to.equal('i')
    expect(engineering.IMCOT('0')).to.equal(error.num)
  })

  it('OCT2BIN', () => {
    expect(engineering.OCT2BIN('3')).to.equal('11')
    expect(engineering.OCT2BIN('3', 3)).to.equal('011')
    expect(engineering.OCT2BIN('7777777000')).to.equal('1000000000')
    expect(engineering.OCT2BIN('a')).to.equal(error.num)
    expect(engineering.OCT2BIN('1000')).to.equal(error.num)
    expect(engineering.OCT2BIN('1', 'a')).to.equal(error.value)
    expect(engineering.OCT2BIN('1', -1)).to.equal(error.num)
  })

  it('OCT2DEC', () => {
    expect(engineering.OCT2DEC('54')).to.equal(44)
    expect(engineering.OCT2DEC('7777777533')).to.equal(-165)
    expect(engineering.OCT2DEC('a')).to.equal(error.num)
  })

  it('OCT2HEX', () => {
    expect(engineering.OCT2HEX('100')).to.equal('40')
    expect(engineering.OCT2HEX('100', 4)).to.equal('0040')
    expect(engineering.OCT2HEX('7777777533', 3)).to.equal('FFFFFFFF5B')
    expect(engineering.OCT2HEX('a')).to.equal(error.num)
    expect(engineering.OCT2HEX('4000000000')).to.equal('FFE0000000')
    expect(engineering.OCT2HEX('1', 'a')).to.equal(error.value)
    expect(engineering.OCT2HEX('1', -1)).to.equal(error.num)
  })

  // Results of Excel 16
  it('conversions refuse logical values and empty texts, and take an empty cell for 0', () => {
    expect(engineering.DEC2BIN(true)).to.equal(error.value)
    expect(engineering.DEC2BIN('')).to.equal(error.value)
    expect(engineering.DEC2HEX(255, '')).to.equal(error.value)
    expect(engineering.HEX2BIN('FF', true)).to.equal(error.value)
    expect(engineering.ERF(true)).to.equal(error.value)
    expect(engineering.ERF(1, '')).to.equal(error.value)
    expect(engineering.ERFC('')).to.equal(error.value)
    expect(engineering.CONVERT(true, 'm', 'ft')).to.equal(error.value)
    expect(engineering.CONVERT(1, true, 'ft')).to.equal(error.value)
    expect(engineering.DEC2BIN(10, null)).to.equal(error.num)
    expect(engineering.ERF(1, null)).to.approximately(-0.8427007929497149, 1e-14)
    expect(engineering.BIN2DEC(' ')).to.equal(error.num)
    expect(engineering.BIN2DEC('')).to.equal(0)
    expect(engineering.BIN2DEC(null)).to.equal(0)
    expect(engineering.DEC2HEX(error.ref)).to.equal(error.ref)
    expect(engineering.CONVERT(1, 'm')).to.equal(error.na)
  })

  it('ERF and ERFC keep all digits and both limits', () => {
    expect(engineering.ERFC(1.6) / 0.023651616655355992).to.approximately(1, 1e-13)
    expect(engineering.ERFC(10) / 2.088487583762545e-45).to.approximately(1, 1e-13)
    expect(engineering.ERF(1, 2)).to.approximately(0.995322265018953 - 0.842700792949715, 1e-14)
    expect(engineering.ERF.PRECISE(1)).to.approximately(0.842700792949715, 1e-14)
    expect(engineering.ERFC.PRECISE(-1)).to.approximately(1.842700792949715, 1e-14)
  })

  it('CONVERT knows the units and prefixes of Excel', () => {
    // the examples of Microsoft's documentation
    expect(engineering.CONVERT(1, 'lbm', 'kg')).to.approximately(0.45359237, 1e-12)
    expect(engineering.CONVERT(68, 'F', 'C')).to.approximately(20, 1e-12)
    expect(engineering.CONVERT(2.5, 'ft', 'sec')).to.equal(error.na)
    expect(engineering.CONVERT(engineering.CONVERT(100, 'ft', 'm'), 'ft', 'm')).to.approximately(9.290304, 1e-12)
    expect(engineering.CONVERT(1, 'km2', 'm2')).to.equal(1000000)
    expect(engineering.CONVERT(1, 'Yibyte', 'bit')).to.approximately(2 ** 83, 2 ** 40)
    expect(engineering.CONVERT(1, 'dam', 'm')).to.equal(10)
    expect(engineering.CONVERT(1, 'kft', 'm')).to.equal(error.na)
    expect(engineering.CONVERT(-40, 'C', 'F')).to.approximately(-40, 1e-12)
  })

  it('a complex number beyond the range of numbers is #NUM!', () => {
    expect(engineering.IMREAL('9'.repeat(400))).to.equal(error.num)
    expect(engineering.IMAGINARY('1+1e400i')).to.equal(error.num)
  })
})
