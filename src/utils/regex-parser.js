/**
 * Reads a regular expression the way Excel compiles it: the syntax of PCRE2 10.46 with Unicode-aware classes and set
 * operations in classes, with octal escapes and back references told apart as Python does, without \0 of one digit
 * and without callouts.
 *
 * The nodes of the tree, by type:
 *   char       cp
 *   set        set, and cp for one character read without case, or any: 'dot' or 'all'
 *   sequence   items
 *   either     options
 *   repeat     body, min, max, lazy
 *   group, capture (group), atomic, script
 *   look       body, behind, negated, floating (backtracking goes on inside), lengths of the options when behind
 *   scan       body, groups
 *   cond       test, yes, no
 *   backref    groups, flags
 *   call       group
 *   assert     kind, isAscii
 *   keep, newline, grapheme, unit, verb (kind, name)
 */

import {
  CharSet,
  hasOneOtherCase,
  posixTest,
  propertyTest,
  rangeTest,
  syntaxError,
  typeTest,
  widthOf
} from './regex-chars.js'

const MAX_NESTING = 250
const MAX_CLASS_NESTING = 15
const MAX_REPEAT = 65535
const MAX_GROUPS = 65535
const MAX_NAME_LENGTH = 128
const VERSION = [10, 46]

const LITERAL_ESCAPES = { a: 0x07, e: 0x1b, f: 0x0c, n: 0x0a, r: 0x0d, t: 0x09 }
const ASSERTIONS = { A: 'start', B: 'notWord', G: 'from', Z: 'lastLine', b: 'word', z: 'end' }
const NAME = '((?!\\p{Nd})[\\p{L}\\p{Nd}_]+)'
const NAME_ENDINGS = {
  '>': new RegExp(NAME + '>', 'uy'),
  "'": new RegExp(NAME + "'", 'uy'),
  ')': new RegExp(NAME + '\\)', 'uy'),
  '}': new RegExp('[ \\t]*' + NAME + '[ \\t]*\\}', 'uy')
}
const SIGNED_NUMBER = /([-+]?)(\d+)/y
const REPEAT = /\{[ \t]*(?:(\d+)[ \t]*(?:(,)[ \t]*(\d*)[ \t]*)?|(,)[ \t]*(\d+)[ \t]*)\}/y
const POSIX_ITEM = /\[:(\^?)([^\]\\[:]*):\]/y
const POSIX_LIKE = /([:.=])(?:(?!\1\])[^\]\\[])*\1\]/y
const BLANK = /[\t-\r \x85\u200e\u200f\u2028\u2029]/

const LINE_END = { CR: /\r/g, LF: /\n/g, CRLF: /\r\n/g, ANYCRLF: /\r\n|[\r\n]/g, ANY: /\r\n|[\n-\r\x85\u2028\u2029]/g }
LINE_END.NUL = new RegExp('\\0', 'g')

const START_OPTIONS =
  /\(\*(?:(UTF|UCP|NOTEMPTY|NOTEMPTY_ATSTART|NO_AUTO_POSSESS|NO_DOTSTAR_ANCHOR|NO_JIT|NO_START_OPT|CASELESS_RESTRICT|TURKISH_CASING|CR|LF|CRLF|ANY|NUL|ANYCRLF|BSR_ANYCRLF|BSR_UNICODE)|LIMIT_(?:HEAP|MATCH|DEPTH|RECURSION)=(\d+))\)/y

const ASSERTION_NAMES = {
  atomic: { type: 'atomic' },
  asr: { type: 'script', isAtomic: true },
  atomic_script_run: { type: 'script', isAtomic: true },
  napla: { type: 'look', floating: true },
  naplb: { type: 'look', behind: true, floating: true },
  negative_lookahead: { type: 'look', negated: true },
  negative_lookbehind: { type: 'look', behind: true, negated: true },
  nla: { type: 'look', negated: true },
  nlb: { type: 'look', behind: true, negated: true },
  non_atomic_positive_lookahead: { type: 'look', floating: true },
  non_atomic_positive_lookbehind: { type: 'look', behind: true, floating: true },
  pla: { type: 'look' },
  plb: { type: 'look', behind: true },
  positive_lookahead: { type: 'look' },
  positive_lookbehind: { type: 'look', behind: true },
  scan_substring: { type: 'scan' },
  script_run: { type: 'script' },
  scs: { type: 'scan' },
  sr: { type: 'script' }
}
const SYMBOLS = [
  ['?:', { type: 'group' }],
  ['?>', { type: 'atomic' }],
  ['?=', { type: 'look' }],
  ['?!', { type: 'look', negated: true }],
  ['?*', { type: 'look', floating: true }],
  ['?<=', { type: 'look', behind: true }],
  ['?<!', { type: 'look', behind: true, negated: true }],
  ['?<*', { type: 'look', behind: true, floating: true }]
]
const VERBS = {
  ACCEPT: 'accept',
  COMMIT: 'commit',
  F: 'fail',
  FAIL: 'fail',
  PRUNE: 'prune',
  SKIP: 'skip',
  THEN: 'then'
}

/** Operators of (?[...]) by how strongly they bind. */
const LOOSE = { '+': '|', '|': '|', '-': '-', '^': '~' }

function combine(operands, operator) {
  const [left, ...others] = operands

  switch (operator) {
    case '&':
      return (cp) => operands.every((operand) => operand(cp))
    case '-':
      return (cp) => left(cp) && !others.some((operand) => operand(cp))
    case '|':
      return (cp) => operands.some((operand) => operand(cp))
    case '~':
      return (cp) => operands.filter((operand) => operand(cp)).length % 2 === 1
    default:
      return left
  }
}

function checkCodePoint(cp) {
  if (!(cp <= 0x10ffff) || (cp >= 0xd800 && cp <= 0xdfff)) {
    throw syntaxError('character code point value is too large')
  }

  return cp
}

/** Mark the look-behinds in a part that is never reached as measured. */
function ignoreLooksBehind(node) {
  if (node.behind) {
    node.lengths = (node.body.options ?? [node.body]).map(() => [0, 0])
  }

  const parts = [node.body, node.yes, node.no, node.test?.look, ...(node.items ?? []), ...(node.options ?? [])]

  parts.filter(Boolean).forEach(ignoreLooksBehind)
}

class Parser {
  constructor(source, ignoreCase) {
    this.source = source
    this.at = 0
    this.flags = {
      i: ignoreCase,
      m: false,
      s: false,
      n: false,
      x: false,
      xx: false,
      ungreedy: false,
      duplicates: false,
      restricted: false,
      turkish: false,
      asciiDigits: false,
      asciiSpaces: false,
      asciiWords: false,
      asciiPosix: false,
      asciiDigit: false
    }
    this.options = {
      lineEnd: 'ANYCRLF',
      anyNewline: true,
      notEmpty: false,
      notEmptyAtStart: false,
      dotStarAnchor: true,
      startOptimization: true
    }
    this.groups = 0
    // the first node of each group number, and the names in the order of their groups
    this.captures = []
    this.names = []
    this.openGroups = []
    this.references = []
    this.looksBehind = []
    this.depth = 0
    this.classDepth = 0
    this.quoted = false
    this.lookarounds = 0
    this.hasRepeatedNumbers = false
    // Whether the pattern names CR or LF, see Matcher.advance.
    this.namesLineEnd = false
    this.has = { call: false, cond: false, from: false, scan: false, script: false, then: false, verb: false }
  }

  parse() {
    this.startOptions()

    const tree = this.alternation()

    if (this.at < this.source.length) {
      throw syntaxError('unmatched )')
    }

    this.references.forEach((reference) => this.resolve(reference))
    // the outer ones first, they are read last
    this.looksBehind.reverse().forEach((node) => this.measureOptions(node))

    return tree
  }

  startOptions() {
    for (let m = this.read(START_OPTIONS); m; m = this.read(START_OPTIONS)) {
      const { flags, options } = this
      const name = m[1]

      if (m[2] !== undefined) {
        if (Number(m[2]) > 0xffffffff) {
          throw syntaxError('digits are too big in a limit')
        }
      } else if (Object.hasOwn(LINE_END, name)) options.lineEnd = name
      else if (name === 'BSR_ANYCRLF') options.anyNewline = false
      else if (name === 'BSR_UNICODE') options.anyNewline = true
      else if (name === 'NOTEMPTY') options.notEmpty = true
      else if (name === 'NOTEMPTY_ATSTART') options.notEmptyAtStart = true
      else if (name === 'NO_DOTSTAR_ANCHOR') options.dotStarAnchor = false
      else if (name === 'NO_START_OPT') options.startOptimization = false
      else if (name === 'CASELESS_RESTRICT') flags.restricted = true
      else if (name === 'TURKISH_CASING') flags.turkish = true
    }

    if (this.flags.turkish && this.flags.restricted) {
      throw syntaxError('Turkish casing excludes the caseless restriction')
    }
  }

  read(re) {
    re.lastIndex = this.at

    const m = re.exec(this.source)

    if (m) {
      this.at = re.lastIndex
    }

    return m
  }

  accept(text) {
    if (!this.source.startsWith(text, this.at)) {
      return false
    }

    this.at += text.length

    return true
  }

  expect(text) {
    if (!this.accept(text)) {
      throw syntaxError('missing ' + text)
    }
  }

  codePoint() {
    const cp = this.source.codePointAt(this.at)

    if (cp === undefined) {
      throw syntaxError('unexpected end of pattern')
    }

    this.at += widthOf(cp)

    return cp
  }

  /** Skip what stands for nothing: \E, an empty \Q\E, comments, x blanks. */
  skip() {
    for (;;) {
      if (this.quoted) {
        if (!this.accept('\\E')) {
          return
        }

        this.quoted = false
      } else if (this.accept('\\Q')) {
        this.quoted = true
      } else if (this.accept('(?#')) {
        const end = this.source.indexOf(')', this.at)

        if (end < 0) {
          throw syntaxError('missing ) after comment')
        }

        this.at = end + 1
      } else if (this.flags.x && BLANK.test(this.source[this.at] || '')) {
        this.at += 1
      } else if (this.flags.x && this.source[this.at] === '#') {
        const lineEnd = LINE_END[this.options.lineEnd]

        lineEnd.lastIndex = this.at
        this.at = lineEnd.exec(this.source) ? lineEnd.lastIndex : this.source.length
      } else if (!this.accept('\\E')) {
        return
      }
    }
  }

  set(test) {
    return { type: 'set', set: new CharSet(test) }
  }

  literal(cp) {
    if (cp === 10 || cp === 13) {
      this.namesLineEnd = true
    }

    if (this.flags.i && (cp > 0x7f || /[A-Za-z]/.test(String.fromCodePoint(cp)))) {
      return {
        ...this.set(rangeTest([[cp, cp]], this.flags)),
        cp: this.flags.restricted || hasOneOtherCase(cp) ? cp : undefined
      }
    }

    return { type: 'char', cp }
  }

  alternation() {
    const outer = { ...this.flags }

    if (this.depth > MAX_NESTING) {
      throw syntaxError('parentheses are nested too deeply')
    }

    this.depth += 1

    const options = [this.sequence()]

    while (!this.quoted && this.accept('|')) {
      this.nextOption?.()
      options.push(this.sequence())
    }

    this.depth -= 1
    this.flags = outer

    return options.length === 1 ? options[0] : { type: 'either', options }
  }

  sequence() {
    const items = []

    for (;;) {
      this.skip()

      const ch = this.source[this.at]

      if (ch === undefined || (!this.quoted && (ch === '|' || ch === ')'))) {
        return { type: 'sequence', items }
      }

      const atom = this.quoted ? this.literal(this.codePoint()) : this.atom(items)

      if (atom) {
        items.push(this.quantified(atom))
      }
    }
  }

  quantified(atom) {
    this.skip()

    if (this.quoted) {
      return atom
    }

    const isRepeatable =
      (atom.type !== 'assert' && atom.type !== 'keep' && atom.type !== 'verb') || atom.kind === 'accept'
    let min
    let max

    if (!isRepeatable) {
      return atom
    }

    if (this.accept('*')) {
      min = 0
      max = Infinity
    } else if (this.accept('+')) {
      min = 1
      max = Infinity
    } else if (this.accept('?')) {
      min = 0
      max = 1
    } else {
      const m = this.read(REPEAT)

      if (!m) {
        return atom
      }

      min = Number(m[1] || 0)

      if (m[4]) max = Number(m[5])
      else if (!m[2]) max = min
      else max = m[3] ? Number(m[3]) : Infinity

      if (min > MAX_REPEAT || (max !== Infinity && max > MAX_REPEAT)) {
        throw syntaxError('number too big in {} quantifier')
      }

      if (min > max) {
        throw syntaxError('numbers out of order in {} quantifier')
      }
    }

    this.skip()

    const possessive = !this.quoted && this.accept('+')
    const lazy = (!this.quoted && !possessive && this.accept('?')) !== (this.flags.ungreedy && !possessive)
    const body = atom.type === 'verb' ? { type: 'group', body: atom } : atom
    const repeat = { type: 'repeat', body, min, max, lazy }

    return possessive ? { type: 'atomic', body: repeat } : repeat
  }

  atom(items) {
    const cp = this.codePoint()

    switch (String.fromCodePoint(cp)) {
      case '(':
        return this.group()
      case '[':
        return this.characterClass(items)
      case '\\':
        return this.escape()
      case '.':
        return this.flags.s ? { ...this.set(() => true), any: 'all' } : this.dot()
      case '^':
        return { type: 'assert', kind: this.flags.m ? 'lineStart' : 'start', isCaret: true }
      case '$':
        return { type: 'assert', kind: this.flags.m ? 'lineEnd' : 'lastLine', isDollar: true }
      case '*':
      case '+':
      case '?':
        throw syntaxError('quantifier does not follow a repeatable item')
      case '{':
        if (this.isRepeat(this.at - 1)) {
          throw syntaxError('quantifier does not follow a repeatable item')
        }

        return this.literal(cp)
      default:
        return this.literal(cp)
    }
  }

  dot() {
    const { lineEnd } = this.options

    if (lineEnd === 'CRLF') {
      return { type: 'dot' }
    }

    const ends = {
      CR: (cp) => cp !== 13,
      LF: (cp) => cp !== 10,
      ANYCRLF: (cp) => cp !== 10 && cp !== 13,
      ANY: typeTest('V'),
      NUL: (cp) => cp !== 0
    }

    return { ...this.set(ends[lineEnd]), any: 'dot' }
  }

  isRepeat(at = this.at) {
    REPEAT.lastIndex = at

    return REPEAT.test(this.source)
  }

  /* ---------------------------------- groups --------------------------------- */

  /** The rest of a group whose node is given, up to its closing parenthesis. */
  finish(node, nextOption) {
    const outerNext = this.nextOption
    const isAssertion = node.type === 'look' || node.type === 'scan'

    this.nextOption = nextOption
    this.lookarounds += isAssertion ? 1 : 0
    node.body = this.alternation()
    this.expect(')')
    this.lookarounds -= isAssertion ? 1 : 0
    this.nextOption = outerNext

    if (node.behind) {
      this.looksBehind.push(node)
    }

    return node
  }

  capture(name) {
    if (this.groups >= MAX_GROUPS) {
      throw syntaxError('too many capturing groups')
    }

    const group = ++this.groups

    if (name !== undefined) {
      this.addName(name, group)
    }

    const node = { type: 'capture', group }

    this.captures[group] ??= node
    this.openGroups.push(group)
    this.finish(node)
    this.openGroups.pop()

    return node
  }

  addName(name, group) {
    for (const known of this.names) {
      if (known.name === name) {
        if (known.group === group) {
          return
        }

        if (!this.flags.duplicates) {
          throw syntaxError('two named groups have the same name')
        }
      } else if (known.group === group) {
        throw syntaxError('different names for groups of the same number')
      }
    }

    this.names.push({ name, group })
  }

  readName(end) {
    const m = this.read(NAME_ENDINGS[end])

    if (!m || m[1].length > MAX_NAME_LENGTH) {
      throw syntaxError('invalid group name')
    }

    return m[1]
  }

  /** A group number, relative to the groups before when it has a sign, or null. */
  readNumber() {
    const m = this.read(SIGNED_NUMBER)

    if (!m) {
      return null
    }

    const n = Number(m[2])

    if (n > MAX_GROUPS || (m[1] && n === 0)) {
      throw syntaxError('invalid group number')
    }

    if (m[1] === '-') {
      if (n > this.groups) {
        throw syntaxError('reference to a missing group')
      }

      return this.groups - n + 1
    }

    return m[1] === '+' ? this.groups + n : n
  }

  /** Remember a node or test that names groups; they are looked up at the end. */
  refer(target, reference) {
    this.references.push({ target, ...reference })

    return target
  }

  resolve({ target, name, number, isFirst, orNumber }) {
    let groups = number === undefined ? [] : [number]

    if (name !== undefined) {
      groups = this.names.filter((known) => known.name === name).map((known) => known.group)

      if (groups.length === 0 && orNumber !== undefined) {
        target.kind = 'recursion'

        if (orNumber === 0) {
          target.groups = null

          return
        }

        groups = [orNumber]
      }
    }

    if (groups.length === 0 || groups.some((group) => group > this.groups)) {
      throw syntaxError('reference to a missing group')
    }

    if (isFirst) target.group = groups[0]
    else target.groups = (target.groups ?? []).concat(groups)
  }

  backReference(reference) {
    this.has.reference = true

    return this.refer({ type: 'backref', flags: { ...this.flags }, inside: [...this.openGroups] }, reference)
  }

  call(reference) {
    this.has.call = true

    return this.refer({ type: 'call', inside: [...this.openGroups] }, { ...reference, isFirst: true })
  }

  group() {
    if (this.source[this.at] === '*') {
      return this.starGroup()
    }

    if (this.source[this.at] !== '?') {
      return this.flags.n ? this.finish({ type: 'group' }) : this.capture()
    }

    const symbol = SYMBOLS.find(([text]) => this.accept(text))

    if (symbol) {
      return this.finish({ ...symbol[1] })
    }

    this.at += 1

    if (this.accept('|')) return this.resettingGroup()
    if (this.accept('[')) return this.set(this.perlClass())
    if (this.accept('(')) return this.conditional()
    if (this.accept('P=')) return this.backReference({ name: this.readName(')') })
    if (this.accept('P>') || this.accept('&')) return this.call({ name: this.readName(')') })
    if (this.accept('P<') || this.accept('<')) return this.capture(this.readName('>'))
    if (this.accept("'")) return this.capture(this.readName("'"))

    if (this.accept('R')) {
      this.expect(')')

      return this.call({ number: 0 })
    }

    if (/^[-+]?\d/.test(this.source.slice(this.at, this.at + 2))) {
      const number = this.readNumber()

      this.expect(')')

      return this.call({ number })
    }

    return this.inlineFlags()
  }

  /** (?|...): the groups of every alternative are numbered from the same one. */
  resettingGroup() {
    const start = this.groups
    let highest = start

    this.hasRepeatedNumbers = true

    const node = this.finish({ type: 'group' }, () => {
      highest = Math.max(highest, this.groups)
      this.groups = start
    })

    this.groups = Math.max(highest, this.groups)

    return node
  }

  /** (*VERB), (*VERB:NAME) or an assertion with a name, after the parenthesis. */
  starGroup() {
    const m = this.read(/\*(\w*)(?:(:)|(?=\)))/y)

    if (!m) {
      throw syntaxError('(*VERB) not recognized or malformed')
    }

    const [, word, colon] = m

    if (/^[a-z]/.test(word)) {
      if (!colon || !Object.hasOwn(ASSERTION_NAMES, word)) {
        throw syntaxError('(*alpha_assertion) not recognized')
      }

      const { isAtomic, ...node } = ASSERTION_NAMES[word]

      if (node.type === 'scan') {
        return this.scan(node)
      }

      if (node.type === 'script') {
        this.has.script = true

        if (isAtomic) {
          return { ...node, body: this.finish({ type: 'atomic' }) }
        }
      }

      return this.finish(node)
    }

    const end = this.source.indexOf(')', this.at)

    if (end < 0) {
      throw syntaxError('(*VERB) not recognized or malformed')
    }

    const name = this.source.slice(this.at, end)
    const isMark = word === 'MARK' || (word === '' && colon)

    if (isMark ? !name : !Object.hasOwn(VERBS, word)) {
      throw syntaxError('(*VERB) not recognized or malformed')
    }

    if (name.length > MAX_REPEAT) {
      throw syntaxError('name is too long in (*VERB)')
    }

    this.at = end + 1
    this.has.verb = true

    if (isMark) {
      return { type: 'verb', kind: 'mark', name }
    }

    const verb = { type: 'verb', kind: VERBS[word] }

    this.has.then ||= verb.kind === 'then'
    this.has.pruneOrSkip ||= verb.kind === 'prune' || verb.kind === 'skip'

    if (verb.kind === 'accept') {
      verb.isInAssertion = this.lookarounds > 0
    }

    if (!name) {
      return verb
    }

    if (verb.kind === 'skip') {
      return { ...verb, name }
    }

    // (*SKIP:NAME) finds the names of marks, which those of (*ACCEPT) and (*FAIL) are, but not of the other verbs
    return verb.kind === 'accept' || verb.kind === 'fail' ? { ...verb, mark: name } : verb
  }

  /** (*scan_substring:(1,<name>)...), after the colon. */
  scan(node) {
    this.expect('(')
    this.has.scan = true

    do {
      const number = this.readNumber()

      if (number === 0) {
        throw syntaxError('reference to a missing group')
      }

      if (number !== null) this.refer(node, { number })
      else if (this.accept('<')) this.refer(node, { name: this.readName('>') })
      else if (this.accept("'")) this.refer(node, { name: this.readName("'") })
      else throw syntaxError('reference to a missing group')
    } while (this.accept(','))

    this.expect(')')

    return this.finish(node)
  }

  conditional() {
    const node = { type: 'cond', test: this.condition() }

    this.has.cond ||= node.test.kind === 'set' || node.test.kind === 'recursion'

    const { body } = this.finish({ type: 'group' })
    const options = body.type === 'either' ? body.options : [body]

    if (options.length > (node.test.isDefine ? 1 : 2)) {
      throw syntaxError('conditional subpattern contains more than two branches')
    }

    node.yes = options[0]
    node.no = options[1]

    return node
  }

  /** What stands in the parentheses after (?, the opening one being read. */
  condition() {
    if (this.source[this.at] === '?' || this.source[this.at] === '*') {
      const look = this.group()

      if (look.type !== 'look' || look.floating) {
        throw syntaxError('assertion expected after (?( or (?(?C)')
      }

      return { kind: 'look', look }
    }

    const number = this.readNumber()

    if (number !== null) {
      this.expect(')')

      if (number === 0) {
        throw syntaxError('reference to a missing group')
      }

      return this.refer({ kind: 'set' }, { number })
    }

    if (/^VERSION[^)]/.test(this.source.slice(this.at, this.at + 8))) {
      const m = this.read(/VERSION(>?)=(\d+)(?:\.(\d)(\d?))?\)/y)

      if (!m || Number(m[2]) > 1000) {
        throw syntaxError('syntax error in (?(VERSION condition')
      }

      const major = Number(m[2])
      const minor = Number(m[3] || 0) * 10 + Number(m[4] || 0)
      const isEqual = VERSION[0] === major && VERSION[1] === minor

      return {
        kind: 'constant',
        value: isEqual || (m[1] === '>' && (VERSION[0] > major || (VERSION[0] === major && VERSION[1] > minor)))
      }
    }

    if (this.accept('R&')) return this.refer({ kind: 'recursion' }, { name: this.readName(')') })

    for (const [open, close] of ['<>', "''"]) {
      if (this.accept(open)) {
        const name = this.readName(close)

        this.expect(')')

        return this.refer({ kind: 'set' }, { name })
      }
    }

    const name = this.readName(')')

    if (name === 'DEFINE') {
      return { kind: 'constant', value: false, isDefine: true }
    }

    const m = /^R(\d*)$/.exec(name)

    return this.refer({ kind: 'set' }, m ? { name, orNumber: Number(m[1]) } : { name })
  }

  inlineFlags() {
    const { flags } = this
    const outer = { ...flags }
    const on = {}
    const off = {}
    let target = on
    let isMinusAllowed = true

    if (this.accept('^')) {
      Object.assign(flags, { i: false, m: false, n: false, s: false, x: false, xx: false, restricted: false })
      isMinusAllowed = false
    }

    while (this.source[this.at] !== ')' && this.source[this.at] !== ':') {
      const [letter] = this.read(/a[DPSTW]?|xx|[-JUimnrsx]/y) || ['']

      if (letter === '-') {
        if (!isMinusAllowed) {
          throw syntaxError('invalid hyphen in option setting')
        }

        isMinusAllowed = false
        target = off
      } else if (letter === 'J') target.duplicates = true
      else if (letter === 'U') target.ungreedy = true
      else if (letter === 'r') target.restricted = true
      else if (letter === 'x') target.x = true
      else if (letter === 'xx') target.x = target.xx = true
      else if (/^[imns]$/.test(letter)) target[letter] = true
      else if (letter[0] === 'a') {
        const all = letter === 'a'

        if (all || letter === 'aD') target.asciiDigits = true
        if (all || letter === 'aS') target.asciiSpaces = true
        if (all || letter === 'aW') target.asciiWords = true
        if (all || letter === 'aP') target.asciiPosix = true
        if (all || letter === 'aP' || letter === 'aT') target.asciiDigit = true
      } else {
        throw syntaxError('unrecognized character after (? or (?-')
      }
    }

    if ((on.x && !on.xx) || off.x) {
      off.xx = true
    }

    Object.assign(flags, on)
    Object.keys(off).forEach((flag) => {
      flags[flag] = false
    })

    if (this.accept(')')) {
      return null
    }

    this.at += 1

    const node = this.finish({ type: 'group' })

    this.flags = outer

    return node
  }

  /* --------------------------------- escapes --------------------------------- */

  escape() {
    const ch = this.source[this.at]

    if (ch === undefined) {
      throw syntaxError('\\ at end of pattern')
    }

    this.at += 1

    if (Object.hasOwn(ASSERTIONS, ch)) {
      this.has.from ||= ch === 'G'

      return { type: 'assert', kind: ASSERTIONS[ch], isAscii: this.flags.asciiWords }
    }

    switch (ch) {
      case 'C':
        return { type: 'unit' }
      case 'K':
        if (this.lookarounds > 0) {
          throw syntaxError('\\K is not allowed in lookarounds')
        }

        this.has.keep = true

        return { type: 'keep' }
      case 'N':
        if (this.source.startsWith('{U+', this.at)) {
          this.at += 3

          return this.literal(this.codeInBraces(/([\dA-Fa-f]+)[ \t]*\}/y, 16))
        }

        if (this.source[this.at] === '{' && !this.isRepeat()) {
          throw syntaxError('\\N{name} is not supported')
        }

        return this.dot()
      case 'R':
        return { type: 'newline' }
      case 'X':
        return { type: 'grapheme' }
      case 'g':
        return this.numberedReference()
      case 'k':
        for (const [open, close] of ['{}', '<>', "''"]) {
          if (this.accept(open)) {
            return this.backReference({ name: this.readName(close) })
          }
        }

        throw syntaxError('\\k is not followed by a name')
      default:
    }

    if (ch >= '1' && ch <= '9' && !/^[1-7][0-7]{2}/.test(this.source.slice(this.at - 1, this.at + 2))) {
      this.at -= 1

      return this.backReference({ number: this.readNumber() })
    }

    this.at -= 1

    const item = this.escapedItem()

    return item.test ? this.set(item.test) : this.literal(item.cp)
  }

  /** What follows \g: a reference, or a call in <> or ''. */
  numberedReference() {
    for (const [open, close] of ['<>', "''"]) {
      if (this.accept(open)) {
        const number = this.readNumber()

        if (number === null) {
          return this.call({ name: this.readName(close) })
        }

        this.expect(close)

        return this.call({ number })
      }
    }

    const isBraced = this.accept('{')

    if (isBraced) {
      this.read(/[ \t]*/y)
    }

    const number = this.readNumber()

    if (number === null && isBraced) {
      return this.backReference({ name: this.readName('}') })
    }

    if (!number || (isBraced && !this.read(/[ \t]*\}/y))) {
      throw syntaxError('a numbered reference must not be zero')
    }

    return this.backReference({ number })
  }

  codeInBraces(re, radix) {
    const m = this.read(re)

    if (!m) {
      throw syntaxError('malformed character code')
    }

    return checkCodePoint(parseInt(m[1], radix))
  }

  /** The escapes shared with character classes, after the backslash: { cp } or { test }. */
  escapedItem() {
    const { flags } = this
    const octal = this.read(/[0-7]{1,3}/y)

    if (octal) {
      const cp = parseInt(octal[0], 8)

      if (cp > 0o377 || octal[0] === '0') {
        throw syntaxError('octal value is greater than \\377')
      }

      return { cp }
    }

    const cp = this.codePoint()
    const ch = String.fromCodePoint(cp)

    if (Object.hasOwn(LITERAL_ESCAPES, ch)) {
      return { cp: LITERAL_ESCAPES[ch] }
    }

    if (/[dhsvw]/i.test(ch)) {
      const isAscii = { d: flags.asciiDigits, s: flags.asciiSpaces, w: flags.asciiWords }[ch.toLowerCase()]

      return { test: typeTest(ch, isAscii) }
    }

    if (ch === 'p' || ch === 'P') {
      const m = this.read(/([A-Za-z])|\{([^{}]{0,200})\}/y)

      if (!m) {
        throw syntaxError('malformed property')
      }

      return { test: propertyTest(m[1] || m[2], ch === 'P', flags.i) }
    }

    if (ch === 'x') {
      if (this.accept('{')) {
        return { cp: this.codeInBraces(/[ \t]*([\dA-Fa-f]+)[ \t]*\}/y, 16) }
      }

      return { cp: this.codeInBraces(/([\dA-Fa-f]{1,2})/y, 16) }
    }

    if (ch === 'o') {
      return { cp: this.codeInBraces(/\{[ \t]*([0-7]+)[ \t]*\}/y, 8) }
    }

    if (ch === 'c') {
      const m = this.read(/[ -~]/y)

      if (!m) {
        throw syntaxError('\\c must be followed by a character')
      }

      return { cp: m[0].toUpperCase().charCodeAt(0) ^ 64 }
    }

    if (/[0-9A-Za-z]/.test(ch)) {
      throw syntaxError('unrecognized character follows \\')
    }

    return { cp }
  }

  /* --------------------------------- classes --------------------------------- */

  /** A character class, after its opening bracket. */
  characterClass(items) {
    for (const [text, behind] of [
      ['[:<:]]', false],
      ['[:>:]]', true]
    ]) {
      if (this.accept(text)) {
        const node = { type: 'look', behind, body: this.set(typeTest('w', false)) }

        if (behind) {
          this.looksBehind.push(node)
        }

        items.push({ type: 'assert', kind: 'word', isAscii: this.flags.asciiWords })

        return node
      }
    }

    if (this.read(POSIX_LIKE)) {
      throw syntaxError('POSIX syntax is only supported within a class')
    }

    return this.set(this.classTest(false))
  }

  enterClass() {
    this.classDepth += 1

    if (this.classDepth > MAX_CLASS_NESTING) {
      throw syntaxError('character classes are nested too deeply')
    }
  }

  /** What an escape stands for in a class. */
  classEscape() {
    if (this.accept('b')) return { cp: 8 }

    const letter = this.read(/[gk89]/y)

    return letter ? { cp: letter[0].charCodeAt(0) } : this.escapedItem()
  }

  /** The test of [:name:] at the current place, or null. */
  posixClass() {
    const posix = this.read(POSIX_ITEM)

    if (posix) {
      return posixTest(posix[2], posix[1] === '^', this.flags)
    }

    if (/^\[[.=:]/.test(this.source.slice(this.at, this.at + 2))) {
      this.at += 1

      if (this.read(POSIX_LIKE)) {
        throw syntaxError('unsupported POSIX syntax')
      }

      this.at -= 1
    }

    return null
  }

  /**
   * Test of a class, after its opening bracket. A class in (?[...]) is plain: it has no classes or operators
   * inside, and blanks in it stand for nothing.
   */
  classTest(isPlain) {
    this.enterClass()

    const { flags } = this
    const skipsBlanks = flags.xx || isPlain
    const operands = []
    let isNegated = false
    let operator = null
    // the operand being read: its ranges, and the tests of the rest
    let ranges = []
    let tests = []
    let quoted = false
    let first = true
    let namesLineEnd = false
    let isOneCharacter = false

    const closeOperand = () => {
      isOneCharacter =
        operands.length === 0 && tests.length === 0 && ranges.length === 1 && ranges[0][0] === ranges[0][1]
      namesLineEnd ||= ranges.flat().some((cp) => cp === 10 || cp === 13)

      if (ranges.length > 0) {
        tests.push(rangeTest(ranges, flags))
      }

      if (tests.length === 0) {
        throw syntaxError('missing operand in character class')
      }

      operands.push(combine(tests, tests.length > 1 ? '|' : null))
      ranges = []
      tests = []
    }
    const next = () => {
      if (!quoted) {
        const posix = this.posixClass()

        if (posix) {
          return { test: posix, isType: true }
        }

        if (!isPlain && this.accept('[')) {
          return { test: this.classTest(false) }
        }

        if (this.accept('\\')) {
          const item = this.classEscape()

          return item.test ? { ...item, isType: true } : item
        }
      }

      return { cp: this.codePoint() }
    }
    const skip = () => {
      for (;;) {
        if (quoted) {
          if (!this.accept('\\E')) return
          quoted = false
        } else if (this.accept('\\Q')) quoted = true
        else if (skipsBlanks && /[ \t]/.test(this.source[this.at] || '')) this.at += 1
        else if (!this.accept('\\E')) return
      }
    }
    const operatorAt = () => {
      const ch = this.source[this.at]

      return !quoted && !isPlain && ch !== undefined && '&-|~'.includes(ch) && this.source[this.at + 1] === ch
        ? ch
        : null
    }

    skip()

    if (!quoted && this.accept('^')) {
      isNegated = true
    }

    for (;;) {
      skip()

      if (!quoted && !first && this.accept(']')) {
        break
      }

      const found = operatorAt()

      if (found) {
        this.at += 2

        if ((operator !== null && operator !== found) || this.source[this.at] === found) {
          throw syntaxError('invalid operator in character class')
        }

        operator = found
        closeOperand()
        first = false
        continue
      }

      first = false

      const item = next()

      skip()

      const isRange =
        !quoted &&
        !(item.test && !item.isType) &&
        this.source[this.at] === '-' &&
        operatorAt() === null &&
        !this.endsRange(this.at + 1, skipsBlanks, isPlain)

      if (!isRange) {
        if (item.test) tests.push(item.test)
        else ranges.push([item.cp, item.cp])

        continue
      }

      this.at += 1
      skip()

      const end = next()

      if (item.cp === undefined || end.cp === undefined) {
        throw syntaxError('invalid range in character class')
      }

      if (end.cp < item.cp) {
        throw syntaxError('range out of order in character class')
      }

      ranges.push([item.cp, end.cp])
    }

    closeOperand()
    this.classDepth -= 1

    // PCRE2 has an instruction for any character but one and does not look at which one that is
    if (namesLineEnd && !(isNegated && isOneCharacter && this.classDepth === 0)) {
      this.namesLineEnd = true
    }

    const test = combine(operands, operator)

    return isNegated ? (cp) => !test(cp) : test
  }

  /** Whether a hyphen before this place is a literal one: the class or an inner one follows. */
  endsRange(at, skipsBlanks, isPlain) {
    const m = (skipsBlanks ? /(?:[ \t]|\\E|\\Q\\E)*(.?)/y : /(?:\\E|\\Q\\E)*(.?)/y).exec(this.source.slice(at))
    const ch = m[1]

    if (ch === ']') {
      return true
    }

    if (!isPlain && !(ch === '[' && this.isPosixAt(at + m[0].length - 1))) {
      const place = at + m[0].length - 1

      return ch === '[' || (ch !== '' && '&-|~'.includes(ch) && this.source[place + 1] === ch)
    }

    return false
  }

  isPosixAt(at) {
    POSIX_ITEM.lastIndex = at

    return POSIX_ITEM.test(this.source)
  }

  /** Test of (?[...]), after its opening bracket. */
  perlClass() {
    this.enterClass()

    const test = this.perlExpression()

    if (!this.accept('])')) {
      throw syntaxError('missing ]) of an extended character class')
    }

    this.classDepth -= 1

    return test
  }

  skipInPerlClass() {
    this.read(/(?:[ \t]|\\Q\\E|\\E)*/y)
  }

  perlExpression() {
    let left = this.perlProduct()

    for (;;) {
      const operator = this.read(/[-+|^]/y)

      if (!operator) {
        return left
      }

      left = combine([left, this.perlProduct()], LOOSE[operator[0]])
    }
  }

  perlProduct() {
    const operands = [this.perlOperand()]

    while (this.accept('&')) {
      operands.push(this.perlOperand())
    }

    return combine(operands, '&')
  }

  perlOperand() {
    let isNegated = false
    let test

    this.skipInPerlClass()

    while (this.accept('!')) {
      isNegated = !isNegated
      this.skipInPerlClass()
    }

    const posix = this.posixClass()

    if (posix) {
      test = posix
    } else if (this.accept('[')) {
      test = this.classTest(true)
    } else if (this.accept('(')) {
      this.enterClass()
      test = this.perlExpression()
      this.expect(')')
      this.classDepth -= 1
    } else if (this.accept('\\')) {
      const item = this.classEscape()

      if (item.cp === 10 || item.cp === 13) {
        this.namesLineEnd = true
      }

      test = item.test ?? rangeTest([[item.cp, item.cp]], this.flags)
    } else {
      throw syntaxError('missing operand in extended character class')
    }

    this.skipInPerlClass()

    return isNegated ? (cp) => !test(cp) : test
  }

  /* ------------------------- lengths of look-behinds ------------------------- */

  measureOptions(node) {
    if (node.lengths) {
      return
    }

    const options = node.body.type === 'either' ? node.body.options : [node.body]

    this.measured = 0
    node.lengths = options.map((option) => this.measure(option, []))

    const isVariable = node.lengths.some(([min, max]) => min !== max)

    if (isVariable && node.lengths.some(([, max]) => max > 255)) {
      throw syntaxError('branch too long in variable-length lookbehind assertion')
    }
  }

  /** The least and greatest number of characters a node matches; calls are the groups being called. */
  measure(node, calls) {
    const notLimited = () => syntaxError('length of lookbehind assertion is not limited')
    const measureGroup = (group) => {
      if (group === 0 || node.inside.includes(group) || calls.includes(group)) {
        throw notLimited()
      }

      return this.measure(this.captures[group].body, [...calls, group])
    }

    switch (node.type) {
      case 'char':
      case 'set':
      case 'dot':
        return [1, 1]
      case 'newline':
        return [1, 2]
      case 'grapheme':
      case 'unit':
        throw notLimited()
      case 'sequence':
        return this.measureSequence(node.items, calls)
      case 'either':
        return this.measureEither(node.options, calls)
      case 'cond':
        return this.measureEither(node.test.isDefine ? [] : [node.yes, node.no ?? node.yes], calls)
      case 'repeat': {
        const [min, max] = this.measure(node.body, calls)

        if (node.body.type === 'scan' || (node.body.type === 'look' && !node.body.behind)) {
          return [0, 0]
        }

        if (node.max === Infinity) {
          throw notLimited()
        }

        return [min * node.min, max * node.max]
      }
      case 'backref':
        if (this.hasRepeatedNumbers || node.groups.length > 1) {
          throw notLimited()
        }

        return measureGroup(node.groups[0])
      case 'call':
        return measureGroup(node.group)
      case 'capture':
      case 'group':
      case 'atomic':
      case 'script':
        return this.measure(node.body, calls)
      default:
        return [0, 0]
    }
  }

  measureEither(options, calls) {
    const lengths = options.map((option) => this.measure(option, calls))

    return lengths.length === 0
      ? [0, 0]
      : [Math.min(...lengths.map(([min]) => min)), Math.max(...lengths.map(([, max]) => max))]
  }

  measureSequence(items, calls) {
    let least = 0
    let greatest = 0

    if (++this.measured > 2000) {
      throw syntaxError('lookbehind assertion is too complicated')
    }

    for (const item of items) {
      if (item.type === 'verb' && (item.kind === 'accept' || item.kind === 'fail')) {
        // nothing after these is matched
        items.slice(items.indexOf(item)).forEach(ignoreLooksBehind)
        break
      }

      const [min, max] = this.measure(item, calls)

      least += min
      greatest += max

      if (greatest > MAX_REPEAT) {
        throw syntaxError('lookbehind assertion is too long')
      }
    }

    return [least, greatest]
  }
}

/** The tree of a pattern with what the parser learned about it. Throws a RegexError. */
export function parsePattern(source, ignoreCase) {
  const parser = new Parser(source, ignoreCase)
  const tree = parser.parse()

  return {
    tree,
    captures: parser.captures,
    groups: parser.captures.length === 0 ? 0 : parser.captures.length - 1,
    names: parser.names,
    has: parser.has,
    options: parser.options,
    namesLineEnd: parser.namesLineEnd
  }
}
