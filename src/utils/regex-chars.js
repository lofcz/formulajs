/**
 * What the regular expressions of Excel know about characters: classes, properties, case, grapheme clusters and
 * script runs. The data come from the RegExp of the host, which follows its version of Unicode.
 */

import { bidiRanges, propertyRanges } from './unicode-ranges.js'

export class RegexError extends Error {}

export function syntaxError(message) {
  return new RegexError(message)
}

const VERTICAL = '\\n\\x0b\\f\\r\\x85\\u2028\\u2029'
const HORIZONTAL = '\\t \\xa0\\u1680\\u180e\\u2000-\\u200a\\u202f\\u205f\\u3000'
const SPACE = '\\p{Z}' + HORIZONTAL + VERTICAL
const WORD = '\\p{L}\\p{N}\\p{Mn}\\p{Pc}'
const VISIBLE = '\\p{L}\\p{M}\\p{N}\\p{P}\\p{S}\\p{Cf}'

/* -------------------------------------------------------------------------- */
/* Sets                                                                       */
/* -------------------------------------------------------------------------- */

const MAX_KNOWN = 5000

/** Set of code points given by a test, which is asked once per character. */
export class CharSet {
  constructor(test) {
    this.test = test
    this.known = new Uint8Array(1024)
    this.others = new Map()
  }

  has(cp) {
    if (cp < 1024) {
      if (this.known[cp] === 0) {
        this.known[cp] = this.test(cp) ? 1 : 2
      }

      return this.known[cp] === 1
    }

    let found = this.others.get(cp)

    if (found === undefined) {
      found = this.test(cp)

      if (this.others.size >= MAX_KNOWN) {
        this.others.clear()
      }

      this.others.set(cp, found)
    }

    return found
  }
}

const sharedSets = new Map()

/** Set of what the source of a RegExp for one character matches. */
function sharedSet(source) {
  let set = sharedSets.get(source)

  if (!set) {
    const re = new RegExp('^' + source + '$', 'u')

    set = new CharSet((cp) => re.test(String.fromCodePoint(cp)))
    sharedSets.set(source, set)
  }

  return set
}

function sharedTest(source, negated = false) {
  const set = sharedSet(source)

  return negated ? (cp) => !set.has(cp) : (cp) => set.has(cp)
}

const TYPES = {
  d: '\\p{Nd}',
  h: '[' + HORIZONTAL + ']',
  s: '[' + SPACE + ']',
  v: '[' + VERTICAL + ']',
  w: '[' + WORD + ']'
}
const ASCII_TYPES = { d: '[0-9]', s: '[\\t-\\r ]', w: '\\w' }

/** Test of \d, \h, \s, \v, \w and their opposites in upper case. */
export function typeTest(letter, isAscii) {
  const key = letter.toLowerCase()

  return sharedTest((isAscii && ASCII_TYPES[key]) || TYPES[key], letter !== key)
}

const POSIX = {
  alnum: '[\\p{L}\\p{N}]',
  alpha: '\\p{L}',
  ascii: '[\\x00-\\x7f]',
  blank: '[' + HORIZONTAL + ']',
  cntrl: '\\p{Cc}',
  digit: '\\p{Nd}',
  graph: '(?![\\u061c\\u180e\\u2066-\\u2069])[' + VISIBLE + ']',
  lower: '\\p{Ll}',
  print: '(?![\\u061c\\u2066-\\u2069])[' + VISIBLE + '\\p{Zs}]',
  punct: '[\\p{P}$+<=>^`|~]',
  space: '[' + SPACE + ']',
  upper: '\\p{Lu}',
  word: '[' + WORD + ']',
  xdigit: '[0-9A-Fa-f\\uff10-\\uff19\\uff21-\\uff26\\uff41-\\uff46]'
}
const ASCII_POSIX = {
  alnum: '[0-9A-Za-z]',
  alpha: '[A-Za-z]',
  ascii: '[\\x00-\\x7f]',
  blank: '[\\t ]',
  cntrl: '[\\x00-\\x1f\\x7f]',
  digit: '[0-9]',
  graph: '[!-~]',
  lower: '[a-z]',
  print: '[ -~]',
  punct: '[!-\\/:-@[-`{-~]',
  space: '[\\t-\\r ]',
  upper: '[A-Z]',
  word: '\\w',
  xdigit: '[0-9A-Fa-f]'
}

/** Test of [:name:]; flags has asciiPosix, asciiDigit and i. */
export function posixTest(name, negated, flags) {
  if (!Object.hasOwn(POSIX, name)) {
    throw syntaxError('unknown POSIX class name')
  }

  const isAscii = flags.asciiPosix || (flags.asciiDigit && (name === 'digit' || name === 'xdigit'))

  if (!isAscii) {
    return sharedTest(POSIX[name], negated)
  }

  return sharedTest(ASCII_POSIX[flags.i && (name === 'lower' || name === 'upper') ? 'alpha' : name], negated)
}

/* -------------------------------------------------------------------------- */
/* Properties                                                                 */
/* -------------------------------------------------------------------------- */

// Unicode names of the scripts, each followed by its short name where that is another one.
const SCRIPT_NAMES = (
  'Adlam:Adlm Caucasian_Albanian:Aghb Ahom Arabic:Arab Imperial_Aramaic:Armi Armenian:Armn Avestan:Avst ' +
  'Balinese:Bali Bamum:Bamu Bassa_Vah:Bass Batak:Batk Bengali:Beng Beria_Erfe:Berf Bhaiksuki:Bhks ' +
  'Bopomofo:Bopo Brahmi:Brah Braille:Brai Buginese:Bugi Buhid:Buhd Chakma:Cakm Canadian_Aboriginal:Cans ' +
  'Carian:Cari Cham Cherokee:Cher Chorasmian:Chrs Coptic:Copt Cypro_Minoan:Cpmn Cypriot:Cprt Cyrillic:Cyrl ' +
  'Devanagari:Deva Dives_Akuru:Diak Dogra:Dogr Deseret:Dsrt Duployan:Dupl Egyptian_Hieroglyphs:Egyp ' +
  'Elbasan:Elba Elymaic:Elym Ethiopic:Ethi Garay:Gara Georgian:Geor Glagolitic:Glag Gunjala_Gondi:Gong ' +
  'Masaram_Gondi:Gonm Gothic:Goth Grantha:Gran Greek:Grek Gujarati:Gujr Gurung_Khema:Gukh Gurmukhi:Guru ' +
  'Hangul:Hang Han:Hani Hanunoo:Hano Hatran:Hatr Hebrew:Hebr Hiragana:Hira Anatolian_Hieroglyphs:Hluw ' +
  'Pahawh_Hmong:Hmng Nyiakeng_Puachue_Hmong:Hmnp Old_Hungarian:Hung Old_Italic:Ital Javanese:Java ' +
  'Kayah_Li:Kali Katakana:Kana Kawi Kharoshthi:Khar Khmer:Khmr Khojki:Khoj Khitan_Small_Script:Kits ' +
  'Kannada:Knda Kirat_Rai:Krai Kaithi:Kthi Tai_Tham:Lana Lao:Laoo Latin:Latn Lepcha:Lepc Limbu:Limb ' +
  'Linear_A:Lina Linear_B:Linb Lisu Lycian:Lyci Lydian:Lydi Mahajani:Mahj Makasar:Maka Mandaic:Mand ' +
  'Manichaean:Mani Marchen:Marc Medefaidrin:Medf Mende_Kikakui:Mend Meroitic_Cursive:Merc ' +
  'Meroitic_Hieroglyphs:Mero Malayalam:Mlym Modi Mongolian:Mong Mro:Mroo Meetei_Mayek:Mtei Multani:Mult ' +
  'Myanmar:Mymr Nag_Mundari:Nagm Nandinagari:Nand Old_North_Arabian:Narb Nabataean:Nbat Newa Nko:Nkoo ' +
  'Nushu:Nshu Ogham:Ogam Ol_Chiki:Olck Ol_Onal:Onao Old_Turkic:Orkh Oriya:Orya Osage:Osge Osmanya:Osma ' +
  'Old_Uyghur:Ougr Palmyrene:Palm Pau_Cin_Hau:Pauc Old_Permic:Perm Phags_Pa:Phag Inscriptional_Pahlavi:Phli ' +
  'Psalter_Pahlavi:Phlp Phoenician:Phnx Miao:Plrd Inscriptional_Parthian:Prti Rejang:Rjng ' +
  'Hanifi_Rohingya:Rohg Runic:Runr Samaritan:Samr Old_South_Arabian:Sarb Saurashtra:Saur SignWriting:Sgnw ' +
  'Shavian:Shaw Sharada:Shrd Siddham:Sidd Sidetic:Sidt Khudawadi:Sind Sinhala:Sinh Sogdian:Sogd ' +
  'Old_Sogdian:Sogo Sora_Sompeng:Sora Soyombo:Soyo Sundanese:Sund Sunuwar:Sunu Syloti_Nagri:Sylo Syriac:Syrc ' +
  'Tagbanwa:Tagb Takri:Takr Tai_Le:Tale New_Tai_Lue:Talu Tamil:Taml Tangut:Tang Tai_Viet:Tavt Tai_Yo:Tayo ' +
  'Telugu:Telu Tifinagh:Tfng Tagalog:Tglg Thaana:Thaa Thai Tibetan:Tibt Tirhuta:Tirh Tangsa:Tnsa Todhri:Todr ' +
  'Tolong_Siki:Tols Toto Tulu_Tigalari:Tutg Ugaritic:Ugar Vai:Vaii Vithkuqi:Vith Warang_Citi:Wara ' +
  'Wancho:Wcho Old_Persian:Xpeo Cuneiform:Xsux Yezidi:Yezi Yi:Yiii Zanabazar_Square:Zanb Inherited:Zinh ' +
  'Common:Zyyy'
).split(' ')

// yes/no properties, a long name and its short names
const BINARY_NAMES = (
  'ASCII_Hex_Digit:AHex Alphabetic:Alpha ASCII Bidi_Control:Bidi_C Cased ' +
  'Case_Ignorable:CI Changes_When_Casefolded:CWCF:Changes_When_Case_Folded ' +
  'Changes_When_Casemapped:CWCM:Changes_When_Case_Mapped Changes_When_Lowercased:CWL ' +
  'Changes_When_Titlecased:CWT Changes_When_Uppercased:CWU Dash Default_Ignorable_Code_Point:DI ' +
  'Deprecated:Dep Diacritic:Dia Emoji_Modifier_Base:EBase Emoji_Component:EComp Emoji_Modifier:EMod Emoji ' +
  'Emoji_Presentation:EPres Extender:Ext Extended_Pictographic:ExtPict Grapheme_Base:Gr_Base ' +
  'Grapheme_Extend:Gr_Ext Hex_Digit:Hex ID_Continue:IDC Ideographic:Ideo ID_Start:IDS ' +
  'IDS_Binary_Operator:IDSB IDS_Trinary_Operator:IDST Join_Control:Join_C Logical_Order_Exception:LOE ' +
  'Lowercase:Lower Math Noncharacter_Code_Point:NChar Pattern_Syntax:Pat_Syn Pattern_White_Space:Pat_WS ' +
  'Quotation_Mark:QMark Radical Regional_Indicator:RI Soft_Dotted:SD Sentence_Terminal:STerm ' +
  'White_Space:space:WSpace Terminal_Punctuation:Term Unified_Ideograph:UIdeo Uppercase:Upper ' +
  'Variation_Selector:VS XID_Continue:XIDC XID_Start:XIDS'
).split(' ')

const CATEGORY = /^(?:c[cfnos]?|l[lmotu]?|m[cen]?|n[dlo]?|p[cdefios]?|s[ckmo]?|z[lps]?)$/
const OWN_PROPERTIES = {
  any: '[^]',
  'l&': '\\p{LC}',
  lc: '\\p{LC}',
  xan: '[\\p{L}\\p{N}]',
  xps: '[' + SPACE + ']',
  xsp: '[' + SPACE + ']',
  xuc: '[$@`\\xa0-\\ud7ff\\u{e000}-\\u{10ffff}]',
  xwd: '[' + WORD + ']',
  unknown: '\\p{sc=Unknown}',
  zzzz: '\\p{sc=Unknown}'
}

function plainName(name) {
  return name.toLowerCase().replaceAll('_', '')
}

function findName(entries, name) {
  return entries.find((entry) => entry.split(':').some((alias) => plainName(alias) === name))?.split(':')[0]
}

function scriptSource(name, prefix) {
  const script = findName(SCRIPT_NAMES, name === 'qaac' ? 'copt' : name === 'qaai' ? 'zinh' : name)

  if (!script) {
    return undefined
  }

  // a character belongs to its script also when its list of scripts leaves that out
  return '[\\p{sc=' + script + '}' + (prefix === 'sc' ? '' : '\\p{scx=' + script + '}') + ']'
}

function inRanges(ranges, cp) {
  return ranges.some(([first, last]) => cp >= first && cp <= last)
}

/** Test of \p{written}; the name is read without case, blanks, "-" and "_". */
export function propertyTest(written, isNegated, ignoreCase) {
  let name = written.replace(/[\s_-]/g, '').toLowerCase()

  if (name.startsWith('^')) {
    isNegated = !isNegated
    name = name.slice(1)
  }

  let [, prefix, value] = /^([a-z0-9&]*)[:=]([a-z0-9&]*)$/.exec(name) || [undefined, '', name]

  if (prefix === 'scriptextensions') prefix = 'scx'
  if (prefix === 'script') prefix = 'sc'
  if (prefix === 'bidiclass') prefix = 'bc'

  let source

  if (prefix === 'sc' || prefix === 'scx') {
    source = /^(?:unknown|zzzz)$/.test(value) ? OWN_PROPERTIES.unknown : scriptSource(value, prefix)
  } else if (prefix === 'bc' || (!prefix && value.startsWith('bidi'))) {
    const bidi = bidiRanges(prefix ? value : value.slice(4))

    if (bidi) {
      const set = new CharSet((cp) => inRanges(bidi.ranges, cp) !== bidi.negated)

      return (cp) => set.has(cp) !== isNegated
    }
  }

  if (!prefix) {
    const ranges = propertyRanges(value)

    if (ranges) {
      const set = new CharSet((cp) => inRanges(ranges, cp))

      return (cp) => set.has(cp) !== isNegated
    }

    if (Object.hasOwn(OWN_PROPERTIES, value)) {
      source = OWN_PROPERTIES[value]
    } else if (CATEGORY.test(value)) {
      // without case, one of the cases of a letter stands for all of them
      source = ignoreCase && /^l[ltu]$/.test(value) ? '\\p{LC}' : '\\p{' + value[0].toUpperCase() + value.slice(1) + '}'
    } else {
      const binary = findName(BINARY_NAMES, value)

      source = binary ? '\\p{' + binary + '}' : scriptSource(value, '')
    }
  }

  if (source) {
    try {
      return sharedTest(source, isNegated)
    } catch {
      // the host does not know a script that is newer than its version of Unicode
    }
  }

  throw syntaxError('unknown property')
}

/* -------------------------------------------------------------------------- */
/* Case                                                                       */
/* -------------------------------------------------------------------------- */

const LONG_S = 0x17f
const KELVIN = 0x212a

function escapeCodePoint(cp) {
  return '\\u{' + cp.toString(16) + '}'
}

function inPairs(pairs, cp) {
  return pairs.some(([first, last]) => cp >= first && cp <= last)
}

/**
 * Test of ranges of characters, given as pairs [first, last]. Of the flags, i ignores case, restricted keeps ASCII
 * letters and other characters apart and turkish pairs the letters i and ı with İ and I.
 */
export function rangeTest(pairs, flags) {
  if (!flags.i) {
    return pairs.length === 1 && pairs[0][0] === pairs[0][1] ? (cp) => cp === pairs[0][0] : (cp) => inPairs(pairs, cp)
  }

  const source = pairs.map(([first, last]) => escapeCodePoint(first) + '-' + escapeCodePoint(last)).join('')
  const re = new RegExp('^[' + source + ']$', 'iu')

  return (cp) => {
    if (flags.turkish) {
      if (cp === 0x69 || cp === 0x130) return inPairs(pairs, 0x69) || inPairs(pairs, 0x130)
      if (cp === 0x49 || cp === 0x131) return inPairs(pairs, 0x49) || inPairs(pairs, 0x131)
    }

    if (flags.restricted && (cp < 0x80 || cp === LONG_S || cp === KELVIN)) {
      const isLetter = (cp >= 0x41 && cp <= 0x5a) || (cp >= 0x61 && cp <= 0x7a)

      return inPairs(pairs, cp) || (isLetter && inPairs(pairs, cp ^ 0x20))
    }

    return re.test(String.fromCodePoint(cp))
  }
}

// one letter of each group of more than two that are the same without case
const MANY_CASES =
  /[ks\u00e5\u00b5\u01c6\u01c9\u01cc\u01f3\u03b2\u03b5\u03b8\u03b9\u03ba\u03bc\u03c0\u03c1\u03c2\u03c6\u03c9\u0432\u0434\u043e\u0441\u0442\u044a\u0463\ua64b\u1e61]|\u0345/iu

/** Whether a character has at most one other case. */
export function hasOneOtherCase(cp) {
  return !MANY_CASES.test(String.fromCodePoint(cp))
}

const foldTests = new Map()

/** Whether two characters are the same, for back references without case. */
export function isSameLetter(a, b, flags) {
  if (a === b) {
    return true
  }

  const key = a + (flags.restricted ? 'r' : '') + (flags.turkish ? 't' : '')
  let test = foldTests.get(key)

  if (!test) {
    if (foldTests.size >= MAX_KNOWN) {
      foldTests.clear()
    }

    test = rangeTest([[a, a]], flags)
    foldTests.set(key, test)
  }

  return test(b)
}

/* -------------------------------------------------------------------------- */
/* Grapheme clusters                                                          */
/* -------------------------------------------------------------------------- */

const OTHER = 0
const CR = 1
const LF = 2
const CONTROL = 3
const EXTEND = 4
const PREPEND = 5
const SPACING_MARK = 6
const L = 7
const V = 8
const T = 9
const LV = 10
const LVT = 11
const REGIONAL = 12
const ZWJ = 13
const PICTOGRAPH = 14

// the first kind that fits is the one of the character
const BREAK_CLASSES = [
  [
    PREPEND,
    '\\u0600-\\u0605\\u06dd\\u070f\\u0890\\u0891\\u08e2\\u0d4e\\u{110bd}\\u{110cd}\\u{111c2}\\u{111c3}\\u{113d1}'
  ],
  [PREPEND, '\\u{1193f}\\u{11941}\\u{11a84}-\\u{11a89}\\u{11d46}\\u{11f02}'],
  [EXTEND, '\\p{Grapheme_Extend}\\p{Emoji_Modifier}'],
  [CONTROL, '\\p{Zl}\\p{Zp}\\p{Cc}\\p{Cf}'],
  [L, '\\u1100-\\u115f\\ua960-\\ua97c'],
  [V, '\\u1160-\\u11a7\\ud7b0-\\ud7c6\\u{16d63}\\u{16d67}-\\u{16d6a}'],
  [T, '\\u11a8-\\u11ff\\ud7cb-\\ud7fb'],
  [PICTOGRAPH, '\\p{Extended_Pictographic}'],
  [
    OTHER,
    '\\u102b\\u102c\\u1038\\u1062-\\u1064\\u1067-\\u106d\\u1083\\u1087-\\u108c\\u108f\\u109a-\\u109c\\u1a61\\u1a63\\u1a64'
  ],
  [OTHER, '\\uaa7b\\uaa7d\\u{11720}\\u{11721}'],
  [SPACING_MARK, '\\p{Mc}\\u0e33\\u0eb3']
]

function findBreakClass(cp) {
  if (cp >= 0xac00 && cp <= 0xd7a3) return (cp - 0xac00) % 28 === 0 ? LV : LVT
  if (cp === 13) return CR
  if (cp === 10) return LF
  if (cp === 0x200d) return ZWJ
  if (isRegional(cp)) return REGIONAL

  const found = BREAK_CLASSES.find(([, source]) => sharedSet('[' + source + ']').has(cp))

  if (found) {
    return found[0]
  }

  // unassigned characters that are ignored where they are not known
  return sharedSet('(?=\\p{Cn})\\p{Default_Ignorable_Code_Point}').has(cp) ? CONTROL : OTHER
}

const breakClasses = new Map()

function breakClass(cp) {
  let found = breakClasses.get(cp)

  if (found === undefined) {
    found = findBreakClass(cp)

    if (breakClasses.size >= MAX_KNOWN) {
      breakClasses.clear()
    }

    breakClasses.set(cp, found)
  }

  return found
}

function isRegional(cp) {
  return cp >= 0x1f1e6 && cp <= 0x1f1ff
}

/** Whether there is no boundary between characters of these classes. */
function isJoined(left, right) {
  if (left === CR) return right === LF
  if (left === LF || left === CONTROL || right === CR || right === LF || right === CONTROL) return false
  // PCRE2 lets nothing but another one follow a regional indicator
  if (left === REGIONAL) return right === REGIONAL
  if (left === PREPEND || right === EXTEND || right === SPACING_MARK || right === ZWJ) return true
  if (left === L) return right === L || right === V || right === LV || right === LVT
  if (left === V || left === LV) return right === V || right === T
  if (left === T || left === LVT) return right === T
  return left === ZWJ && right === PICTOGRAPH
}

export function codePointBefore(text, at) {
  const unit = at > 0 ? text.charCodeAt(at - 1) : -1

  if (unit >= 0xdc00 && unit <= 0xdfff && at > 1) {
    const pair = text.codePointAt(at - 2)

    return pair > 0xffff ? pair : unit
  }

  return unit
}

export function widthOf(cp) {
  return cp > 0xffff ? 2 : 1
}

/** Whether the regional indicators right before a position are odd in number. */
function isAfterOddRegionals(text, at) {
  let isOdd = false

  while (at > 0 && isRegional(codePointBefore(text, at))) {
    at -= 2
    isOdd = !isOdd
  }

  return isOdd
}

/** End of the extended grapheme cluster that begins at a position. */
export function graphemeEnd(text, start, end) {
  let cp = text.codePointAt(start)
  let left = breakClass(cp)
  let at = start + widthOf(cp)
  let isPictographBeforeJoiner = false

  while (at < end) {
    cp = text.codePointAt(at)

    const right = breakClass(cp)

    if (!isJoined(left, right) || (left === ZWJ && right === PICTOGRAPH && !isPictographBeforeJoiner)) {
      break
    }

    if (left === REGIONAL && right === REGIONAL && isAfterOddRegionals(text, at - 2)) {
      break
    }

    isPictographBeforeJoiner = left === PICTOGRAPH && right === ZWJ

    if (right !== EXTEND || left !== PICTOGRAPH) {
      left = right
    }

    at += widthOf(cp)
  }

  return at
}

/* -------------------------------------------------------------------------- */
/* Script runs                                                                */
/* -------------------------------------------------------------------------- */

const scriptsOfCharacter = new Map()

/** { script, all } with the script of a character and the set of all it is used in, which is empty for any. */
function scriptsOf(cp) {
  let found = scriptsOfCharacter.get(cp)

  if (found) {
    return found
  }

  const names = SCRIPT_NAMES.map((entry) => entry.split(':')[0])
  const has = (source) => {
    try {
      return sharedSet(source).has(cp)
    } catch {
      return false
    }
  }
  const script = names.find((name) => has('\\p{sc=' + name + '}'))
  const isShared = script === 'Common' || script === 'Inherited'
  const all = new Set(names.filter((name) => name !== 'Common' && name !== 'Inherited' && has('\\p{scx=' + name + '}')))

  if (script && !isShared) {
    all.add(script)
  }

  found = { script, all }

  if (scriptsOfCharacter.size >= MAX_KNOWN) {
    scriptsOfCharacter.clear()
  }

  scriptsOfCharacter.set(cp, found)

  return found
}

/** Zero of the digits a decimal digit belongs to. */
function zeroOf(cp) {
  if (cp >= 0x1d7ce && cp <= 0x1d7ff) {
    return cp - ((cp - 0x1d7ce) % 10)
  }

  const start = cp - (cp & 15)

  return (cp & 15) < 10 && sharedSet('\\p{Nd}').has(start) ? start : start + 6
}

const WITH_HAN = [['Bopomofo'], ['Hiragana', 'Katakana'], ['Hangul']]

/** Whether all characters are of one script and all digits of one set. */
export function isScriptRun(text) {
  const cps = Array.from(text, (ch) => ch.codePointAt(0))

  if (cps.length < 2) {
    return true
  }

  let zero
  // the scripts the rest may be in; undefined before the first letter
  let allowed
  let isHanOnly = false

  for (const cp of cps) {
    const { script, all } = scriptsOf(cp)

    if (!script) {
      return false
    }

    if (all.size > 0) {
      const has = (names) => names.some((name) => all.has(name))
      const start = () => {
        const group = WITH_HAN.find((names) => names.includes(script))

        isHanOnly = script === 'Han'
        allowed = group ? ['Han', ...group] : isHanOnly ? ['Han'] : undefined
      }

      if (allowed === undefined) {
        start()
        allowed ??= [...all]
      } else if (isHanOnly) {
        if (script !== 'Han') {
          const groups = WITH_HAN.filter(has)

          if (groups.length === 0) {
            return false
          }

          const isWhole = groups[0].every((name) => all.has(name))

          if (groups.length === 1 && isWhole) {
            allowed = ['Han', ...groups[0]]
            isHanOnly = false
          }
        }
      } else {
        if (!has(allowed)) {
          return false
        }

        const isFixed = allowed[0] === 'Han' && allowed.length > 1

        if (!isFixed) {
          const before = allowed

          start()
          allowed ??= before.filter((name) => all.has(name))
        }
      }
    }

    if (sharedSet('\\p{Nd}').has(cp)) {
      const own = zeroOf(cp)

      zero ??= own

      if (own !== zero) {
        return false
      }
    }
  }

  return true
}
