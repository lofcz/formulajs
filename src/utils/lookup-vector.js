import * as error from './error.js'
import { isBlank, to2D } from './arrays.js'
import { toText } from './convert.js'
import { compilePattern } from './regex.js'
import { createWildcardMatcher } from './wildcard.js'

// Order of values in Excel and the searches of the lookup functions

const collator = typeof Intl !== 'undefined' && Intl.Collator ? new Intl.Collator('en', { numeric: false }) : null

/**
 * Type rank used by Excel for ordering: numbers < text < logicals < errors,
 * blanks last.
 */
function typeRank(v) {
  if (isBlank(v)) {
    return 4
  }
  if (v instanceof Error) {
    return 3
  }
  if (typeof v === 'number') {
    return 0
  }
  if (typeof v === 'string') {
    return 1
  }
  if (typeof v === 'boolean') {
    return 2
  }
  if (v instanceof Date) {
    return 0
  }
  return 1
}

function compareText(a, b) {
  const la = a.toLowerCase()
  const lb = b.toLowerCase()
  if (la === lb) {
    return 0
  }
  if (collator) {
    const c = collator.compare(la, lb)
    if (c !== 0) {
      return c < 0 ? -1 : 1
    }
  }
  return la < lb ? -1 : 1
}

/** Compare two values of the same rank (0..2). */
function compareSame(a, b) {
  if (typeof a === 'string') {
    return compareText(a, String(b))
  }
  const x = Number(a)
  const y = Number(b)
  if (x === y) {
    return 0
  }
  return x < y ? -1 : 1
}

/** Excel sort order: numbers, text, logicals, errors; blanks always last. */
export function sortCompare(a, b, order) {
  const ra = typeRank(a)
  const rb = typeRank(b)
  if (ra === 4 || rb === 4) {
    if (ra === rb) {
      return 0
    }
    return ra === 4 ? 1 : -1
  }
  if (ra !== rb) {
    return (ra - rb) * order
  }
  if (ra === 3) {
    return 0
  }
  return compareSame(a, b) * order
}

/** Predicate testing a cell for an exact (optionally wildcard) match. */
function exactMatcher(value, wildcard) {
  if (wildcard && typeof value === 'string' && /[*?~]/.test(value)) {
    const matcher = createWildcardMatcher(value)
    return (cell) => typeof cell === 'string' && matcher.test(cell)
  }
  const rank = typeRank(value)
  return (cell) => typeRank(cell) === rank && compareSame(cell, value) === 0
}

// Up to this many lookups scan the vector; more share the tables below.
const MAX_SCANS = 8

/** Key under which values that compare equal (compareSame) coincide. */
function equalityKey(value) {
  return typeof value === 'string' ? value.toLowerCase() : Number(value)
}

/**
 * A lookup vector searched for one or many values. Many values (a whole
 * column looked up at once) share what they can: the entries of each type,
 * a table of the equal entries and the entries in sorted order.
 */
export class LookupVector {
  constructor(vec, lookupValue) {
    this.vec = vec
    const lookups = Array.isArray(lookupValue) ? to2D(lookupValue) : null
    this.shared = !!lookups && lookups.length * lookups[0].length > MAX_SCANS
    this.types = []
  }

  /** Lazily built data about the entries of value's type. */
  type(value) {
    const rank = typeRank(value)
    let type = this.types[rank]
    if (!type) {
      const { vec } = this
      const indices = []
      for (let i = 0; i < vec.length; i += 1) {
        if (typeRank(vec[i]) === rank) {
          indices.push(i)
        }
      }
      type = { indices, equal: null, sorted: null }
      this.types[rank] = type
    }
    return type
  }

  /**
   * Classic approximate search used by MATCH(1/-1), VLOOKUP/HLOOKUP(TRUE) and
   * LOOKUP: binary search over values of the same type, returning the last
   * position whose value is <= (type 1, ascending data) or >= (type -1,
   * descending data) the lookup value; -1 when there is none.
   */
  approx(value, type) {
    const { vec } = this
    const idx = this.type(value).indices
    // Inclusive-bounds bisection, as Excel probes unsorted data: e.g.
    // MATCH(40,{25,38,40,41},-1) is #N/A in Excel.
    let lo = 0
    let hi = idx.length - 1
    let best = -1
    while (lo <= hi) {
      const mid = (lo + hi) >> 1
      const c = compareSame(vec[idx[mid]], value)
      if (type > 0 ? c <= 0 : c >= 0) {
        best = mid
        lo = mid + 1
      } else {
        hi = mid - 1
      }
    }
    return best >= 0 ? idx[best] : -1
  }

  /** First (or last) position holding the value, or matching its wildcards. */
  exact(value, wildcard, reverse = false) {
    const { vec } = this
    const hasWildcards = wildcard && typeof value === 'string' && /[*?~]/.test(value)
    if (this.shared && !hasWildcards) {
      const type = this.type(value)
      if (!type.equal) {
        type.equal = new Map()
        type.indices.forEach((i) => {
          const key = equalityKey(vec[i])
          const range = type.equal.get(key)
          if (range) {
            range[1] = i
          } else {
            type.equal.set(key, [i, i])
          }
        })
      }
      const range = type.equal.get(equalityKey(value))
      return range ? range[reverse ? 1 : 0] : -1
    }
    const matches = exactMatcher(value, wildcard)
    if (reverse) {
      for (let i = vec.length - 1; i >= 0; i -= 1) {
        if (matches(vec[i])) {
          return i
        }
      }
      return -1
    }
    for (let i = 0; i < vec.length; i += 1) {
      if (matches(vec[i])) {
        return i
      }
    }
    return -1
  }

  /**
   * First (or last) position of the largest smaller entry (direction -1) or
   * of the smallest larger entry (direction 1).
   */
  nearest(value, direction, reverse) {
    const { vec } = this
    const type = this.type(value)
    if (!this.shared) {
      let best = -1
      type.indices.forEach((i) => {
        if (compareSame(vec[i], value) !== direction) {
          return
        }
        const c = best < 0 ? direction : compareSame(vec[i], vec[best])
        if (best < 0 || c === -direction || (reverse && c === 0)) {
          best = i
        }
      })
      return best
    }
    if (!type.sorted) {
      type.sorted = type.indices.slice().sort((i, j) => compareSame(vec[i], vec[j]) || i - j)
    }
    const { sorted } = type
    // First sorted entry above (or at) a value.
    const bound = (target, above) => {
      let lo = 0
      let hi = sorted.length
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        const c = compareSame(vec[sorted[mid]], target)
        if (above ? c <= 0 : c < 0) {
          lo = mid + 1
        } else {
          hi = mid
        }
      }
      return lo
    }
    const at = direction < 0 ? bound(value, false) - 1 : bound(value, true)
    if (at < 0 || at >= sorted.length) {
      return -1
    }
    const found = vec[sorted[at]]
    return sorted[reverse ? bound(found, true) - 1 : bound(found, false)]
  }

  /** First (or last) position whose text contains a match of the pattern. */
  regex(value, reverse) {
    const { vec } = this
    let pattern
    try {
      pattern = compilePattern(toText(value), false)
    } catch {
      throw error.value
    }
    for (let k = 0; k < vec.length; k += 1) {
      const i = reverse ? vec.length - 1 - k : k
      const cell = vec[i]
      if (!(cell instanceof Error) && pattern.exec(toText(cell), 0)) {
        return i
      }
    }
    return -1
  }

  /** XLOOKUP / XMATCH search: returns a 0-based index or -1. */
  search(value, matchMode, searchMode) {
    const { vec } = this
    if (searchMode === 2 || searchMode === -2) {
      const desc = searchMode === -2
      const idx = this.type(value).indices
      let lo = 0
      let hi = idx.length - 1
      // First position whose value is >= value (asc) / <= value (desc), with
      // the probes of Excel: XMATCH(5,{5,6},1,-2) is 1 although the data
      // ascends.
      while (lo <= hi) {
        const mid = (lo + hi) >> 1
        const c = compareSame(vec[idx[mid]], value)
        if (desc ? c > 0 : c < 0) {
          lo = mid + 1
        } else {
          hi = mid - 1
        }
      }
      if (lo < idx.length && compareSame(vec[idx[lo]], value) === 0) {
        return idx[lo]
      }
      if (matchMode === 0) {
        return -1
      }
      const smaller = desc ? lo : lo - 1
      const larger = desc ? lo - 1 : lo
      const pick = matchMode === -1 ? smaller : larger
      return pick >= 0 && pick < idx.length ? idx[pick] : -1
    }
    const reverse = searchMode === -1
    if (matchMode === 3) {
      return this.regex(value, reverse)
    }
    const index = this.exact(value, matchMode === 2, reverse)
    if (index >= 0 || matchMode === 0 || matchMode === 2) {
      return index
    }
    return this.nearest(value, matchMode, reverse)
  }
}
