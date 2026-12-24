/**
 * A backtracking matcher that cannot hang. It tries alternatives in the order PCRE2 does.
 *
 * A branch taken at a text position either failed there before or is being explored already, so it is never entered
 * twice: matching is linear in pattern length x text length. Back references, conditions, calls of groups and verbs
 * make the outcome depend on the way to a branch, which rules the shortcut out; those patterns are held by the limit
 * on steps alone, the way PCRE2 has a match limit.
 */

import {
  CharSet,
  RegexError,
  codePointBefore,
  graphemeEnd,
  isSameLetter,
  isScriptRun,
  typeTest,
  widthOf
} from './regex-chars.js'
import * as OP from './regex-program.js'

const { START_SLOT, END_SLOT } = OP
const MAX_STEPS = 1e7
const MAX_STEPS_FOR_CAPTURES = 1e4

// Entries of the stack are triples. The first number is the address of an alternative, with its position and the
// length of the journal; -1 - slot, with the value to restore; or one of these, which no slot has.
const FRAME = -1e9 // the frame to restore
const VERB = -1e9 - 1 // the address of the verb, its position
const MARK = -1e9 - 2 // the address of the mark, its position
const CATCH = -1e9 - 3 // nothing: (*THEN) goes back to here at most

const WORDS = new CharSet(typeTest('w', false))
const ASCII_WORDS = new CharSet(typeTest('w', true))
const LINE_ENDS = new CharSet(typeTest('v', false))

const CR = 13
const LF = 10

export class Matcher {
  constructor(program, text) {
    this.program = program
    this.text = text
    this.steps = 0
    this.limit = MAX_STEPS
    this.slots = new Array(program.slots).fill(-1)
    this.stack = []
    // Branches entered on the way to the current position. Where a branch may have failed only because of the way to
    // it, all entered branches are kept here to be forgotten.
    this.journal = []
    this.entered = program.memoize ? new Array(program.code.length) : null
    this.isPathKept = program.isPathKept
    this.from = 0
    this.notEmptyAtStart = false
    this.skippedVerbs = 0
    this.reset()
  }

  reset() {
    this.stack.length = 0
    // the group being matched by a call: { group, pos, ret, saved, height, parent }
    this.frame = null
    // the verb being backtracked onto: { kind, height, pos, name }
    this.signal = null
    // where (*ACCEPT) leads to while it leaves atomic groups
    this.accepted = null
    this.skipVerbs = 0
  }

  enter(pc, pos) {
    let blocks = this.entered[pc]

    if (blocks === undefined) {
      blocks = new Array((this.text.length >> 10) + 1)
      this.steps += blocks.length >> 3
      this.entered[pc] = blocks
    }

    let bits = blocks[pos >> 10]

    if (bits === undefined) {
      bits = new Int32Array(32)
      this.steps += 8
      blocks[pos >> 10] = bits
    }

    const word = (pos >> 5) & 31
    const mask = 1 << (pos & 31)

    if (bits[word] & mask) {
      return false
    }

    bits[word] |= mask
    this.journal.push(pc * (this.text.length + 1) + pos)

    return true
  }

  forget(from) {
    for (let i = from; i < this.journal.length; i++) {
      const key = this.journal[i]
      const pos = key % (this.text.length + 1)
      const bits = this.entered[(key - pos) / (this.text.length + 1)][pos >> 10]

      bits[(pos >> 5) & 31] &= ~(1 << (pos & 31))
    }

    this.journal.length = from
  }

  save(slot, value) {
    this.stack.push(-1 - slot, this.slots[slot], 0)
    this.slots[slot] = value
  }

  setFrame(frame) {
    this.stack.push(FRAME, this.frame, 0)
    this.frame = frame
  }

  /** Undo what was done since the stack had this height. */
  unwind(height) {
    const { stack, slots } = this

    while (stack.length > height) {
      stack.pop()

      const value = stack.pop()
      const address = stack.pop()

      if (address === FRAME) this.frame = value
      else if (address < 0 && address > FRAME) slots[-1 - address] = value
    }
  }

  /** Drop the alternatives and verbs above this height, keeping what is to be restored. */
  commit(height) {
    const { stack } = this
    let kept = height

    for (let i = height; i < stack.length; i += 3) {
      if (stack[i] < 0 && stack[i] >= FRAME) {
        stack[kept] = stack[i]
        stack[kept + 1] = stack[i + 1]
        stack[kept + 2] = 0
        kept += 3
      }
    }

    stack.length = kept
  }

  /* -------------------------------- assertions ------------------------------- */

  /** Length of the line end at a position, 0 without one. */
  lineEndAt(pos) {
    const { text } = this
    const c = pos < this.slots[END_SLOT] ? text.charCodeAt(pos) : -1
    const isCrLf = c === CR && pos + 1 < this.slots[END_SLOT] && text.charCodeAt(pos + 1) === LF

    switch (this.program.options.lineEnd) {
      case 'CR':
        return c === CR ? 1 : 0
      case 'LF':
        return c === LF ? 1 : 0
      case 'CRLF':
        return isCrLf ? 2 : 0
      case 'NUL':
        return c === 0 ? 1 : 0
      case 'ANY':
        return isCrLf ? 2 : c >= 0 && LINE_ENDS.has(c) ? 1 : 0
      default:
        return isCrLf ? 2 : c === CR || c === LF ? 1 : 0
    }
  }

  isLineEndBefore(pos) {
    if (pos === 0) {
      return false
    }

    const c = this.text.charCodeAt(pos - 1)

    switch (this.program.options.lineEnd) {
      case 'CR':
        return c === CR
      case 'LF':
        return c === LF
      case 'CRLF':
        return c === LF && pos > 1 && this.text.charCodeAt(pos - 2) === CR
      case 'NUL':
        return c === 0
      case 'ANY':
        return LINE_ENDS.has(c)
      default:
        return c === CR || c === LF
    }
  }

  assertion(kind, isAscii, pos) {
    const end = this.slots[END_SLOT]

    switch (kind) {
      case 'start':
        return pos === 0
      case 'end':
        return pos === end
      case 'from':
        return pos === this.from
      case 'lineStart':
        return pos === 0 || this.isLineEndBefore(pos)
      case 'lineEnd':
        return pos === end || this.lineEndAt(pos) > 0
      case 'notLineEnd':
        return this.lineEndAt(pos) === 0
      case 'lastLine': {
        const length = this.lineEndAt(pos)

        return pos === end || (length > 0 && pos + length === end)
      }
      default: {
        const words = isAscii ? ASCII_WORDS : WORDS
        const before = codePointBefore(this.text, pos)
        const isBefore = before >= 0 && words.has(before)
        const isAfter = pos < end && words.has(this.text.codePointAt(pos))

        return (isBefore !== isAfter) === (kind === 'word')
      }
    }
  }

  /** The end of what a group captured, repeated at a position, or -1. */
  backref(groups, flags, pos) {
    const { slots, text } = this
    const group = groups.find((g) => slots[2 * g] >= 0 && slots[2 * g + 1] >= 0)

    if (group === undefined) {
      return -1
    }

    const from = slots[2 * group]
    const to = slots[2 * group + 1]

    this.steps += (to - from) >> 4

    if (!flags.i) {
      const end = pos + (to - from)

      return end <= slots[END_SLOT] && text.startsWith(text.slice(from, to), pos) ? end : -1
    }

    for (let at = from; at < to;) {
      if (pos >= slots[END_SLOT]) {
        return -1
      }

      const cp = text.codePointAt(at)
      const other = text.codePointAt(pos)

      if (!isSameLetter(cp, other, flags)) {
        return -1
      }

      at += widthOf(cp)
      pos += widthOf(other)
    }

    return pos
  }

  /* ----------------------------- calls and verbs ----------------------------- */

  call(group, ret, pos) {
    for (let { frame } = this; frame; frame = frame.parent) {
      if (frame.group === group) {
        if (frame.pos === pos) {
          throw new RegexError('recursion loop')
        }

        break
      }
    }

    const saved = this.slots.slice()

    this.steps += saved.length >> 2
    this.program.heightSlots.forEach((slot) => this.save(slot, -1))
    this.setFrame({ group, pos, ret, saved, height: this.stack.length + 3, parent: this.frame })
  }

  /** Leave a called group: what it captured is forgotten. The address to go on at. */
  leaveCall() {
    const { saved, ret, parent } = this.frame

    this.steps += saved.length >> 2

    for (let slot = START_SLOT + 1; slot < saved.length; slot++) {
      if (this.slots[slot] !== saved[slot]) {
        this.save(slot, saved[slot])
      }
    }

    this.setFrame(parent)

    return ret
  }

  /** The signal of a verb that is backtracked onto. */
  signalOf({ a: kind, b, c: isLast }, pos) {
    const whole = this.frame ? this.frame.height : -1

    if (kind === 'then') {
      const height = b === undefined ? -1 : this.slots[b]

      // the alternative after the one of the verb is the first entry of the group
      return { kind, height: height < 0 ? whole : height + (isLast ? 0 : 3) }
    }

    if (kind === 'skip') {
      return b === undefined ? { kind, height: whole, pos } : { kind: 'skipTo', height: whole, name: b }
    }

    return { kind, height: whole }
  }

  /* ---------------------------------- running --------------------------------- */

  /**
   * Match the code at an address; the end position, or -1. After a failure, signal tells of a verb that forbids
   * alternatives outside of the code, and after a match accepted of an (*ACCEPT) that leaves more than the code.
   */
  run(startPc, startPos) {
    const { text, stack, slots, journal } = this
    const { isPathKept } = this
    const { code } = this.program
    const height = stack.length
    const journaled = journal.length
    let pc = startPc
    let pos = startPos

    for (;;) {
      if (++this.steps > this.limit) {
        throw new RegexError('match limit exceeded')
      }

      const { op, a, b, c, d } = code[pc]
      let ok = true

      switch (op) {
        case OP.CHAR:
        case OP.SET: {
          const cp = pos < slots[END_SLOT] ? text.codePointAt(pos) : -1

          ok = cp >= 0 && (op === OP.CHAR ? cp === a : a.has(cp))

          if (ok) {
            pos += widthOf(cp)
            pc += 1
          }

          break
        }
        case OP.BRANCH: {
          const mark = journal.length

          ok = this.entered === null || this.enter(pc, pos)

          if (ok) {
            stack.push(b, pos, mark + (this.entered === null ? 0 : 1))
            pc = a
          }

          break
        }
        case OP.JUMP:
          pc = a
          break
        case OP.SAVE:
          this.save(a, pos)
          pc += 1
          break
        case OP.SAVE_HEIGHT:
          this.save(a, stack.length + 3)
          pc += 1
          break
        case OP.CAPTURE: {
          const start = slots[b]

          this.save(2 * a, start)
          this.save(2 * a + 1, pos)
          pc += 1
          break
        }
        case OP.CLOSE:
          if (!this.frame) {
            this.save(2 * a, slots[b])
            this.save(2 * a + 1, pos)
          }

          pc += 1
          break
        case OP.LEAVE_IF_EMPTY:
          pc = slots[a] === pos ? b : pc + 1
          break
        case OP.ASSERT:
          ok = this.assertion(a, b, pos)
          pc += 1
          break
        case OP.LOOK: {
          const before = stack.length
          const mark = journal.length
          const { frame } = this
          const isFound = this.run(pc + 1, pos) >= 0

          if (d && this.entered !== null) {
            this.forget(mark)
          }

          if (isFound) {
            if (this.accepted) {
              this.accepted = null
              this.commit(before)
            }

            if (this.frame !== frame) {
              this.setFrame(frame)
            }

            if (b && c === undefined) {
              this.unwind(before)
            }
          } else if (this.signal && (b || c !== undefined) && this.signal.kind !== 'skipTo') {
            this.signal = null
          }

          ok = this.signal === null && (c !== undefined || isFound !== Boolean(b))
          pc = isFound !== Boolean(b) ? a : c
          break
        }
        case OP.ATOMIC: {
          const end = this.run(pc + 1, pos)

          ok = end >= 0
          pos = end
          pc = a

          if (ok && this.accepted) {
            const { address, height: target } = this.accepted

            if (target === undefined || target <= height) {
              this.commit(height)

              return pos
            }

            this.accepted = null
            this.commit(target)
            pc = address === undefined ? this.leaveCall() : address
          }

          break
        }
        case OP.BACKREF:
          pos = this.backref(a, b, pos)
          ok = pos >= 0
          pc += 1
          break
        case OP.CALL:
          this.call(b, pc + 1, pos)
          pc = a
          break
        case OP.RETURN:
          pc = this.leaveCall()
          break
        case OP.FAIL:
          ok = false
          break
        case OP.VERB:
          if (b !== undefined && a === 'skip' && ++this.skipVerbs <= this.skippedVerbs) {
            pc += 1
            break
          }

          stack.push(VERB, pc, pos)
          pc += 1
          break
        case OP.MARK:
          stack.push(MARK, pc, pos)
          pc += 1
          break
        case OP.CATCH:
          stack.push(CATCH, 0, 0)
          pc += 1
          break
        case OP.ACCEPT: {
          let target

          if (a) {
            // out of the assertion, when it was entered since the last call
            target = b === undefined || slots[b] < 0 ? {} : { address: c, height: slots[b] }
          } else if (this.frame) {
            target = { height: this.frame.height }
          } else {
            ok = this.isAllowedEnd(pos)
            target = {}
          }

          if (!ok) {
            break
          }

          if (target.height === undefined || target.height <= height) {
            this.accepted = target
            this.commit(height)

            return pos
          }

          this.commit(target.height)
          pc = target.address === undefined ? this.leaveCall() : target.address
          break
        }
        case OP.IF_SET:
          pc = a.some((g) => slots[2 * g] >= 0 && slots[2 * g + 1] >= 0) ? pc + 1 : b
          break
        case OP.IF_CALLED:
          pc = this.frame && (a === null || a.includes(this.frame.group)) ? pc + 1 : b
          break
        case OP.GO_TO:
          pos = slots[a]
          pc += 1
          break
        case OP.BACK: {
          let farthest = pos
          let least = a === 0 ? pos : -1
          let count = 0

          while (count < b && farthest > 0) {
            farthest -= widthOf(codePointBefore(text, farthest))

            if (++count === a) {
              least = farthest
            }
          }

          this.steps += count >> 3
          ok = least >= 0

          if (ok) {
            pos = farthest

            if (pos < least) {
              this.save(c, least)
              stack.push(pc + 1, pos, journal.length)
            }

            pc += 2
          }

          break
        }
        case OP.BACK_NEXT:
          // only come to by going back
          pos += widthOf(text.codePointAt(pos))

          if (pos < slots[a]) {
            stack.push(pc, pos, journal.length)
          }

          pc += 1
          break
        case OP.AT:
          ok = pos === slots[a]
          pc += 1
          break
        case OP.SCAN: {
          const group = a.find((g) => slots[2 * g] >= 0 && slots[2 * g + 1] >= 0)

          ok = group !== undefined

          if (ok) {
            this.save(b, slots[END_SLOT])
            this.save(c, pos)
            this.save(END_SLOT, slots[2 * group + 1])
            pos = slots[2 * group]
          }

          pc += 1
          break
        }
        case OP.SCANNED:
          this.save(END_SLOT, slots[b])
          pos = slots[c]
          pc += 1
          break
        case OP.SCRIPT_RUN:
          this.steps += 8 * (pos - slots[a])
          ok = isScriptRun(text.slice(slots[a], pos))
          pc += 1
          break
        case OP.GRAPHEME:
          ok = pos < slots[END_SLOT]

          if (ok) {
            pos = graphemeEnd(text, pos, slots[END_SLOT])
          }

          pc += 1
          break
        case OP.UNIT:
          ok = pos < slots[END_SLOT]
          pos += 1
          pc += 1
          break
        default:
          ok = op !== OP.END || this.isAllowedEnd(pos)

          if (ok) {
            if (this.entered !== null) {
              this.forget(journaled)
            }

            this.commit(height)

            return pos
          }
      }

      if (ok) {
        continue
      }

      for (;;) {
        if (this.signal && this.signal.height >= height && stack.length <= this.signal.height) {
          this.signal = null
        }

        if (stack.length === height) {
          if (!isPathKept) {
            journal.length = journaled
          }

          return -1
        }

        const mark = stack.pop()
        const value = stack.pop()
        const address = stack.pop()

        if (address >= 0) {
          if (this.signal) {
            continue
          }

          if (!isPathKept) {
            journal.length = mark
          }

          pc = address
          pos = value
          break
        }

        if (address > FRAME) slots[-1 - address] = value
        else if (address === FRAME) this.frame = value
        else if (address === CATCH) {
          if (this.signal?.kind === 'then') this.signal = null
        } else if (address === MARK) {
          if (this.signal?.kind === 'skipTo' && this.signal.name === code[value].a) {
            this.signal = { kind: 'skip', height: this.signal.height, pos: mark }
          }
        } else if (!this.signal) {
          this.signal = this.signalOf(code[value], mark)
        }
      }
    }
  }

  isAllowedEnd(pos) {
    if (pos !== this.slots[START_SLOT]) {
      return true
    }

    const { notEmpty, notEmptyAtStart } = this.program.options

    return !notEmpty && !((notEmptyAtStart || this.notEmptyAtStart) && pos === this.from)
  }

  /* --------------------------------- searching -------------------------------- */

  /**
   * The next position to match at. A CR LF is one step where it can be a line end, unless the pattern names one of
   * the two.
   */
  advance(pos) {
    const { text } = this
    const next = pos + (pos < text.length ? widthOf(text.codePointAt(pos)) : 1)
    const { lineEnd } = this.program.options

    return !this.program.namesLineEnd &&
      (lineEnd === 'ANY' || lineEnd === 'ANYCRLF' || lineEnd === 'CRLF') &&
      text.charCodeAt(next - 1) === CR &&
      text.charCodeAt(next) === LF
      ? next + 1
      : next
  }

  /** The first position at or after start where the pattern can match. */
  skipToStart(start) {
    const { text } = this
    const { first, startsLine, options } = this.program

    if (first) {
      while (start < text.length && !first.has(text.codePointAt(start))) {
        start += widthOf(text.codePointAt(start))
      }

      return start < text.length ? start : text.length + 1
    }

    if (startsLine && start > this.from) {
      while (start < text.length && !this.isLineEndBefore(start)) {
        start += widthOf(text.codePointAt(start))
      }

      if (
        (options.lineEnd === 'ANY' || options.lineEnd === 'ANYCRLF') &&
        text.charCodeAt(start - 1) === CR &&
        text.charCodeAt(start) === LF
      ) {
        start += 1
      }
    }

    return start
  }

  /** Run the program at a position; the end of the match, or -1. */
  runAt(start) {
    this.reset()
    this.slots.fill(-1)
    this.steps += this.slots.length >> 3
    this.slots[START_SLOT] = start
    this.slots[END_SLOT] = this.text.length

    return this.run(0, start)
  }

  /** The end of a match, found once more without the shortcut where that is not too much work. */
  runExactly(start, end) {
    const { entered, steps, limit } = this
    const slots = this.slots.slice()

    this.entered = null
    this.limit = Math.min(limit, steps + MAX_STEPS_FOR_CAPTURES)

    try {
      const exact = this.runAt(start)

      if (exact >= 0) {
        end = exact
      }
    } catch (error) {
      if (!(error instanceof RegexError)) {
        throw error
      }

      slots.forEach((value, slot) => {
        this.slots[slot] = value
      })
    }

    this.entered = entered
    this.limit = limit
    this.steps = steps

    return end
  }

  /** The match at a position, or null. */
  matchAt(start) {
    const { slots, program, text } = this
    const { groups, names } = program
    let end = this.runAt(start)

    if (this.entered !== null && (program.startsAnew || this.notEmptyAtStart)) {
      this.forget(0)
    }

    if (end < 0) {
      return null
    }

    if (program.isVague) {
      end = this.runExactly(start, end)
    }

    if (this.accepted?.height !== undefined) {
      throw new RegexError('(*ACCEPT) outside of its assertion')
    }

    const match = [text.slice(slots[START_SLOT], end)]

    for (let g = 1; g <= groups; g++) {
      const from = slots[2 * g]

      match.push(from >= 0 && slots[2 * g + 1] >= 0 ? text.slice(from, slots[2 * g + 1]) : undefined)
    }

    match.index = slots[START_SLOT]
    match.end = end
    match.names = names

    return match
  }

  /** The first match at or after a position, or null. */
  exec(from) {
    const { text } = this
    let start = from

    this.from = from

    while (start <= text.length) {
      start = this.skipToStart(start)

      if (start > text.length) {
        break
      }

      const match = this.matchAt(start)

      if (match) {
        return match
      }

      const { signal } = this

      this.skippedVerbs = 0

      if (signal?.kind === 'commit' || this.program.isAnchored) {
        break
      }

      if (signal?.kind === 'skipTo') {
        // there is no such mark: once more without the verb
        this.skippedVerbs = this.skipVerbs
      } else if (signal?.kind === 'skip' && signal.pos > start) {
        start = signal.pos
      } else {
        start = this.advance(start)
      }
    }

    return null
  }

  /** All matches. After an empty one, the next is looked for at the same place and is not an empty one there. */
  matchAll() {
    const matches = []
    let from = 0

    this.isPathKept = true

    for (;;) {
      const isAtEnd = this.notEmptyAtStart && from === this.text.length
      const match = isAtEnd ? null : this.exec(from)

      if (!match) {
        return matches
      }

      matches.push(match)
      from = Math.max(match.end, from)
      this.notEmptyAtStart = match.end <= match.index
    }
  }
}
