/**
 * Turns the tree of a regular expression into instructions for the matcher.
 */

import { CharSet, rangeTest, syntaxError, typeTest } from './regex-chars.js'

const MAX_PROGRAM = 70000

export const CHAR = 0 // a: code point
export const SET = 1 // a: CharSet
export const BRANCH = 2 // a: address tried first, b: address tried next
export const JUMP = 3 // a: address
export const SAVE = 4 // a: slot for the position
export const LEAVE_IF_EMPTY = 5 // a: slot, b: address
export const ASSERT = 6 // a: kind, b: whether words are ASCII
export const LOOK = 7 // a: address after the body, b: negated, c: address when it fails, d: whether lengths vary
export const ATOMIC = 8 // a: address after the body
export const BACKREF = 9 // a: groups, b: flags
export const DONE = 10 // end of the body of a look-around or an atomic group
export const CAPTURE = 11 // a: group, b: slot of the other end
export const END = 12
export const SAVE_HEIGHT = 13 // a: slot
export const CLOSE = 14 // a: group, b: slot of the start
export const CALL = 15 // a: address, b: group
export const RETURN = 16
export const FAIL = 17
export const VERB = 18 // a: kind, b: name or slot of a height, c: whether in the last alternative
export const MARK = 19 // a: name
export const ACCEPT = 20 // a: whether in an assertion, b: slot of a height, c: address to go on at
export const IF_SET = 21 // a: groups, b: address when none is set
export const IF_CALLED = 22 // a: groups or null for any, b: address when not
export const GO_TO = 23 // a: slot of a position
export const BACK = 24 // a: least, b: greatest number of characters, c: slot
export const BACK_NEXT = 25 // a: slot
export const AT = 26 // a: slot
export const SCAN = 27 // a: groups, b: slot for the end of the text, c: slot for the position
export const SCANNED = 28 // b, c: the same
export const SCRIPT_RUN = 29 // a: slot
export const GRAPHEME = 30
export const UNIT = 31
export const CATCH = 32 // (*THEN) does not lead out of here

// the position the match is given from and the end of the text it may read, before the groups
export const START_SLOT = 0
export const END_SLOT = 1

function canBeEmpty(node) {
  switch (node.type) {
    case 'char':
    case 'set':
    case 'dot':
    case 'newline':
    case 'grapheme':
    case 'unit':
      return false
    case 'sequence':
      return node.items.every(canBeEmpty)
    case 'either':
      return node.options.some(canBeEmpty)
    case 'repeat':
      return node.min === 0 || canBeEmpty(node.body)
    case 'capture':
    case 'group':
    case 'atomic':
    case 'script':
      return canBeEmpty(node.body)
    default:
      return true
  }
}

function optionsOf(node) {
  return node.type === 'either' ? node.options : [node]
}

class Compiler {
  constructor(pattern) {
    this.pattern = pattern
    this.code = []
    this.slots = 2 * (pattern.groups + 1)
    this.heightSlots = []
    // Whether what a branch leads to can depend on the way to it, so that all entered branches have to be known.
    this.isPathKept = false
    this.hasEmptyLoops = false
    this.isPathNeeded = false
    this.addresses = new Map()
    this.vertical = new CharSet(typeTest('v'))
  }

  emit(op, a, b, c, d) {
    if (this.code.length >= MAX_PROGRAM) {
      throw syntaxError('regular expression is too large')
    }

    this.code.push({ op, a, b, c, d })

    return this.code.length - 1
  }

  slot() {
    return this.slots++
  }

  /** A slot for the height of the stack, needed where (*THEN) or (*ACCEPT) can lead to. */
  markHeight() {
    const slot = this.slot()

    this.heightSlots.push(slot)
    this.emit(SAVE_HEIGHT, slot)

    return slot
  }

  branch(lazy, enter, leave) {
    const at = this.emit(BRANCH)

    this.code[at].a = lazy ? leave : enter
    this.code[at].b = lazy ? enter : leave

    return at
  }

  leaveTo(branches, lazy) {
    branches.forEach((at) => {
      this.code[at][lazy ? 'a' : 'b'] = this.code.length
    })
  }

  compileAll() {
    const { tree, captures } = this.pattern

    this.compile(tree, { open: [] })
    this.emit(END)

    // the bodies of called groups; compiling one can add others
    for (const [group, address] of this.addresses) {
      address.start = this.code.length
      this.compile(group === 0 ? tree : captures[group].body, { open: [] })
      this.emit(RETURN)
    }

    this.code.forEach((instruction) => {
      if (instruction.op === CALL) {
        instruction.a = instruction.a.start
      }
    })
  }

  /**
   * Instructions for a node. The context has the groups that are open since the start of the innermost assertion,
   * what (*THEN) goes back to and where (*ACCEPT) goes on after an assertion.
   */
  compile(node, context) {
    const { code } = this

    switch (node.type) {
      case 'char':
        this.emit(CHAR, node.cp)
        break
      case 'set':
        this.emit(SET, node.set)
        break
      case 'dot':
        this.emit(ASSERT, 'notLineEnd')
        this.emit(SET, new CharSet(() => true))
        break
      case 'unit':
        this.emit(UNIT)
        break
      case 'grapheme':
        this.emit(GRAPHEME)
        break
      case 'newline':
        this.newline()
        break
      case 'assert':
        this.emit(ASSERT, node.kind, node.isAscii)
        break
      case 'keep':
        this.emit(SAVE, START_SLOT)
        break
      case 'backref':
        this.emit(BACKREF, node.groups, node.flags)
        break
      case 'call': {
        const { group } = node

        if (!this.addresses.has(group)) {
          this.addresses.set(group, { start: 0 })
        }

        this.emit(CALL, this.addresses.get(group), group)
        break
      }
      case 'verb':
        this.verb(node, context)
        break
      case 'group':
        this.compile(node.body, context)
        break
      case 'capture': {
        const slot = this.slot()

        this.emit(SAVE, slot)
        this.compile(node.body, { ...context, open: [{ group: node.group, slot }, ...context.open] })
        this.emit(CAPTURE, node.group, slot)
        break
      }
      case 'script': {
        const slot = this.slot()

        this.emit(SAVE, slot)
        this.compile(node.body, context)
        this.emit(SCRIPT_RUN, slot)
        break
      }
      case 'sequence':
        node.items.forEach((item) => this.compile(item, context))
        break
      case 'either':
        this.either(node.options, context)
        break
      case 'atomic': {
        const at = this.emit(ATOMIC)

        this.compile(node.body, context)
        this.emit(DONE)
        code[at].a = code.length
        break
      }
      case 'look':
        this.look(node)
        break
      case 'scan': {
        const end = this.slot()
        const start = this.slot()

        this.emit(SCAN, node.groups, end, start)
        this.assertionBody(node, false)
        this.emit(SCANNED, undefined, end, start)
        break
      }
      case 'cond':
        this.condition(node, context)
        break
      case 'repeat':
        this.repeat(node, context)
        break
      default:
    }
  }

  /** \R, which does not go back into a CR LF. */
  newline() {
    const { code } = this
    const at = this.emit(ATOMIC)
    const first = this.branch(false, code.length + 1)

    this.emit(CHAR, 13)
    this.emit(CHAR, 10)

    const jump = this.emit(JUMP)

    code[first].b = code.length
    this.emit(
      SET,
      this.pattern.options.anyNewline
        ? this.vertical
        : new CharSet(
            rangeTest(
              [
                [10, 10],
                [13, 13]
              ],
              {}
            )
          )
    )
    code[jump].a = code.length
    this.emit(DONE)
    code[at].a = code.length
  }

  either(options, context) {
    const { code } = this
    const jumps = []
    const slot = this.pattern.has.then ? this.markHeight() : undefined

    options.forEach((option, i) => {
      const isLast = i === options.length - 1
      const inner = slot === undefined ? context : { ...context, then: { slot, isLast } }

      if (isLast) {
        this.compile(option, inner)

        return
      }

      const at = this.branch(false, code.length + 1)

      this.compile(option, inner)
      jumps.push(this.emit(JUMP))
      code[at].b = code.length
    })
    jumps.forEach((at) => {
      code[at].a = code.length
    })
  }

  /**
   * The options of an assertion. For one that is matched in place, (*ACCEPT) goes on at the instruction after the
   * body; in the others it ends the body.
   */
  assertionBody(node, isOwnRun) {
    const { code } = this
    const { has } = this.pattern
    const origin = node.behind ? this.slot() : undefined

    if (node.behind) {
      this.emit(SAVE, origin)
    }

    const slot = has.verb ? this.markHeight() : undefined
    const exit = { uses: [] }
    const context = { open: [], isInAssertion: true, accept: isOwnRun ? undefined : { slot, exit } }
    const options = optionsOf(node.body)
    const jumps = []
    const isVariable = node.behind && node.lengths.some(([min, max]) => min !== max)
    // one least length for all, as PCRE2 has it
    const least = isVariable ? Math.min(...node.lengths.map(([min]) => min)) : undefined

    options.forEach((option, i) => {
      const isLast = i === options.length - 1
      const at = isLast ? undefined : this.branch(false, code.length + 1)

      if (!isOwnRun && has.then) {
        this.emit(CATCH)
      }

      if (node.behind) {
        const [min, max] = node.lengths[i]
        const stop = this.slot()

        this.emit(BACK, Math.min(least ?? min, max), max, stop)
        this.emit(BACK_NEXT, stop)
      }

      this.compile(option, { ...context, then: { slot, isLast } })

      if (isVariable) {
        this.emit(AT, origin)
      }

      if (!isLast) {
        jumps.push(this.emit(JUMP))
        code[at].b = code.length
      }
    })
    jumps.concat(exit.uses).forEach((at) => {
      code[at][code[at].op === JUMP ? 'a' : 'c'] = code.length
    })

    return isVariable
  }

  look(node, otherwise) {
    const { code } = this

    if (node.floating) {
      const slot = this.slot()

      this.emit(SAVE, slot)

      const isVariable = this.assertionBody(node, false)

      // whether the body matches depends on where it started
      this.isPathNeeded ||= isVariable
      this.emit(GO_TO, slot)

      return undefined
    }

    const at = this.emit(LOOK, 0, node.negated, otherwise)
    const isVariable = this.assertionBody(node, true)

    this.isPathKept ||= isVariable
    this.emit(DONE)
    code[at].a = code.length
    code[at].d = isVariable

    return at
  }

  condition({ test, yes, no }, context) {
    const { code } = this

    if (test.kind === 'constant') {
      const chosen = test.value ? yes : no

      if (chosen) {
        this.compile(chosen, context)
      }

      return
    }

    let at
    let field = 'b'

    if (test.kind === 'look') {
      at = this.look(test.look, 0)
      field = 'c'
    } else {
      at = this.emit(test.kind === 'set' ? IF_SET : IF_CALLED, test.groups)
    }

    this.compile(yes, context)

    if (no) {
      const jump = this.emit(JUMP)

      code[at][field] = code.length
      this.compile(no, context)
      code[jump].a = code.length
    } else {
      code[at][field] = code.length
    }
  }

  verb({ kind, name, mark, isInAssertion }, context) {
    if (kind === 'mark') {
      this.emit(MARK, name)

      return
    }

    if (mark !== undefined) {
      this.emit(MARK, mark)
    }

    if (kind === 'fail') {
      this.emit(FAIL)
    } else if (kind === 'then') {
      this.emit(VERB, kind, context.then?.slot, context.then?.isLast)
    } else if (kind === 'accept') {
      context.open.forEach(({ group, slot }) => this.emit(CLOSE, group, slot))

      const at = this.emit(ACCEPT, isInAssertion, context.accept?.slot)

      context.accept?.exit.uses.push(at)
    } else {
      this.emit(VERB, kind, name)
    }
  }

  repeat({ body, min, max, lazy }, context) {
    if (body.type === 'look' || body.type === 'scan') {
      // once is as good as many times
      min = Math.min(min, 1)
      max = Math.min(max, 1)
    }

    if (max === Infinity) {
      this.loop(body, min, lazy, context)

      return
    }

    for (let i = 0; i < min; i++) {
      this.compile(body, context)
    }

    const branches = []

    for (let i = min; i < max; i++) {
      branches.push(this.branch(lazy, this.code.length + 1))
      this.compile(body, context)
    }

    this.leaveTo(branches, lazy)
  }

  /** The body at least min times; an iteration that consumes nothing is the last one. */
  loop(body, min, lazy, context) {
    const { code } = this
    const branches = []

    for (let i = 1; i < min; i++) {
      this.compile(body, context)
    }

    if (min === 0) {
      branches.push(this.branch(lazy, code.length + 1))
    }

    const start = code.length

    if (canBeEmpty(body)) {
      this.isPathKept = true
      this.hasEmptyLoops = true

      const slot = this.slot()

      this.emit(SAVE, slot)
      this.compile(body, context)

      const leave = this.emit(LEAVE_IF_EMPTY, slot)

      branches.push(this.branch(lazy, start))
      code[leave].b = code.length
    } else {
      this.compile(body, context)
      branches.push(this.branch(lazy, start))
    }

    this.leaveTo(branches, lazy)
  }
}

/* -------------------------------------------------------------------------- */
/* What is known of the start of a match                                      */
/* -------------------------------------------------------------------------- */

/**
 * Whether every alternative starts with an assertion that isStart accepts or, where nothing refers to it, .* with the
 * given kind of dot, so that a match can only start at certain places.
 */
function startsWith(node, state) {
  const inner = (body, change) => startsWith(body, { ...state, ...change })

  switch (node.type) {
    case 'either':
      return node.options.every((option) => inner(option))
    case 'cond':
      return (
        (state.looksAtCondition
          ? node.test.kind === 'look' && inner(node.test.look) && inner(node.yes)
          : node.no !== undefined && inner(node.yes)) &&
        (node.no === undefined || inner(node.no))
      )
    case 'sequence':
      return node.items.length > 0 && inner(node.items[0])
    case 'assert':
      return state.isStart(node)
    case 'group':
      return inner(node.body)
    case 'capture':
      return inner(node.body, { groups: [...state.groups, node.group] })
    case 'look':
      return !node.behind && !node.negated && inner(node.body, { isAssertion: true })
    case 'atomic':
      // .*+ is a repeat of its own kind and no atomic group
      return node.body.type === 'repeat' && (node.body.body.any || node.body.body.type === 'dot')
        ? inner(node.body)
        : inner(node.body, { isAtomic: true })
    case 'repeat': {
      const { body, min, max } = node

      if (body.type === 'set' || body.type === 'dot') {
        return (
          (body.any ?? body.type) === state.dot &&
          min === 0 &&
          max === Infinity &&
          !state.isAtomic &&
          !state.isAssertion &&
          state.isStarAnchored &&
          !state.groups.some((group) => state.referenced.has(group))
        )
      }

      return min > 0 && inner(body)
    }
    default:
      return false
  }
}

const NO_FIRST = null

/**
 * The first code unit of a match, as { test }; undefined when nothing says so yet and NO_FIRST when there is no
 * single one. PCRE2 looks for it before it starts, which shows when a verb would stop the search.
 */
function firstUnit(node) {
  switch (node.type) {
    case 'char':
      return { key: node.cp, has: (cp) => cp === node.cp }
    case 'set':
      return node.cp === undefined ? NO_FIRST : { key: 'i' + node.cp, has: (cp) => node.set.has(cp) }
    case 'sequence':
      for (const item of node.items) {
        const first = firstUnit(item)

        if (first !== undefined) {
          return first
        }
      }

      return undefined
    case 'either': {
      const [first, ...others] = node.options.map(firstUnit)

      return others.every((other) => other?.key === first?.key && (other === null) === (first === null))
        ? first
        : NO_FIRST
    }
    case 'cond':
      return node.no ? firstUnit({ type: 'either', options: [node.yes, node.no] }) : NO_FIRST
    case 'group':
    case 'capture':
    case 'atomic':
    case 'script':
      return firstUnit(node.body)
    case 'repeat': {
      const first = firstUnit(node.body)

      return first !== undefined && node.min === 0 ? NO_FIRST : first
    }
    case 'assert':
      return node.kind === 'lineStart' ? NO_FIRST : undefined
    case 'verb':
      return node.kind === 'accept' ? NO_FIRST : undefined
    case 'keep':
    case 'look':
    case 'scan':
      return undefined
    default:
      return NO_FIRST
  }
}

function referencedGroups(code) {
  return new Set(code.flatMap((instruction) => (instruction.op === BACKREF ? instruction.a : [])))
}

/** The program of a pattern read by parsePattern. */
export function compileProgram(pattern) {
  const { tree, has, options, groups, names, namesLineEnd } = pattern
  const compiler = new Compiler(pattern)

  compiler.compileAll()

  const isContextFree = !(
    compiler.isPathNeeded ||
    has.reference ||
    has.cond ||
    has.call ||
    has.verb ||
    has.scan ||
    has.script
  )
  const state = {
    groups: [],
    referenced: referencedGroups(compiler.code),
    isStarAnchored: options.dotStarAnchor && !has.pruneOrSkip
  }
  const isAnchored = startsWith(tree, {
    ...state,
    dot: 'all',
    isStart: ({ kind }) => kind === 'start' || kind === 'from'
  })
  const first = has.verb && !isAnchored && options.startOptimization ? firstUnit(tree) : undefined

  return {
    code: compiler.code,
    slots: compiler.slots,
    heightSlots: compiler.heightSlots,
    memoize: isContextFree,
    isPathKept: compiler.isPathKept || has.from || options.notEmpty || options.notEmptyAtStart,
    // the shortcut of the matcher can miss a last empty iteration, which shows in what is captured
    isVague: isContextFree && compiler.hasEmptyLoops,
    startsAnew: has.from || options.notEmpty || options.notEmptyAtStart,
    first: first ?? undefined,
    isAnchored,
    startsLine:
      options.startOptimization &&
      startsWith(tree, { ...state, dot: 'dot', isStart: ({ isCaret }) => isCaret, looksAtCondition: true }),
    options,
    groups,
    names,
    namesLineEnd
  }
}
