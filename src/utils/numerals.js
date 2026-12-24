/**
 * Numerals of number formats: the digits of other scripts and the Chinese, Japanese and Korean numerals of [DBNum1] to
 * [DBNum4].
 */
const EAST_ASIAN = {
  zh: [
    { digits: '〇一二三四五六七八九', places: '十百千', powers: '万亿兆', zero: '〇', inDates: true, shortTen: true },
    { digits: '零壹贰叁肆伍陆柒捌玖', places: '拾佰仟', powers: '万亿兆', zero: '零', inDates: true },
    { digits: '０１２３４５６７８９', places: '十百千', powers: '万亿兆', zero: '０' }
  ],
  'zh-Hant': [
    { digits: '〇一二三四五六七八九', places: '十百千', powers: '萬億兆', zero: '〇', inDates: true, shortTen: true },
    { digits: '零壹貳參肆伍陸柒捌玖', places: '拾佰仟', powers: '萬億兆', zero: '零', inDates: true },
    { digits: '０１２３４５６７８９', places: '十百千', powers: '萬億兆', zero: '０' }
  ],
  ja: [
    { digits: '〇一二三四五六七八九', places: '十百千', powers: '万億兆', inDates: true, noOne: true },
    { digits: '〇壱弐参四伍六七八九', places: '拾百阡', powers: '萬億兆', inDates: true },
    { digits: '０１２３４５６７８９', places: '十百千', powers: '万億兆', noOne: true }
  ],
  ko: [
    { digits: '〇一二三四五六七八九', places: '十百千', powers: '萬億兆', inDates: true, shortTen: true },
    { digits: '零壹貳參四五六七八九', places: '拾百阡', powers: '萬億兆', inDates: true },
    { digits: '０１２３４５６７８９', places: '十百千', powers: '萬億兆' },
    { digits: '영일이삼사오육칠팔구', places: '십백천', powers: '만억조', inDates: true, shortTen: true }
  ]
}

/** The digit zero of the scripts that a locale code can ask for, by the first byte of [$-0D000000]. */
const SCRIPT_ZEROS = {
  2: 0x660, // Arabic
  3: 0x6f0, // Persian
  4: 0x966, // Devanagari
  5: 0x9e6, // Bengali
  6: 0xa66, // Gurmukhi
  7: 0xae6, // Gujarati
  8: 0xb66, // Oriya
  9: 0xbe6, // Tamil
  10: 0xc66, // Telugu
  11: 0xce6, // Kannada
  12: 0xd66, // Malayalam
  13: 0xe50, // Thai
  14: 0xed0, // Lao
  15: 0xf20, // Tibetan
  16: 0x1040, // Myanmar
  18: 0x17e0, // Khmer
  19: 0x1810 // Mongolian
}
const PLAIN = { digits: '0123456789' }
/** From here on the first byte counts through DBNum1 to 3 of these languages. */
const FIRST_EAST_ASIAN = 0x1b
const EAST_ASIAN_ORDER = ['ja', 'zh', 'zh-Hant', 'ko']

/** The numerals for { dbnum } in a locale or for { shape }, the first byte of a locale code. */
export function numeralsOf({ dbnum, shape }, tag) {
  if (dbnum) {
    const language = Object.keys(EAST_ASIAN).find((x) => x === tag || x === tag?.split('-')[0])
    const exact = /^zh-(?:Hant|TW|HK|MO)/i.test(tag ?? '') ? 'zh-Hant' : (language ?? 'zh')
    return EAST_ASIAN[exact][dbnum - 1] ?? PLAIN
  }
  if (shape >= FIRST_EAST_ASIAN) {
    const index = shape - FIRST_EAST_ASIAN
    // Korean has a fourth set, which comes last
    const language = EAST_ASIAN_ORDER[Math.min(3, Math.floor(index / 3))]
    return EAST_ASIAN[language]?.[index - 3 * EAST_ASIAN_ORDER.indexOf(language)] ?? PLAIN
  }
  const zero = SCRIPT_ZEROS[shape]
  return zero ? { digits: String.fromCharCode(...Array.from({ length: 10 }, (_, i) => zero + i)) } : PLAIN
}

/** Every digit of a text in the numerals. */
export function digitsOf(text, numerals) {
  return text.replace(/\d/g, (x) => numerals.digits[x])
}

/** A whole number by place value: 1234 is 千二百三十四. */
export function placeValue(whole, numerals) {
  const { digits, places, powers, zero, noOne } = numerals
  if (/^0*$/.test(whole)) return digits[0]
  let out = ''
  let gap = false
  for (let i = 0; i < whole.length; i += 1) {
    const position = whole.length - 1 - i
    const place = position % 4
    const digit = Number(whole[i])
    if (digit === 0) gap = out !== ''
    else {
      if (gap && zero) out += zero
      gap = false
      if (!(noOne && digit === 1 && place > 0)) out += digits[digit]
      if (place > 0) out += places[place - 1]
    }
    const group = whole.slice(Math.max(0, i - 3 + place), i + 1)
    if (place === 0 && position > 0 && /[1-9]/.test(group)) out += powers[position / 4 - 1] ?? ''
  }
  return out
}
