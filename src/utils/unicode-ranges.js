// Character properties that PCRE2 knows and the RegExp of JavaScript does not, taken from the Unicode Character
// Database, version 17. A list holds ranges in ascending order, written in base 36: the distance from the end of
// the previous range, then "+" and the length less one when the range has more than one character.

const PROPERTY_RANGES = {
  'bidimirrored bidim':
    '14+1 j 2 t 2 u 2 1a g 2v3+3 1ge+1 1wd+1 b+1 1j+1 f+1 ai+5 8 a+3 2 o+1 6 2 7 6+3 f+7 3+t 4+3 6 a+1 3 2+1 2 ' +
    '5+8 h+4 3+1 5+n 3+4 2+1 3+4 a+3 u+1 u6+d 26+3 2+1 2 2 8+1 6+2 4+d b8+l 3 5 3+2 3+7 9 8+1 3+1 a+3 2+1 3+3 d+1 ' +
    'c 3+1 3+1 1a+3 6+1 7+1 13+1 k+15 4+7 2+13 8 5+2 7+2 9+3 78 ec+3 4+1 2+1 f+1 3+9 18+7 bw+9 3+7 14qm+5 6+1 ' +
    '4j+1 j 2 t 2 u 2 2+1 2+1',
  'graphemelink grlink':
    '1u5 3k 3k 3k 3k 3k 3k 3k 32+1 h 3h 34 3k 5m 51+1 1cq+1 v 4e i6 6c 2u+1 1z+1 3gs o7b 12 48 3z 31 8m 6v imq ' +
    '16v 16 f 1m 3e+1 3w 39 51 2r 3l+2 36 3k 71 3k 3b 39 7i 78+1 4i 2c j 2a bq 79+1 2a bu+1 d0t',
  idcompatmathcontinue: '4y+1 6 69j 4+a 2+e ac 5 n 2e8z q w q w q w q w q',
  idcompatmathstart: '6pu 5 n 2e8z q w q w q w q w q',
  incb:
    'lc+33 7o+6 7c+18 2 2+1 2+1 2 21+a 1d+k h 2u+6 3+5 3+1 2+3 10 v+q 2k+a 1n+8 a p+3 2+8 2+2 2+4 18+2 1o+8 17+n ' +
    '2+v j+11 2 5+7 5 4+e 3+1 l+7 2 k+j 2+6 2 4+3 3 2 3+3 9 a 5+1 2 3+1 d+1 d 3+1 1m 5+1 5+1 3+2 4 v+1 4 c+1 j+j ' +
    '2+6 2+1 2+4 3 5+4 2+1 5 l+1 m+6 2 k+j 2+6 2+1 2+4 3 2+1 2+3 9 8+2 5+1 2 3+1 e h 1o 2 d a 15 4 h+j 2+f 3 2+2 ' +
    '6+2 2+3 8+1 2+2 8+1 u 1n 3+1 2 4+2 2+3 8+1 c+1 t+1 k+13 2 3+3 9 a b+1 u 21 5 3+2 2 9 2a 3+6 d+7 2r 3+8 c+6 ' +
    '22+1 s 2 2 1k+d 2+4 2+1 6+a 2+z a 1m+16 3+3 2+5 2+1 3+2 h+5 3+9 4+1 8+k 3+1 7+1 f jk+2 qb+3 t+2 u+1 v+1 d+1h ' +
    '2+6 9 3+a a 1a+2 2 3a+1 z 3b+2 5+1 a 7+2 64+1 3 5+1g 2 2+6 2 2 3+7 7+9 3 1d+19 3+b l+3 8+1 7+16 5+a v+8 d+1 ' +
    '2+t 2+3 3+7 c+2 15 2+1 4 2+4 1l+7 3+1 49+2 2+c 2+6 5 7 4+1 5j+1r em 5f+w 2db+2 3y 2p+v ff+5 2y+1 n9x+3 2+9 ' +
    'x+1 29+1 7l 4 5 q+1 6 48+1 r+h e 13+7 q+a 2 19+2 7+2 4+10 3+3 3+1 3 w+5 2+8 b+4 17+5 3+1 3+1 d 9 k+f 2+2 7 2 ' +
    '2+1 1d 2+2 3+1 6+1 2 v+a 2+1 9 5m+q b 3 5 fn5 ki+f h+f a7+1 gu 6b 46+4 1ae+3 2+1 6+7 2+2 2+s 3+2 5 4m+1 fy+3 ' +
    '1u+4 8u+1 26+5 1z+a 1e+3 3g 1j+e 16 3+1 b+2 1e+3 3+1 8 1q+17 2+7 g 3 18 d+1 1h+8 2 9+3 3 2o+2 3+3 7 3 4e 4+7 ' +
    'm+1 1m+1 2 2 d a f+6 4+4 c+9 2 3 2+11 3 3+5 2 3 2+2 5+2 2 f+1 2e+7 3+2 2 o 2a 3+5 2 3 2+1 2+1 6k 3+3 7+1 2+1 ' +
    's+1 2e+7 3 2+1 2z 2 3+7 2u 2 3+3 2+4 78+8 2+1 5i+6 3 3+7 2+1 2+o b+3 5 41+3 3+1 5 w+1k 3+3 9 9+6 3+16 7+c ' +
    '2+1 5j 2+2 2 5m+6 2+5 2 2b+l 3+6 2+1 2+1 3f+5 4 2+1 2+6 2 21+1 4 2 9o+1 c+1 3+c 2+x 3+4 6+2 o 44m 7+e 8uh+b ' +
    '4+2 1xd+4 1o+6 t5 1s+3 2a c+1 f58+1 3mq+19 3+m f3+4 4+5 9+7 3+6 v+3 45+2 1j0+1i 5+1d 9 f n+4 2+e 11t+6 2+g ' +
    '3+6 2+1 2+4 2t 4h+6 ag 1q+3 e5+3 73+1 6s 3 8+1 6 d7+6 32+6 241+4 gx7l+2n 3l+6n',
  'modifiercombiningmark mcm': '190+1 3 3o 7 4+1 de+1 2+2 4 w',
  'prependedconcatenationmark pcm': '16o+5 60 1e ap+1 29 1g4b g',
  'idsunaryoperator idsu': '9ha+1'
}

// every character that is in no other class is of the class L
const BIDI_RANGES = {
  al:
    '16w 3 2 e+1b z+2 2+2s g+1 8+1 b+m 2+t s+2i c+e 4h+1b 3+4 a+15 1bwn+36 h+a2 j+1r 3+1h 15+c 38+3y 2rm+z 5+7 ' +
    'b+5 ap+f a+w 1j+l c+u 17nl+27 1t+27 4x+6n 3+d',
  an: '16o+5 2j+9 2+1 35 c3+1 29 1ff2+9 7+9 7r+u',
  b: 'a 3 f+2 2v 690',
  bn:
    '0+8 6+d 2s+5 2+p e 4m9 1kt+2 2b+5 5+5 17q9+v 7k 6p+8 6+1 119d+3 440+7 96s+1 1ekf+1 1ekf+1 1ekf+1 1ekf+1 ' +
    '1ekf+1 1ekf+1 1ekf+1 1ekf+1 1ekf+1 1ekf+1 1ekf+1 1ekf+75 6p+2rz 1ben+1 1ekf+1 1ekf+1',
  cs: '18 2+1 b 2u 12k 55v l 17v0 2 3 53 2+1 b',
  en: '1c+9 3d+1 6 187+9 513 4+5 7+9 sf+j 175h+9 qw+q 13w5+9 251+1d 4xt+a 25i+9',
  es: '17 2 6dp+1 f+1 av 16vr mx+1 4o 2',
  et: 'z+2 3h+3 b+1 ym 3e+1 2o p4+1 8 6u 7c g6 1wc 1n9+4 30+1b 2n 6d qhx+1 h0m a+1 49+2 63+1 4+1 6bb+3 12jj',
  fsi: '6eg',
  lre: '6cq',
  lri: '6ee',
  lro: '6ct',
  nsm:
    'lc+33 7o+6 7c+18 2 2+1 2+1 2 21+a 1d+k h 2u+6 3+5 3+1 2+3 10 v+q 2k+a 1n+8 a p+3 2+8 2+2 2+4 18+2 1o+8 17+n ' +
    '2+v 1k 2 5+7 5 4+6 b+1 u 1n 5+3 9 l+1 r 3+1 1m 5+1 5+1 3+2 4 v+1 4 c+1 1m 5+4 2+1 5 l+1 n+5 2 1n 3 2+3 9 8+1 ' +
    'c+1 v 1q d 1f 4 1k 2+2 6+2 2+3 8+1 c+1 u 1n g+1 l+1 t+1 1m+1 5+3 9 l+1 u 21 8+2 2 2j 3+6 d+7 2r 3+8 c+6 22+1 ' +
    's 2 2 1k+d 2+4 2+1 6+a 2+z a 2v+3 2+5 2+1 3+1 q+1 5+2 h+3 e 3+1 7 g jk+2 qb+2 u+1 v+1 v+1 1t+1 2+6 9 3+a a ' +
    '1a+2 2 3a+1 z 3b+2 5+1 a 7+2 64+1 3 1n 2+6 2 2 3+7 7+9 3 1d+19 3+b l+3 1d 2+4 2 6 15+8 d+1 x+3 3+1 2+2 1l ' +
    '2+1 4 2+2 1n+7 3+1 49+2 2+c 2+6 5 7 4+1 5j+1r k1+w 2db+2 3y 2p+v ff+3 30+1 n9x+3 2+9 x+1 29+1 7l 4 5 q+1 6 ' +
    '48+1 r+h e 13+7 q+a 1b+2 1d 3+3 3+1 14 1w+5 3+1 3+1 d 9 1c 1g 2+2 3+1 6+1 2 17+1 9 6n 3 5 fn5 ki+f h+f r2 6b ' +
    '46+4 1af+2 2+1 6+3 15+2 5 4m+1 fy+3 1u+4 8u+1 26+5 1z+a 1e+3 3g 1j+e 16 3+1 b+2 1e+3 3+1 8 1q+2 11+4 2+7 1r ' +
    'd+1 1h+8 b+3 3 2o+2 3 2+1 7 3 4e 4+7 m+1 1m+1 4 12+6 4+4 1z+5 e 2 2 f+1 2e+7 3+2 2 o 2d+5 2 5+1 2+1 6n+3 7+1 ' +
    '2+1 s+1 2e+7 3 2+1 2z 2 3+5 2 2u 2 3+3 2+4 78+8 2+1 75+1 2 5 41+3 3+1 5 x+5 3+1 15+5 3+3 9 a+5 3+2 1b+c 2+1 ' +
    '5j 2+2 2 5m+6 2+5 2d+l 3+6 2+1 2+1 3f+5 4 2+1 2+6 2 21+1 4 2 9o+1 c+1 1h+4 6 2 o 44m 7+e 8uh+b 4+2 1xd+4 ' +
    '1o+6 t5 1s+3 2a f5l+1 3mq+19 3+m f5+2 i+7 3+6 v+3 45+2 1j0+1i 5+1d 9 f n+4 2+e 11t+6 2+g 3+6 2+1 2+4 2t 4h+6 ' +
    'ag 1q+3 e5+3 73+1 6s 3 8+1 6 d7+6 32+6 gzhy+6n',
  on:
    'x+1 4+4 h+5 r+5 r+3 z 5+3 2+1 2+1 5 2+2 3+4 o w ci+1 8+d 3+d 6+8 2+g 39+1 9 6+1 2 33 b8 3+1 3c+1 7+1 5r b ' +
    '7h+3 sa+5 2 3i+6 jg+3 ur+9 2v ij+1 9g+9 7+a 8m 4+1 49+x 14u 2+2 c+2 e+2 e+2 e+1 i+n e+e 2+p u+2 e+2 36+1 2+3 ' +
    '2+1 b 2+2 6+5 2 2 2 h+1 5+4 6+3 3+f 16+2 5+3l 3+81 1y+p 2+43 n+a m+13 2r+ch 2+9e 75+hf 3+3t 6e+5 f+6 75+2l ' +
    'z+p 2+2g d+5x r+f 2+3 4+o g 6+1 6+2 2k+1 4 2j 5h+11 a 1a+1 1e+f t+2 1f+e d+3 4o+3 2s+1 w 535+1r h3l+1i 93+2 ' +
    '2s b+1 3l+x 2v 4g+3 21+3 kz+1 fvc+f a4+h 1t+1 1j+7 1a+2 h+9 n+v 2 3 2+8 2+1 3+2 2 3 46+1 4+4 h+5 r+5 r+a ' +
    '3h+2 4+6 b+4 78 1r+24 4+c 4 1hb ey+6 fj 9u+8 ai+j 16j+c 1ux+7 5+g fsh i72+5x 11+2 4+c3 7+m g+g l5+1 m+1t 4 ' +
    '57+2e ob q w q w q w q w q 4kt+1 7j+17 5+2r d+e 3+e 2+e 2+10 m+4 w 1n+5 1q 4z+5 4b+rc 4+g 4+c 4+61 7+b 5 g+b ' +
    '5+1j 9+9 7+13 9+t 3+b 5+1 f+8 14+9j 9+d 3+c 4+a 4+1k 2 5+f 3+b 5+9 8+42 2+2j b',
  pdf: '6cs',
  pdi: '6eh',
  r:
    '13k 1a 2 3 3 2+1j ch+16 a+1 5+2 2+n 5 a 4 6+16 4+3 4og 179q 2+9 2+11 2i9+7y 2+68 4 3+4 5+13 4+3 2+4k 3+29 ' +
    '8+cf 23+u 7+6o w+17 3+i 1t+1b 1t+h 5+3d 16o1+5r 8+30 8+mc 29+1r 29+4v 75+73',
  rle: '6cr',
  rli: '6ef',
  rlo: '6cu',
  s: '9 2 k',
  ws: 'c k 4f4 1vk+a u 1j 335'
}

function readRanges(list) {
  const ranges = []
  let at = 0

  for (const item of list.split(' ')) {
    const [distance, length] = item.split('+').map((digits) => parseInt(digits, 36))
    const first = at + distance

    at = first + (length ?? 0)
    ranges.push([first, at])
  }

  return ranges
}

const known = new Map()

function rangesOf(key, list) {
  let ranges = known.get(key)

  if (!ranges) {
    ranges = readRanges(list)
    known.set(key, ranges)
  }

  return ranges
}

/**
 * Ranges of a yes/no property by its name or short name in lower case and without separators, or undefined.
 */
export function propertyRanges(name) {
  const key = Object.keys(PROPERTY_RANGES).find((names) => names.split(' ').includes(name))

  return key && rangesOf(key, PROPERTY_RANGES[key])
}

/**
 * Ranges of a bidirectional class by its short name in lower case: { ranges, negated }, or undefined.
 */
export function bidiRanges(name) {
  if (name === 'l') {
    const others = Object.keys(BIDI_RANGES).flatMap((key) => rangesOf('bidi ' + key, BIDI_RANGES[key]))

    return { ranges: others, negated: true }
  }

  return Object.hasOwn(BIDI_RANGES, name)
    ? { ranges: rangesOf('bidi ' + name, BIDI_RANGES[name]), negated: false }
    : undefined
}
