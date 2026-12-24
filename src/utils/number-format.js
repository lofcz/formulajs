/**
 * Excel number formats: reading a format code and showing a value with it (ECMA-376 Part 1, 18.8.31, with Excel's
 * behaviour where the specification is silent).
 *
 * Numbers are laid out from their 15 significant decimal digits, never from binary arithmetic, so scaling (percent,
 * thousands) and rounding are exact.
 */
import { getLocale } from './locale.js'
import {
  localeNames,
  localeOfTag,
  localeOfWindowsId,
  systemDateFormat,
  systemTimeFormat
} from './number-format-locale.js'
import { digitsOf as digitsIn, numeralsOf, placeValue } from './numerals.js'

const CONDITION_RE = /^\[(<=|>=|<>|<|>|=)\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)\s*\]$/
const COLOR_RE = /^\[(?:black|blue|cyan|green|magenta|red|white|yellow|color ?(?:[1-9]|[1-4]\d|5[0-6]))\]$/i
/** Stands in a rendered text for the place that the character after an asterisk fills. */
const FILL = '\u0000'
/**
 * Characters shown as they are without quotes or a backslash: punctuation and
 * the letters and signs of common currencies. Any other one is not valid in a workbook.
 */
const LITERALS = new Set(
  "Ω¤฿Bsr₵₡₫ƒFtR.₭k£₤Lm₥₦₱PQSp৲৳$/〒₮₩¥NT￥zł₴₪៛руб|€₹＄,-+():!^&'~{}<>=acfijloquvwxednAh?￡KMOGDCVEHWUbZXгн "
)

/** The value a condition can be read from the brackets of a section. */
function lex(source) {
  const tokens = []
  let condition = null
  let color = null
  let locale = null
  let numerals = null
  let unquoted = null
  let digitsSeen = false
  const n = source.length
  let i = 0
  while (i < n) {
    const c = source[i]
    if (c === '"') {
      let end = source.indexOf('"', i + 1)
      if (end < 0) end = n
      tokens.push({ t: 'lit', v: source.slice(i + 1, end) })
      i = end + 1
    } else if (c === '\\' || c === '_' || c === '*') {
      const next = String.fromCodePoint(source.codePointAt(i + 1) ?? 32)
      if (c === '\\' && i + 1 < n) tokens.push({ t: 'lit', v: next })
      // the space as wide as the next character; a fill shows nothing here
      if (c === '_') tokens.push({ t: 'skip' })
      if (c === '*' && i + 1 < n) tokens.push({ t: 'fill', v: next })
      i += 1 + next.length
    } else if (c === '[') {
      const end = source.indexOf(']', i)
      if (end < 0) {
        tokens.push({ t: 'bad', v: source.slice(i) })
        break
      }
      const block = source.slice(i, end + 1)
      const elapsed = /^\[(h+|m+|s+)\]$/i.exec(block)
      const limit = CONDITION_RE.exec(block)
      if (elapsed) {
        const len = elapsed[1].length
        const part = elapsed[1][0].toLowerCase()
        tokens.push({ t: 'elapsed', part, len })
      } else if (limit) {
        condition = condition ?? { op: limit[1], limit: Number(limit[2]) }
      } else if (block[1] === '$') {
        const read = readLocale(block.slice(2, -1))
        if (read.symbol) tokens.push({ t: 'lit', v: read.symbol })
        locale = read.locale ?? locale
        if (read.shape) numerals = { shape: read.shape }
      } else if (/^\[dbnum[1-4]\]$/i.test(block)) numerals = { dbnum: Number(block[6]) }
      else if (COLOR_RE.test(block)) color = color ?? block.slice(1, -1)
      i = end + 1
    } else if (/^general/i.test(source.slice(i, i + 7))) {
      tokens.push({ t: 'general' })
      i += 7
    } else if (/^a{3,4}/i.test(source.slice(i, i + 4))) {
      // aaa and aaaa are the names of days, written so in Japanese and Chinese codes
      const len = /^a+/i.exec(source.slice(i, i + 4))[0].length
      tokens.push({ t: 'date', part: 'd', len })
      i += len
    } else if (/^am\/pm/i.test(source.slice(i, i + 5))) {
      tokens.push({ t: 'ampm', v: 'AM/PM' })
      i += 5
    } else if (/^a\/p/i.test(source.slice(i, i + 3))) {
      tokens.push({ t: 'ampm', v: source.slice(i, i + 3) })
      i += 3
    } else if (source.startsWith('上午/下午', i)) {
      tokens.push({ t: 'ampm', v: '上午/下午' })
      i += 5
    } else if (c === '0' || c === '#' || c === '?') {
      tokens.push({ t: 'ph', v: c })
      digitsSeen = true
      i += 1
    } else if (/[eE]/.test(c) && digitsSeen && /[-+]/.test(source[i + 1])) {
      tokens.push({ t: 'exp', v: c, plus: source[i + 1] === '+' })
      i += 2
    } else if (/[bB]/.test(c) && /[12]/.test(source[i + 1] ?? '')) {
      tokens.push({ t: 'calendar', hijri: source[i + 1] === '2' })
      i += 2
    } else if (/[ymdhsebYMDHSEBg]/.test(c)) {
      const part = c.toLowerCase()
      let end = i + 1
      while (end < n && source[end].toLowerCase() === part) end += 1
      tokens.push({ t: 'date', part: part, len: end - i })
      i = end
    } else if (c === '.') {
      tokens.push({ t: 'dot' })
      i += 1
    } else if (c === ',') {
      tokens.push({ t: 'comma' })
      i += 1
    } else if (c === '%') {
      tokens.push({ t: 'percent' })
      i += 1
    } else if (c === '/') {
      tokens.push({ t: 'slash' })
      i += 1
    } else if (c === '@') {
      tokens.push({ t: 'text' })
      i += 1
    } else if (c >= '1' && c <= '9') {
      tokens.push({ t: 'digit', v: c })
      i += 1
    } else {
      const char = String.fromCodePoint(source.codePointAt(i))
      if (!LITERALS.has(char)) unquoted = unquoted ?? char
      tokens.push({ t: 'lit', v: char })
      i += char.length
    }
  }
  return { tokens, condition, color, locale, numerals, unquoted }
}

/**
 * What stands behind the $ of [$€-407], [$-F800] or [$-ja-JP-x-gannen,3]: a currency symbol and a locale. The hexadecimal
 * form is ddccllll, digits, calendar and language.
 */
function readLocale(block) {
  const dash = block.indexOf('-')
  if (dash < 0) return { symbol: block }
  const symbol = block.slice(0, dash)
  const code = block.slice(dash + 1)
  if (/^[\da-f]{1,8}$/i.test(code)) {
    const id = Number.parseInt(code, 16)
    const language = id & 0xffff
    if (language === 0xf800) return { symbol, locale: { system: 'date' } }
    if (language === 0xf400) return { symbol, locale: { system: 'time' } }
    const locale = { tag: localeOfWindowsId(language), calendar: (id >> 16) & 0xff }
    return { symbol, locale, shape: id >>> 24 }
  }
  const [tag, options] = code.split(',')
  if (/^x-sysdate$/i.test(tag)) return { symbol, locale: { system: 'date' } }
  if (/^x-systime$/i.test(tag)) return { symbol, locale: { system: 'time' } }
  const id = /^[\da-f]{1,4}$/i.test(options ?? '') ? Number.parseInt(options, 16) : 0
  const firstYear = /-x-gannen$/i.test(tag)
  const locale = { tag: localeOfTag(tag.replace(/-x-gannen$/i, '')), calendar: id & 0xff, firstYear }
  return { symbol, locale, shape: id >> 8 }
}

function isDateToken(token) {
  return token.t === 'date' || token.t === 'elapsed' || token.t === 'ampm' || token.t === 'calendar'
}

/** In a date a point followed by zeros is fractions of a second. */
function readFractions(tokens) {
  const out = []
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]
    if (token.t === 'dot') {
      let len = 0
      for (;;) {
        const next = tokens[i + 1 + len]
        if (next?.t !== 'ph' || next.v !== '0') break
        len += 1
      }
      if (len > 0) {
        out.push({ t: 'fraction', len })
        i += len
      } else out.push({ t: 'lit', v: '.' })
    } else if (token.t === 'comma') out.push({ t: 'lit', v: ',' })
    else if (token.t === 'slash') out.push({ t: 'lit', v: '/' })
    else if (token.t === 'digit') out.push({ t: 'lit', v: token.v })
    else out.push(token)
  }
  return out
}

function dateError(tokens) {
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]
    switch (token.t) {
      case 'fraction':
        // Excel keeps milliseconds at most
        if (token.len > 3) return `.${'0'.repeat(token.len)}`
        break
      case 'ph':
        return token.v
      case 'percent':
        return '%'
      case 'exp':
        return 'E'
      default:
        break
    }
  }
  return null
}

/** Index of the slash of a fraction ("# ?/?", "?/8"), or -1. */
function fractionSlash(tokens) {
  const slash = tokens.findIndex((x) => x.t === 'slash')
  if (slash < 0) return -1
  const before = tokens.slice(0, slash)
  if (before.some((x) => x.t === 'dot' || x.t === 'exp') || !before.some((x) => x.t === 'ph')) return -1
  return tokens.slice(slash + 1).some((x) => x.t === 'ph' || x.t === 'digit') ? slash : -1
}

function compile(source) {
  const read = lex(source)
  let { tokens } = read
  const has = (t) => tokens.some((x) => x.t === t)
  let kind = 'literal'
  let error = null
  if (read.locale?.system || tokens.some(isDateToken)) {
    kind = 'date'
    tokens = readFractions(tokens)
    error = read.locale?.system ? null : dateError(tokens)
  } else if (has('general')) {
    kind = 'general'
    if (tokens.filter((x) => x.t === 'general').length > 1 || has('ph')) error = 'General'
  } else if (fractionSlash(tokens) >= 0) kind = 'fraction'
  else if (has('exp')) kind = 'scientific'
  else if (has('ph')) kind = 'number'
  else if (has('text')) kind = 'text'
  const bad = tokens.find((x) => x.t === 'bad')
  if (bad) error = bad.v
  const { condition, color, locale, numerals, unquoted } = read
  const commas = kind === 'date' ? { tokens, group: false, thousands: 0 } : readCommas(tokens)
  return { source, ...commas, condition, color, locale, numerals, unquoted, kind, error }
}

/** Codes come from files, so what is kept of them is bounded in count and in size. */
const CACHE_SIZE = 500
const CACHED_LENGTH = 1000

function remember(read) {
  const cache = new Map()
  return (code) => {
    const hit = cache.get(code)
    if (hit) return hit
    const value = read(code)
    if (code.length <= CACHED_LENGTH) {
      if (cache.size >= CACHE_SIZE) cache.clear()
      cache.set(code, value)
    }
    return value
  }
}

/** One section of a code read into tokens. */
export const parseSection = remember(compile)

const SIGNIFICANT = 15

function toDecimal(v) {
  if (v === 0) return { digits: '', exp: 0 }
  const [mantissa, exp] = Math.abs(v)
    .toExponential(SIGNIFICANT - 1)
    .split('e')
  return {
    digits: mantissa.replace('.', '').replace(/0+$/, ''),
    exp: Number(exp) + 1
  }
}

/** Rounded half away from zero to that many decimals (may be negative). */
function roundDecimal(x, decimals) {
  const keep = x.exp + decimals
  if (keep >= x.digits.length) return x
  if (keep < 0 || x.digits === '') return { digits: '', exp: 0 }
  const up = x.digits[keep] >= '5'
  let head = x.digits.slice(0, keep)
  if (!up) {
    head = head.replace(/0+$/, '')
    return { digits: head, exp: head ? x.exp : 0 }
  }
  head = head.replace(/9+$/, '')
  if (head === '') return { digits: '1', exp: x.exp + 1 }
  const last = head.length - 1
  return {
    digits: head.slice(0, last) + (Number(head[last]) + 1),
    exp: x.exp
  }
}

function integerDigits(x) {
  return x.exp > 0 ? x.digits.slice(0, x.exp).padEnd(x.exp, '0') : ''
}

function fractionDigits(x) {
  if (x.digits === '') return ''
  return x.exp > 0 ? x.digits.slice(x.exp) : '0'.repeat(Math.max(0, -x.exp)) + x.digits
}

/* ------------------------------------------------------------------ */
/* Digits in placeholders                                              */
/* ------------------------------------------------------------------ */

function literalText(token) {
  switch (token.t) {
    case 'lit':
    case 'digit':
      return token.v
    case 'dot':
      return '.'
    case 'slash':
      return '/'
    case 'percent':
      return '%'
    case 'skip':
      return ' '
    case 'fill':
      return FILL
    default:
      return ''
  }
}

/**
 * Whole-number digits in the placeholders of tokens, right aligned; the
 * first placeholder takes the digits that have no placeholder of their own.
 */
function fillInteger(tokens, digits, group, zero = '0') {
  let left = countPlaceholders(tokens)
  let out = ''
  const separator = (position, blank) => {
    if (group === null || position === 0 || position % 3 !== 0) return ''
    return blank ? ' ' : group
  }
  let first = true
  tokens.forEach((token) => {
    if (token.t !== 'ph') {
      out += literalText(token)
      return
    }
    left -= 1
    if (first) {
      first = false
      for (let p = digits.length - 1; p > left; p -= 1) out += digits[digits.length - 1 - p] + separator(p, false)
    }
    if (left < digits.length) out += digits[digits.length - 1 - left] + separator(left, false)
    else if (token.v === '0') out += zero + separator(left, false)
    else if (token.v === '?') out += ' ' + separator(left, true)
  })
  return out
}

/** Digits after the decimal point in the placeholders of tokens. */
function fillFraction(tokens, digits, zero = '0') {
  let out = ''
  let k = 0
  tokens.forEach((x) => {
    if (x.t !== 'ph') {
      out += literalText(x)
      return
    }
    if (k < digits.length) out += digits[k]
    else if (x.v === '?') out += ' '
    else if (x.v === '0') out += zero
    k += 1
  })
  return out
}

function countPlaceholders(tokens) {
  return tokens.reduce((n, x) => n + (x.t === 'ph' ? 1 : 0), 0)
}

/**
 * What the commas behind digits do. Between two digits before the point they group thousands, behind the last digit or
 * right before the decimals each one divides by a thousand, anywhere else they do nothing. A comma that stands behind
 * something else is text.
 */
function readCommas(tokens) {
  const out = []
  const point = tokens.findIndex((x) => x.t === 'dot')
  const isDigit = (x) => x?.t === 'ph' || x?.t === 'digit'
  const lastDigit = tokens.findLastIndex(isDigit)
  // "0,.0 0" has a gap in its decimals and is not divided
  const wholeDecimals =
    point < lastDigit && tokens.slice(point + 1, lastDigit).every((x) => isDigit(x) || x.t === 'comma')
  let group = false
  let thousands = 0
  for (let i = 0; i < tokens.length; i += 1) {
    const x = tokens[i]
    if (x.t !== 'comma') {
      out.push(x)
      continue
    }
    const before = tokens[i - 1]?.t
    if (before === 'comma') continue
    if (!isDigit(tokens[i - 1]) && before !== 'dot') {
      out.push({ t: 'lit', v: ',' })
      continue
    }
    let end = i
    while (tokens[end]?.t === 'comma') end += 1
    const after = tokens[end]?.t
    if (end > lastDigit || (after === 'dot' && wholeDecimals)) thousands += end - i
    else if (isDigit(tokens[end]) && before !== 'dot' && (point < 0 || i < point)) group = true
    i = end - 1
  }
  return { tokens: out, group, thousands }
}

/* ------------------------------------------------------------------ */
/* Numbers                                                             */
/* ------------------------------------------------------------------ */

function shownNumber(section, v, env) {
  const { tokens, group, thousands } = section
  const point = tokens.findIndex((x) => x.t === 'dot')
  const percents = tokens.filter((x) => x.t === 'percent').length
  const scaled = toDecimal(v)
  if (scaled.digits) scaled.exp += 2 * percents - 3 * thousands
  const whole = point < 0 ? tokens : tokens.slice(0, point)
  const rest = point < 0 ? [] : tokens.slice(point + 1)
  const x = roundDecimal(scaled, countPlaceholders(rest))
  const { convert } = env
  const zero = convert('0')
  const digits = convert(integerDigits(x))
  let text = fillInteger(whole, digits, group ? env.separators.group : null, zero)
  if (point >= 0) {
    // ".00" has no placeholder before the point: the digits go in front of it
    if (countPlaceholders(whole) === 0) text += digits
    text += env.separators.decimal + fillFraction(rest, convert(fractionDigits(x)), zero)
  }
  return { text, zero: x.digits === '' }
}

function shownScientific(section, v, env) {
  const { tokens, group } = section
  const e = tokens.findIndex((x) => x.t === 'exp')
  const mark = tokens[e]
  const mantissa = tokens.slice(0, e)
  const point = mantissa.findIndex((x) => x.t === 'dot')
  const whole = point < 0 ? mantissa : mantissa.slice(0, point)
  const rest = point < 0 ? [] : mantissa.slice(point + 1)
  const decimals = countPlaceholders(rest)
  // the exponent is a multiple of the whole-number placeholders; without any the mantissa is below 1
  const places = countPlaceholders(whole)
  const step = Math.max(group ? 4 : 1, places)
  const offset = places === 0 ? 1 : 0
  const value = toDecimal(v)
  let exponent = 0
  let x = value
  if (value.digits) {
    exponent = Math.floor((value.exp - 1) / step) * step + offset
    x = roundDecimal({ digits: value.digits, exp: value.exp - exponent }, decimals)
    if (x.exp > step - offset) {
      exponent += step
      x = { digits: x.digits, exp: x.exp - step }
    }
  }
  const { convert } = env
  const zero = convert('0')
  // zero fills all the places before the point: "##.0E+0" of 0 is "00.0E+0"
  const digits = convert(x.digits === '' ? '0'.repeat(places) : integerDigits(x))
  let text = fillInteger(whole, digits, group ? env.separators.group : null, zero)
  if (point >= 0) {
    if (countPlaceholders(whole) === 0) text += digits
    text += env.separators.decimal + fillFraction(rest, convert(fractionDigits(x)), zero)
  }
  // the sign of the exponent goes to its first digit: "0 E+ 0" is "1 E +7"
  const power = tokens.slice(e + 1)
  const first = power.findIndex((y) => y.t === 'ph')
  const sign = exponent < 0 ? '-' : mark.plus ? '+' : ''
  text += mark.v + power.slice(0, Math.max(0, first)).map(literalText).join('') + sign
  text += fillInteger(power.slice(Math.max(0, first)), convert(String(Math.abs(exponent))), null, zero)
  return { text, zero: x.digits === '' }
}

/* ------------------------------------------------------------------ */
/* Fractions                                                           */
/* ------------------------------------------------------------------ */

/**
 * The fraction Excel shows for x >= 0 with a denominator of at most limit:
 * the last convergent of the continued fraction (in doubles) that fits. It is
 * not always the closest one, 1.3 is 1 1/3 in "# ?/?" and not 1 2/7.
 */
export function excelFraction(x, limit) {
  let [p0, q0, p1, q1] = [0, 1, 1, 0]
  let rest = x
  for (;;) {
    const a = Math.floor(rest)
    const p2 = a * p1 + p0
    const q2 = a * q1 + q0
    if (q2 > limit) return [p1, q1]
    if (rest - a < 0.00000005 || q2 === limit) return [p2, q2]
    rest = 1 / (rest - a)
    ;[p0, q0, p1, q1] = [p1, q1, p2, q2]
  }
}

/** Denominators of up to 7 digits, as many as Excel can hold apart. */
const MAX_DENOMINATOR_DIGITS = 7

function asksRoom(tokens) {
  return tokens.some((x) => x.t === 'ph' && x.v === '?')
}

function shownFraction(section, v, env) {
  const { tokens } = section
  const slash = fractionSlash(tokens)
  const numEnd = tokens.findLastIndex((y, i) => i < slash && y.t === 'ph') + 1
  let numStart = numEnd
  // a space of the width of a character ("#_#/#") does not part the numerator from the whole number
  while (numStart > 0 && (tokens[numStart - 1].t === 'ph' || tokens[numStart - 1].t === 'skip')) numStart -= 1
  while (tokens[numStart].t === 'skip') numStart += 1
  const denStart = tokens.findIndex((y, i) => i > slash && (y.t === 'ph' || y.t === 'digit'))
  let denEnd = denStart
  const fixed = tokens[denStart].t === 'digit'
  while (tokens[denEnd]?.t === 'ph' || (fixed && tokens[denEnd]?.t === 'digit')) denEnd += 1

  const whole = tokens.slice(0, numStart)
  const mixed = countPlaceholders(whole) > 0
  const group = section.group ? env.separators.group : null
  const numerator = tokens.slice(numStart, numEnd)
  const denominator = tokens.slice(denStart, denEnd)
  const text = (list) => list.map(literalText).join('')

  const x = Number(Math.abs(v).toPrecision(SIGNIFICANT))
  const { convert } = env
  const zeroDigit = convert('0')
  const digitsOf = (n) => convert(integerDigits(toDecimal(n)))
  let num
  let den
  const denominatorText = denominator.map((y) => (y.t === 'ph' || y.t === 'digit' ? y.v : '')).join('')
  if (fixed) {
    den = Number(denominatorText.replace(/[#?]/g, '0'))
    num = Math.round(Number((x * den).toPrecision(SIGNIFICANT)))
  } else {
    const digits = Math.min(denominator.length, MAX_DENOMINATOR_DIGITS)
    ;[num, den] = excelFraction(x, 10 ** digits - 1)
  }
  let integer = ''
  if (mixed) {
    integer = digitsOf(Math.floor(num / den))
    num %= den
  }

  const zero = num === 0 && (!mixed || integer === '')
  const between = text(tokens.slice(numEnd, slash))
  const behind = text(tokens.slice(slash + 1, denStart))
  // "# ?/?????" keeps as much room for the numerator as for the denominator
  const flexible = [...numerator, ...denominator].every((y) => y.t === 'ph' && y.v === '?')
  const width = Math.min(Math.max(numerator.length, denominator.length), MAX_DENOMINATOR_DIGITS)
  let out
  if (mixed && num === 0 && !numerator.some((y) => y.t === 'ph' && y.v === '0')) {
    // no fraction: its room stays empty, unless no "?" asks for room
    const roomy = fixed || asksRoom([...whole, ...numerator, ...denominator])
    const blank = fixed ? numerator.length + denominatorText.length : 2 * (flexible ? width : denominator.length)
    out = roomy ? ' '.repeat(blank + 1 + between.length + behind.length) : ''
  } else {
    // a fraction always shows its numerator: "?/?" of 0 is "0/1"
    const digits = num === 0 ? zeroDigit : digitsOf(num)
    const shown = fillInteger(numerator, digits, null, zeroDigit)
    out = mixed && flexible ? digits.padStart(width) : shown
    out += `${between}/${behind}`
    if (fixed) out += convert(denominatorText.replace(/[#?]/g, '0'))
    else {
      const zeros = denominatorText.length - denominatorText.replace(/0/g, '').length
      const spaces = denominatorText.replace(/#/g, '').length
      out += convert(String(den).padStart(zeros, '0')).padEnd(mixed && flexible ? width : spaces)
    }
  }
  const integerEnd = whole.findLastIndex((y) => y.t === 'ph') + 1
  const isBlank = out.trim() === ''
  const integerZero = whole.some((y) => y.t === 'ph' && y.v === '0')
  // a zero shows once: "# 0/0" of 0 is "0/1"
  const alone = integer === '' && num === 0 && (isBlank || asksRoom(whole))
  const shownInteger = alone ? zeroDigit : integer
  // what stands between the integer and the fraction shows only between the two
  let gap = text(whole.slice(integerEnd))
  const lonely = isBlank || (shownInteger === '' && !integerZero)
  if (mixed && lonely) {
    const room = fixed || asksRoom([...whole, ...numerator, ...(isBlank ? denominator : [])])
    gap = room ? ' '.repeat(gap.length) : ''
  }
  const integerShown = fillInteger(whole.slice(0, integerEnd), shownInteger, group, zeroDigit)
  return { text: (mixed ? integerShown + gap : text(whole)) + out + text(tokens.slice(denEnd)), zero }
}

/* ------------------------------------------------------------------ */
/* Dates and times                                                     */
/* ------------------------------------------------------------------ */

const SECONDS_PER_DAY = 86400
/** First serial number after 9999-12-31. */
const MAX_SERIAL = 2958466

/** v × factor rounded half up on the exact value of the double v >= 0. */
function roundExact(v, factor) {
  const product = v * factor
  const floor = Math.floor(product)
  const rest = product - floor
  if (rest < 0.4 || rest > 0.6) return Math.round(product)
  // near a tie the product itself is rounded: compare exactly
  let denominator = 1
  let numerator = v
  while (!Number.isInteger(numerator)) {
    numerator *= 2
    denominator *= 2
  }
  const twice = BigInt(numerator) * BigInt(factor) * BigInt(2)
  return twice >= BigInt(2 * floor + 1) * BigInt(denominator) ? floor + 1 : floor
}

/** The m of "h:mm" and "mm:ss" is minutes, any other one is a month. */
function isMinutes(tokens, index) {
  for (let i = index - 1; i >= 0; i -= 1) {
    const x = tokens[i]
    if (isDateToken(x)) {
      if (x.t !== 'date' && x.t !== 'elapsed') break
      // the s of "mm:ss" has its minutes, in "s:m" they come after it
      if (x.part === 'h' || (x.part === 's' && !hasMinutesBefore(tokens, i))) return true
      break
    }
  }
  for (let i = index + 1; i < tokens.length; i += 1) {
    const x = tokens[i]
    if (x.t === 'fraction') return true
    if (isDateToken(x)) return (x.t === 'date' || x.t === 'elapsed') && x.part === 's'
  }
  return false
}

function hasMinutesBefore(tokens, index) {
  const before = tokens.slice(0, index).findLast((x) => x.t === 'date' || x.t === 'elapsed')
  return before?.part === 'm' && before.len <= 2
}

function pad(v, length) {
  return String(v).padStart(length, '0')
}

/** The one elapsed unit of "[h]" or "[ss]" with text around it, or null. */
function soleElapsed(tokens) {
  const parts = tokens.filter((x) => isDateToken(x) || x.t === 'fraction' || x.t === 'text')
  return parts.length === 1 && parts[0].t === 'elapsed' ? parts[0] : null
}

const ELAPSED_SECONDS = { h: 3600, m: 60, s: 1 }

/** A whole number of any size without an exponent. */
function wholeText(v) {
  return v < 1e21 ? String(v) : BigInt(v).toString()
}

/** Excel shows 12:00:59.5 as 12:00:59. */
function wholeSeconds(v) {
  return Math.ceil(v * SECONDS_PER_DAY - 0.500001)
}

/** null when the calendar does not have the date. */
function shownDate(section, v, signed, env) {
  const { tokens } = section
  const { convert } = env
  const sign = v < 0 && signed ? '-' : ''
  const size = Math.abs(v)
  if (soleElapsed(tokens)) {
    // an elapsed unit alone is a number: no limit, and a sign that stays at zero
    const shown = (x) =>
      x.t === 'elapsed'
        ? convert(wholeText(Math.floor(wholeSeconds(size) / ELAPSED_SECONDS[x.part])).padStart(x.len, '0'))
        : literalText(x)
    return sign + tokens.map(shown).join('')
  }
  const limit = env.date1904 ? MAX_SERIAL - 1462 : MAX_SERIAL
  if (size >= limit || (v < 0 && !env.date1904)) return null
  let digits = 0
  let twelveHours = false
  const elapsed = new Set()
  tokens.forEach((x) => {
    if (x.t === 'fraction') digits = Math.max(digits, x.len)
    if (x.t === 'ampm') twelveHours = true
    if (x.t === 'elapsed') elapsed.add(x.part)
  })
  // the time is rounded once, to the smallest unit shown (seconds at least)
  const perSecond = 10 ** digits
  const units = digits > 0 ? roundExact(size, SECONDS_PER_DAY * perSecond) : wholeSeconds(size)
  const seconds = Math.floor(units / perSecond)
  const subseconds = pad(units % perSecond, digits)
  const serial = Math.floor(seconds / SECONDS_PER_DAY)
  const calendar = calendarOf(section)
  const date = calendarDate(serial + (env.date1904 ? 1462 : 0), calendar)
  if (date === null) return null
  const names = datesNames(section, calendar, env)
  const hours = Math.floor(seconds / 3600) % 24
  const minutes = Math.floor(seconds / 60) % 60
  const small = (n, len) => smallNumber(n, len, env)

  const shown = (x, i) => {
    switch (x.t) {
      case 'fraction':
        return env.separators.decimal + convert(subseconds.slice(0, x.len))
      case 'elapsed':
        return convert(pad(Math.floor(seconds / ELAPSED_SECONDS[x.part]), x.len))
      case 'ampm':
        return shownHalf(x.v, hours >= 12, names)
      case 'text':
        return env.general(size)
      case 'date':
        break
      default:
        return literalText(x)
    }
    const { part, len } = x
    const unit = part === 'm' && (len > 2 || !isMinutes(tokens, i)) ? null : part
    // in "[h] h" the second one is the same count
    if (elapsed.has(unit)) return convert(pad(Math.floor(seconds / ELAPSED_SECONDS[unit]), len))
    switch (part) {
      case 'y':
        return shownYear(date, len, calendar, convert)
      case 'b':
        return convert(len <= 2 ? pad((date.y + 543) % 100, 2) : pad((date.y + 543) % 10000, 4))
      case 'e':
        return shownEraYear(date, len, names, section.locale?.firstYear && hasEraName(tokens), env)
      case 'g':
        return shownEra(date, len, names)
      case 'm':
        if (len <= 2) return small(unit === 'm' ? minutes : date.m, len)
        if (len === 3) return names.months[date.m - 1][1]
        return names.months[date.m - 1][len === 5 ? 0 : 2]
      case 'd':
        if (len <= 2) return small(date.d, len)
        return names.days[date.weekday][len === 3 ? 0 : 1]
      case 'h':
        return small(twelveHours ? ((hours + 11) % 12) + 1 : hours, Math.min(len, 2))
      default:
        return small(seconds % 60, Math.min(len, 2))
    }
  }
  return sign + tokens.map(shown).join('')
}

/** A day, a month or a time: 12 is 十二 in the numerals that have place names. */
function smallNumber(n, len, env) {
  const { numerals } = env
  if (!numerals?.inDates || n < 10) return env.convert(pad(n, len))
  const text = placeValue(String(n), numerals)
  // the tenth month is 十, not 一十
  return numerals.shortTen && n < 20 ? text.slice(1) : text
}

/* ------------------------------------------------------------------ */
/* Calendars                                                           */
/* ------------------------------------------------------------------ */

const JAPANESE = 3
const TAIWAN = 4
const KOREAN = 5
const HIJRI = 6
const THAI = 7
const UM_AL_QURA = 23

/** The Windows number of the calendar of a section: B1 and B2 stand back behind a locale. */
function calendarOf(section) {
  if (section.locale?.calendar) return section.locale.calendar
  const mark = section.tokens.findLast((x) => x.t === 'calendar')
  return mark?.hijri && !section.locale ? HIJRI : 1
}

const WEEK = 7
const LEAP_DAY_1900 = 60
/** Days of 30 Hijri years, and the serial number 0 counted from the first of them. */
const HIJRI_CYCLE = 10631
const HIJRI_ZERO = 466935

/**
 * Date of a whole serial number of the 1900 system, with its 29 February 1900. null when the calendar has none.
 */
export function calendarDate(serial, calendar = 1) {
  if (serial < 0 || serial >= MAX_SERIAL) return null
  const weekday = (serial + 6) % WEEK
  if (calendar === HIJRI || calendar === UM_AL_QURA) {
    const date = hijriDate(serial)
    return date && { ...date, weekday, serial }
  }
  if (serial === 0) return { y: 1900, m: 1, d: 0, weekday, serial }
  if (serial === LEAP_DAY_1900) return { y: 1900, m: 2, d: 29, weekday, serial }
  const day = new Date(Date.UTC(1900, 0, serial > LEAP_DAY_1900 ? serial - 1 : serial))
  return { y: day.getUTCFullYear(), m: day.getUTCMonth() + 1, d: day.getUTCDate(), weekday, serial }
}

/** The arithmetic Hijri calendar that Microsoft publishes for Windows and Office ("Kuwaiti algorithm"). */
function hijriDate(serial) {
  if (serial === LEAP_DAY_1900) return null
  if (serial < 2) return { y: 1317, m: 8, d: 29 }
  if (serial < LEAP_DAY_1900) return { y: 1317, m: serial < 32 ? 9 : 10, d: 1 + ((serial - 2) % 30) }
  const yearLength = HIJRI_CYCLE / 30
  const shift = 8.01 / 60
  const days = serial + HIJRI_ZERO
  const cycle = Math.floor(days / HIJRI_CYCLE)
  let rest = days % HIJRI_CYCLE
  const year = Math.floor((rest - shift) / yearLength)
  rest -= Math.floor(year * yearLength + shift)
  const month = Math.floor((rest + 28.5001) / 29.5)
  const y = 30 * cycle + year
  return month === 13 ? { y, m: 12, d: 30 } : { y, m: month, d: rest - Math.floor(29.5001 * month - 29) }
}

/** First serial number, letter and name of the Japanese eras. */
const ERAS = [
  [43586, 'R', '令和'],
  [32516, 'H', '平成'],
  [9856, 'S', '昭和'],
  [4595, 'T', '大正'],
  [0, 'M', '明治']
]
const MEIJI_YEAR_0 = 1867

function japaneseEra(date) {
  const [start, letter, name] = ERAS.find(([first]) => date.serial >= first)
  const firstYear = start === 0 ? MEIJI_YEAR_0 + 1 : calendarDate(start).y
  return { letter, name, year: date.y - firstYear + 1 }
}

/** Years of the calendars that differ from the Gregorian one in the year only. */
function yearIn(date, calendar) {
  switch (calendar) {
    case JAPANESE:
      return japaneseEra(date).year
    case TAIWAN:
      return date.y > 1911 ? date.y - 1911 : date.y
    case KOREAN:
      return date.y + 2333
    case THAI:
      return date.y + 543
    default:
      return date.y
  }
}

function shownYear(date, len, calendar, convert) {
  const year = yearIn(date, calendar)
  // the years of an era are not padded to four digits
  if (calendar === JAPANESE || calendar === TAIWAN) return convert(len <= 2 ? pad(year % 100, 2) : String(year))
  return convert(len <= 2 ? pad(year % 100, 2) : pad(year % 10000, 4))
}

function shownEraYear(date, len, names, firstYear, env) {
  if (names.tag === 'ja') {
    const { year } = japaneseEra(date)
    return year === 1 && firstYear ? '元' : smallNumber(year, Math.min(len, 2), env)
  }
  if (names.tag === 'zh-Hant' && date.y > 1911) {
    const year = date.y - 1911
    return year < 100 ? smallNumber(year, Math.min(len, 2), env) : env.convert(String(year))
  }
  return env.convert(String(date.y))
}

function shownEra(date, len, names) {
  if (names.tag === 'ja') {
    const { letter, name } = japaneseEra(date)
    if (len === 1) return letter
    return len === 2 ? name[0] : name
  }
  if (names.tag === 'zh-Hant' && date.y > 1911) return len <= 2 ? '民國' : '中華民國'
  return ''
}

function hasEraName(tokens) {
  return tokens.some((x) => x.t === 'date' && x.part === 'g' && x.len >= 2)
}

/** Names of months, days and halves of the day for a section. */
function datesNames(section, calendar, env) {
  const own = section.locale?.tag
  const hijri = calendar === HIJRI || calendar === UM_AL_QURA
  // B2 without a locale speaks Arabic
  const tag = own ?? (hijri && !section.locale ? 'ar' : env.locale)
  const names = localeNames(tag)
  return {
    tag: names.tag,
    ampm: names.ampm,
    written: Boolean(own),
    months: hijri ? names.hijriMonths() : ((own ? null : env.months) ?? names.months),
    days: (own ? null : env.days) ?? names.days
  }
}

function shownHalf(token, afternoon, names) {
  if (token === '上午/下午') return afternoon ? '下午' : '上午'
  if (token === 'AM/PM' || names.written) return names.ampm[afternoon ? 1 : 0]
  // A/P keeps the letters as they are written
  return afternoon ? (token[0] === 'a' ? 'p' : 'P') : token[0]
}

/** What a section shows of a date: its date and time parts, their order. */
function describeDateSection(section) {
  const out = {
    date: false,
    time: false
  }
  if (section.kind !== 'date') return out
  let day = -1
  let month = -1
  section.tokens.forEach((x, i) => {
    if (x.t === 'elapsed' || x.t === 'ampm' || x.t === 'fraction') out.time = true
    if (x.t !== 'date') return
    const { part, len } = x
    const minutes = part === 'm' && len <= 2 && isMinutes(section.tokens, i)
    if (part === 'h' || part === 's' || minutes) {
      out.time = true
      return
    }
    out.date = true
    if (part === 'd' && len <= 2 && day < 0) day = i
    if (part === 'm' && len <= 2 && month < 0) month = i
  })
  if (day >= 0 && month >= 0) out.dayFirst = day < month
  return out
}

/* ------------------------------------------------------------------ */
/* A value in a section                                                */
/* ------------------------------------------------------------------ */

/** Digits of a section: [DBNum1] and the like, or the digits a locale code asks for. */
function sectionEnv(section, env) {
  const { numerals: wanted, locale } = section
  if (!wanted) return { ...env, numerals: null, convert: (text) => text }
  const numerals = numeralsOf(wanted, locale?.tag ?? env.locale)
  return { ...env, numerals, convert: (text) => digitsIn(text, numerals) }
}

function check(section) {
  if (section.error !== null) throw new Error(`invalid format code |${section.source}| at ${section.error}`)
}

/** A number in General, by place value (千二百三十四) where the numerals of the section have it. */
function shownGeneral(v, env) {
  const text = formatGeneral(v, env)
  const whole = /^\d+/.exec(text)?.[0]
  if (!env.numerals?.places || text.includes('E')) return env.convert(text)
  return placeValue(whole, env.numerals) + env.convert(text.slice(whole.length))
}

/**
 * A number shown with one section. signed is false when the section writes the sign itself. null for a date that the
 * calendar does not have. Throws when the code is not valid.
 */
function shownInSection(section, v, signed, base) {
  check(section)
  if (section.locale?.system) {
    const code = section.locale.system === 'date' ? systemDateFormat(base.locale) : systemTimeFormat(base.locale)
    return shownInSection(parseSection(code), v, signed, base)
  }
  const env = sectionEnv(section, base)
  env.general = (x) => shownGeneral(x, env)
  const { tokens, kind } = section
  let shown
  switch (kind) {
    case 'date':
      return shownDate(section, v, signed, env)
    case 'literal':
      shown = { text: tokens.map(literalText).join(''), zero: false }
      break
    case 'general':
    case 'text': {
      const general = env.general(Math.abs(v))
      const text = tokens.map((x) => (x.t === 'general' || x.t === 'text' ? general : literalText(x))).join('')
      shown = { text, zero: v === 0 }
      break
    }
    case 'fraction':
      shown = shownFraction(section, v, env)
      break
    case 'scientific':
      shown = shownScientific(section, v, env)
      break
    default:
      shown = shownNumber(section, v, env)
      break
  }
  return v < 0 && signed && !shown.zero ? `-${shown.text}` : shown.text
}

/** Text shown with a text section; other sections leave it as it is. */
function textInSection(section, v) {
  check(section)
  const { kind, tokens } = section
  if (kind !== 'text' && kind !== 'literal' && kind !== 'general') return v
  return tokens.map((x) => (x.t === 'text' || x.t === 'general' ? v : literalText(x))).join('')
}

function meets(v, { op, limit }) {
  switch (op) {
    case '=':
      return v === limit
    case '<>':
      return v !== limit
    case '>':
      return v > limit
    case '>=':
      return v >= limit
    case '<':
      return v < limit
    default:
      return v <= limit
  }
}

/** Whether a section with a condition writes no sign of its own accord: all its numbers are negative. */
function writesSign(condition) {
  if (!condition) return true
  const { op, limit } = condition
  return !((op === '<' && limit <= 0) || ((op === '<=' || op === '=') && limit < 0))
}

/** Whether the section for the rest of the numbers after one condition writes the sign. */
function restWritesSign({ op, limit }) {
  return op === '=' || ((op === '>' || op === '>=') && limit >= 0)
}

const GENERAL_CODE = 'General'

/**
 * The section that shows a number: the first one whose condition it meets. Sections without conditions stand for
 * positive, negative and zero. null when there are conditions and the number meets none.
 */
export function chooseSection(sections, v) {
  const [first, second, third] = sections
  const condition = first.condition ?? (second?.condition ? { op: '>', limit: 0 } : null)
  if (!condition) {
    if (!second || v > 0 || (v === 0 && !third)) return { section: first, signed: true }
    return v < 0 ? { section: second, signed: false } : { section: third, signed: true }
  }
  if (meets(v, condition)) return { section: first, signed: writesSign(condition) }
  if (!third && !second?.condition)
    return { section: second ?? parseSection(GENERAL_CODE), signed: restWritesSign(condition) }
  if (meets(v, second.condition ?? { op: '<', limit: 0 }))
    return { section: second, signed: second.condition ? writesSign(second.condition) : false }
  return third ? { section: third, signed: true } : null
}

/* ------------------------------------------------------------------ */
/* Format codes                                                        */
/* ------------------------------------------------------------------ */

/** The sections of a format code as they are written. */
export function splitSections(code) {
  const out = []
  let start = 0
  for (let i = 0; i < code.length; i += 1) {
    const c = code[i]
    if (c === '"') {
      i = code.indexOf('"', i + 1)
      if (i < 0) throw new Error(`invalid format code |${code}|: a quotation mark is not closed`)
    } else if (c === '\\' || c === '_' || c === '*') i += 1
    else if (c === ';') {
      out.push(code.slice(start, i))
      start = i + 1
    }
  }
  out.push(code.slice(start))
  return out
}

/** The sections for numbers and the one for text, which is the fourth one or the last one with "@". */
export const readFormat = remember((code) => {
  let numbers = splitSections(code).map(parseSection)
  if (numbers.length > 4) throw new Error(`invalid format code |${code}|: more than four sections`)
  let text = null
  const last = numbers.at(-1)
  if (numbers.length === 4 || last.tokens.some((x) => x.t === 'text')) {
    text = last
    numbers = numbers.slice(0, -1)
  }
  const textOnly = numbers.length === 0
  if (textOnly) numbers = [parseSection(GENERAL_CODE)]
  return { numbers, text: text ?? parseSection('@'), textOnly }
})

/**
 * Whether a format code can stand in a workbook. TEXT is more tolerant: it shows letters that have neither quotes nor a
 * backslash ("0 Kč"), and so does formatNumber.
 */
export function isValid(code) {
  try {
    const { numbers, text } = readFormat(code)
    return [...numbers, text].every((x) => x.error === null && x.unquoted === null)
  } catch {
    return false
  }
}

/** What the first section of a code shows: { date, time, percent, dayFirst }. */
export function describeFormat(code) {
  let section
  try {
    section = parseSection(splitSections(code)[0])
  } catch {
    return { date: false, time: false, percent: false }
  }
  return { ...describeDateSection(section), percent: section.tokens.some((x) => x.t === 'percent') }
}

/**
 * A value shown with a format code: { text, color, fill }.
 *
 * - text is null for a date that the calendar does not have, where Excel shows ##### and TEXT gives #VALUE!. It is
 *   "#####" when the number meets no condition of the code.
 * - color is as the code writes it, "Red" or "Color12", or null.
 * - fill is { index, char }: the place in text that char fills up to the width of the cell, or null.
 *
 * Dates are serial numbers. Options: date1904, and separators, locale, months and days in place of those of withLocale.
 * Throws when the code is not valid.
 */
export function formatParts(code, value, options = {}) {
  const { separators, locale, months, days } = getLocale()
  const env = {
    date1904: Boolean(options.date1904),
    separators: options.separators ?? separators,
    locale: options.locale ?? locale,
    // names set for the workbook do not stand in for those of another locale
    months: options.months ?? (options.locale ? undefined : months),
    days: options.days ?? (options.locale ? undefined : days)
  }
  const format = readFormat(code)
  let section
  let text
  if (typeof value === 'number') {
    const hit = chooseSection(format.numbers, value)
    if (hit === null) return { text: '#####', color: null, fill: null }
    section = hit.section
    text = shownInSection(section, value, hit.signed, env)
  } else {
    section = format.text
    text = textInSection(section, typeof value === 'boolean' ? (value ? 'TRUE' : 'FALSE') : String(value))
  }
  const { color } = section
  // the last asterisk counts
  const filled = section.tokens.findLast((x) => x.t === 'fill')
  if (!filled || text === null) return { text, color, fill: null }
  const index = text.slice(0, text.lastIndexOf(FILL)).replaceAll(FILL, '').length
  return { text: text.replaceAll(FILL, ''), color, fill: { index, char: filled.v } }
}

/** The text of a value in a format code, see formatParts. */
export function formatNumber(code, value, options) {
  return formatParts(code, value, options).text
}

/**
 * A number the way General shows it in a cell that is wide enough: 11 characters at most, not counting the sign, with
 * an exponent for what does not fit.
 */
export function formatGeneral(value, options = {}) {
  if (typeof value !== 'number') return typeof value === 'boolean' ? (value ? 'TRUE' : 'FALSE') : String(value)
  const decimal = (options.separators ?? getLocale().separators).decimal
  const sign = value < 0 ? '-' : ''
  const x = toDecimal(value)
  if (x.digits === '') return '0'
  const exponent = x.exp - 1
  const join = (whole, fraction) => sign + whole + (fraction && decimal + fraction)
  if (exponent >= -9 && exponent <= 10) {
    const room = Math.min(9, Math.max(0, 9 - exponent))
    const shown = roundDecimal(x, room)
    const exact = shown.digits === x.digits && shown.exp === x.exp
    if ((exponent >= -4 || exact) && shown.exp <= 11) return join(integerDigits(shown) || '0', fractionDigits(shown))
  }
  const mantissa = roundDecimal({ digits: x.digits, exp: 1 }, 5)
  const power = exponent + mantissa.exp - 1
  const one = { digits: mantissa.digits, exp: 1 }
  return `${join(integerDigits(one), fractionDigits(one))}E${power < 0 ? '-' : '+'}${pad(Math.abs(power), 2)}`
}
