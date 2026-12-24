import * as error from './utils/error.js'
import * as utils from './utils/common.js'
import { MAX_CELLS } from './utils/arrays.js'
import { parseNumericText, parseValueText, toLogical, toNumber, toText } from './utils/convert.js'
import { delimiterLengths } from './utils/delimiters.js'
import { currencyAround } from './utils/currency.js'
import { getLocale } from './utils/locale.js'
import { foldCase, lowerCase, upperCase } from './utils/letter-case.js'
import { formatNumber } from './utils/number-format.js'
import { RegexError, compilePattern } from './utils/regex.js'
import { createWildcardMatcher } from './utils/wildcard.js'

// A longer text is #VALUE! in Excel
const MAX_TEXT_LENGTH = 32767
const MAX_INTEGER = 2147483647

function checkLength(text) {
  return text.length > MAX_TEXT_LENGTH ? error.value : text
}

function toTexts(values) {
  return [values].flat(Infinity).map(toText)
}

// An argument that must be 0 or 1, as a logical value; empty is 0
function toOption(value) {
  const number = toNumber(value)

  if (number instanceof Error) {
    return number
  }

  const option = Math.trunc(number)

  return option === 0 || option === 1 ? option === 1 : error.value
}

// Excel counts a character outside the basic plane, an emoji for instance, as one
const SURROGATE_PAIR = /[\ud800-\udbff][\udc00-\udfff]/

function countCharacters(text) {
  return SURROGATE_PAIR.test(text) ? Array.from(text).length : text.length
}

// Index in the text behind its first `count` characters
function indexAfter(text, count) {
  if (count <= 0) {
    return 0
  }

  if (count >= text.length || !SURROGATE_PAIR.test(text)) {
    return Math.min(count, text.length)
  }

  let index = 0

  for (let i = 0; i < count && index < text.length; i++) {
    index += text.codePointAt(index) > 0xffff ? 2 : 1
  }

  return index
}

// Shared implementation of FIND and SEARCH; `locate` returns the index of the first match from an index on, or -1
function findText(find_text, within_text, start_num, locate) {
  const wanted = toText(find_text)
  const text = toText(within_text)
  const start = start_num === undefined ? 1 : toNumber(start_num)
  const someError = utils.anyError(wanted, text, start)

  if (someError) {
    return someError
  }

  const first = Math.trunc(start)

  if (first < 1 || first > countCharacters(text) + 1) {
    return error.value
  }

  const index = locate(text, wanted, indexAfter(text, first - 1))

  return index < 0 ? error.value : countCharacters(text.slice(0, index)) + 1
}

/**
 * Decimal digits of a non-negative number, its 15 significant ones rounded half up at `decimals` places, or to tens,
 * hundreds, ... when negative.
 */
function decimalText(number, decimals) {
  const [mantissa, exponent] = number.toExponential(14).split('e')
  const digits = mantissa.replace('.', '')
  const kept = Number(exponent) + 1 + decimals
  let scaled = '0'

  if (kept >= digits.length) {
    scaled = digits.padEnd(kept, '0')
  } else if (kept >= 0) {
    scaled = String(Number(digits.slice(0, kept)) + (digits[kept] >= '5' ? 1 : 0))
  }

  if (/^0*$/.test(scaled)) {
    scaled = '0'
  }

  if (decimals <= 0) {
    return scaled === '0' ? scaled : scaled + '0'.repeat(-decimals)
  }

  const padded = scaled.padStart(decimals + 1, '0')

  return padded.slice(0, -decimals) + '.' + padded.slice(-decimals)
}

/** Digits with a decimal point, written with the separators of the locale. */
function localNumber(digits, grouped) {
  const { decimal, group } = getLocale().separators
  const [whole, fraction] = digits.split('.')
  const start = grouped ? whole.replace(/\B(?=(\d{3})+$)/g, () => group) : whole

  return fraction === undefined ? start : start + decimal + fraction
}

// The characters 128 to 159 of Windows-1252, the character set of Excel in English; the others are those of Latin-1
const WINDOWS_1252 = '€\x81‚ƒ„…†‡ˆ‰Š‹Œ\x8DŽ\x8F\x90‘’“”•–—˜™š›œ\x9DžŸ'

function elementToText(value, isStrict) {
  if (value instanceof Error) {
    return value.message
  }

  return isStrict && typeof value === 'string' ? '"' + value.replace(/"/g, '""') + '"' : toText(value)
}

const THAI_DIGITS = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า']
const THAI_PLACES = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน']

// Words for the digits of a number below a million; `follows` tells whether millions come before it
function thaiGroup(digits, follows) {
  return Array.from(digits, (char, i) => {
    const digit = Number(char)
    const place = digits.length - 1 - i

    if (digit === 0) {
      return ''
    }

    if (place === 0 && digit === 1 && (digits.length > 1 || follows)) {
      return 'เอ็ด'
    }

    if (place === 1 && digit <= 2) {
      return digit === 1 ? 'สิบ' : 'ยี่สิบ'
    }

    return THAI_DIGITS[digit] + THAI_PLACES[place]
  }).join('')
}

function thaiNumber(digits) {
  if (digits === '0') {
    return THAI_DIGITS[0]
  }

  const groups = []

  for (let end = digits.length; end > 0; end -= 6) {
    groups.unshift(digits.slice(Math.max(0, end - 6), end).replace(/^0+/, ''))
  }

  return groups.map((group, i) => thaiGroup(group, i > 0)).join('ล้าน')
}

const HALF_KANA = '｡｢｣､･ｦｧｨｩｪｫｬｭｮｯｰｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝﾞﾟ'
const FULL_KANA =
  '。「」、・ヲァィゥェォャュョッーアイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン゛゜'
const VOICED_BASE = 'カキクケコサシスセソタチツテトハヒフヘホウ'
const VOICED = 'ガギグゲゴザジズゼゾダヂヅデドバビブベボヴ'
const SEMI_VOICED_BASE = 'ハヒフヘホ'
const SEMI_VOICED = 'パピプペポ'

function toHalfWidth(text) {
  const halfKana = (char) => HALF_KANA[FULL_KANA.indexOf(char)]

  return Array.from(text, (char) => {
    if (char >= '！' && char <= '～') {
      return String.fromCharCode(char.charCodeAt(0) - 0xfee0)
    }

    if (char === '\u3000') {
      return ' '
    }

    if (VOICED.includes(char)) {
      return halfKana(VOICED_BASE[VOICED.indexOf(char)]) + 'ﾞ'
    }

    if (SEMI_VOICED.includes(char)) {
      return halfKana(SEMI_VOICED_BASE[SEMI_VOICED.indexOf(char)]) + 'ﾟ'
    }

    return FULL_KANA.includes(char) ? halfKana(char) : char
  }).join('')
}

function toFullWidth(text) {
  const fullKana = (char) => FULL_KANA[HALF_KANA.indexOf(char)]

  return text.replace(/[ -~]|([｡-ﾟ])([ﾞﾟ]?)/g, (match, kana, mark) => {
    if (!kana) {
      return match === ' ' ? '\u3000' : String.fromCharCode(match.charCodeAt(0) + 0xfee0)
    }

    const full = fullKana(kana)
    const [bases, marked] = mark === 'ﾞ' ? [VOICED_BASE, VOICED] : [SEMI_VOICED_BASE, SEMI_VOICED]

    if (mark && bases.includes(full)) {
      return marked[bases.indexOf(full)]
    }

    return full + (mark && fullKana(mark))
  })
}

/**
 * Returns the text of an array or range.
 *
 * Category: Text
 *
 * @param {*} array The array to return as text.
 * @param {*} [format] Optional. 0 (default) for a concise text, 1 for a strict one with braces, separators and quoted texts.
 * @returns
 */
export function ARRAYTOTEXT(array, format) {
  if (arguments.length < 1) {
    return error.value
  }

  const isStrict = toOption(format)

  if (isStrict instanceof Error) {
    return isStrict
  }

  const rows = Array.isArray(array) ? array.map((row) => [row].flat()) : [[array]]
  const texts = rows.map((row) => row.map((value) => elementToText(value, isStrict)))

  return checkLength(isStrict ? '{' + texts.map((row) => row.join(',')).join(';') + '}' : texts.flat().join(', '))
}

/**
 * Changes full-width letters and katakana within a text to half-width ones.
 *
 * Category: Text
 *
 * @param {*} text The text to change.
 * @returns
 */
export function ASC(text) {
  if (text === undefined) {
    return error.value
  }

  text = toText(text)

  return text instanceof Error ? text : toHalfWidth(text)
}

/**
 * Converts a number to Thai text and adds the suffix "Baht".
 *
 * Category: Text
 *
 * @param {*} number The number to convert.
 * @returns
 */
export function BAHTTEXT(number) {
  if (number === undefined) {
    return error.value
  }

  number = toNumber(number)

  if (number instanceof Error) {
    return number
  }

  const [baht, satang] = decimalText(Math.abs(number), 2).split('.')
  const isWhole = satang === '00'
  const bahtText = baht !== '0' || isWhole ? thaiNumber(baht) + 'บาท' : ''
  const satangText = isWhole ? 'ถ้วน' : thaiNumber(String(Number(satang))) + 'สตางค์'

  return (number < 0 ? 'ลบ' : '') + bahtText + satangText
}

/**
 * Returns the character specified by the code number.
 *
 * Category: Text
 *
 * @param {*} number A number between 1 and 255 specifying which character you want. The character is from the character set used by your computer. Note: Excel for the web supports only CHAR(9), CHAR(10), CHAR(13), and CHAR(32) and above.
 * @returns
 */
export function CHAR(number) {
  number = toNumber(number)

  if (number instanceof Error) {
    return number
  }

  const code = Math.trunc(number)

  if (code < 1 || code > 255) {
    return error.value
  }

  return code >= 128 && code < 160 ? WINDOWS_1252[code - 128] : String.fromCharCode(code)
}

/**
 * Removes all nonprintable characters from text.
 *
 * Category: Text
 *
 * @param {*} text Any worksheet information from which you want to remove nonprintable characters.
 * @returns
 */
export function CLEAN(text) {
  text = toText(text)

  // eslint-disable-next-line no-control-regex
  return text instanceof Error ? text : text.replace(/[\0-\x1F]/g, '')
}

/**
 * Returns a numeric code for the first character in a text string.
 *
 * Category: Text
 *
 * @param {*} text The text for which you want the code of the first character.
 * @returns
 */
export function CODE(text) {
  text = toText(text)

  if (text instanceof Error) {
    return text
  }

  if (text === '') {
    return error.value
  }

  const code = text.charCodeAt(0)

  if (code < 128 || (code >= 160 && code < 256)) {
    return code
  }

  // a character outside of the character set counts as a question mark
  const index = WINDOWS_1252.indexOf(text[0])

  return index < 0 ? 63 : index + 128
}

/**
 * Joins several text items into one text item.
 *
 * Category: Text
 *
 * @returns
 */
export function CONCATENATE(...args) {
  const texts = toTexts(args)

  return texts.find((text) => text instanceof Error) || checkLength(texts.join(''))
}

export const CONCAT = CONCATENATE

/**
 * Changes half-width letters and katakana within a text to full-width ones.
 *
 * Category: Text
 *
 * @param {*} text The text to change.
 * @returns
 */
export function DBCS(text) {
  if (text === undefined) {
    return error.value
  }

  text = toText(text)

  return text instanceof Error ? text : toFullWidth(text)
}

/**
 * Converts a number to text, using the $ (dollar) currency format.
 *
 * Category: Text
 *
 * @param {*} number A number, a reference to a value containing a number, or a formula that evaluates to a number.
 * @param {*} [decimals] Optional. The number of digits to the right of the decimal point. If this is negative, the number is rounded to the left of the decimal point. If you omit decimals, it is assumed to be 2.
 * @returns
 */
export function DOLLAR(number, decimals = 2) {
  if (number === undefined) {
    return error.value
  }

  number = toNumber(number)
  decimals = toNumber(decimals)

  const someError = utils.anyError(number, decimals)

  if (someError) {
    return someError
  }

  decimals = Math.trunc(decimals)

  if (decimals > 127) {
    return error.value
  }

  const digits = decimalText(Math.abs(number), decimals)
  const [before, after] = currencyAround()
  const amount = before + localNumber(digits, true) + after

  if (number >= 0 || !/[1-9]/.test(digits)) {
    return amount
  }

  // the parentheses are those of the United States
  return getLocale().locale === 'en-US' ? '(' + amount + ')' : '-' + amount
}

/**
 * Percent-encodes a text for use in a URL.
 *
 * Category: Web
 *
 * @param {*} text The text to encode.
 * @returns
 */
export function ENCODEURL(text) {
  if (text === undefined) {
    return error.value
  }

  text = toText(text)

  if (text instanceof Error) {
    return text
  }

  // half of a surrogate pair has no UTF-8 form
  if (!text.isWellFormed()) {
    return error.value
  }

  return encodeURIComponent(text).replace(/[!'()*]/g, (char) => '%' + char.charCodeAt(0).toString(16).toUpperCase())
}

/**
 * Checks to see if two text values are identical.
 *
 * Category: Text
 *
 * @param {*} text1 The first text string.
 * @param {*} text2 The second text string.
 * @returns
 */
export function EXACT(text1, text2) {
  if (arguments.length !== 2) {
    return error.na
  }

  text1 = toText(text1)
  text2 = toText(text2)

  return utils.anyError(text1, text2) || text1 === text2
}

/**
 * Locate one text string within a second text string, and return the number of the starting position of the first text string from the first character of the second text string.
 *
 * Category: Text
 *
 * @param {*} find_text The text you want to find.
 * @param {*} within_text The text containing the text you want to find.
 * @param {*} [start_num] Optional. Specifies the character at which to start the search. The first character in within_text is character number 1. If you omit start_num, it is assumed to be 1.
 * @returns
 */
export function FIND(find_text, within_text, start_num) {
  if (arguments.length < 2) {
    return error.na
  }

  return findText(find_text, within_text, start_num, (text, wanted, from) => text.indexOf(wanted, from))
}

/**
 * Formats a number as text with a fixed number of decimals.
 *
 * Category: Text
 *
 * @param {*} number The number you want to round and convert to text.
 * @param {*} [decimals] Optional. The number of digits to the right of the decimal point.
 * @param {*} [no_commas] Optional. A logical value that, if TRUE, prevents FIXED from including commas in the returned text.
 * @returns
 */
export function FIXED(number, decimals = 2, no_commas = false) {
  number = toNumber(number)
  decimals = toNumber(decimals)
  no_commas = toLogical(no_commas)

  const someError = utils.anyError(number, decimals, no_commas)

  if (someError) {
    return someError
  }

  decimals = Math.trunc(decimals)

  if (decimals > 127) {
    return error.value
  }

  const digits = decimalText(Math.abs(number), decimals)
  const sign = number < 0 && /[1-9]/.test(digits) ? '-' : ''

  return sign + localNumber(digits, !no_commas)
}

/**
 * Returns the leftmost characters from a text value.
 *
 * Category: Text
 *
 * @param {*} text The text string that contains the characters you want to extract.
 * @param {*} [num_chars] Optional. Specifies the number of characters you want LEFT to extract.
 * @returns
 */
export function LEFT(text, num_chars) {
  text = toText(text)

  const count = arguments.length > 1 ? toNumber(num_chars) : 1
  const someError = utils.anyError(text, count)

  if (someError) {
    return someError
  }

  return Math.trunc(count) < 0 ? error.value : text.slice(0, indexAfter(text, Math.trunc(count)))
}

/**
 * Returns the number of characters in a text string
 *
 * Category: Text
 *
 * @param {*} text The text whose length you want to find. Spaces count as characters.
 * @returns
 */
export function LEN(text) {
  if (arguments.length === 0) {
    return error.error
  }

  text = toText(text)

  return text instanceof Error ? text : countCharacters(text)
}

/**
 * Converts text to lowercase.
 *
 * Category: Text
 *
 * @param {*} text The text you want to convert to lowercase. LOWER does not change characters in text that are not letters.
 * @returns
 */
export function LOWER(text) {
  if (arguments.length !== 1) {
    return error.value
  }

  text = toText(text)

  return text instanceof Error ? text : lowerCase(text)
}

/**
 * Returns a specific number of characters from a text string starting at the position you specify
 *
 * Category: Text
 *
 * @param {*} text The text string containing the characters you want to extract.
 * @param {*} start_num The position of the first character you want to extract in text. The first character in text has start_num 1, and so on.
 * @param {*} num_chars Specifies the number of characters you want MID to return from text.
 * @returns
 */
export function MID(text, start_num, num_chars) {
  if (arguments.length < 3) {
    return error.value
  }

  text = toText(text)
  start_num = toNumber(start_num)
  num_chars = toNumber(num_chars)

  const someError = utils.anyError(text, start_num, num_chars)

  if (someError) {
    return someError
  }

  const start = Math.trunc(start_num)
  const count = Math.trunc(num_chars)

  if (start < 1 || count < 0 || start > MAX_INTEGER || count > MAX_INTEGER) {
    return error.value
  }

  return text.slice(indexAfter(text, start - 1), indexAfter(text, start - 1 + count))
}

/**
 * Converts text to number in a locale-independent manner.
 *
 * Category: Text
 *
 * @param {*} text The text to convert to a number.
 * @param {*} [decimal_separator] Optional. The character used to separate the integer and fractional part of the result.
 * @param {*} [group_separator] Optional. The character used to separate groupings of numbers, such as thousands from hundreds and millions from thousands.
 * @returns
 */
export function NUMBERVALUE(text, decimal_separator, group_separator) {
  if (typeof text === 'number' || text instanceof Error) {
    return text
  }

  if (text === undefined || text === null) {
    return 0
  }

  if (typeof text === 'boolean' || Array.isArray(text)) {
    return error.value
  }

  // the first character of a separator counts, an empty one is not allowed
  const own = getLocale().separators
  const separators = [decimal_separator ?? own.decimal, group_separator ?? (own.group || ' ')].map(toText)
  const someError = utils.anyError(...separators)

  if (someError) {
    return someError
  }

  if (separators.includes('')) {
    return error.value
  }

  const decimal = separators[0][0]
  let group = separators[1][0]

  if ((group_separator === undefined || group_separator === null) && decimal === group) {
    group = decimal === ',' ? '.' : ','
  }

  if (decimal === group) {
    return error.value
  }

  const compact = toText(text).replace(/\s+/g, '')

  if (compact === '') {
    return 0
  }

  let end = compact.length

  while (compact[end - 1] === '%') {
    end--
  }

  const parts = compact.slice(0, end).split(decimal)

  if (parts.length > 2 || (parts.length === 2 && parts[1].includes(group))) {
    return error.value
  }

  parts[0] = parts[0].split(group).join('')

  return parts.some((part) => /[.,]/.test(part))
    ? error.value
    : (parseNumericText(parts.join('.') + compact.slice(end)) ?? error.value)
}

/**
 * Returns the phonetic (furigana) characters of a text. A plain value carries none, so the text itself is returned.
 *
 * Category: Text
 *
 * @param {*} text The text.
 * @returns
 */
export function PHONETIC(text) {
  return text === undefined ? error.value : toText(text)
}

/**
 * Capitalizes the first letter in each word of a text value.
 *
 * Category: Text
 *
 * @param {*} text Text enclosed in quotation marks, a formula that returns text, or a reference to a value containing the text you want to partially capitalize.
 * @returns
 */
export function PROPER(text) {
  text = toText(text)

  if (text instanceof Error) {
    return text
  }

  return text.replace(/[\p{L}\p{M}]+/gu, (word) => {
    const [first] = word

    return upperCase(first) + lowerCase(word.slice(first.length))
  })
}

// Shared implementation of the REGEX functions: an invalid pattern, or one that takes too many steps, is #VALUE!
function searchPattern(pattern, case_sensitivity, search) {
  const source = toText(pattern)
  const ignoreCase = toOption(case_sensitivity)
  const someError = utils.anyError(source, ignoreCase)

  if (someError) {
    return someError
  }

  try {
    return search(compilePattern(source, ignoreCase))
  } catch (exception) {
    if (exception instanceof RegexError) {
      return error.value
    }

    throw exception
  }
}

// Expands $n, ${n}, ${name} and $$; undefined when a brace is not closed
/** What the group of a number or a name captured; of several groups with the name, the first one that did. */
function groupNamed(match, name) {
  if (/^\d+$/.test(name)) {
    return match[Number(name)]
  }

  return match[match.names.find((known) => known.name === name && match[known.group] !== undefined)?.group]
}

function expandReplacement(replacement, match) {
  let isValid = true

  const expanded = replacement.replace(/\$(?:(\$)|(\d\d?)|\{([^}]*)(\}?))/g, (_, dollar, digits, name, brace) => {
    if (dollar) {
      return '$'
    }

    if (digits) {
      // two digits are one group number only when there is such a group
      return digits.length === 1 || Number(digits) < match.length
        ? (match[Number(digits)] ?? '')
        : (match[Number(digits[0])] ?? '') + digits[1]
    }

    if (!brace) {
      isValid = false
    }

    return groupNamed(match, name) ?? ''
  })

  return isValid ? expanded : undefined
}

/**
 * Extracts the parts of a text that match a regular expression.
 *
 * Category: Text
 *
 * @param {*} text The text to search in.
 * @param {*} pattern The regular expression.
 * @param {*} [return_mode] Optional. 0 (default) for the first match, 1 for all matches, 2 for the capturing groups of the first match.
 * @param {*} [case_sensitivity] Optional. 0 (default) for a case-sensitive match, 1 for a case-insensitive one.
 * @returns
 */
export function REGEXEXTRACT(text, pattern, return_mode, case_sensitivity) {
  if (arguments.length < 2) {
    return error.value
  }

  text = toText(text)
  return_mode = toNumber(return_mode)

  const someError = utils.anyError(text, return_mode)

  if (someError) {
    return someError
  }

  const mode = Math.trunc(return_mode)

  if (mode < 0 || mode > 2) {
    return error.value
  }

  return searchPattern(pattern, case_sensitivity, (regex) => {
    if (mode === 1) {
      const matches = regex.matchAll(text)

      return matches.length === 0 ? error.na : matches.map((match) => [match[0]])
    }

    const match = regex.exec(text)

    if (!match) {
      return error.na
    }

    if (mode === 0) {
      return match[0]
    }

    return [match.length > 1 ? match.slice(1).map((group) => group ?? '') : [match[0]]]
  })
}

/**
 * Replaces the parts of a text that match a regular expression.
 *
 * Category: Text
 *
 * @param {*} text The text to replace in.
 * @param {*} pattern The regular expression.
 * @param {*} replacement The text to put in place of a match; $1 or ${1} stands for a capturing group, ${name} for a named one.
 * @param {*} [occurrence] Optional. Which match to replace, counted from the end when negative. 0 (default) replaces all.
 * @param {*} [case_sensitivity] Optional. 0 (default) for a case-sensitive match, 1 for a case-insensitive one.
 * @returns
 */
export function REGEXREPLACE(text, pattern, replacement, occurrence, case_sensitivity) {
  if (arguments.length < 3) {
    return error.value
  }

  text = toText(text)
  replacement = toText(replacement)
  occurrence = toNumber(occurrence)

  const someError = utils.anyError(text, replacement, occurrence)

  if (someError) {
    return someError
  }

  const instance = Math.trunc(occurrence)

  return searchPattern(pattern, case_sensitivity, (regex) => {
    const matches = regex.matchAll(text)
    const chosen = instance === 0 ? matches : [matches.at(instance > 0 ? instance - 1 : instance)].filter(Boolean)

    let result = ''
    let last = 0

    for (const match of chosen) {
      const expanded = expandReplacement(replacement, match)

      if (expanded === undefined) {
        return error.value
      }

      result += text.slice(last, match.index) + expanded
      last = match.index + match[0].length

      if (result.length > MAX_TEXT_LENGTH) {
        return error.value
      }
    }

    return checkLength(result + text.slice(last))
  })
}

/**
 * Checks whether any part of a text matches a regular expression.
 *
 * Category: Text
 *
 * @param {*} text The text to search in.
 * @param {*} pattern The regular expression.
 * @param {*} [case_sensitivity] Optional. 0 (default) for a case-sensitive match, 1 for a case-insensitive one.
 * @returns
 */
export function REGEXTEST(text, pattern, case_sensitivity) {
  if (arguments.length < 2) {
    return error.value
  }

  text = toText(text)

  return text instanceof Error ? text : searchPattern(pattern, case_sensitivity, (regex) => regex.exec(text) !== null)
}

/**
 * Replaces characters within text
 *
 * Category: Text
 *
 * @param {*} old_text Text in which you want to replace some characters.
 * @param {*} num_chars The number of characters in old_text that you want REPLACE to replace with new_text.
 * @param {*} length he number of characters in old_text that you want REPLACEB to replace with new_text.
 * @param {*} new_text he text that will replace characters in old_text.
 * @returns
 */
export function REPLACE(old_text, num_chars, length, new_text) {
  if (arguments.length < 4) {
    return error.value
  }

  const text = toText(old_text)
  const start = toNumber(num_chars)
  const count = toNumber(length)
  const replacement = toText(new_text)
  const someError = utils.anyError(text, start, count, replacement)

  if (someError) {
    return someError
  }

  if (start < 1 || count < 0 || Math.trunc(start) > MAX_TEXT_LENGTH || Math.trunc(count) > MAX_TEXT_LENGTH) {
    return error.value
  }

  const begin = Math.trunc(start) - 1

  return checkLength(
    text.slice(0, indexAfter(text, begin)) + replacement + text.slice(indexAfter(text, begin + Math.trunc(count)))
  )
}

/**
 * Repeats text a given number of times.
 *
 * Category: Text
 *
 * @param {*} text The text you want to repeat.
 * @param {*} number_times A positive number specifying the number of times to repeat text.
 * @returns
 */
export function REPT(text, number_times) {
  text = toText(text)

  const times = toNumber(number_times)
  const someError = utils.anyError(text, times)

  if (someError) {
    return someError
  }

  const count = Math.trunc(times)

  return count < 0 || text.length * count > MAX_TEXT_LENGTH ? error.value : text.repeat(count)
}

/**
 * Returns the rightmost characters from a text value
 *
 * Category: Text
 *
 * @param {*} text The text string containing the characters you want to extract.
 * @param {*} [num_chars] Optional. Specifies the number of characters you want RIGHT to extract.
 * @returns
 */
export function RIGHT(text, num_chars) {
  text = toText(text)

  const count = arguments.length > 1 ? toNumber(num_chars) : 1
  const someError = utils.anyError(text, count)

  if (someError) {
    return someError
  }

  if (Math.trunc(count) < 0) {
    return error.value
  }

  return text.slice(indexAfter(text, countCharacters(text) - Math.trunc(count)))
}

/**
 * Finds one text value within another (not case-sensitive)
 *
 * Category: Text
 *
 * @param {*} find_text The text that you want to find.
 * @param {*} within_text The text in which you want to search for the value of the find_text argument.
 * @param {*} [start_num] Optional. The character number in the within_text argument at which you want to start searching.
 * @returns
 */
export function SEARCH(find_text, within_text, start_num) {
  if (arguments.length < 2) {
    return error.value
  }

  return findText(find_text, within_text, start_num, (text, wanted, from) =>
    createWildcardMatcher(wanted).search(text, from)
  )
}

/**
 * Substitutes new text for old text in a text string.
 *
 * Category: Text
 *
 * @param {*} text The text or the reference to a value containing text for which you want to substitute characters.
 * @param {*} old_text The text you want to replace.
 * @param {*} new_text The text you want to replace old_text with.
 * @param {*} [instance_num] Optional. Specifies which occurrence of old_text you want to replace with new_text. If you specify instance_num, only that instance of old_text is replaced. Otherwise, every occurrence of old_text in text is changed to new_text.
 * @returns
 */
export function SUBSTITUTE(text, old_text, new_text, instance_num) {
  if (arguments.length < 3) {
    return error.na
  }

  text = toText(text)
  old_text = toText(old_text)
  new_text = toText(new_text)

  const instance = instance_num === undefined ? undefined : toNumber(instance_num)
  const someError = utils.anyError(text, old_text, new_text, instance)

  if (someError) {
    return someError
  }

  if (instance < 1) {
    return error.value
  }

  if (old_text === '') {
    return text
  }

  if (instance === undefined) {
    const parts = text.split(old_text)
    const length = text.length + (parts.length - 1) * (new_text.length - old_text.length)

    return length > MAX_TEXT_LENGTH ? error.value : parts.join(new_text)
  }

  let index = text.indexOf(old_text)

  for (let i = 2; i <= instance && index >= 0; i++) {
    index = text.indexOf(old_text, index + old_text.length)
  }

  return index < 0 ? text : checkLength(text.slice(0, index) + new_text + text.slice(index + old_text.length))
}

/**
 * Converts its arguments to text.
 *
 * Category: Text
 *
 * @param {*} value The value you want to test.
 * @returns
 */
export function T(value) {
  if (value instanceof Error) {
    return value
  }

  return typeof value === 'string' ? value : ''
}

/**
 * Formats a number and converts it to text.
 *
 * Category: Text
 *
 * @param {*} value A numeric value that you want to be converted into text.
 * @param {*} format_text A text string that defines the formatting that you want to be applied to the supplied value.
 * @returns
 */
export function TEXT(value, format_text) {
  if (arguments.length < 2) {
    return error.na
  }

  if (value instanceof Error) {
    return value
  }

  const code = toText(format_text)

  if (code instanceof Error || code === '') {
    return code
  }

  if (Array.isArray(value)) {
    return error.value
  }

  // a logical value is a text here, and so is a text that is no number or date
  const isText = typeof value === 'boolean' || (typeof value === 'string' && parseValueText(value) === undefined)
  const shown = isText ? value : toNumber(value)

  if (shown instanceof Error) {
    return shown
  }

  try {
    return checkLength(formatNumber(code, shown) ?? error.value)
  } catch {
    // the code is not valid
    return error.value
  }
}

/**
 * Parses an optional integer argument of TEXTAFTER / TEXTBEFORE.
 * Returns the default value when omitted, the error when given an error or an array (#VALUE!),
 * otherwise the number rounded with `round` (an empty cell counts as 0).
 */
function parseTextAroundNumber(value, defaultValue, round) {
  if (value === undefined) {
    return defaultValue
  }

  if (Array.isArray(value)) {
    return error.value
  }

  const number = toNumber(value)

  return number instanceof Error ? number : round(number)
}

/**
 * Shared implementation of TEXTAFTER and TEXTBEFORE.
 *
 * The rules below were measured in Excel (see test/text.js):
 * - arguments are converted in order, the first error (received or from a conversion) wins;
 * - then values are validated: instance_num 0, match_mode / match_end not 0 or 1 => #VALUE!,
 *   and an explicit |instance_num| > LEN(text) - LEN(shortest delimiter) + 1 => #VALUE!
 *   (no such bound when the shortest delimiter is empty);
 * - forward search (instance_num > 0): at each position the longest matching delimiter wins,
 *   the next search starts right after it;
 * - backward search (instance_num < 0): positions are tried from the end, the longest delimiter
 *   starting at a position wins, the next search starts at (position - its length);
 * - match_end = 1 adds one virtual delimiter at the end (forward) or at the start (backward);
 * - if_not_found replaces #N/A only, converted to text.
 */
function textAroundDelimiter(after, text, delimiter, instance_num, match_mode, match_end, if_not_found) {
  if (text instanceof Error) {
    return text
  }

  if (Array.isArray(text)) {
    return error.value
  }

  text = toText(text)

  const delimiterList = Array.isArray(delimiter) ? delimiter.flat(Infinity) : [delimiter]

  if (delimiterList.length === 0) {
    return error.value
  }

  const delimiterError = delimiterList.find((item) => item instanceof Error)

  if (delimiterError) {
    return delimiterError
  }

  const delimiters = delimiterList.map(toText)

  const isInstanceOmitted = instance_num === undefined
  instance_num = parseTextAroundNumber(instance_num, 1, Math.floor)

  if (instance_num instanceof Error) {
    return instance_num
  }

  match_mode = parseTextAroundNumber(match_mode, 0, Math.trunc)

  if (match_mode instanceof Error) {
    return match_mode
  }

  match_end = parseTextAroundNumber(match_end, 0, Math.trunc)

  if (match_end instanceof Error) {
    return match_end
  }

  if (Array.isArray(if_not_found)) {
    return error.value
  }

  if (instance_num === 0 || (match_mode !== 0 && match_mode !== 1) || (match_end !== 0 && match_end !== 1)) {
    return error.value
  }

  const shortestLength = delimiters.reduce((min, item) => Math.min(min, item.length), Infinity)

  if (!isInstanceOmitted && shortestLength > 0 && Math.abs(instance_num) > text.length - shortestLength + 1) {
    return error.value
  }

  const notFound = () => {
    if (if_not_found === undefined) {
      return error.na
    }

    return if_not_found instanceof Error ? if_not_found : toText(if_not_found)
  }

  if (shortestLength > text.length) {
    return notFound()
  }

  const fold = match_mode === 1 ? foldCase : (value) => value
  // an empty delimiter matches everywhere and wins over a longer one
  const lengths = shortestLength === 0 ? undefined : delimiterLengths(fold(text), delimiters.map(fold))

  const forward = instance_num > 0
  const target = Math.abs(instance_num)
  let count = 0
  let found = null
  let position = forward ? 0 : text.length

  while (position >= 0 && position <= text.length) {
    const length = lengths ? lengths[position] : 0

    if (lengths && !length) {
      position += forward ? 1 : -1
      continue
    }

    count++

    // an empty delimiter matches again at the same position: every instance is this one
    if (count === target || length === 0) {
      found = { position, length }
      break
    }

    position += forward ? length : -length
  }

  if (!found && match_end === 1 && count === target - 1) {
    found = { position: forward ? text.length : 0, length: 0 }
  }

  if (!found) {
    return notFound()
  }

  return after ? text.slice(found.position + found.length) : text.slice(0, found.position)
}

/**
 * Returns text that occurs after a given character or string.
 *
 * Category: Text
 *
 * @param {*} text The text you are searching within. Wildcard characters are not allowed.
 * @param {*} delimiter The text that marks the point after which you want to extract. Can be an array or a range of several delimiters.
 * @param {*} instance_num [Optional] The instance of the delimiter after which you want to extract the text. Default is 1. A negative number starts searching from the end.
 * @param {*} match_mode [Optional] 0 (default) for a case-sensitive match, 1 for a case-insensitive match.
 * @param {*} match_end [Optional] 1 to treat the end of the text as a delimiter, 0 (default) otherwise.
 * @param {*} if_not_found [Optional] Value returned if no match is found. Default is #N/A.
 * @returns
 */
export function TEXTAFTER(text, delimiter, instance_num, match_mode, match_end, if_not_found) {
  return textAroundDelimiter(true, text, delimiter, instance_num, match_mode, match_end, if_not_found)
}

/**
 * Returns text that occurs before a given character or string.
 *
 * Category: Text
 *
 * @param {*} text The text you are searching within. Wildcard characters are not allowed.
 * @param {*} delimiter The text that marks the point before which you want to extract. Can be an array or a range of several delimiters.
 * @param {*} instance_num [Optional] The instance of the delimiter before which you want to extract the text. Default is 1. A negative number starts searching from the end.
 * @param {*} match_mode [Optional] 0 (default) for a case-sensitive match, 1 for a case-insensitive match.
 * @param {*} match_end [Optional] 1 to treat the end of the text as a delimiter, 0 (default) otherwise.
 * @param {*} if_not_found [Optional] Value returned if no match is found. Default is #N/A.
 * @returns
 */
export function TEXTBEFORE(text, delimiter, instance_num, match_mode, match_end, if_not_found) {
  return textAroundDelimiter(false, text, delimiter, instance_num, match_mode, match_end, if_not_found)
}

/**
 * Combines the text from multiple ranges and/or strings.
 *
 * Category: Text
 * @param {*} delimiter A text string, either empty, or one or more characters enclosed by double quotes, or a reference to a valid text string. If a number is supplied, it will be treated as text.
 * @param {*} ignore_empty If TRUE, ignores empty values.
 * @param {*} args Text item to be joined. A text string, or array of strings, such as a range of values.
 * @returns
 */
export function TEXTJOIN(delimiter, ignore_empty, ...args) {
  if (arguments.length < 3) {
    return error.na
  }

  const delimiters = toTexts(delimiter)
  const ignoreEmpty = ignore_empty === undefined || toLogical(ignore_empty)
  const texts = toTexts(args)
  // an error among several delimiters comes last
  const someError = [delimiter, ignoreEmpty, ...texts, ...delimiters].find((value) => value instanceof Error)

  if (someError) {
    return someError
  }

  const joined = ignoreEmpty ? texts.filter((text) => text !== '') : texts
  const parts = joined.map(
    (text, i) => (i === 0 || delimiters.length === 0 ? '' : delimiters[(i - 1) % delimiters.length]) + text
  )

  return checkLength(parts.join(''))
}

// Splits a text at every delimiter; where several start, the longest one counts
function splitText(text, delimiters, ignoreCase) {
  const fold = ignoreCase ? foldCase : (value) => value
  const lengths = delimiterLengths(fold(text), delimiters.map(fold))
  const parts = []
  let last = 0
  let position = 0

  while (position < text.length) {
    if (lengths[position] === 0) {
      position++
      continue
    }

    parts.push(text.slice(last, position))
    position += lengths[position]
    last = position
  }

  return [...parts, text.slice(last)]
}

/**
 * Splits a text into rows and columns at delimiters.
 *
 * Category: Text
 *
 * @param {*} text The text to split.
 * @param {*} col_delimiter The text, or an array of texts, that marks where to go to the next column.
 * @param {*} [row_delimiter] Optional. The text, or an array of texts, that marks where to go to the next row.
 * @param {*} [ignore_empty] Optional. TRUE leaves out empty parts. Default is FALSE.
 * @param {*} [match_mode] Optional. 0 (default) for a case-sensitive match, 1 for a case-insensitive match.
 * @param {*} [pad_with] Optional. The value that fills up shorter rows. Default is #N/A.
 * @returns
 */
export function TEXTSPLIT(text, col_delimiter, row_delimiter, ignore_empty, match_mode, pad_with) {
  if (arguments.length < 2) {
    return error.value
  }

  text = toText(text)

  const colDelimiters = col_delimiter === undefined ? [] : toTexts(col_delimiter)
  const rowDelimiters = row_delimiter === undefined ? [] : toTexts(row_delimiter)
  const delimiters = [...colDelimiters, ...rowDelimiters]
  const ignoreEmpty = toLogical(ignore_empty)
  const ignoreCase = toOption(match_mode)
  const someError = [text, col_delimiter, row_delimiter, ignoreEmpty, ignoreCase].find(
    (value) => value instanceof Error
  )

  if (someError) {
    return someError
  }

  // of an empty delimiter and an error among several ones, the first counts
  const wrong = delimiters.find((delimiter) => delimiter === '' || delimiter instanceof Error)

  if (wrong instanceof Error) {
    return wrong
  }

  if (text === '' || delimiters.length === 0 || wrong === '' || Array.isArray(pad_with)) {
    return error.value
  }

  // written empty, it pads with empty cells
  const pad = arguments.length < 6 ? error.na : (pad_with ?? null)

  const split = (value, by) => {
    const parts = by.length > 0 ? splitText(value, by, ignoreCase) : [value]

    return ignoreEmpty && by.length > 0 ? parts.filter((part) => part !== '') : parts
  }

  const rows = split(text, rowDelimiters)
    .map((row) => split(row, colDelimiters))
    .filter((row) => !ignoreEmpty || row.length > 0)

  if (rows.length === 0) {
    return error.calc
  }

  const width = rows.reduce((max, row) => Math.max(max, row.length), 0)

  if (rows.length * width > MAX_CELLS) {
    return error.num
  }

  return rows.map((row) => [...row, ...Array(width - row.length).fill(pad)])
}

/**
 * Removes spaces from text.
 *
 * Category: Text
 *
 * @param {*} text The text from which you want spaces removed.
 * @returns
 */
export function TRIM(text) {
  text = toText(text)

  // only the space itself: Excel keeps line breaks and no-break spaces
  return text instanceof Error ? text : text.replace(/ {2,}/g, ' ').replace(/^ | $/g, '')
}

/**
 * Returns the Unicode character that a number stands for.
 *
 * Category: Text
 *
 * @param {*} number The code point of the character.
 * @returns
 */
export function UNICHAR(number) {
  number = toNumber(number)

  if (number instanceof Error) {
    return number
  }

  const code = Math.trunc(number)

  if (code < 1 || code > 0x10ffff) {
    return error.value
  }

  // half of a surrogate pair is no character
  return code >= 0xd800 && code <= 0xdfff ? error.na : String.fromCodePoint(code)
}

/**
 * Returns the code point of the first character of a text.
 *
 * Category: Text
 *
 * @param {*} text The text whose first character you want the code point of.
 * @returns
 */
export function UNICODE(text) {
  text = toText(text)

  if (text instanceof Error) {
    return text
  }

  return text === '' ? error.value : text.codePointAt(0)
}

/**
 * Converts text to uppercase.
 *
 * Category: Text
 *
 * @param {*} text The text you want converted to uppercase. Text can be a reference or text string.
 * @returns
 */
export function UPPER(text) {
  text = toText(text)

  return text instanceof Error ? text : upperCase(text)
}

/**
 * Converts a text argument to a number.
 *
 * Category: Text
 *
 * @param {*} text The text enclosed in quotation marks or a reference to a value containing the text you want to convert.
 * @returns
 */
export function VALUE(text) {
  if (typeof text === 'number' || text instanceof Error) {
    return text
  }

  if (text === undefined || text === null) {
    return 0
  }

  return (typeof text === 'string' ? parseValueText(text) : undefined) ?? error.value
}

/**
 * Returns the text of any value.
 *
 * Category: Text
 *
 * @param {*} value The value to return as text.
 * @param {*} [format] Optional. 0 (default) for a concise text, 1 for a strict one with quoted texts.
 * @returns
 */
export function VALUETOTEXT(value, format) {
  if (arguments.length < 1) {
    return error.value
  }

  const isStrict = toOption(format)

  return isStrict instanceof Error ? isStrict : checkLength(elementToText(value, isStrict))
}

// The functions that count bytes count characters unless the language is Chinese, Japanese or Korean
export const FINDB = FIND
export const LEFTB = LEFT
export const LENB = LEN
export const MIDB = MID
export const REPLACEB = REPLACE
export const RIGHTB = RIGHT
export const SEARCHB = SEARCH
